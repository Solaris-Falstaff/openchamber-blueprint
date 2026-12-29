/**
 * Total-entry command parser for the Blueprint intake node.
 *
 * Explicit commands are handled without a model. A natural-language request
 * without type/risk is marked for the triage node. No UI or filesystem work is
 * done here, so this can be tested without Blueprint.
 */
import { TASK_TYPES } from './flow-engine.mjs'

const ALIASES = new Map(Object.entries({
  feature: 'feature', 需求: 'feature', 新功能: 'feature', 功能: 'feature',
  bug: 'bug', 缺陷: 'bug', 'bug-fix': 'bug', 修复: 'bug',
  config: 'config', 配置: 'config', 开关: 'config', 配置开关: 'config',
  data: 'data', 数据: 'data', 脚本: 'data', 数据库: 'data',
  quick: 'quick', 小改: 'quick', 极小: 'quick', 极小改动: 'quick', 'quick-fix': 'quick',
  'design-only': 'design-only', 设计: 'design-only', 只做设计: 'design-only',
}).map(([k, v]) => [k.toLocaleLowerCase(), v]))

const RISK = new Map([['l0', 'L0'], ['l1', 'L1'], ['l2', 'L2']])
const normalizeType = token => ALIASES.get(String(token || '').toLocaleLowerCase()) || null
const normalizeRisk = token => RISK.get(String(token || '').toLocaleLowerCase()) || null

export function parseIntakeCommand(text) {
  const raw = String(text ?? '').trim()
  const m = raw.match(/^(?:提交任务|新任务|\/flow)(?:\s+|$)([\s\S]*)$/i)
  if (!m) return { kind: 'not-command' }
  const body = m[1].trim()
  if (!body) return { kind: 'usage', error: '请在“提交任务”后写任务信息。' }
  const tokens = body.split(/\s+/)
  const type1 = normalizeType(tokens[1])
  const risk1 = normalizeRisk(tokens[2])
  if (type1 && risk1) {
    return {
      kind: 'explicit',
      taskId: tokens[0],
      taskType: type1,
      riskTier: risk1,
      title: tokens.slice(3).join(' '),
      raw,
    }
  }
  const type0 = normalizeType(tokens[0])
  const risk0 = normalizeRisk(tokens[1])
  if (type0 && risk0) {
    return {
      kind: 'explicit',
      taskId: '',
      taskType: type0,
      riskTier: risk0,
      title: tokens.slice(2).join(' '),
      raw,
    }
  }
  return { kind: 'triage', title: body, raw }
}

export function typeChoices() {
  return Object.entries(TASK_TYPES).map(([id, def]) => `${id}(${def.label})`).join(' / ')
}
