/**
 * Blueprint-native delivery policy.
 *
 * This is intentionally not NOMAD's state machine. It routes by business task
 * type, applies risk-based review/human gates, and keeps only the hard-earned
 * delivery invariants: one authoritative controller, bounded repairs, evidence
 * before confirmation, and independent review where risk requires it.
 */

export const PHASE_LABELS = Object.freeze({
  requirement: '需求',
  design: '设计',
  'data-review': '数据变更核验',
  develop: '开发',
  test: '测试',
  summary: '总结',
})

export const TASK_TYPES = Object.freeze({
  feature: Object.freeze({
    label: '需求 / 新功能',
    phases: Object.freeze(['requirement', 'design', 'develop', 'test', 'summary']),
  }),
  bug: Object.freeze({
    label: '缺陷',
    // Deliberate Blueprint policy: a bug has no separate requirement stage.
    // The design worker must still capture reproduction, expected behaviour and
    // root cause, so the useful part of the requirement is not silently lost.
    phases: Object.freeze(['design', 'develop', 'test', 'summary']),
  }),
  config: Object.freeze({
    label: '配置 / 开关',
    phases: Object.freeze(['requirement', 'design', 'develop', 'test', 'summary']),
  }),
  data: Object.freeze({
    label: '数据 / 脚本',
    phases: Object.freeze(['requirement', 'design', 'develop', 'test', 'summary']),
    extraGates: Object.freeze([{ id: 'data-review', after: 'design', label: '数据变更核验' }]),
  }),
  quick: Object.freeze({
    label: '极小改动',
    phases: Object.freeze(['develop', 'summary']),
    quick: true,
  }),
  'design-only': Object.freeze({
    label: '只做设计',
    phases: Object.freeze(['requirement', 'design', 'summary']),
  }),
})

export const RISK_TIERS = Object.freeze(['L0', 'L1', 'L2'])
export const NODE_ROLES = Object.freeze({
  triage: 'triage',
  phase: stage => `phase:${stage}`,
  critic: 'review:critic',
  judge: 'review:judge',
  gate: stage => `gate:${stage}`,
})

const REWORKABLE = new Set(['working', 'awaiting_review', 'awaiting_judge', 'awaiting_gate', 'blocked', 'done'])

export function stagesFor(taskType) {
  const def = TASK_TYPES[taskType]
  if (!def) throw new Error(`Unknown task type: ${taskType}`)
  const stages = []
  for (const phase of def.phases) {
    stages.push({ id: phase, kind: 'work', label: PHASE_LABELS[phase] || phase })
    for (const gate of def.extraGates || []) {
      if (gate.after === phase) stages.push({ id: gate.id, kind: 'gate', label: gate.label || gate.id })
    }
  }
  return stages
}

export class BlueprintFlow {
  constructor({ taskType, riskTier = 'L0', maxReworks = 3, taskId = '', title = '' } = {}) {
    if (!TASK_TYPES[taskType]) throw new Error(`Unknown task type: ${taskType}`)
    if (!RISK_TIERS.includes(riskTier)) throw new Error(`Unknown risk tier: ${riskTier}`)
    if (!Number.isInteger(maxReworks) || maxReworks < 0) throw new Error('maxReworks must be a non-negative integer')
    this.taskId = taskId
    this.title = title
    this.taskType = taskType
    this.riskTier = riskTier
    this.maxReworks = maxReworks
    this.stages = stagesFor(taskType)
    this.status = 'idle'
    this.current = null
    this.stageKind = null
    this.workerRole = null
    this.reviewerFor = null
    this.judgeFor = null
    this.gateFor = null
    this.repair = false
    this.reviewPassed = false
    this.judgePassed = false
    this.reworkCount = 0
    this.completed = []
    this.attempts = {}
    this.actionSeq = 0
    this.lastAction = null
  }

  snapshot() {
    return {
      taskId: this.taskId,
      title: this.title,
      taskType: this.taskType,
      riskTier: this.riskTier,
      maxReworks: this.maxReworks,
      stages: this.stages,
      status: this.status,
      current: this.current,
      stageKind: this.stageKind,
      workerRole: this.workerRole,
      reviewerFor: this.reviewerFor,
      judgeFor: this.judgeFor,
      gateFor: this.gateFor,
      repair: this.repair,
      reviewPassed: this.reviewPassed,
      judgePassed: this.judgePassed,
      reworkCount: this.reworkCount,
      completed: [...this.completed],
      attempts: { ...this.attempts },
      actionSeq: this.actionSeq,
      lastAction: this.lastAction,
    }
  }

  static fromSnapshot(s) {
    if (!s) throw new Error('snapshot is required')
    const flow = new BlueprintFlow({
      taskType: s.taskType,
      riskTier: s.riskTier,
      maxReworks: s.maxReworks,
      taskId: s.taskId,
      title: s.title,
    })
    for (const key of [
      'status', 'current', 'stageKind', 'workerRole', 'reviewerFor', 'judgeFor', 'gateFor',
      'repair', 'reviewPassed', 'judgePassed', 'reworkCount', 'completed', 'attempts', 'actionSeq', 'lastAction',
    ]) {
      if (s[key] !== undefined) flow[key] = Array.isArray(s[key]) ? [...s[key]] : s[key] && typeof s[key] === 'object' ? { ...s[key] } : s[key]
    }
    return flow
  }

  currentStage() {
    return this.stages.find(s => s.id === this.current) || null
  }

  _emit(action) {
    this.actionSeq += 1
    this.lastAction = { ...action, seq: this.actionSeq }
    return this.lastAction
  }

  _stageAfterCurrent() {
    const i = this.stages.findIndex(s => s.id === this.current)
    for (let j = i + 1; j < this.stages.length; j++) {
      if (!this.completed.includes(this.stages[j].id)) return this.stages[j]
    }
    return null
  }

  _needsReview(stage) {
    return this.riskTier !== 'L0' && stage.kind === 'work' && stage.id !== 'summary'
  }

  _needsJudge(stage) {
    return this.riskTier === 'L2' && this._needsReview(stage)
  }

  _needsHuman(stage) {
    // L0 is intentionally conservative: every gate is a human gate.
    // L1/L2 batch ordinary phase approvals, but final acceptance and explicit
    // extra gates (such as data-review) are never auto-approved.
    return this.riskTier === 'L0' || stage.kind === 'gate' || stage.id === 'summary'
  }

  _gateKind(stage) {
    if (stage.kind === 'gate') return 'data_gate'
    if (stage.id === 'summary') return 'final_accept'
    return 'phase_confirm'
  }

  _beginStage(stage) {
    this.current = stage.id
    this.stageKind = stage.kind
    this.reviewerFor = null
    this.judgeFor = null
    this.gateFor = null
    this.repair = false
    this.reviewPassed = false
    this.judgePassed = false
    this.attempts[stage.id] = (this.attempts[stage.id] || 0) + 1

    if (stage.kind === 'gate') {
      this.status = 'awaiting_gate'
      this.workerRole = null
      this.gateFor = stage.id
      return this._emit({
        type: 'await_human',
        stage: stage.id,
        stageLabel: stage.label,
        node: NODE_ROLES.gate(stage.id),
        gate: this._gateKind(stage),
        requiresHuman: true,
      })
    }

    this.status = 'working'
    this.workerRole = NODE_ROLES.phase(stage.id)
    return this._emit({
      type: 'run_phase',
      stage: stage.id,
      stageLabel: stage.label,
      node: this.workerRole,
      attempt: this.attempts[stage.id],
    })
  }

  /** Enter the first unfinished stage. Calling twice is harmless. */
  begin() {
    if (this.status !== 'idle') return this.lastAction
    return this._beginStage(this.stages[0])
  }

  _afterReviewPass() {
    const stage = this.currentStage()
    if (this._needsJudge(stage)) {
      this.status = 'awaiting_judge'
      this.workerRole = null
      this.judgeFor = stage.id
      return this._emit({
        type: 'run_judge',
        stage: stage.id,
        stageLabel: stage.label,
        node: NODE_ROLES.judge,
        criticFor: stage.id,
      })
    }
    return this._gateAfterAI()
  }

  _afterReview() {
    const stage = this.currentStage()
    if (this._needsReview(stage)) {
      this.status = 'awaiting_review'
      this.workerRole = null
      this.reviewerFor = stage.id
      return this._emit({
        type: 'run_review',
        stage: stage.id,
        stageLabel: stage.label,
        node: NODE_ROLES.critic,
        criticFor: stage.id,
      })
    }
    return this._gateAfterAI()
  }

  _gateAfterAI() {
    const stage = this.currentStage()
    if (!stage) throw new Error('No current stage')
    if (this._needsHuman(stage)) {
      this.status = 'awaiting_gate'
      this.workerRole = null
      this.gateFor = stage.id
      return this._emit({
        type: 'await_human',
        stage: stage.id,
        stageLabel: stage.label,
        node: NODE_ROLES.gate(stage.id),
        gate: this._gateKind(stage),
        requiresHuman: true,
      })
    }
    return this._completeCurrent()
  }

  _completeCurrent() {
    if (this.current && !this.completed.includes(this.current)) this.completed.push(this.current)
    const next = this._stageAfterCurrent()
    if (next) return this._beginStage(next)
    this.status = 'done'
    this.workerRole = null
    this.reviewerFor = null
    this.judgeFor = null
    this.gateFor = null
    this.current = null
    this.stageKind = null
    return this._emit({
      type: 'complete',
      taskId: this.taskId,
      completed: [...this.completed],
    })
  }

  _blocked(reason) {
    this.status = 'blocked'
    this.workerRole = null
    return this._emit({ type: 'blocked', stage: this.current, reason })
  }

  /**
   * The worker ended its turn but its stage's deterministic artifact checks did
   * not pass. Retry the same phase worker; this is deliberately different from
   * a failed test (which dispatches develop as a repair worker).
   */
  artifactRejected({ reason = '' } = {}) {
    if (this.status !== 'working') throw new Error(`artifactRejected only valid while working, current=${this.status}`)
    if (this.reworkCount >= this.maxReworks) return this._blocked('rework_budget_exhausted')
    this.reworkCount += 1
    this.reviewPassed = false
    this.judgePassed = false
    this.repair = false
    this.workerRole = NODE_ROLES.phase(this.current)
    return this._emit({
      type: 'rework',
      stage: this.current,
      stageLabel: PHASE_LABELS[this.current],
      node: this.workerRole,
      fromArtifactGate: true,
      attempt: this.reworkCount,
      maxAttempts: this.maxReworks,
      reason: reason || 'artifact_checks_failed',
    })
  }

  /** A worker (or a repair worker while the authoritative stage is test) ended a turn. */
  workerFinished({ outcome = 'passed', reason = '' } = {}) {
    if (this.status !== 'working') throw new Error(`workerFinished only valid while working, current=${this.status}`)
    if (!['passed', 'failed', 'blocked'].includes(outcome)) throw new Error(`Unknown outcome: ${outcome}`)
    if (outcome === 'blocked') return this._blocked(reason || `worker_blocked:${this.workerRole}`)

    if (this.repair) {
      if (outcome === 'passed') {
        this.repair = false
        this.workerRole = NODE_ROLES.phase(this.current)
        return this._emit({
          type: 'retest',
          stage: this.current,
          stageLabel: PHASE_LABELS[this.current],
          node: this.workerRole,
          reason: 'repair_reported_done_retest',
        })
      }
      if (this.reworkCount < this.maxReworks) {
        this.reworkCount += 1
        this.workerRole = NODE_ROLES.phase('develop')
        return this._emit({
          type: 'repair',
          stage: this.current,
          workerStage: 'develop',
          node: this.workerRole,
          statePhaseRemains: this.current,
          attempt: this.reworkCount,
          maxAttempts: this.maxReworks,
          reason: reason || 'repair_failed',
        })
      }
      return this._blocked('rework_budget_exhausted')
    }

    if (outcome === 'passed') return this._afterReview()

    if (this.current === 'test' && this.reworkCount < this.maxReworks) {
      this.reworkCount += 1
      this.repair = true
      this.workerRole = NODE_ROLES.phase('develop')
      return this._emit({
        type: 'repair',
        stage: 'test',
        workerStage: 'develop',
        node: this.workerRole,
        statePhaseRemains: 'test',
        attempt: this.reworkCount,
        maxAttempts: this.maxReworks,
        reason: reason || 'tests_failed',
      })
    }

    if (this.reworkCount < this.maxReworks) {
      this.reworkCount += 1
      return this._emit({
        type: 'rework',
        stage: this.current,
        stageLabel: PHASE_LABELS[this.current],
        node: this.workerRole,
        attempt: this.reworkCount,
        maxAttempts: this.maxReworks,
        reason: reason || 'worker_failed',
      })
    }
    return this._blocked('rework_budget_exhausted')
  }

  /** Independent critic finished. Rejection returns to the same phase worker. */
  reviewerFinished({ outcome = 'passed', findings = '' } = {}) {
    if (this.status !== 'awaiting_review') throw new Error(`reviewerFinished only valid while awaiting_review, current=${this.status}`)
    const stage = this.currentStage()
    if (outcome === 'blocked') return this._blocked(findings || 'critic_blocked')
    if (outcome === 'passed') {
      this.reviewPassed = true
      this.reviewerFor = null
      return this._afterReviewPass()
    }
    if (this.reworkCount >= this.maxReworks) return this._blocked('rework_budget_exhausted')
    this.reworkCount += 1
    this.reviewerFor = null
    this.reviewPassed = false
    this.judgePassed = false
    this.status = 'working'
    this.workerRole = NODE_ROLES.phase(this.current)
    return this._emit({
      type: 'rework',
      stage: stage.id,
      stageLabel: stage.label,
      node: this.workerRole,
      fromReview: true,
      attempt: this.reworkCount,
      maxAttempts: this.maxReworks,
      reason: findings || 'critic_rejected',
    })
  }

  /** L2 independent judge finished. */
  judgeFinished({ outcome = 'passed', findings = '' } = {}) {
    if (this.status !== 'awaiting_judge') throw new Error(`judgeFinished only valid while awaiting_judge, current=${this.status}`)
    const stage = this.currentStage()
    if (outcome === 'blocked') return this._blocked(findings || 'judge_blocked')
    if (outcome === 'passed') {
      this.judgePassed = true
      this.judgeFor = null
      return this._gateAfterAI()
    }
    if (this.reworkCount >= this.maxReworks) return this._blocked('rework_budget_exhausted')
    this.reworkCount += 1
    this.judgeFor = null
    this.reviewPassed = false
    this.judgePassed = false
    this.status = 'working'
    this.workerRole = NODE_ROLES.phase(this.current)
    return this._emit({
      type: 'rework',
      stage: stage.id,
      stageLabel: stage.label,
      node: this.workerRole,
      fromJudge: true,
      attempt: this.reworkCount,
      maxAttempts: this.maxReworks,
      reason: findings || 'judge_rejected',
    })
  }

  /** A human gate decision, delivered only by the gate console. */
  gateDecided({ approved = false, reason = '' } = {}) {
    if (this.status !== 'awaiting_gate') throw new Error(`gateDecided only valid while awaiting_gate, current=${this.status}`)
    const stage = this.currentStage()
    if (approved) {
      this.gateFor = null
      return this._completeCurrent()
    }
    if (this.reworkCount >= this.maxReworks) return this._blocked('rework_budget_exhausted')
    this.gateFor = null
    this.reworkCount += 1

    if (stage.kind === 'gate') {
      // A rejected explicit gate sends the change back to the design work
      // stage it followed. This is a Blueprint-native policy, not a fake state
      // rewind within NOMAD.
      const i = this.stages.findIndex(s => s.id === stage.id)
      let prev = null
      for (let j = i - 1; j >= 0; j--) {
        if (this.stages[j].kind === 'work') { prev = this.stages[j]; break }
      }
      if (!prev) return this._blocked('gate_has_no_previous_work_stage')
      this.completed = this.completed.filter(id => id !== prev.id && id !== stage.id)
      this.status = 'working'
      this.workerRole = NODE_ROLES.phase(prev.id)
      this.current = prev.id
      this.stageKind = 'work'
      this.reviewPassed = false
      this.judgePassed = false
      this.repair = false
      this.attempts[prev.id] = (this.attempts[prev.id] || 0) + 1
      return this._emit({
        type: 'rework',
        stage: prev.id,
        stageLabel: prev.label,
        node: this.workerRole,
        fromGate: stage.id,
        attempt: this.reworkCount,
        maxAttempts: this.maxReworks,
        reason: reason || 'human_rejected_gate',
      })
    }

    if (this.completed.includes(stage.id)) this.completed = this.completed.filter(id => id !== stage.id)
    this.status = 'working'
    this.stageKind = 'work'
    this.workerRole = NODE_ROLES.phase(stage.id)
    this.reviewPassed = false
    this.judgePassed = false
    this.repair = false
    this.attempts[stage.id] = (this.attempts[stage.id] || 0) + 1
    return this._emit({
      type: 'rework',
      stage: stage.id,
      stageLabel: stage.label,
      node: this.workerRole,
      fromGate: true,
      attempt: this.reworkCount,
      maxAttempts: this.maxReworks,
      reason: reason || 'human_rejected',
    })
  }
}
