# Blueprint

OpenChamber 本地扩展（MVP）：一张「多节点 agent 画布」。每个节点对应一个 OpenCode 会话（默认 `agent: build`，可按节点选择 OpenCode agent 作为节点类型），可以单独或批量启动、停止、发消息、看消息。

- 侧栏面板 + 全屏页面（`contributes.panel` + `contributes.page: true`，同一份 `panel/index.html`）
- 全部数据经 `host.serviceRequest` 走本扩展的本地 service（Node，HTTP JSON），页面不直连网络
- service 通过 OpenChamber 桌面本地代理（`~/.config/openchamber/settings.json` 的 `desktopLocalPort`，不硬编码）调用 OpenCode API
- 状态持久化在 `$OPENCHAMBER_SERVICE_DATA_DIR/blueprint.json`（不写扩展包目录）

## 致谢与引用

- 交互形态参考：[wbohui123-sys/blueprint](https://github.com/wbohui123-sys/blueprint)（DeepSeek Harness 的 Blueprint 2.0 多智能体画布，AGPL-3.0-only）。本扩展是面向 OpenChamber 的**独立实现**：未复用原项目及其子包的代码，也不依赖 DeepSeek Harness。
- 扩展机制基于 OpenChamber 官方 SDK [`@openchamber/sdk`](https://docs.openchamber.dev/sdk/)。

## 从 GitHub 安装

在 OpenChamber 的 Settings → Extensions 里粘贴仓库地址，或打开：

```
openchamber://extensions/install?url=https%3A%2F%2Fgithub.com%2FSolaris-Falstaff%2Fopenchamber-blueprint
```

升级：改 `package.json` 的 `version` 并推送到默认分支，OpenChamber 会检查更新（Settings → Extensions 里可点 Check for updates，每小时最多一次）；也可以在安装 URL 上加 `#tag` 或 `#branch` 固定渠道。

## 安装 / 打开

1. 已构建产物：`panel/main.js`、`service/main.js`（OpenChamber 不编译 TS，只加载 js）。
2. OpenChamber → **设置 → 扩展** → 粘贴本目录的绝对路径 → **添加**，并按提示批准本地 service。
3. 侧栏出现 **Blueprint** 面板；也可从会话列表上方的扩展页面菜单以全屏页面打开。

## 使用

- 顶栏：`全部项目` 下拉（按项目筛选画布，选项来自 `/projects`，含「当前项目」）、`+ 新建独立节点`、`全部启动`、`全部停止`、`回收站 (N)`、`LIVE N`（正在运行的节点数）。出错或服务不可用时下方出现错误条。
- 项目：每个节点带一个项目目录（`directory`，创建时选择，缺省为服务进程家目录）。顶栏下拉选择某个项目后画布只显示该项目的节点，选「全部项目」显示全部；被筛选项目暂无节点时画布显示对应空态提示。多于一个项目时，卡片状态行会带一个极小的项目名角标（悬停看完整路径）。
- 画布：节点卡片按父节点分层自动布局（`depth*160` 向下，同层 `x` 递增 `280`，卡片 `240x110`），父子之间画正交折线。卡片显示名称、状态点（运行中=绿色脉冲 / 空闲=灰 / 未知=黄 / 出错=红）、一行任务描述、`运行`/`停止`。
- 点击卡片（非按钮区域）打开左侧详情栏：节点信息（含「项目：<目录>」一行）、消息列表（user 右对齐、assistant 左对齐、tool 显示 `[tool] name`）、底部输入框 + `发送`（Ctrl+Enter 也可发送）、`运行`/`停止`/`删除节点`（删除需再点一次确认；只从画布移除，不删 OpenCode 会话）。
- 新建节点弹层：名称、任务描述、项目目录（选项 = 已知项目 + 当前项目；默认 = 顶栏当前选中的项目，选「全部项目」时用宿主当前目录）、父节点（"无（独立节点）"或已有节点）、节点类型（OpenCode agent，默认 `build`，选项来自 `/agents`）、模型/思考强度。新节点会在 OpenCode 里按所选目录建一个同名会话。详情栏的模型区下方显示「当前类型」并可随时切换（`POST /nodes/:id/agent`）。
- 每 1.5 秒自动刷新状态；项目筛选保存在页面内，刷新/重绘不会把筛选重置回「全部项目」。详情栏打开时同时刷新该节点最近 100 条消息。节点列表无变化时不重绘，输入框内容不会被刷新打断。

## 主题

页面跟随宿主主题：`applyHostReady` 写入 `data-oc-theme` 与 `--oc-*` 变量（`--oc-bg`、`--oc-elevated`、`--oc-fg`、`--oc-border`、`--oc-primary`、`--oc-success`、`--oc-error` 等）；没有宿主主题时用内置深色画布兜底（蓝/青强调 + 网格背景）。无任何 CDN / 外链，字体走系统字体。

## service 接口

所有请求（包括 `/health` 就绪检查，宿主 SDK 契约要求 ready 请求也带鉴权）均需 `Authorization: Bearer $OPENCHAMBER_SERVICE_TOKEN`。错误统一为 `{ "error": "...", "detail": "..." }` + 相应状态码。

| 方法与路径 | Body | 返回 |
|---|---|---|
| `GET /health` | | `200 {}` |
| `GET /state` | | `200 { nodes: [{id,title,prompt,parentId,sessionId,createdAt,directory,status,model,agent}], liveCount }`（`directory` 为节点项目目录，旧数据缺该字段时为 `null`；`model` 为 `{providerID,id,variant?}` 或 `null`=默认模型；`agent` 为 OpenCode agent id，未设置/旧数据为 `build`）；OpenCode 不可用时 `502/503 { error, detail, nodes(全部 unknown), liveCount: 0 }` |
| `GET /projects` | 可带 `?current=<abs>` | `200 { projects: [{directory, name, nodeCount}] }`：从画布节点（不含回收站）按 `directory` 去重聚合，`name` 为目录 basename，按 `nodeCount` 降序（同数按目录路径排序）；旧数据无 `directory` 的节点计入缺省目录（服务进程家目录）；`?current=<abs>` 把当前项目也带出（可为 0 个节点） |
| `GET /models` | 可带 `?directory=<abs>`（缺省为服务进程家目录） | `200 { models: [{providerID,id,name,variants:[{id}]}] }`，代理 OpenCode `GET /api/model`（精简，30s 缓存）；OpenCode 不可用 `502/503 { error, detail }` |
| `GET /agents` | 可带 `?directory=<abs>`（缺省同 `/models`） | `200 { agents: [{id,name}] }`，代理 OpenCode `GET /api/agent`（精简，30s 缓存），过滤内部 agent（`compaction`、`title`、`summary`、`openchamber-private-review`）；OpenCode 不可用 `502/503 { error, detail }` |
| `POST /nodes` | `{title, prompt, parentId?, directory?, model?: {providerID,id,variant?}, agent?}` | `201 { node }`（先校验 model 与 agent 再调 OpenCode `POST /api/session` 建会话，会话 `location.directory` 取 `directory`（字符串且非空，缺省为服务进程家目录，即所选项目目录）；未传 model 用默认；未传/空 agent 用 `build`；非法模型 `400 invalid-model`，非法档位 `400 invalid-variant`，非法 agent `400 invalid-agent`） |
| `PATCH /nodes/:id` | `{title?, prompt?}` | `200 { node }`（不改 model/agent；切换模型用 `POST /nodes/:id/model`，切换节点类型用 `POST /nodes/:id/agent`） |
| `POST /nodes/:id/model` | `{model: {providerID,id,variant?} \| null}` | `200 { node }`；非 null 时校验后转发 OpenCode `POST /api/session/{sid}/model`，成功才更新存储（节点无会话时只更新本地记录）；`null` 恢复默认：仅清空本地记录（OpenCode 没有清空会话模型的接口，会话实际模型以 OpenCode 为准） |
| `POST /nodes/:id/agent` | `{agent}` | `200 { node }`；校验 agent 存在且非内部 agent（否则 `400 invalid-agent`），转发 OpenCode `POST /api/session/{sid}/agent`，成功才更新存储（节点无会话时只更新本地记录）；未知节点 `404` |
| `DELETE /nodes/:id` | | `200 { ok: true }`（保留 OpenCode 会话） |
| `POST /nodes/:id/start` | | `200 { ok: true }` 或 `{ ok: true, alreadyRunning: true }`（prompt 为空时发送 `请开始工作。`） |
| `POST /nodes/:id/stop` | | `200 { ok: true }`（OpenCode `interrupt`） |
| `POST /nodes/:id/say` | `{text}` | `200 { ok: true }` |
| `GET /nodes/:id/messages` | | `200 { messages: [{id,role,text,tools,time?,cost?,tokens?}] }`（最近 100 条） |
| `POST /start-all` | | `200 { ok, results: [{id,title,ok,alreadyRunning?,error?,detail?}] }`（逐个执行，失败不中断） |
| `POST /stop-all` | | `200 { ok, results }` |

环境变量（宿主设置）：`OPENCHAMBER_SERVICE_PORT`、`OPENCHAMBER_SERVICE_TOKEN`、`OPENCHAMBER_SERVICE_DATA_DIR`。

## 回归测试

接口层功能回归（Node 22，纯内置模块，无第三方依赖）：

```sh
node tests/regression.mjs --mode standalone   # 临时端口/token/数据目录/临时 HOME + 进程内假 OpenCode，不碰真实 OpenCode 与真实数据
node tests/regression.mjs --mode host         # 经宿主代理 POST http://127.0.0.1:57123/api/guests/blueprint/service/request 走真实链路（默认模式）
```

- standalone：鉴权、坏请求、CRUD、父子节点、消息、say、stop、删除、重启持久化、空状态 start-all/stop-all、模型/档位（`/models` 透传、建节点带 model+variant、不带 model 为默认、非法 model/variant 400、`POST /nodes/:id/model` 切换与清空、旧数据无 model 字段兼容）、节点类型/agent（`/agents` 透传并过滤内部 agent、建节点带 agent、默认 build、非法/内部 agent 400 且不建会话、`POST /nodes/:id/agent` 切换、旧数据无 agent 字段为 build）、多项目（`/state` 各节点 `directory`；`GET /projects` 去重聚合/nodeCount/`name`=basename/排序；软删后项目消失、`?current=` 带出零节点项目、恢复后 directory 保留；旧数据无 directory 字段在 `/state` 为 `null` 且计入缺省目录）。
- host：真实 OpenCode 建节点/启动/回复/say/停止/删除；`/models` 与模型/档位切换；`/agents` 与节点类型切换（不额外发 prompt，创建后核对 OpenCode 会话 agent，再切到另一个 agent 并核对 `/state` 与会话，最后删除节点与会话）；节点标题统一 `reg-` 前缀，只操作自己创建的节点 id，结束后清理节点与对应的 OpenCode 会话（`DELETE /api/session/<sid>`）。若 `/state` 里存在非本轮创建的节点，`start-all`/`stop-all` 用例会 SKIP（避免启动/停止别人的节点）。
- 每条用例打印 `PASS`/`FAIL`（或 `SKIP`），最后汇总；有 FAIL 时退出码 1，否则 0。

## 开发

```sh
bun install
bun run build   # panel/main.ts -> panel/main.js（浏览器 IIFE）；service/main.ts -> service/main.js（Node ESM）
bun run check   # openchamber-guest-check
node tests/regression.mjs --mode standalone   # 接口回归
```

> Windows 注意：如果 `bun run build` 报 `bun is not installed in %PATH%`，是因为 bin shim（`openchamber-guest-bundle`）通过 `#!/usr/bin/env bun` 找的是 `bun.exe`，而不是 npm 的 `bun.cmd`。把 `bun.exe` 所在目录（例如 `D:\NodeJs\node_modules\bun\bin`）临时加到 `PATH` 再运行即可。

布局：

```
package.json         manifest（openchamber.contributes: panel、page、service）
panel/index.html     页面外壳，只加载 ./main.js
panel/main.ts        页面逻辑：host 接入、轮询、布局、渲染、交互
panel/styles.ts      全部 CSS（JS 注入 <style>）
panel/main.js        构建产物（浏览器 classic IIFE）
service/main.ts      本地 HTTP service：存储、OpenCode 代理调用、消息清洗
service/main.js      构建产物（Node ESM）
tests/regression.mjs 接口层回归脚本（--mode standalone / --mode host）
```

## 已知边界（MVP）

- 画布节点布局是自动分层，不支持拖拽/手动摆放，也不支持直接编辑已有节点的标题与描述（service 的 `PATCH /nodes/:id` 已就绪）。
- 节点状态只区分 `running` / `idle`（由 `GET /api/session/active` 对照）、`unknown`（OpenCode 不可用）；`error` 预留给后续的逐节点错误检测。
- 全部启动/停止是顺序调用，节点多时可能超过页面 `serviceRequest` 的 20 秒上限。
- 页面宽度 ≤ 640px 时详情栏改为覆盖在画布上方。
