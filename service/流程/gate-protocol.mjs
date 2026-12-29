/**
 * Human gate console protocol.
 *
 * The gate node is a deterministic surface: it renders one compact request,
 * the user replies once, and a Blueprint turn-start hook consumes that reply
 * before any model call. There is no free-form LLM interpretation of a pass.
 */
import { PHASE_LABELS } from './flow-engine.mjs'

const REJECT = ['退回', '不通过', '驳回', '拒绝', '打回', '重做', '需要修改', '再改', '未通过', '不同意']
const APPROVE = ['确认通过', '通过', '同意', '确认', '批准', '放行', 'LGTM', 'OK', 'ok']

/** Blueprint wraps inbox replies as: 问：... \n\n回：<reply>. Extract the reply. */
export function extractReplyText(text) {
  const raw = String(text ?? '')
  const matches = [...raw.matchAll(/^\s*回\s*[:：]\s*([^\r\n]*)/gm)]
  if (matches.length) return matches[matches.length - 1][1].trim()
  return raw.trim()
}

function stripCommand(text, cmd) {
  return text.slice(cmd.length).replace(/^[\s:：,，;；—\-]+/, '').trim()
}

/**
 * Returns {decision:'approve'|'reject'|'unknown', command, reason, raw}.
 * Only a command at the beginning of the reply is honoured; this avoids
 * approving because a sentence happens to mention "通过" in the middle.
 */
export function parseGateReply(text) {
  const raw = String(text ?? '')
  const reply = extractReplyText(raw).replace(/^[「“"'`]+|[」”"'`]+$/g, '').trim()
  if (!reply) return { decision: 'unknown', command: '', reason: '', raw, reply }

  // "确认退回"/"确认不通过" would otherwise start with the approve word 确认.
  if (/^确认\s*(?:退回|不通过|驳回|拒绝|打回|重做|需要修改|未通过)/.test(reply)) {
    const m = reply.match(/^确认\s*([^\s:：,，;；]+)[\s:：,，;；—\-]*(.*)$/s)
    const cmd = m ? `确认${m[1]}` : '确认退回'
    return { decision: 'reject', command: cmd, reason: m ? m[2].trim() : '', raw, reply }
  }
  for (const cmd of REJECT) {
    if (reply === cmd) return { decision: 'reject', command: cmd, reason: '', raw, reply }
    if (reply.startsWith(cmd)) return { decision: 'reject', command: cmd, reason: stripCommand(reply, cmd), raw, reply }
  }
  for (const cmd of APPROVE) {
    if (reply === cmd) return { decision: 'approve', command: cmd, reason: '', raw, reply }
    if (reply.toLocaleLowerCase().startsWith(cmd.toLocaleLowerCase())) {
      return { decision: 'approve', command: cmd, reason: stripCommand(reply, cmd), raw, reply }
    }
  }
  return { decision: 'unknown', command: '', reason: reply, raw, reply }
}

export function gateOptions(flow) {
  // A gate control never offers a blanket skip here. Skipping a stage is a route
  // decision made before the run starts, not a pressure release at a red gate.
  return '通过 / 退回 <原因>'
}

/**
 * Build the inbox question shown by the gate node. Checks are evidence, not a
 * model's opinion; reviewer/judge findings are copied without reinterpretation.
 */
export function formatGatePrompt({ flow, checks, verdicts = [], displayTime = new Date().toISOString() }) {
  const stage = flow.currentStage()
  if (!stage) throw new Error('flow has no current stage')
  const lines = []
  lines.push(`【流程核验】${flow.taskId || '(未命名任务)'} · ${PHASE_LABELS[stage.id] || stage.label}`)
  lines.push(`类型：${flow.taskType}  风险：${flow.riskTier}  轮次：${flow.attempts[stage.id] || 1}  ·  ${displayTime}`)
  lines.push('')

  if (checks) {
    lines.push('程序硬检：' + (checks.ok ? '通过' : '未通过'))
    for (const c of checks.checks || []) lines.push(`- ${c.ok ? 'OK' : 'FAIL'} ${c.name}：${c.detail}`)
    if (checks.artifacts?.length) {
      lines.push('产物版本：')
      for (const a of checks.artifacts) lines.push(`- ${a.name}  ${a.sha256.slice(0, 16)}…  ${a.bytes} bytes`)
    }
    lines.push(`版本指纹：${checks.artifactHash}`)
  } else {
    lines.push('程序硬检：未提供')
  }

  if (verdicts.length) {
    lines.push('')
    lines.push('评审记录：')
    for (const v of verdicts) {
      lines.push(`- ${v.role || v.node || '评审'}：${v.outcome === 'passed' ? '通过' : v.outcome === 'failed' ? '退回' : v.outcome}`)
      if (v.findings) lines.push(String(v.findings).trim().split(/\r?\n/).slice(0, 8).join('\n  ').replace(/^/gm, '  '))
    }
  }

  if (stage.id === 'summary') lines.push('\n这是最终交付确认，通过后控制面会结束本次流程。')
  else if (stage.kind === 'gate') lines.push('\n这是额外的强制人工门；通过后才会进入后续阶段。')

  lines.push('')
  lines.push(`回复只需一行：${gateOptions(flow)}`)
  lines.push('回复会由核验台直接处理，不会交给模型判断。')
  return lines.join('\n')
}

export function formatStalePrompt({ flow, checks }) {
  const stage = flow.currentStage()
  return [
    `【流程核验 · 版本已变化】${flow.taskId || '(未命名任务)'} · ${stage?.label || flow.current || ''}`,
    '你上次准备确认的产物在等待期间被修改了，旧决定不会生效。请重新查看下面的当前版本。',
    '',
    formatGatePrompt({ flow, checks, verdicts: [] }),
  ].join('\n')
}

export function formatUnknownReply({ reply, expected }) {
  return [
    '【流程核验 · 无法识别】',
    `收到：${reply || '(空)'}`,
    `请只回复：${expected}`,
    '这次回复没有改变流程状态。',
  ].join('\n')
}
