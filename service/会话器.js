/**
 * 会话器（原版 defaults/src/会话器.js 的 OpenChamber 适配版）：节点编号 ↔ OpenCode 会话。
 *
 * 与原版的差别：原版由宿主先发号（`新号 = session-…`）再交会话服务建会话；OpenCode 的会话号
 * 由 OpenCode 自己生成，所以这里改成「会话服务建成功、拿到 r.会话 之后才记会话」；失败不记。
 * 外部 worker（Codex / Claude Code）与专家大师卡都没有，`卡上模型` 恒为 null。
 */
import { 开信息库 } from './内核/库.js'
import { 节点Of, 会话的节点, 记会话, 节点模型 } from './内核/节点.js'

const 喊 = (说, e) => console.log(`Blueprint: ⚠️ ${说}${e ? ` —— ${(e && e.message) || e}` : ''}`)
const 键 = (根, 编号) => `${根}\u0000${编号}`

// ── 编号 ↔ 会话（内存里的一份；节点表里的"会话"那一栏是正本） ─────────────────────────────

const 会话们 = new Map()
const 编号们 = new Map()
/** 记下这个节点的会话（开会话时、宿主每一步认出节点时）。 */
export function 记住(根, 编号, 会话) {
  if (!根 || !编号 || !会话) return
  会话们.set(键(根, 编号), String(会话))
  编号们.set(String(会话), { 根, 编号: String(编号) })
}
/** 这个会话是哪个项目的哪个节点（删了的也认得）：{ 根, 编号 } 或 null。 */
export const 会话的编号 = 会话 => 编号们.get(String(会话 ?? '')) ?? null
/** 这个节点的会话号：表里的，表里没有（删了）用内存里那一份。 */
export function 会话号Of(根, 编号) {
  const 库 = 开信息库(根)
  return (库 && 节点Of(库, 编号)?.会话) || 会话们.get(键(根, 编号)) || null
}

// ── 排队：同一个节点的事一件一件做 ─────────────────────────────────────────

const 队们 = new Map()
/** 把 `做`（async）排在这个节点的队尾；回它的结果。出错只喊一声，不拖住后面的。 */
export function 排(根, 编号, 做) {
  const k = 键(根, 编号)
  const 前 = 队们.get(k) || Promise.resolve()
  const 这 = 前.then(做).catch(e => { 喊(`${编号} 的会话没处理好`, e) })
  队们.set(k, 这)
  这.finally(() => { if (队们.get(k) === 这) 队们.delete(k) })
  return 这
}
/** 这个节点队里的事都做完（测试、收尾用）。 */
export const 排完 = (根, 编号) => 队们.get(键(根, 编号)) ?? Promise.resolve()
/** 所有节点队里的事都做完（测试用）。 */
export async function 都排完() { while (队们.size) await Promise.all([...队们.values()]) }

// ── 会话器 ──────────────────────────────────────────────────────────────

/** OpenChamber 适配：没有专家大师卡的自定义模型。 */
export const 卡上模型 = () => null

/**
 * 一个项目的会话器。`api.会话` 由 service 提供：
 * - `活着的(会话号)`：会话的内存句柄（不在 → undefined）。
 * - `在跑(会话号)`：有没有一轮在跑（同步，看事件流/活跃列表）。
 * - `拿(会话号 | null, { 根, 编号, 调用者?, 模型? })`：有会话号取句柄；null 用 OpenCode `POST /api/session` 新建，
 *   回 `{ agent, 会话, 新开 }`。
 * - `唤醒(agent, 文, { 根, 编号 })`：送一轮话。
 */
export function 会话器Of(api, 根) {
  const 库Of = () => 开信息库(根)
  const 活着的 = 编号 => api.会话.活着的(会话号Of(根, 编号))
  const 调用者Of = 谁 => (谁 ? 活着的(谁) : null) ?? null
  async function 拿(编号, { 谁 = null } = {}) {
    const 库 = 库Of()
    const 节 = 库 && 节点Of(库, 编号)
    if (!节) throw new Error(`没有节点 ${编号}`)
    if (节.会话) {
      记住(根, 编号, 节.会话)
      const r = await api.会话.拿(节.会话, { 根, 编号, 调用者: 调用者Of(谁), 模型: 节点模型(库, 编号) })
      if (r && r.会话 && String(r.会话) !== String(节.会话)) {
        记会话(库, 编号, r.会话)
        记住(根, 编号, r.会话)
      }
      return r.agent
    }
    const r = await api.会话.拿(null, { 根, 编号, 调用者: 调用者Of(谁), 模型: 节点模型(库, 编号) })
    if (r && r.会话) { 记会话(库, 编号, r.会话); 记住(根, 编号, r.会话) }
    return r.agent
  }
  return {
    活着的,
    在跑(编号) {
      const 库 = 库Of(), 节 = 库 && 节点Of(库, 编号)
      if (!节) return false
      const sid = 节.会话 || 会话们.get(键(根, 编号))
      return !!(sid && api.会话.在跑?.(sid))
    },
    拿,
    async 叫醒(编号, 文, { 谁 = null } = {}) { await api.会话.唤醒(await 拿(编号, { 谁 }), 文, { 根, 编号 }) },
    async 插(编号, 文) { const a = 活着的(编号); if (a) a.steer?.(api.话 ? api.话(文) : 文) },
  }
}
