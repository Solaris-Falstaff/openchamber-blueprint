/**
 * OpenChamber 适配：原版「外部 agent 目录」在这里只保留节点类型名单。
 *
 * 本扩展里节点的「类型」就是 OpenCode 的 agent id（orchestrator、build、plan、explorer、
 * oracle、designer、fixer，以及 /api/agent 实际返回的其他公开 agent）。没有 Codex / Claude Code
 * 这类外部 CLI，所以：
 *  - `外部Agent们` 列出内置的 OpenCode agent id（让内核 `类型们`、`类型名` 认它们）；
 *  - `Agent按类型` 故意留空，内核 `跑它的(类型)` 恒为 `'dsh'`（不走外部分支）；
 *  - `/api/agent` 返回的新 id 由 service 调 `记已知外部类型` 登记，内核校验类型时放行。
 */
const 内置 = ['orchestrator', 'build', 'plan', 'explorer', 'oracle', 'designer', 'fixer'];

export const 外部Agent们 = Object.freeze(
  内置.map((id) => Object.freeze({ key: id, 类型: id, 名: id, 短名: id, 驱动: '内置' })),
);
export const Agent目录 = 外部Agent们;
export const Agent按键 = Object.freeze(Object.fromEntries(外部Agent们.map((项) => [项.key, 项])));
/** 没有外部 CLI：内核 `跑它的` 看这张表，恒为 `'dsh'`。 */
export const Agent按类型 = Object.freeze({});
export const Agent管理目录 = 外部Agent们.map(({ key, 名 }) => ({ key, 名 }));

const 动态 = new Set();
/** service 校验过 /api/agent 之后，把新的 agent id 登记进来，内核校验类型时放行。 */
export function 记已知外部类型(ids) {
  for (const id of [ids].flat()) {
    if (typeof id === 'string' && id.trim()) 动态.add(id.trim());
  }
}
export function 是外部agent类型(类型) {
  if (typeof 类型 !== 'string' || !类型) return false;
  return 动态.has(类型) || 外部Agent们.some((项) => 项.类型 === 类型);
}
