/**
 * Native Blueprint Flow control plane for the OpenChamber blueprint service.
 *
 * A faithful rewrite of the DSH Blueprint Flow V2 adapter
 * (`blueprint-adapter-r8.mjs`) with every host operation replaced by a native
 * service callback (`api`) instead of DSH kernel / 会话器 bridges:
 *
 *   - intake commands (`提交任务 …`, `新任务 …`, `/flow …`) are consumed in the
 *     `POST /nodes/:id/say` path and never reach the model;
 *   - gate replies (`通过` / `退回 <原因>`) are consumed in say / receipt-reply
 *     and never reach the model (no turn-start hook exists in OpenCode);
 *   - worker / reviewer turn-end is driven by the service turn-end listener;
 *   - one active run at a time; the state document is `.blueprint-flow/runtime.json`;
 *   - artifacts live in `flow-runs/active/<runId>/` and move to
 *     `flow-runs/archive/<runId>/` when the run is done or blocked;
 *   - `gate-log.jsonl` gets every hard-check / review / decision / dispatch entry.
 *
 * Not covered here (known boundaries, see README): on-tool write boundaries,
 * privilege escalation, and injecting control-plane notices into OpenCode
 * conversations (the panel shows the latest `lastControlMessage` instead).
 */
import {
  existsSync, mkdirSync, readFileSync, writeFileSync, renameSync, unlinkSync, appendFileSync,
} from 'node:fs'
import { spawnSync } from 'node:child_process'
import { dirname, join, resolve, relative } from 'node:path'
import { tmpdir } from 'node:os'
import { BlueprintFlow, TASK_TYPES, RISK_TIERS, PHASE_LABELS } from './flow-engine.mjs'
import { runStageChecks, contractForStage } from './flow-checks.mjs'
import {
  parseGateReply, formatGatePrompt, formatUnknownReply, formatStalePrompt,
} from './gate-protocol.mjs'
import { parseIntakeCommand } from './intake.mjs'

export const FLOW_DIR = '.blueprint-flow'
const RUNTIME_REL = `${FLOW_DIR}/runtime.json`
const CONFIG_REL = `${FLOW_DIR}/config.json`
const now = () => new Date().toISOString()
const posix = p => String(p).replaceAll('\\', '/')
const readJson = (p, fallback) => {
  try { return JSON.parse(readFileSync(p, 'utf8')) } catch { return fallback }
}
const saveJson = (p, value) => {
  mkdirSync(dirname(p), { recursive: true })
  writeFileSync(p, JSON.stringify(value, null, 2) + '\n')
}
const taskDirOf = (root, active) => resolve(root, active.taskDirRel)
const safeSegment = value => String(value || 'run').replace(/[^A-Za-z0-9._\-\u4e00-\u9fff]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'run'

export function createTaskId() {
  const d = new Date()
  const pad = n => String(n).padStart(2, '0')
  return `FLOW-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
}

export function loadConfig(root) {
  const p = join(root, CONFIG_REL)
  if (!existsSync(p)) return null
  return readJson(p, null)
}

/** A project runs the native control plane when `.blueprint-flow/config.json` has nodeRoles and is not disabled. */
export function isFlowEnabled(config) {
  return !!(config && typeof config === 'object' && config.enabled !== false && config.nodeRoles && typeof config.nodeRoles === 'object')
}

export function loadRuntime(root) {
  return readJson(join(root, RUNTIME_REL), {
    version: 1, active: null, triage: null, lastError: null,
  })
}

export function saveRuntime(root, runtime) {
  runtime.updatedAt = now()
  saveJson(join(root, RUNTIME_REL), runtime)
}

export function roleForNode(config, nodeNumber) {
  const id = String(nodeNumber)
  return Object.entries(config.nodeRoles || {}).find(([, node]) => String(node) === id)?.[0] || null
}

function nodeForRole(config, role) {
  const node = config.nodeRoles?.[role]
  if (!node) throw new Error(`No Blueprint node mapped for role ${role}`)
  return String(node)
}

export function appendGateLog(root, entry) {
  try {
    mkdirSync(join(root, FLOW_DIR), { recursive: true })
    appendFileSync(join(root, FLOW_DIR, 'gate-log.jsonl'), JSON.stringify({ ts: now(), ...entry }) + '\n')
  } catch { /* best effort audit log */ }
}

function appendHookError(root, where, error) {
  try {
    mkdirSync(join(root, FLOW_DIR), { recursive: true })
    appendFileSync(join(root, FLOW_DIR, 'hook-errors.log'), JSON.stringify({
      ts: now(), where, message: String(error?.stack || error?.message || error),
    }) + '\n')
  } catch { /* ignore */ }
}

function usageText() {
  return [
    '提交任务 <任务号> <类型> <风险> <标题>',
    '或：提交任务 <类型> <风险> <标题>（任务号自动生成）',
    `类型：${Object.entries(TASK_TYPES).map(([id, d]) => `${id}=${d.label}`).join('；')}`,
    '风险：L0（每关人工确认） / L1（评审后自动推进、最终人工确认） / L2（L1 + 独立裁决）',
  ].join('\n')
}

function requestMarkdown({ taskId, title, taskType, riskTier, raw }) {
  return [
    `# ${title || taskId || '未命名任务'}`,
    '',
    `- 任务号：${taskId || '(自动生成)'}`,
    `- 类型：${taskType} (${TASK_TYPES[taskType]?.label || taskType})`,
    `- 风险：${riskTier}`,
    '',
    '## 原始请求',
    '',
    raw || title || '',
    '',
  ].join('\n')
}

function reviewPath(taskDir, stage, role) {
  return join(taskDir, 'reviews', `${stage}-${role}.md`)
}

function parseReviewVerdict(text) {
  const raw = String(text || '')
  const m = raw.match(/^\s*结论\s*[:：]\s*(通过|退回|rejected|passed)\s*$/m)
  if (!m) return null
  const passed = m[1] === '通过' || m[1] === 'passed'
  return {
    outcome: passed ? 'passed' : 'failed',
    findings: raw.replace(/^.*结论\s*[:：].*$/m, '').trim(),
  }
}

/**
 * Trusted controller-side verification command (ported from the DSH adapter).
 * When `config.testCommand` is set the controller runs it inside the task
 * directory and records the real exit code / output; workers cannot hide a
 * non-zero exit by writing "passed" into test-result.json.
 */
export function runControllerTest({ root, config, active, nowFn = now }) {
  const spec = config.testCommand
  if (!spec || !spec.command) return null
  const taskDir = taskDirOf(root, active)
  if (!existsSync(taskDir)) return null
  const args = Array.isArray(spec.args) ? spec.args.map(String) : []
  const timeout = Number.isFinite(spec.timeoutMs) ? spec.timeoutMs : 120_000
  const startedAt = nowFn()
  const childEnv = { ...process.env }
  // Strip test-runner env so a nested `node --test` has normal exit/output semantics.
  delete childEnv.NODE_TEST_CONTEXT
  delete childEnv.NODE_TEST_REPORTER
  const result = spawnSync(String(spec.command), args, {
    cwd: taskDir,
    encoding: 'utf8',
    timeout,
    windowsHide: true,
    maxBuffer: 8 * 1024 * 1024,
    env: childEnv,
  })
  const stdout = String(result.stdout ?? '')
  const stderr = String(result.stderr ?? '')
  const timedOut = result.error?.code === 'ETIMEDOUT'
  const spawnError = result.error && !timedOut ? String(result.error.message || result.error) : null
  const all = `${stdout}\n${stderr}`
  const totalMatch = all.match(/^# tests\s+(\d+)/m)
  const passMatch = all.match(/^# pass\s+(\d+)/m)
  const failMatch = all.match(/^# fail\s+(\d+)/m)
  const tests = totalMatch ? {
    total: Number(totalMatch[1]), pass: Number(passMatch?.[1] ?? 0), fail: Number(failMatch?.[1] ?? 0),
  } : null
  let outcome = result.status === 0 ? 'passed' : 'failed'
  if (spawnError) outcome = 'error'
  else if (timedOut) outcome = 'failed'
  else if (tests && tests.total === 0) outcome = 'no_tests'
  const payload = {
    command: String(spec.command), args, cwd: taskDir,
    outcome, exitCode: result.status, signal: result.signal || null,
    timedOut, error: timedOut ? `timeout after ${timeout} ms` : spawnError,
    startedAt, finishedAt: nowFn(), tests,
    stdoutFile: 'controller-test.stdout.txt', stderrFile: 'controller-test.stderr.txt',
  }
  writeFileSync(join(taskDir, 'controller-test.stdout.txt'), stdout, 'utf8')
  writeFileSync(join(taskDir, 'controller-test.stderr.txt'), stderr, 'utf8')
  writeFileSync(join(taskDir, 'controller-test-result.json'), JSON.stringify(payload, null, 2) + '\n', 'utf8')
  appendGateLog(root, {
    taskId: active.taskId, runId: active.runId, event: 'controller-test', node: 'controller',
    command: payload.command, args, exitCode: payload.exitCode, outcome: payload.outcome,
    tests, error: payload.error || '',
  })
  return payload
}

function workerMessage(active, root, action) {
  const dir = posix(taskDirOf(root, active))
  const contract = contractForStage(active.taskType, action.stage).map(c => c.file).join('、')
  const label = PHASE_LABELS[action.stage] || action.stage
  const lines = [
    '【流程派工】',
    `任务：${active.taskId} · ${active.title || '(无标题)'}`,
    `类型：${active.taskType} · 风险：${active.riskTier}`,
    `阶段：${label} (${action.stage}) · 第 ${action.attempt || 1} 轮`,
    `任务目录：${dir}`,
    `本阶段产物：${contract}`,
  ]
  if (action.type === 'repair') {
    lines.push('当前处于测试阶段失败后的修复派工：请按 reviews/test-critic.md（若有）与 test-record.md 修复，并更新 checklist.md / commit.md。修复完成后结束本轮，控制面会重新派测试节点。权威阶段仍是 test。')
  } else if (action.type === 'retest') {
    lines.push('开发节点已报告修复完成。请重新执行测试，更新 test-record.md 与 test-result.json（outcome: passed|failed），然后结束本轮。')
  } else if (action.type === 'rework') {
    lines.push(`这是返工派工，原因：${action.reason || '核验未通过'}`)
    if (action.fromReview) lines.push('请读取 reviews 目录里的评审记录并逐条回应。')
    if (action.fromGate) lines.push('请读取返回原因并修订本阶段产物，再结束本轮。')
  }
  if (action.stage === 'design' && active.taskType === 'bug') {
    lines.push('这是缺陷路线，不设独立需求节点。请在 design.md 中保留：复现步骤、期望/实际、验收标准、根因、影响面、方案与回滚。')
  }
  if (action.stage === 'summary') {
    lines.push('summary.md 必须包含交付概览、变更清单、验证结果和遗留风险。通过最终人工确认后控制面会归档。')
  }
  if (action.stage === 'test') {
    lines.push('必须写 test-result.json：{"outcome":"passed","reason":"..."} 或 {"outcome":"failed","reason":"..."}；测试记录写入 test-record.md。不要把失败写成通过。')
    const ctl = readJson(join(taskDirOf(root, active), 'controller-test-result.json'), null)
    if (ctl) {
      lines.push(`控制面已执行项目配置的验证命令：${ctl.command} ${(ctl.args || []).join(' ')}`)
      lines.push(`退出码 ${ctl.exitCode}；结果 ${ctl.outcome}；测试统计：${ctl.tests ? `${ctl.tests.pass}/${ctl.tests.total} passed` : '(无 test runner 统计)'}。`)
      lines.push('原始输出在 controller-test.stdout.txt / controller-test.stderr.txt；请读取它们并据此填写 test-record.md。不要自行运行测试或申请提权。')
    } else {
      lines.push('本任务未配置或未生成控制面测试结果；基于现有证据判断，无法执行时请明确 blocked/failed，不要申请提权。')
    }
  }
  if (action.stage === 'develop') {
    lines.push('产物 checklist.md 是开发清单/修改说明，commit.md 是拟提交说明；不要自行提交 Git。')
  }
  lines.push('完成前只写任务目录内属于本阶段的文件；禁止写 .blueprint-flow/、reviews/、系统文档/，也不要启动其他节点。完成产物后简短说明并结束本轮，门禁由控制面处理。')
  return lines.join('\n')
}

function reviewMessage(active, root, action) {
  const dir = posix(taskDirOf(root, active))
  const label = PHASE_LABELS[action.stage] || action.stage
  const role = action.type === 'run_review' ? 'critic' : 'judge'
  const lines = [
    `【独立评审 · ${role}】`,
    `任务：${active.taskId} · ${active.title || '(无标题)'} · 类型 ${active.taskType} · 风险 ${active.riskTier}`,
    `评审阶段：${label} (${action.stage})`,
    `任务目录：${dir}`,
    '请读取任务目录内的本阶段产物、上游必要产物和 reviews/ 下已有评审记录。你是独立评审者，不修改产物内容。',
    `把结论写入：${posix(reviewPath(taskDirOf(root, active), action.stage, role))}`,
    '文件必须以单独一行开头：结论: 通过 或 结论: 退回；后面写 Evidence / Findings / 可执行的修改建议。不要只把结论写在对话里。',
  ]
  if (role === 'judge') {
    lines.push('你是 L2 独立裁决者：检查生产者是否回应了 Critic 的阻断项，并判断风险是否真的关闭。不能只复述别人的结论。')
  }
  lines.push('评审通过/退回由 turn-end 读该文件后决定，评审节点不得修改流程状态、不要启动其他节点。')
  return { lines: lines.join('\n'), nodeRole: action.type === 'run_review' ? 'review:critic' : 'review:judge', file: reviewPath(taskDirOf(root, active), action.stage, role) }
}

function triageMessage(root, pending) {
  const rootAbs = posix(resolve(root))
  return [
    '【入口分诊】',
    '用户给了一个自然语言任务但没有显式指定类型/风险。请只做分诊，不要写业务产物。',
    `项目根：${rootAbs}`,
    `原始请求：${pending.raw}`,
    `写入文件：${rootAbs}/${FLOW_DIR}/triage.json`,
    'JSON 字段：taskId（可留空）、title、taskType、riskTier、reason。',
    `taskType 只能是：${Object.keys(TASK_TYPES).join(' / ')}。riskTier 只能是：${RISK_TIERS.join(' / ')}。`,
    '风险判断：改动范围、验收标准数量与不可逆性。拿不准类型时不要选快速路线；缺陷仍按 Blueprint 自定义策略跳过独立需求节点。',
    '写完 triage.json 后结束本轮；turn-end 会决定是否启动运行。不要启动其他节点，不要修改其他文件。',
  ].join('\n')
}

function normalizeTriage(value, pending) {
  if (!value || typeof value !== 'object') throw new Error('triage.json 不是对象')
  const taskType = String(value.taskType || '').trim()
  const riskTier = String(value.riskTier || '').trim().toUpperCase()
  if (!TASK_TYPES[taskType]) throw new Error(`triage taskType 无效: ${taskType}`)
  if (!RISK_TIERS.includes(riskTier)) throw new Error(`triage riskTier 无效: ${riskTier}`)
  return {
    taskId: String(value.taskId || '').trim(),
    title: String(value.title || pending.title || '').trim(),
    taskType,
    riskTier,
    raw: pending.raw,
    source: 'triage',
    reason: String(value.reason || ''),
  }
}

function clearStageVerdicts(active, stageId) {
  if (active.verdicts && stageId) delete active.verdicts[stageId]
}

/** Control-plane notice for the panel (GET /flow-state `lastMessage`); never injected into a model turn. */
function setControlMessage(runtime, text, extra = {}) {
  runtime.lastControlMessage = { at: now(), text: String(text ?? ''), ...extra }
}

function stageLabelOf(id) {
  return PHASE_LABELS[id] || id
}

/**
 * Builds the native controller around `api`:
 *   api.叫醒(root, nodeNumber, message)        → start / prompt the node (service: pushToNode)
 *   api.放核验收件(root, nodeNumber, content)  → replace the node's pending receipt with one 「定」 receipt
 *   api.清会话(root, nodeNumber)               → clear the node's session pointer + close its pending receipts
 *   api.节点存在(root, nodeNumber)             → boolean (optional, default true)
 */
export function createFlowController(api) {
  const chains = new Map()
  const withLock = (root, fn) => {
    const key = `${resolve(root)}|flow`
    const previous = chains.get(key) || Promise.resolve()
    const run = previous.then(fn, fn)
    const tail = run.catch(() => {})
    chains.set(key, tail)
    return run.finally(() => { if (chains.get(key) === tail) chains.delete(key) })
  }

  async function recordHookError(root, event, error) {
    const message = String(error?.stack || error?.message || error)
    try {
      const runtime = loadRuntime(root)
      runtime.lastError = { at: now(), where: event, message }
      setControlMessage(runtime, `【流程控制面异常】${event}：${String(error?.message || error)}`)
      saveRuntime(root, runtime)
    } catch { /* ignore */ }
    appendHookError(root, event, error)
  }

  async function archiveActive({ root, config, active }) {
    const from = taskDirOf(root, active)
    const archiveRoot = resolve(root, config.archiveDir || 'flow-runs/archive')
    mkdirSync(archiveRoot, { recursive: true })
    const to = join(archiveRoot, active.runId)
    try {
      if (existsSync(from)) {
        try { if (existsSync(to)) renameSync(to, `${to}-${Date.now().toString(36)}`) } catch { /* keep to unique by runId */ }
        renameSync(from, to)
      }
      active.taskDirRel = posix(relative(root, to))
      active.archived = true
      active.archivedAt = now()
    } catch (error) {
      active.archived = false
      active.archiveError = String(error?.message || error)
    }
  }

  async function resetOtherNodeSessions(root, config, currentNodeNumber) {
    const intake = config.nodeRoles?.intake
    try {
      for (const [role, nodeId] of Object.entries(config.nodeRoles || {})) {
        if (role === 'intake' || String(nodeId) === String(intake) || String(nodeId) === String(currentNodeNumber)) continue
        if (api.节点存在 && !(await api.节点存在(root, String(nodeId)))) continue
        await api.清会话(root, String(nodeId))
      }
    } catch (error) {
      appendHookError(root, 'reset-sessions', error)
    }
  }

  async function dispatchAction({ root, config, runtime, active, action }) {
    if (!action) return undefined
    if (!runtime.active || runtime.active.runId !== active.runId) return undefined
    if (action.type === 'complete') {
      await archiveActive({ root, config, active })
      appendGateLog(root, {
        taskId: active.taskId, runId: active.runId, event: 'complete',
        completed: action.completed || [], archived: active.archived === true,
      })
      setControlMessage(runtime, `【流程完成】${active.taskId} 已完成全部阶段并归档（${active.taskDirRel}）。`, {
        taskId: active.taskId, event: 'complete',
      })
      runtime.active = active
      saveRuntime(root, runtime)
      return undefined
    }
    if (action.type === 'blocked') {
      appendGateLog(root, { taskId: active.taskId, runId: active.runId, event: 'blocked', stage: action.stage, reason: action.reason })
      // A blocked run has no live dispatcher: archive its artifacts right away.
      await archiveActive({ root, config, active })
      setControlMessage(runtime, `【流程阻塞】${active.taskId} 在 ${stageLabelOf(action.stage)}：${action.reason || '未知原因'}。任务目录已归档，可检查后重新提交。`, {
        taskId: active.taskId, event: 'blocked',
      })
      runtime.active = active
      saveRuntime(root, runtime)
      return undefined
    }
    if (action.type === 'await_human') {
      await openGate({ root, config, runtime, active, action, prefix: null })
      return undefined
    }

    let node = null
    let message = ''
    try {
      if (action.node === 'phase:test' && config.testCommand) {
        try { runControllerTest({ root, config, active }) } catch (error) { appendHookError(root, 'controller-test', error) }
      }
      node = nodeForRole(config, action.node)
      message = action.type === 'run_review' || action.type === 'run_judge'
        ? reviewMessage(active, root, action).lines
        : workerMessage(active, root, action)
    } catch (error) {
      appendHookError(root, `dispatch:${action.type || action.node}`, error)
      runtime.lastError = { at: now(), where: `dispatch:${action.node}`, message: String(error?.stack || error) }
      saveRuntime(root, runtime)
      return undefined
    }
    if (!node) return undefined
    if (action.type === 'rework' || action.type === 'repair') clearStageVerdicts(active, action.stage)
    appendGateLog(root, {
      taskId: active.taskId, runId: active.runId, event: 'dispatch', action: action.type,
      stage: action.stage ?? null, role: action.node, node,
      attempt: action.attempt ?? null, reason: action.reason || '',
      ...(action.fromReview ? { fromReview: true } : {}),
      ...(action.fromGate ? { fromGate: action.fromGate } : {}),
      ...(action.fromJudge ? { fromJudge: true } : {}),
    })
    setControlMessage(runtime, dispatchNotice(active, action, node), { taskId: active.taskId, event: 'dispatch', action: action.type })
    try {
      await api.叫醒(root, node, message)
    } catch (error) {
      runtime.lastError = { at: now(), where: `wake:${action.node}`, message: String(error?.stack || error) }
      appendHookError(root, `wake:${action.type}`, error)
      saveRuntime(root, runtime)
    }
    return undefined
  }

  function dispatchNotice(active, action, node) {
    const stage = stageLabelOf(action.stage)
    if (action.type === 'run_review' || action.type === 'run_judge') {
      return `【流程推进】${active.taskId} · ${stage}：已派${action.type === 'run_review' ? ' Critic 评审' : '独立 Judge 裁决'}（${action.node} → ${node}）。`
    }
    if (action.type === 'rework' || action.type === 'repair' || action.type === 'retest') {
      const reason = action.reason ? `（原因：${action.reason}）` : ''
      const target = action.workerStage ? stageLabelOf(action.workerStage) : stage
      return `【流程返工】${active.taskId} · ${stage} → 重新派工 ${target}（${node}）第 ${action.attempt || 1}/${action.maxAttempts || '?'} 轮${reason}。`
    }
    return `【流程派工】${active.taskId} · ${stage}：已启动 ${node}（第 ${action.attempt || 1} 轮）。`
  }

  async function openGate({ root, config, runtime, active, action, prefix = null }) {
    if (!runtime.active || runtime.active.runId !== active.runId) return null
    const flow = BlueprintFlow.fromSnapshot(active.flow)
    if (flow.status !== 'awaiting_gate') return null
    const stage = flow.currentStage()
    const taskDir = taskDirOf(root, active)
    const checks = runStageChecks({ taskDir, taskType: active.taskType, stageId: stage.id })
    if (stage.kind === 'gate' && !checks.ok) {
      // The extra gate has no worker of its own. Send the change back to the
      // design work stage with a deterministic reason, no phantom human gate.
      const reason = `额外门的产物检查未通过：${checks.checks.filter(c => !c.ok).map(c => c.name).join('、') || '未知'}`
      const nextAction = flow.gateDecided({ approved: false, reason })
      active.flow = flow.snapshot()
      runtime.active = active
      active.gate = null
      clearStageVerdicts(active, nextAction.stage)
      appendGateLog(root, { taskId: active.taskId, runId: active.runId, event: 'gate-auto-reject', stage: stage.id, reason })
      saveRuntime(root, runtime)
      await dispatchAction({ root, config, runtime, active, action: nextAction })
      return null
    }
    const gateNode = nodeForRole(config, action.node)
    const verdicts = Array.isArray(active.verdicts?.[stage.id]) ? [...active.verdicts[stage.id]] : []
    if (stage.id === 'test') {
      const ctl = readJson(join(taskDir, 'controller-test-result.json'), null)
      if (ctl) {
        verdicts.push({
          role: '控制面验证命令',
          outcome: ctl.outcome === 'passed' ? 'passed' : 'failed',
          findings: `${ctl.command} ${(ctl.args || []).join(' ')} → exit ${ctl.exitCode}, outcome=${ctl.outcome}` +
            (ctl.tests ? `, tests pass=${ctl.tests.pass}/${ctl.tests.total}` : '') +
            (ctl.error ? `, error=${ctl.error}` : ''),
        })
      }
    }
    const gatePrompt = formatGatePrompt({ flow, checks, verdicts })
    active.gate = {
      nodeId: gateNode,
      stage: stage.id,
      gate: flow._gateKind(stage),
      artifactHash: checks.artifactHash,
      createdAt: now(),
      // Native control plane: no presentation model turn; the gate receipt is posted directly.
      presenting: false,
      renderedAt: now(),
    }
    runtime.active = active
    saveRuntime(root, runtime)
    const receiptText = gateReceiptText(gatePrompt, prefix)
    let itemId = null
    try {
      itemId = await api.放核验收件(root, gateNode, receiptText)
    } catch (error) {
      runtime.lastError = { at: now(), where: 'gate-inbox', message: String(error?.stack || error) }
      appendHookError(root, 'gate-inbox', error)
      saveRuntime(root, runtime)
    }
    appendGateLog(root, {
      taskId: active.taskId, runId: active.runId, event: 'gate-open', stage: stage.id,
      node: gateNode, gate: active.gate.gate, artifactHash: checks.artifactHash, itemId,
      ...(prefix ? { reprompt: true } : {}),
    })
    setControlMessage(
      runtime,
      `【流程核验】${active.taskId} · ${stageLabelOf(stage.id)}（${stage.id}）：等待在核验台 ${gateNode} 回复「通过」或「退回 <原因>」。`,
      { taskId: active.taskId, event: 'gate-open', stage: stage.id, node: gateNode },
    )
    saveRuntime(root, runtime)
    return active.gate
  }

  function gateReceiptText(gatePrompt, prefix) {
    return [
      '【流程核验 · 请展示给用户】',
      '你正在作为核验台主持人。请把下面的核验内容清晰、完整地展示给用户：程序硬检、产物版本指纹、评审记录（若有）和“通过 / 退回 <原因>”的回复选项。',
      '直接在本节点下方对话输入框回复“通过”或“退回 <原因>”，或在收件箱里回复这条待确认收件；回复由控制面直接处理，不会交给模型判断。',
      '',
      prefix ? `${prefix}\n\n${gatePrompt}` : gatePrompt,
    ].join('\n')
  }

  async function handleTriageTurnEnd({ root, config, runtime, nodeNumber }) {
    const pending = runtime.triage
    if (!pending) return undefined
    const file = join(root, FLOW_DIR, 'triage.json')
    if (!existsSync(file)) {
      runtime.triage = null
      setControlMessage(runtime, '【分诊失败】分诊节点没有写出 .blueprint-flow/triage.json，任务未启动，请重新提交自然语言任务或直接指定类型与风险。', { event: 'triage-failed' })
      appendGateLog(root, { event: 'triage-failed', reason: 'triage.json missing' })
      saveRuntime(root, runtime)
      return undefined
    }
    let triage
    try { triage = normalizeTriage(readJson(file, null), pending) } catch (error) {
      runtime.triage = null
      setControlMessage(runtime, `【分诊失败】${error?.message || error}\n请重新提交自然语言任务或直接指定类型与风险。`, { event: 'triage-failed' })
      appendGateLog(root, { event: 'triage-failed', reason: String(error?.message || error) })
      saveRuntime(root, runtime)
      return undefined
    }
    try { unlinkSync(file) } catch { /* ignore */ }
    try {
      await initializeRun({ root, config, runtime, request: { ...triage, currentNodeId: nodeNumber } })
    } catch (error) {
      runtime.lastError = { at: now(), where: 'triage-start', message: String(error?.stack || error) }
      setControlMessage(runtime, `【流程启动失败】${error?.message || error}`, { event: 'triage-start-failed' })
      saveRuntime(root, runtime)
    }
    return undefined
  }

  async function handleWorkerTurnEnd({ root, config, runtime, active, flow, nodeNumber, role }) {
    const taskDir = taskDirOf(root, active)
    const stage = flow.currentStage()
    let action
    if (flow.repair && role === 'phase:develop') {
      action = flow.workerFinished({ outcome: 'passed' })
    } else if (flow.repair && role !== 'phase:develop') {
      return undefined
    } else if (flow.current === 'test' && role === 'phase:test') {
      let result = null
      try { result = readJson(join(taskDir, 'test-result.json'), null) } catch { result = null }
      const controller = readJson(join(taskDir, 'controller-test-result.json'), null)
      const rawOutcome = result?.outcome
      if (!['passed', 'failed', 'blocked'].includes(rawOutcome)) {
        action = flow.artifactRejected({ reason: 'test-result.json 缺少有效的 outcome（passed/failed/blocked）' })
      } else if ((rawOutcome === 'failed' || rawOutcome === 'blocked') || (controller && controller.outcome !== 'passed' && rawOutcome === 'passed')) {
        const outcome = rawOutcome === 'passed' ? 'failed' : rawOutcome
        const reason = rawOutcome === 'passed'
          ? `控制面验证命令未通过: outcome=${controller.outcome}, exitCode=${controller.exitCode}${controller.error ? `, error=${controller.error}` : ''}`
          : String(result?.reason || '')
        if (rawOutcome === 'passed') {
          writeFileSync(join(taskDir, 'controller-test-override.json'), JSON.stringify({
            at: now(), controller, workerResult: result, effectiveOutcome: outcome,
          }, null, 2) + '\n', 'utf8')
          appendGateLog(root, {
            taskId: active.taskId, runId: active.runId, event: 'test-override', node: nodeNumber,
            workerOutcome: rawOutcome, controllerOutcome: controller.outcome, exitCode: controller.exitCode, effectiveOutcome: outcome,
          })
        }
        action = flow.workerFinished({ outcome, reason })
      } else {
        const checks = runStageChecks({ taskDir, taskType: active.taskType, stageId: 'test' })
        action = checks.ok
          ? flow.workerFinished({ outcome: 'passed' })
          : flow.artifactRejected({ reason: checks.checks.filter(c => !c.ok).map(c => `${c.name}: ${c.detail}`).join('; ') })
      }
    } else {
      const checks = runStageChecks({ taskDir, taskType: active.taskType, stageId: stage.id })
      action = checks.ok
        ? flow.workerFinished({ outcome: 'passed' })
        : flow.artifactRejected({ reason: checks.checks.filter(c => !c.ok).map(c => `${c.name}: ${c.detail}`).join('; ') })
    }
    active.flow = flow.snapshot()
    appendGateLog(root, {
      taskId: active.taskId, runId: active.runId, event: 'node-end', node: nodeNumber,
      role, stage: stage?.id, action: action?.type, next: action?.node, reason: action?.reason || '',
    })
    if (action?.type === 'rework' || action?.type === 'repair') clearStageVerdicts(active, action.stage)
    saveRuntime(root, runtime)
    await dispatchAction({ root, config, runtime, active, action })
    return undefined
  }

  async function handleReviewerTurnEnd({ root, config, runtime, active, flow, nodeNumber, role }) {
    const stage = flow.currentStage()
    const kind = role === 'review:critic' ? 'critic' : 'judge'
    const file = reviewPath(taskDirOf(root, active), stage.id, kind)
    let verdict = null
    if (existsSync(file)) verdict = parseReviewVerdict(readFileSync(file, 'utf8'))
    const outcome = verdict?.outcome || 'blocked'
    const findings = verdict?.findings || `评审文件缺失或格式无效：${posix(relative(root, file))}`
    if (!active.verdicts) active.verdicts = {}
    const list = Array.isArray(active.verdicts[stage.id]) ? active.verdicts[stage.id] : []
    active.verdicts[stage.id] = kind === 'critic'
      ? [{ role: 'Critic 评审', outcome, findings }, ...list.filter(v => v.role !== 'Critic 评审')]
      : [...list.filter(v => v.role !== 'Judge 裁决'), { role: 'Judge 裁决', outcome, findings }]
    const action = kind === 'critic'
      ? flow.reviewerFinished({ outcome, findings })
      : flow.judgeFinished({ outcome, findings })
    active.flow = flow.snapshot()
    appendGateLog(root, {
      taskId: active.taskId, runId: active.runId, event: 'review', node: nodeNumber, role, stage: stage.id,
      outcome, action: action?.type, next: action?.node,
    })
    if (action?.type === 'rework') clearStageVerdicts(active, action.stage)
    saveRuntime(root, runtime)
    await dispatchAction({ root, config, runtime, active, action })
    return undefined
  }

  async function handleTurnEndLocked(root, config, runtime, nodeNumber) {
    const role = roleForNode(config, nodeNumber)
    if (!role) return undefined
    if (role === 'triage') return handleTriageTurnEnd({ root, config, runtime, nodeNumber })
    if (!runtime.active || !runtime.active.flow) return undefined
    const active = runtime.active
    const flow = BlueprintFlow.fromSnapshot(active.flow)

    if (role.startsWith('gate:')) {
      // Compatibility with a DSH-era runtime where the gate node still had a
      // presentation turn: its turn-end closes `presenting`.
      if (flow.status === 'awaiting_gate' && `gate:${flow.current}` === role && active.gate?.presenting) {
        active.gate.presenting = false
        active.gate.renderedAt = now()
        runtime.active = active
        saveRuntime(root, runtime)
      }
      return undefined
    }
    if (flow.status === 'working' && role === flow.workerRole) {
      return handleWorkerTurnEnd({ root, config, runtime, active, flow, nodeNumber, role })
    }
    if (flow.status === 'awaiting_review' && role === 'review:critic') {
      return handleReviewerTurnEnd({ root, config, runtime, active, flow, nodeNumber, role })
    }
    if (flow.status === 'awaiting_judge' && role === 'review:judge') {
      return handleReviewerTurnEnd({ root, config, runtime, active, flow, nodeNumber, role })
    }
    return undefined
  }

  /** Create a run and dispatch its first action. */
  async function initializeRun({ root, config, runtime, request }) {
    const previous = runtime.active
    const previousStatus = previous?.flow?.status
    if (previous && !['done', 'blocked'].includes(previousStatus)) {
      throw new Error('已有未完成的运行，请先完成或重置当前运行')
    }
    if (previous && !previous.archived && ['done', 'blocked'].includes(previousStatus)) {
      await archiveActive({ root, config, active: previous })
      saveRuntime(root, runtime)
    }
    await resetOtherNodeSessions(root, config, request.currentNodeId || null)
    if (!TASK_TYPES[request.taskType]) throw new Error(`Unknown task type: ${request.taskType}`)
    if (!RISK_TIERS.includes(request.riskTier)) throw new Error(`Unknown risk tier: ${request.riskTier}`)
    const taskId = request.taskId || createTaskId()
    const title = request.title || `${TASK_TYPES[request.taskType].label} ${taskId}`
    const flow = new BlueprintFlow({
      taskType: request.taskType,
      riskTier: request.riskTier,
      maxReworks: Number.isInteger(config.maxReworks) ? config.maxReworks : 3,
      taskId,
      title,
    })
    const runId = `${safeSegment(taskId)}-${Date.now().toString(36)}`
    const taskDirRel = join(config.activeDir || 'flow-runs/active', runId).replaceAll('\\', '/')
    const taskDir = resolve(root, taskDirRel)
    mkdirSync(join(taskDir, 'reviews'), { recursive: true })
    writeFileSync(join(taskDir, 'request.md'), requestMarkdown({ taskId, title, taskType: request.taskType, riskTier: request.riskTier, raw: request.raw }), 'utf8')
    const action = flow.begin()
    runtime.active = {
      runId,
      taskId,
      title,
      taskType: request.taskType,
      riskTier: request.riskTier,
      taskDirRel,
      createdAt: now(),
      source: request.source || 'intake',
      rawRequest: request.raw || '',
      flow: flow.snapshot(),
      verdicts: {},
      gate: null,
      archived: false,
    }
    runtime.triage = null
    appendGateLog(root, {
      taskId, runId, event: 'run-start', taskType: request.taskType, riskTier: request.riskTier,
      source: request.source || 'intake', taskDirRel,
    })
    saveRuntime(root, runtime)
    await dispatchAction({ root, config, runtime, active: runtime.active, action })
    return runtime.active
  }

  async function applyIntakeLocked(root, config, runtime, nodeNumber, text) {
    const role = roleForNode(config, nodeNumber)
    if (role !== 'intake') return { handled: false }
    const parsed = parseIntakeCommand(text)
    if (parsed.kind === 'not-command') return { handled: false }
    if (parsed.kind === 'usage') {
      const message = `【流程控制面】命令不完整。\n${usageText()}`
      appendGateLog(root, { event: 'intake-usage', node: nodeNumber })
      setControlMessage(runtime, message, { event: 'intake-usage', node: nodeNumber })
      saveRuntime(root, runtime)
      return { handled: true, kind: 'usage', message }
    }
    if (runtime.active && !['done', 'blocked'].includes(runtime.active.flow?.status)) {
      const message = '【流程控制面】当前已有未完成运行，本次请求没有启动。请先完成或重置当前运行。'
      appendGateLog(root, { event: 'intake-busy', node: nodeNumber, taskId: runtime.active.taskId })
      setControlMessage(runtime, message, { event: 'intake-busy', node: nodeNumber })
      saveRuntime(root, runtime)
      return { handled: true, kind: 'busy', message }
    }
    if (parsed.kind === 'triage') {
      if (runtime.triage) {
        const message = '【流程控制面】已有分诊在进行中，请稍候。'
        setControlMessage(runtime, message, { event: 'intake-triage-busy', node: nodeNumber })
        saveRuntime(root, runtime)
        return { handled: true, kind: 'triage-busy', message }
      }
      runtime.triage = { taskId: createTaskId(), title: parsed.title, raw: parsed.raw || parsed.title, createdAt: now() }
      const message = `【流程控制面】未指定类型，已交给分诊节点。原始请求：${runtime.triage.raw}`
      appendGateLog(root, { event: 'intake-triage', node: nodeNumber, raw: runtime.triage.raw })
      setControlMessage(runtime, message, { event: 'intake-triage', node: nodeNumber })
      saveRuntime(root, runtime)
      const triageNode = nodeForRole(config, 'triage')
      try {
        await api.叫醒(root, triageNode, triageMessage(root, runtime.triage))
      } catch (error) {
        runtime.lastError = { at: now(), where: 'triage-wake', message: String(error?.stack || error) }
        appendHookError(root, 'triage-wake', error)
        saveRuntime(root, runtime)
      }
      return { handled: true, kind: 'triage', message }
    }
    // explicit command
    try {
      const active = await initializeRun({
        root, config, runtime,
        request: {
          taskId: parsed.taskId, title: parsed.title, taskType: parsed.taskType,
          riskTier: parsed.riskTier, raw: parsed.raw, source: 'intake',
          currentNodeId: nodeNumber,
        },
      })
      const message = `【流程控制面】已创建任务 ${runtime.active?.taskId || parsed.taskId}，类型 ${parsed.taskType}，风险 ${parsed.riskTier}。首节点已启动。`
      appendGateLog(root, { event: 'intake-start', node: nodeNumber, taskId: active.taskId, taskType: parsed.taskType, riskTier: parsed.riskTier, runId: active.runId })
      setControlMessage(runtime, message, { event: 'intake-start', taskId: active.taskId, runId: active.runId })
      saveRuntime(root, runtime)
      return { handled: true, kind: 'start', message, taskId: active.taskId, runId: active.runId }
    } catch (error) {
      runtime.lastError = { at: now(), where: 'intake', message: String(error?.stack || error) }
      const message = `【流程控制面】启动失败：${error?.message || error}`
      appendGateLog(root, { event: 'intake-start-failed', node: nodeNumber, reason: String(error?.message || error) })
      setControlMessage(runtime, message, { event: 'intake-start-failed', node: nodeNumber })
      saveRuntime(root, runtime)
      return { handled: true, kind: 'error', message }
    }
  }

  async function handleGateReplyLocked(root, config, runtime, nodeNumber, text, via) {
    const role = roleForNode(config, nodeNumber)
    if (!role || !role.startsWith('gate:')) return { handled: false }
    if (!runtime.active || !runtime.active.flow) return { handled: false }
    const active = runtime.active
    const flow = BlueprintFlow.fromSnapshot(active.flow)
    if (flow.status !== 'awaiting_gate' || `gate:${flow.current}` !== role) return { handled: false }
    const gate = active.gate
    if (!gate || String(gate.nodeId) !== String(nodeNumber)) return { handled: false }
    const stage = flow.currentStage()

    const parsed = parseGateReply(text)
    if (parsed.decision === 'unknown') {
      appendGateLog(root, {
        taskId: active.taskId, runId: active.runId, event: 'gate-unknown', stage: flow.current,
        reply: parsed.reply, via,
      })
      const notice = formatUnknownReply({ reply: parsed.reply, expected: '通过 / 退回 <原因>' })
      await openGate({ root, config, runtime, active, action: flow.lastAction, prefix: notice })
      setControlMessage(runtime, notice, { taskId: active.taskId, event: 'gate-unknown', stage: flow.current })
      saveRuntime(root, runtime)
      return { handled: true, decision: 'unknown', actionType: 'gate-unknown', message: notice }
    }

    const checks = runStageChecks({ taskDir: taskDirOf(root, active), taskType: active.taskType, stageId: flow.current })
    if (checks.artifactHash !== gate.artifactHash) {
      appendGateLog(root, {
        taskId: active.taskId, runId: active.runId, event: 'gate-stale', stage: flow.current,
        old: gate.artifactHash, now: checks.artifactHash, via,
      })
      const notice = formatStalePrompt({ flow, checks })
      await openGate({ root, config, runtime, active, action: flow.lastAction, prefix: notice })
      setControlMessage(runtime, `【流程核验 · 版本已变化】${active.taskId} · ${stageLabelOf(flow.current)}：产物在等待期间被修改，请重新核验后再回复。`, {
        taskId: active.taskId, event: 'gate-stale', stage: flow.current,
      })
      saveRuntime(root, runtime)
      return { handled: true, decision: 'stale', actionType: 'gate-stale', message: notice }
    }
    if (parsed.decision === 'approve' && !checks.ok) {
      const failed = checks.checks.filter(c => !c.ok).map(c => `${c.name}: ${c.detail}`).join('\n')
      const notice = `【流程核验 · 当前版本未通过硬检】\n${failed}`
      appendGateLog(root, {
        taskId: active.taskId, runId: active.runId, event: 'gate-hardcheck-failed', stage: flow.current, via,
      })
      await openGate({ root, config, runtime, active, action: flow.lastAction, prefix: notice })
      setControlMessage(runtime, notice, { taskId: active.taskId, event: 'gate-hardcheck-failed', stage: flow.current })
      saveRuntime(root, runtime)
      return { handled: true, decision: 'approve', actionType: 'gate-hardcheck-failed', message: notice }
    }

    active.gate = null
    appendGateLog(root, {
      taskId: active.taskId, runId: active.runId, event: 'gate-decision', stage: flow.current, node: nodeNumber,
      decision: parsed.decision, command: parsed.command, reason: parsed.reason, reply: parsed.reply,
      artifactHash: checks.artifactHash, via,
    })
    const action = flow.gateDecided({ approved: parsed.decision === 'approve', reason: parsed.reason })
    active.flow = flow.snapshot()
    if (action.type === 'rework' || action.type === 'repair') clearStageVerdicts(active, action.stage)
    const verdict = parsed.decision === 'approve' ? '通过' : `退回（${parsed.reason || '未写原因'}）`
    const nextText = action.type === 'complete'
      ? '全部阶段完成，已归档'
      : action.type === 'blocked'
        ? `进入阻塞：${action.reason || ''}`
        : action.node
          ? `下一动作 ${action.type} → ${action.node}`
          : action.type
    const message = `【流程决定】${active.taskId} · ${stageLabelOf(flow.current)}：${verdict} → ${nextText}`
    setControlMessage(runtime, message, { taskId: active.taskId, event: 'gate-decision', stage: flow.current, decision: parsed.decision })
    saveRuntime(root, runtime)
    await dispatchAction({ root, config, runtime, active, action })
    // dispatchAction may have updated the control message (e.g. completion); keep it.
    return { handled: true, decision: parsed.decision, actionType: action.type, message: runtime.lastControlMessage?.text || message }
  }

  return {
    async applyIntake(root, nodeNumber, text) {
      const config = loadConfig(root)
      if (!isFlowEnabled(config)) return { handled: false }
      if (roleForNode(config, nodeNumber) !== 'intake') return { handled: false }
      if (parseIntakeCommand(text).kind === 'not-command') return { handled: false }
      try {
        return await withLock(root, async () => {
          const runtime = loadRuntime(root)
          return applyIntakeLocked(root, config, runtime, nodeNumber, text)
        })
      } catch (error) {
        await recordHookError(root, 'intake', error)
        return { handled: false }
      }
    },

    async handleGateReply(root, nodeNumber, text, via = 'chat') {
      const config = loadConfig(root)
      if (!isFlowEnabled(config)) return { handled: false }
      const role = roleForNode(config, nodeNumber)
      if (!role || !role.startsWith('gate:')) return { handled: false }
      try {
        return await withLock(root, async () => {
          const runtime = loadRuntime(root)
          return handleGateReplyLocked(root, config, runtime, nodeNumber, text, via)
        })
      } catch (error) {
        await recordHookError(root, 'gate-reply', error)
        return { handled: false, error: String(error?.message || error) }
      }
    },

    async onNodeTurnEnd(root, nodeNumber) {
      const config = loadConfig(root)
      if (!isFlowEnabled(config)) return
      if (!roleForNode(config, nodeNumber)) return
      try {
        await withLock(root, async () => {
          const runtime = loadRuntime(root)
          await handleTurnEndLocked(root, config, runtime, nodeNumber)
        })
      } catch (error) {
        await recordHookError(root, 'turn-end', error)
      }
    },

    /** Summary for GET /flow-state?directory= (panel control-plane line + last message). */
    flowState(root) {
      const config = loadConfig(root)
      if (!isFlowEnabled(config)) return { enabled: false }
      const runtime = loadRuntime(root)
      const active = runtime.active || null
      const flow = active?.flow || null
      return {
        enabled: true,
        active: active ? {
          runId: active.runId,
          taskId: active.taskId,
          title: active.title,
          taskType: active.taskType,
          riskTier: active.riskTier,
          maxReworks: flow?.maxReworks ?? 0,
          status: flow?.status ?? null,
          current: flow?.current ?? null,
          currentLabel: flow?.current ? stageLabelOf(flow.current) : null,
          stageKind: flow?.stageKind ?? null,
          workerRole: flow?.workerRole ?? null,
          reworkCount: flow?.reworkCount ?? 0,
          completed: Array.isArray(flow?.completed) ? flow.completed : [],
          gate: active.gate ? {
            nodeId: active.gate.nodeId,
            stage: active.gate.stage,
            gate: active.gate.gate,
            presenting: active.gate.presenting === true,
          } : null,
          archived: active.archived === true,
          taskDirRel: active.taskDirRel ?? null,
          createdAt: active.createdAt ?? null,
        } : null,
        triage: runtime.triage ? { title: runtime.triage.title, raw: runtime.triage.raw, createdAt: runtime.triage.createdAt } : null,
        lastMessage: runtime.lastControlMessage || null,
        lastError: runtime.lastError || null,
        updatedAt: runtime.updatedAt || null,
      }
    },
  }
}

// ---------------------------------------------------------------------------
// Controller self-test (fake api + temp root, no OpenChamber/OpenCode needed)
// ---------------------------------------------------------------------------

const SELF_TEST_ROLES = {
  intake: 'N0', triage: 'N1',
  'phase:requirement': 'N2', 'gate:requirement': 'N3',
  'phase:design': 'N4', 'gate:design': 'N5',
  'phase:develop': 'N6', 'gate:develop': 'N7',
  'phase:test': 'N8', 'gate:test': 'N9',
  'phase:summary': 'N10', 'gate:summary': 'N11',
  'gate:data-review': 'N12', 'review:critic': 'N13', 'review:judge': 'N14',
}

const SELF_FILLER = '用于自检的夹具产物内容，长度需要超过文件最小阈值。 '.repeat(4)

function selfStageArtifacts(stage) {
  if (stage === 'requirement') return { 'requirement.md': `# 需求\n\n## 背景\n${SELF_FILLER}\n` }
  if (stage === 'design') return {
    'design.md': `# 设计\n\n## 方案\n${SELF_FILLER}\n`,
    'test-matrix.yaml': 'cases:\n  - id: C1\n    type: smoke\n',
  }
  if (stage === 'develop') return {
    'checklist.md': `# 开发清单\n${SELF_FILLER}\n`,
    'commit.md': `fix: self-test\n${SELF_FILLER}\n`,
  }
  if (stage === 'test') return {
    'test-record.md': `# 测试记录\n\n## 结果\n${SELF_FILLER}\n`,
    'test-result.json': JSON.stringify({ outcome: 'passed', reason: 'self-test' }),
  }
  if (stage === 'summary') return { 'summary.md': `# 总结\n\n## 交付\n${SELF_FILLER}\n` }
  if (stage === 'data-review') return { 'data-review.md': `# 数据核验\n${SELF_FILLER}\n` }
  throw new Error(`self-test: unknown stage ${stage}`)
}

/**
 * In-memory fake api + full feature-L0 walk (requirement → design → develop →
 * test → summary, every gate approved) so the controller logic can be checked
 * without a service process. Returns the summary of the finished run.
 */
export async function runFlowSelfTest(opts = {}) {
  const { mkdtempSync, rmSync } = await import('node:fs')
  const root = mkdtempSync(join(tmpdir(), 'bp-flow-selftest-'))
  try {
    mkdirSync(join(root, FLOW_DIR), { recursive: true })
    const config = {
      schema: 'blueprint-flow-v2/1',
      enabled: true,
      maxReworks: Number.isInteger(opts.maxReworks) ? opts.maxReworks : 3,
      activeDir: 'flow-runs/active',
      archiveDir: 'flow-runs/archive',
      nodeRoles: { ...SELF_TEST_ROLES },
      ...(opts.configExtra || {}),
    }
    writeFileSync(join(root, CONFIG_REL), JSON.stringify(config, null, 2) + '\n', 'utf8')
    const receipts = new Map()
    const wakes = []
    let seq = 0
    const fakeApi = {
      async 叫醒(_root, node, message) { wakes.push({ node, message }) },
      async 放核验收件(_root, node, content) {
        for (const [key, item] of receipts.entries()) {
          if (item.节点 === node && item.状态 === '待你') receipts.delete(key)
        }
        seq += 1
        receipts.set(`Q${seq}`, { 号: `Q${seq}`, 节点: node, 类: '定', 内容: content, 状态: '待你' })
        return `Q${seq}`
      },
      async 清会话() {},
      async 节点存在() { return true },
    }
    const ctl = createFlowController(fakeApi)
    const started = await ctl.applyIntake(root, config.nodeRoles.intake, '提交任务 F-SELF feature L0 自检任务')
    if (!started.handled || started.kind !== 'start') throw new Error(`self-test: intake not started: ${JSON.stringify(started)}`)
    const route = ['requirement', 'design', 'develop', 'test', 'summary']
    for (const stage of route) {
      const rt = loadRuntime(root)
      if (!rt.active) throw new Error('self-test: no active run')
      const dir = resolve(root, rt.active.taskDirRel)
      for (const [name, content] of Object.entries(selfStageArtifacts(stage))) writeFileSync(join(dir, name), content, 'utf8')
      await ctl.onNodeTurnEnd(root, config.nodeRoles[`phase:${stage}`])
      const afterWorker = ctl.flowState(root)
      if (afterWorker.active?.status !== 'awaiting_gate' || afterWorker.active?.current !== stage) {
        throw new Error(`self-test: stage ${stage} did not reach its gate: ${JSON.stringify(afterWorker.active)}`)
      }
      const reply = await ctl.handleGateReply(root, config.nodeRoles[`gate:${stage}`], '通过', 'self-test')
      if (!reply.handled) throw new Error(`self-test: gate ${stage} reply not handled`)
    }
    const done = loadRuntime(root)
    if (done.active?.flow?.status !== 'done' || done.active.archived !== true) {
      throw new Error(`self-test: run not done/archived: ${JSON.stringify(done.active?.flow?.status)}`)
    }
    const archivedDir = resolve(root, done.active.taskDirRel)
    if (!existsSync(archivedDir) || !archivedDir.replaceAll('\\', '/').includes('/flow-runs/archive/')) {
      throw new Error(`self-test: archive dir missing: ${archivedDir}`)
    }
    const logPath = join(root, FLOW_DIR, 'gate-log.jsonl')
    const logCount = existsSync(logPath) ? readFileSync(logPath, 'utf8').trim().split('\n').filter(Boolean).length : 0
    return {
      ok: true, runId: done.active.runId, taskId: done.active.taskId,
      archived: done.active.archived, wakes: wakes.length, logEntries: logCount,
    }
  } finally {
    try { rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }) } catch { /* ignore */ }
  }
}
