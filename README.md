# Blueprint

OpenChamber 本地扩展（MVP）：一张「多节点 agent 画布」。每个节点对应一个 OpenCode 会话（默认 `agent: orchestrator`，可按节点选择 OpenCode agent 作为节点类型），可以单独或批量启动、停止、发消息、看消息。

- 侧栏面板 + 全屏页面（`contributes.panel` + `contributes.page: true`，同一份 `panel/index.html`）
- 全部数据经 `host.serviceRequest` 走本扩展的本地 service（Node，HTTP JSON），页面不直连网络
- service 通过 OpenChamber 桌面本地代理（`~/.config/openchamber/settings.json` 的 `desktopLocalPort`，不硬编码）调用 OpenCode API
- 状态持久化在 `$OPENCHAMBER_SERVICE_DATA_DIR/blueprint.json`（节点、回收站与设置；不写扩展包目录）

## 致谢与引用

- 交互形态参考：[wbohui123-sys/blueprint](https://github.com/wbohui123-sys/blueprint)（DeepSeek Harness 的 Blueprint 2.0 多智能体画布，AGPL-3.0-only）。
- 扩展机制基于 OpenChamber 官方 SDK [`@openchamber/sdk`](https://docs.openchamber.dev/sdk/)。

## 移植来源与许可证

- **移植来源**：面板节点卡片的 UI 样式、DOM 结构、图标与版本叠浮层移植并改写自 [`@wbohui123/blueprint`](https://github.com/wbohui123-sys/blueprint) 2.0.10 的 `blueprint-canvas` 等包（`节点身份.css`、`工程蓝图.css`、`当前运行.css`、`版本叠.js`、`client.js` 等；原包许可 `AGPL-3.0-only`）。原版权归原作者 `wbohui123-sys` 所有；搬运并改写的样式集中在 `panel/original-styles.ts`（文件头部保留来源与许可说明）。
- **许可证**：本仓库当前以 **AGPL-3.0-only** 发布（根目录 `LICENSE` 为 AGPL-3.0 全文，`package.json` 的 `"license": "AGPL-3.0-only"`）。此前已提交/发布的旧版本为 MIT；许可证变更不回溯到旧提交，当前仓库及之后版本按 AGPL-3.0-only 执行。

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

- 顶栏：`全部项目` 下拉（按项目筛选画布，选项来自 `/projects`，含「当前项目」）、`+ 新建独立节点`、`项目 brief`（编辑所选项目的 `.blueprint/项目记忆.md`，见下）、`全部启动`、`全部停止`、`回收站 (N)`、`收件箱 (N)`（N 为所有节点待处理项总数 = `/state.inboxCount`，点开列出全部节点的权限请求与表单，答复后即时移除，空时显示「收件箱是空的」）、`⚙ 设置`、`LIVE N`（正在运行的节点数）。出错或服务不可用时下方出现错误条。
- 项目：每个节点带一个项目目录（`directory`，创建时选择，缺省为服务进程家目录）。顶栏下拉选择某个项目后画布只显示该项目的节点，选「全部项目」显示全部；被筛选项目暂无节点时画布显示对应空态提示。
- 画布：节点卡片按原版 Blueprint 2.0 紧凑节点卡（`200x88`，白底直角、1px 墨线/状态边）渲染，按父节点分层自动布局（`depth*160` 向下，同层 `x` 递增 `280`），父子之间画正交折线。卡片结构：
  - 左侧整卡高状态条（宽 20px，原版 `node-status-mark`）：`idle` 灰 `#B4B4B4` + `−`；`running` 浅绿 `#8FDDBD` + 三格波跳动（`ld-wave`）；`done` 深绿 `#14A177` + `✓`；`attention` 橙 `#F2601C` + `!`/`?`（`待确认` 借 `wait` 琥珀色 `#E9A100` + `!`）。状态色全部取自原版 token（`--st-*-rail/ink/line/paper`）。
  - 顶行（浅灰底 `#F0F0F0`）：左边等宽大写「节点类型 + 编号」（如 `ORCHESTRATOR N3`）；右边两个小方按钮：换类型（`⇄` SVG，弹出 `/agents` 类型菜单，选择后调 `POST /nodes/:id/agent`；菜单在画布层渲染，1.5s 轮询不打断）、删除节点（垃圾桶 SVG，软删入回收站）。
  - 名字行：粗体节点名称（截断）；右侧操作钮组：红旗标记（三态循环 无→黄→红→无，调 `PATCH /nodes/:id { flag }`；黄/红时卡片外圈显示同色标记框）、版本按钮（`v{currentVersion}`，仅 `versionCount > 1 || currentVersion > versionCount` 时显示）、`▶`/`■` 启动/停止（调用现有 `POST /nodes/:id/start`（失败态走 `/retry`，同一处理）/ `stop`）。
  - 下行：摘要（`lastNote || description || prompt || （无任务描述）`，最多两行）；右下角状态词：`执行中`（running）/ `待批准`（waiting）/ `失败`（error）/ `等待指令`（idle 且未跑过）/ `待回答`（idle 且已跑过 + 最新 pending 收件为 answer）/ `待确认`（confirm）/ `交了`（已跑过无待收件）/ `空闲`（兜底）。
  - 卡片左上方外侧六点拖动柄 `⋮⋮`（原版样式 2×3 圆点小方块），只按住它才能拖动卡片；右侧竖排 `+` / `-`、卡片下方居中 `+` 为原版 18px 直角方钮：`+` 打开新建节点弹层并预填父节点为该节点、项目目录为该节点目录（弹层顶部显示「接在 N?「名字」后面」提示，创建后不启动）；`-` 与卡片垃圾桶按钮都走现有软删/回收站流程。
  - 版本浮层（原版版本叠）：点击版本钮在卡片位置叠出会话版本卡，显示 `vN`、创建时间、`正在用` / `在后台跑`、标题（`第 N 版的对话` 或版本标题）与 `最后动 刚才` / `图上现在用的就是这一版` / `停在这里一会儿就切到这一版`；右侧 `↑ n/N ↓`、小方块点、滚轮、`↑↓` 翻；焦点停在非当前版 650ms 自动调 `POST /nodes/:id/versions/switch { number }` 切换并提示「`{名字}` 换成了第 `{n}` 版」；Esc 或点暗幕收起。浮层底部「新」卡（`当前会话尚未开始`）点击/切到它时调 `POST /nodes/:id/versions`。`/state` 尚无版本字段时面板容错为单版本 `v1`（当前会话），切换接口 404 时在浮层内显示错误不崩溃。
  - 灰节点（待确认方案 ghost 卡，`.bp-proposal-ghost`）保持只读：无 `+`/`-`/拖动柄/启停/版本，点击打开方案弹层。
- 画布操作：
  - 拖拽节点：按住卡片左上方外侧的六点拖动柄拖动（按钮点击不会触发拖拽），卡片与连线实时跟随；松开后调 `PATCH /nodes/:id { position }` 保存到 `blueprint.json`。位移小于 4px 视为点击（仍会选中卡片）。保存失败时画布上保留新位置并显示错误条。拖动过的节点固定用其 `position` 渲染；没有 `position` 的节点仍按自动分层布局；连线端点跟随实际坐标。
  - 平移：在空白处按住拖动。画布背景网格始终铺满整个视口（空画布、只有根节点或平移/缩放后都可见），并随画布一起平移、缩放。
  - 缩放：滚轮（或 Ctrl+滚轮）围绕鼠标位置缩放；右下角控件 `− / 百分比 / + / 适应`（`+`/`−` 围绕画布中心步进 10%，范围 40%–180%；`适应` 自动缩放到能看全所有节点，已经能看全时重置 100%；项目筛选生效时只框可见节点）。
  - 平移与缩放状态存在 `host.storage` 的 `bp-view` 键里，刷新后恢复（存储不可用时忽略，只在本次会话生效）。
- 点击卡片（非按钮区域）打开左侧详情栏：节点信息（含「项目：<目录>」一行）、消息列表（user 右对齐、assistant 左对齐、tool 显示 `[tool] name`）、底部输入框 + `发送`（Ctrl+Enter 也可发送）、`运行`/`停止`/`删除节点`（删除需再点一次确认；只从画布移除，不删 OpenCode 会话）。
- 新建节点弹层：名称、模板、任务描述、项目目录（选项 = 已知项目 + 当前项目；默认 = 顶栏当前选中的项目，选「全部项目」时用宿主当前目录）、项目目标 / 规则（brief，可选）、父节点（"无（独立节点）"或已有节点）、节点类型（OpenCode agent，选项来自 `/agents`）、模型/思考强度。从卡片四周 `+` 打开时预填父节点 = 该节点、目录 = 该节点目录，并在弹层顶部显示「接在 N?「名字」后面」提示；提交时把 `parentId` 传给 `POST /nodes`，创建后不自动启动。新节点会在 OpenCode 里按所选目录建一个同名会话。详情栏的模型区下方显示「当前类型」并可随时切换（`POST /nodes/:id/agent`）。
  - **brief（可选）**：建节点成功后，若填写了 brief 且所选目录还没有项目记忆（`GET /project-memory` 返回 `exists:false` 或内容为空白），则调 `PUT /project-memory` 写入 `.blueprint/项目记忆.md` 并提示「项目 brief 已写入」；该目录已有内容时**不覆盖**，提示里说明「已有项目记忆，未覆盖（可在「项目 brief」里编辑）」。节点已创建，brief 读取/写入失败只提示、不影响节点。
- 项目 brief（顶栏 `项目 brief` 按钮）：选择项目目录（选项 = `/projects` 的项目、画布里节点的目录、宿主当前目录），加载显示 `<目录>/.blueprint/项目记忆.md` 的内容到文本框；「保存」→ `PUT /project-memory`，成功后显示「已保存（节点下次开场会自动带上）」，失败显示错误。目录还没有项目记忆时显示提示，保存即创建。编辑中的草稿不会被 1.5s 轮询或读取中的响应冲掉。
  - **模板**：下拉首项是「不使用模板」，之后是设置里保存的模板名称（按名称填入，悬停可看内容）。选中后模板内容原样填入「任务描述」，仍可随意修改；每次打开弹层都重置为「不使用模板」。没有模板时下拉禁用。
  - **默认值跟随设置**：节点类型下拉首项显示「默认（<设置里的默认类型>）」，打开弹层时预选的正是设置里的默认类型；模型下拉首项显示「默认（<设置里的默认模型>）」，有默认模型时预选它及其档位，没有默认模型时首项为「默认（跟随 OpenCode）」。直接选首项表示「不指定、由 service 按设置决定」，与预选具体项的效果相同。
- 设置弹层（顶栏 `⚙ 设置`）：
  - **默认节点类型**：下拉来自 `/agents`，即新建节点不选类型时使用的 OpenCode agent（出厂值 `orchestrator`）。
  - **默认模型 / 思考强度**：首项「跟随 OpenCode（不设置）」+ `/models` 里的模型，再配档位。设为「跟随 OpenCode」时新建节点不带模型字段。
  - **Prompt 模板**：每条一个名称输入框（最多 80 字）+ 内容文本域 + `删除`；底部「+ 添加模板」追加一条空行，最多 20 条。名称或内容为空的行无法保存（完全没填的新行在保存时自动忽略）。
  - `保存` → `PATCH /settings`，成功后关闭弹层并在顶部显示「设置已保存」；失败时弹层内显示错误条、表单保留。打开弹层总是重新读取 service 里的设置，所以别的窗口改过也能看到。
- 每 1.5 秒自动刷新状态；项目筛选保存在页面内，刷新/重绘不会把筛选重置回「全部项目」。详情栏打开时同时刷新该节点最近 100 条消息。节点列表无变化时不重绘，输入框内容不会被刷新打断。

## 主题

页面跟随宿主主题：`applyHostReady` 写入 `data-oc-theme` 与 `--oc-*` 变量（`--oc-bg`、`--oc-elevated`、`--oc-fg`、`--oc-border`、`--oc-primary`、`--oc-success`、`--oc-error` 等）；没有宿主主题时用内置深色画布兜底（蓝/青强调 + 网格背景）。无任何 CDN / 外链，字体走系统字体。

## service 接口

所有请求（包括 `/health` 就绪检查，宿主 SDK 契约要求 ready 请求也带鉴权）均需 `Authorization: Bearer $OPENCHAMBER_SERVICE_TOKEN`。错误统一为 `{ "error": "...", "detail": "..." }` + 相应状态码。

| 方法与路径 | Body | 返回 |
|---|---|---|
| `GET /health` | | `200 {}` |
| `GET /state` | | `200 { nodes: [{id,number,numberLabel,title,prompt,parentId,sessionId,createdAt,directory,status,model,agent,position,description,hasRun,lastNote,receiptCount}], liveCount, trashCount, inboxCount, receiptCount }`（`number` 为项目目录内递增编号 N<number>；`directory` 为节点项目目录，旧数据缺该字段时为 `null`；`model` 为 `{providerID,id,variant?}` 或 `null`=默认模型；`agent` 为 OpenCode agent id，未设置/旧数据为 `orchestrator`；`position` 为 `{x,y}` 或 `null`=按自动分层布局；`description` 为一句简介；`hasRun` 首次成功 start 后为 true；`lastNote` 为一轮结束时写回的近况（第一段 ≤80 字）；`receiptCount` 为该节点待回答/待确认收件数；`receiptKind` 为该节点最新一条 pending 收件的类型（`"answer"`/`"confirm"`，没有则为 `null`）；`flag` 为卡片小红旗三态（`0` 无 / `1` 黄 / `2` 红，默认 `0`）；节点版本字段（契约）`versions: [{number, sessionId, createdAt, lastActiveAt?, title?, current}]`（升序）、`versionCount`、`currentVersion`（面板在字段缺失时容错为单版本 `v1`）；`inboxCount` 为 permission/form 待处理总数（语义不变）；顶层 `receiptCount` = 各节点 `receiptCount` 之和）；OpenCode 不可用时 `502/503 { error, detail, nodes(全部 unknown), liveCount: 0, inboxCount, receiptCount }` |
| `GET /inbox` | | `200 { items: [{nodeId, nodeTitle, sessionId, kind: "permission"\|"form", id, action?, resources?, message?, form?, ...}] }`：把所有有会话的可见节点（不含回收站）的待办聚合在一起；permission 条目带 `action`/`resources`/`message` 等，form 条目带 `title`/`form`（`Form.Info` 原样）；答复仍走 `POST /nodes/:id/reply`，答复成功或收到对应事件后条目立即从 `/inbox` 消失 |
| `GET /projects` | 可带 `?current=<abs>` | `200 { projects: [{directory, name, nodeCount}] }`：从画布节点（不含回收站）按 `directory` 去重聚合，`name` 为目录 basename，按 `nodeCount` 降序（同数按目录路径排序）；旧数据无 `directory` 的节点计入缺省目录（服务进程家目录）；`?current=<abs>` 把当前项目也带出（可为 0 个节点） |
| `GET /project-memory` | `?directory=<abs>`（缺省为服务进程家目录） | 读取 `<directory>/.blueprint/项目记忆.md`（UTF-8）：`200 { ok:true, directory, content, exists }`；不存在/目录不在时为 `{ ok:true, directory, content:"", exists:false }`；其他读取错误 `500 project-memory-unreadable`。`content` 为文件原文（不裁剪空白） |
| `PUT /project-memory` | `{directory, content}`（`directory` 缺省同上） | 写 `<directory>/.blueprint/项目记忆.md`（`.blueprint` 目录不存在则创建；`content` 为空串时写空文件）；`content` 必须为字符串且不超过 20000 字，否则 `400 invalid-content` / `400 content-too-long`；成功 `200 { ok:true, directory }`；写入失败 `500 project-memory-write-failed` |
| `GET /models` | 可带 `?directory=<abs>`（缺省为服务进程家目录） | `200 { models: [{providerID,id,name,variants:[{id}]}] }`，代理 OpenCode `GET /api/model`（精简，30s 缓存）；OpenCode 不可用 `502/503 { error, detail }` |
| `GET /agents` | 可带 `?directory=<abs>`（缺省同 `/models`） | `200 { agents: [{id,name}] }`，代理 OpenCode `GET /api/agent`（精简，30s 缓存），过滤内部 agent（`compaction`、`title`、`summary`、`openchamber-private-review`）；OpenCode 不可用 `502/503 { error, detail }` |
| `GET /settings` | | `200 { settings: { defaultAgent: "orchestrator", defaultModel: {providerID,id,variant?} \| null, templates: [{name,prompt}] } }`（存于 `blueprint.json` 的 `settings`；旧数据无该字段或字段损坏时逐项回落默认值：`orchestrator` / `null` / `[]`；旧存储里已保存的 `defaultAgent`（例如 `build`）保持不变，只改新默认） |
| `PATCH /settings` | `{defaultAgent?, defaultModel?, templates?, directory?}`（任意子集，未传的字段保持不变） | `200 { settings }`（返回保存后的完整设置）。`defaultAgent` 校验同 `POST /nodes`（不存在/内部 agent/非字符串 → `400 invalid-agent`）；`defaultModel` 为 `null` 或 `{providerID,id,variant?}`，校验同 `POST /nodes`（`400 invalid-model` / `400 invalid-variant`，含 hundsun_ai `medium` 拦截）；`templates` 为数组，最多 20 条，每条 `name` 非空且 ≤80 字符、`prompt` 非空（名称/内容会去除首尾空白），否则 `400 invalid-templates`。**任一校验失败即整体不保存**。可选 `directory` 只用于这次校验向哪个项目取 agent/模型列表（缺省为服务进程家目录），不会被保存 |
| `POST /nodes` | `{title, prompt, parentId?, directory?, description?, model?: {providerID,id,variant?} \| null, agent?}` | `201 { node }`（自动分配该目录下一个编号 `number`（N<number>，删除/回收站/方案占号过的号不复用），并重写该目录 `.blueprint/分工表.md`）。`parentId` 为 `string \| null`：缺省/`null` = 根节点，指向已有节点时建立父子关系，指向不存在节点 `400 parent-not-found`。先校验 model 与 agent 再调 OpenCode `POST /api/session` 建会话，会话 `location.directory` 取 `directory`（字符串且非空，缺省为服务进程家目录，即所选项目目录）。**显式传入优先**：非法模型 `400 invalid-model`，非法档位 `400 invalid-variant`，非法 agent `400 invalid-agent`；显式 `model: null` = 不带模型（OpenCode 默认）。**未传**时取设置里的默认值：`agent` 缺省/空白 → `settings.defaultAgent`（出厂 `orchestrator`）；`model` 缺省 → `settings.defaultModel`。**默认值失效不会卡住建节点**：回落 OpenCode 默认模型 / `orchestrator`（节点记录 `model: null`） |
| `PATCH /nodes/:id` | `{title?, prompt?, description?, flag?, position?: {x:number, y:number} \| null}` | `200 { node }`；`position` 为数字对象时保存手动位置（落盘 `blueprint.json`），`null` 清空回自动布局，其它形状 `400 invalid-position` 且不改动任何字段；`flag` 只接受数字 `0`/`1`/`2`（无/黄/红），其它值（如 `3`、`-1`、`"x"`、`"1"`、`null`）`400 invalid-flag` 且不保存；`title`/`description` 变更会重写该目录 `.blueprint/分工表.md`；未知节点 `404 node-not-found`。不改 model/agent（切换模型用 `POST /nodes/:id/model`，切换节点类型用 `POST /nodes/:id/agent`） |
| `POST /nodes/:id/model` | `{model: {providerID,id,variant?} \| null}` | `200 { node }`；非 null 时校验后转发 OpenCode `POST /api/session/{sid}/model`，成功才更新存储（节点无会话时只更新本地记录）；`null` 恢复默认：仅清空本地记录（OpenCode 没有清空会话模型的接口，会话实际模型以 OpenCode 为准） |
| `POST /nodes/:id/agent` | `{agent}` | `200 { node }`；校验 agent 存在且非内部 agent（否则 `400 invalid-agent`），转发 OpenCode `POST /api/session/{sid}/agent`，成功才更新存储（节点无会话时只更新本地记录）；未知节点 `404` |
| `DELETE /nodes/:id` | | `200 { ok: true }`（保留 OpenCode 会话） |
| `POST /nodes/:id/start`（`/retry` 同） | | `200 { ok: true }` 或 `{ ok: true, alreadyRunning: true }`。消息走统一注入：首次发【开场】+【开工】（`hasRun=false`），之后发【继续】；节点 `prompt` 非空时接在【开工】/【继续】之后（为空时只发注入块）；关系快照变了会先加【结构变了】块（见下） |
| `POST /nodes/:id/stop` | | `200 { ok: true }`（OpenCode `interrupt`） |
| `POST /nodes/:id/say` | `{text}` | `200 { ok: true }`；消息同样走注入前缀；用户开口会把该节点 pending receipts 标为 answered |
| `GET /nodes/:id/messages` | | `200 { messages: [{id,role,text,tools,time?,cost?,tokens?}] }`（最近 100 条） |
| `POST /start-all` | | `200 { ok, results: [{id,title,ok,alreadyRunning?,error?,detail?}] }`。**有限并发**：所有带会话的节点按画布顺序进入一个并发上限为 4 的池子；`results` 顺序始终与节点顺序一致，单个失败不中断其余；开始前只查一次 `/api/session/active`，已在运行的节点记 `alreadyRunning: true` |
| `POST /stop-all` | | `200 { ok, results }`，同一套并发池（上限 4），语义同上 |
| `POST /tools/propose-nodes` | `{sessionId, nodes}` | 插件/内部工具入口，按原版 `propose_nodes` 校验：`nodes` 非空数组；每项 `key` 必填不重复；新节点 `name`、`type`（OpenCode `/api/agent` 过滤后列表，内部 agent 拒绝）、`description`（≤25 字）；`node` 写已有节点编号（`N3`/`3`）表示改/删（`delete:true`，不能删自己或自己上游）；`after` 写同方案 key 或已有节点编号（省略=接在提案节点后，成环报错）。新节点在提议时按提案节点目录分配编号并占号（不复用）；同提案节点旧 pending 方案变为 `replaced`。成功 `200 { ok:true, text:<原版回执文案（方案 F<号> …）>, proposal }`；非节点会话 `404 { ok:false, error:"这个会话不是 Blueprint 的节点" }`；校验错误 `400 { ok:false, error:<中文错误> }` |
| `GET /proposals` | 可带 `?all=1` | `200 { proposals:[{id,number,label,status,proposerNodeId,proposerSessionId,proposerNumber?,proposerTitle?,directory,createdAt,decidedAt?,items:[{key,kind:"new"\|"edit"\|"delete",nodeNumber?,numberLabel?,nodeId?,delete?,name?,type?,description?,after?,targetTitle?}],result?}] }`，默认只返回 `pending`，`?all=1` 返回全部（`pending/confirmed/rejected/replaced`） |
| `GET /proposals/:id` | `id` 可为方案 id / `F1` / 数字 | `200 { proposal }`；不存在 `404 proposal-not-found` |
| `POST /proposals/:id/confirm` | | 按 items 执行：新节点 `POST /api/session` 建会话（`title=name`、`agent=type`、`location.directory=提案节点.directory`，不启动、`prompt=""`），按 `after`（key→同方案新建节点 / 编号→已有节点 / 无→提案节点）设 `parentId`；改节点（name→title、description、type→agent 并同步 OpenCode 会话、after→parentId）；delete 软删入回收站（保留编号）；方案 `confirmed`；向 `proposal.directory` 的 `.blueprint/决策记录.md` 追加 `方案 F<号> 已确认` 及新建/修改/删除的节点编号、名字与父节点；重写 `.blueprint/分工表.md`；清提案节点 pending receipts。`200 { ok:true, proposal, created:[{key,nodeId,number,title}], updated:[{nodeId,number,title}], deleted:[{nodeId,number,title}] }` |
| `POST /proposals/:id/reject` | | `200 { ok:true, proposal }`；方案 `rejected`，已占编号不复用；向 `proposal.directory` 的 `.blueprint/决策记录.md` 追加 `方案 F<号> 已拒绝` 及方案项摘要（key / kind / 编号 / 名字） |
| `PATCH /proposals/:id` | `{items:[{key,kind:"new"\|"edit"\|"delete",name?,type?,description?,after?,nodeId?,nodeNumber?}]}` | 面板改/加/撤方案项（仅 `pending` 方案）：校验同 `propose_nodes`（key 唯一；new 的 name/type/description≤25 字/after；edit/delete 指向已有节点；成环、接在要删节点后、edit 接自己后报错）；new 项沿用旧方案同 key 已占编号，新 key 分配新编号并写回 `numberSeq`（被撤 key 的号不回收）；`200 { ok:true, proposal }`；非法 `400`；已确认/拒绝/替换 `400 proposal-not-pending`；不存在 `404 proposal-not-found` |
| `POST /tools/pass-note` | `{sessionId, to, text, reply?}` | 给同目录节点（`to` 支持 `N3`/`3`/nodeId 兼容）递纸条并立即送：模板【纸条】`{谁}递来一张纸条：…`，`reply` 时附【纸条要回】；目标运行中 `delivery:"steer"`，空闲直接 prompt 叫醒。成功 `200 { ok:true, text:"纸条 P<号> 送到 <to> 了。…" }`（`reply` 时附「它这一轮做完，最后说的话会送回给你。」）；校验错 `400 { ok:false, error }`；送达失败记 `void` 返回 `502 { ok:false, error:"纸条没送到 …" }`；非节点 `404` |
| `GET /notes` | | `200 { notes:[{id,number,label,fromNodeId,fromNumber,fromTitle?,toNodeId,toNumber,toTitle?,text,reply,status:"delivered"\|"replied"\|"void",createdAt,deliveredAt?,replyText?,repliedAt?}] }`（按纸条号） |
| `GET /receipts` | | `200 { receipts:[{id,nodeId,nodeTitle,nodeNumber,number,numberLabel,kind:"answer"\|"confirm",text,createdAt}] }`，只列可见节点的 `pending` 收件（按创建时间） |
| `POST /nodes/:id/receipts/reply` | `{text}` | 清该节点所有 pending receipts 为 `answered` 并送【用户回了】（`问`=pending 收件原文，`回`=text；运行中 `steer`，空闲 prompt）；向节点目录 `.blueprint/决策记录.md` 追加 `回复 N<号>「节点名」的问题` + 原问题 + 用户回复；`200 { ok:true }`；无 pending `404 receipt-not-found` |
| `POST /nodes/:id/receipts/ack` | | 清该节点 pending receipts 为 `acked`（「定」看过即完成，不发消息）；`200 { ok:true, acked: <数量> }` |

环境变量（宿主设置）：`OPENCHAMBER_SERVICE_PORT`、`OPENCHAMBER_SERVICE_TOKEN`、`OPENCHAMBER_SERVICE_DATA_DIR`。

> 节点版本浮层（前端已按契约接入，版本数据模型由 service 版本实现提供）：`GET /state` 节点带 `versions` / `versionCount` / `currentVersion`；`GET /nodes/:id/versions` → `{ versions, currentVersion }`；`POST /nodes/:id/versions` 手动新开一版（清指针、旧版保留，下次 start 建新会话成为 v(n+1)）；`POST /nodes/:id/versions/switch { number }` 切版本。字段缺失时面板按单版本 `v1` 当前会话容错；切换接口 404 时浮层内显示错误不崩溃。

### 父子机制（Blueprint 2.0：propose_nodes / pass_note / 收件 / 注入 / 文件协议）

- **插件**：manifest `openchamber.contributes.opencodePlugin: "plugin"`，入口 `plugin/index.js`（自包含 V2 插件，无 import）。全局注册 `propose_nodes`、`pass_note` 两个工具（说明与参数 schema 取自原版 `工具.md` / `分工工具.js`）。`execute` 用 `OPENCHAMBER_AGENT_TOOL_URL` 的 origin 调 `POST /api/guests/blueprint/service/request`（body `{method:"POST", path:"/tools/propose-nodes"|"/tools/pass-note", body:JSON}`），把 service 返回的 `text`/`error` 作为 `content` 返回，`metadata.blueprint.ok` 标成功与否，不抛异常。非 Blueprint 节点会话由 service 返回「这个会话不是 Blueprint 的节点」错误文本。
- **编号**：每个节点在其项目目录内有一个整数 `number`（显示 `N<number>`，从 1 起递增），存于节点与回收站；`blueprint.json` 的 `numberSeq: { [directory]: 最大已分配 }` 持久化（并参考回收站与方案占号），删除/拒绝/替换方案释放出来的号永不复用；旧数据加载时按目录 `max+1` 补齐并落盘。
- **方案**：`blueprint.json` 的 `proposals`、`notes`、`receipts` 数组；每份方案 `number` 递增（显示 `F<number>`）。确认才真正建/改/删节点；新建节点目录强制跟随提案节点目录；建了不开工。`PATCH /proposals/:id` 支持面板改/加/撤方案项（见接口表）。面板：顶栏「方案 (N)」打开待确认方案弹层（确认/拒绝/编辑：改名字/简介/类型/接在谁后面，撤除某项，添加节点项），画布上 pending 方案的新建项画成虚线灰节点（不可拖拽/不可选中，点击打开方案弹层）。
- **纸条**：发送即到（`POST /api/session/{sid}/prompt`，运行中带 `delivery:"steer"`）；目标节点一轮结束（SSE `session.idle`，每轮只处理一次，`execution.succeeded` 不重复触发）时：取该节点最后一条 assistant 文本（截 4000 字）→ 所有 `delivered && reply && 未回` 的纸条置 `replied` 并向发送节点发【纸条回话】（发送节点运行中 `steer`，否则 prompt 叫醒）。
- **收件（答/定）**：同一轮结束处理时取最后一条 assistant 消息的最后一段：含 `?`/`？` → `answer`，否则 `confirm`（空文本当 `answer`），写入 `receipts`（同一节点只保留一件 pending，新的一轮替换旧的）；同时取第一段压成一行 ≤80 字写回节点 `lastNote` 并入分工表。收件箱弹层的「节点收件」区：`答` 卡是问题卡片（左侧强调条 + 问题气泡、显示完整问题文本），下方有三个快捷回复按钮「可以，继续」「先别做」「收到」——点击只把短语填入回复框（可改后再点「回复」/Ctrl+Enter，不会直接发送），草稿存在 `receiptDrafts` 里，1.5s 轮询重绘不会冲掉；`定` 卡仍是「知道了」（`POST /nodes/:id/receipts/ack`）。
- **文件协议**（写入节点所属项目目录，`node:fs/promises`）：`.blueprint/分工表.md` 在结构/近况/标题/类型变化后重写，格式照原版 `分工表.js`（按 `parentId` 树排、每节点一行 `- N1「名字」（type，接在 N0「父」后面）：近况或简介`，缩进 2 空格）；`.blueprint/节点/N<number>.md` 只读用于开场注入（也兼容 `N<number>-*.md`），不自动创建；`.blueprint/项目记忆.md` 存在时一并注入，并可在面板「项目 brief」编辑或由新建节点的 brief 字段写入（只写空白/不存在的记忆，不覆盖已有内容）；`.blueprint/决策记录.md` 由服务端追加（`appendDecisionRecord`，`appendFile` UTF-8，`.blueprint` 不存在则创建，文件不存在时先写 `# 决策记录` 标题；每条 `## <本地时间 YYYY-MM-DD HH:mm:ss> <标题>` + `- ` 条目；写失败只 `console.warn`，不影响主操作）。记录事件：方案确认（`方案 F<号> 已确认` + 新建/修改/删除的编号、名字、父节点）、方案拒绝（`方案 F<号> 已拒绝` + items 的 key/名字/编号摘要）、回复「答」类收件（`回复 N<号>「节点名」的问题` + 问 + 回）。摘要是追加，不覆盖已有内容。
- **注入**（统一走 `sendPromptToNode`）：节点第一次收到 prompt 时最前拼【开场】（原版 `开场.md` 正文：类型/位置/文件夹/节点文件/项目记忆，并附 `【分工表】` 全文）；若该目录 `.blueprint/决策记录.md` 存在且非空，在【开场】正文（含【项目记忆】）之后、【分工表】之前追加 `【决策记录】\n<全文>`，超过约 4000 字时只保留末尾 4000 字并注明截断（记录只随首次开场注入，后续【结构变了】不带）。之后每次发送前比较关系快照（`位置Of` 四行 + 该目录分工表文字 hash）与节点 `seenRelationKey`，不同则在消息前拼 `【当前关系】\n【结构变了】` 块（位置四行 + `【分工表】` 全文），发送成功后更新快照。首启 send 用【开工】（`开始`），再次用【继续】（`继续`），有原 `prompt` 时接在后面。注入块带 `【段名】` 标题，段体照原版提示词原文；原版节选会去掉段名，这里保留标题便于会话里辨认。

### 批量启动/停止为什么是「并发上限 4」

`/start-all`、`/stop-all` 以前是逐个 `await`：N 个节点要等 N 次 OpenCode 往返，节点一多就容易撞上页面 `serviceRequest` 的 20 秒上限。现在改为固定 4 个 worker 的简单池子，而不是 `Promise.allSettled` 全部并行，原因是：

- OpenCode 对**同时到达**的 prompt/interrupt 承受力有限，几十个会话一起发请求会明显拖慢甚至被拒；4 个在途既能把总耗时压到约 `ceil(N/4)` 轮，又不会一下子压垮它。
- 池子实现很小（一个游标 + 4 个 worker），结果按下标写回，所以响应里 `results` 的顺序、`ok` 语义、失败不中断都和以前完全一致，前端无需改动。

standalone 回归用「每个 prompt/interrupt 人为延迟 300ms」的假 OpenCode 验证：5 个节点的 `start-all` 约 0.6 秒完成（串行至少 1.5 秒），顺序保持，单个会话失败不影响其余。

## 回归测试

接口层功能回归（Node 22，纯内置模块，无第三方依赖）：

```sh
node tests/regression.mjs --mode standalone   # 临时端口/token/数据目录/临时 HOME + 进程内假 OpenCode，不碰真实 OpenCode 与真实数据
node tests/regression.mjs --mode host         # 经宿主代理 POST http://127.0.0.1:57123/api/guests/blueprint/service/request 走真实链路（默认模式）
```

- standalone：鉴权、坏请求、CRUD、父子节点、消息、say、stop、删除、重启持久化、空状态 start-all/stop-all、模型/档位、节点类型/agent、画布位置、多项目、收件箱、设置与模板、批量并发；以及父子机制（14a 编号：按目录递增、删除/占号不复用、旧数据补齐并落盘；14b `propose_nodes` 校验/回执/替换 pending/确认建改删 + 分工表 + 编号保留/拒绝；14c `pass_note` 送出与 steer、纸条回话、收件答/定替换、reply/ack/say 清除；14d 开场/继续/结构变了注入与节点文件、项目记忆、分工表；14e/14f turn-end on `execution.succeeded`；14g 冷目录 agent 列表不缓存空结果；14h 项目 brief `GET/PUT /project-memory` 往返/超限 400/开场带项目记忆内容；14i 决策记录：确认/拒绝/回复收件追加写入 `.blueprint/决策记录.md` 不覆盖已有内容、开场注入 `【决策记录】`；14j 节点 `flag` 0→1→2 落盘与非法值 400；14k `receiptKind` 随 answer/confirm 收件生成与清除；14l `POST /nodes` 的 `parentId` 父子关系与非法父节点 400；另更新 12b/12s 断言以适配注入前缀）。共 60 条。
- host：真实 OpenCode 建节点/启动/回复/say/停止/删除；`/models` 与模型/档位切换；`/agents` 与节点类型切换；节点标题统一 `reg-` 前缀，只操作自己创建的节点 id，结束后清理节点与对应的 OpenCode 会话（`DELETE /api/session/<sid>`）。若 `/state` 里存在非本轮创建的节点，`start-all`/`stop-all` 用例会 SKIP（避免启动/停止别人的节点）。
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
package.json         manifest（openchamber.contributes: panel、page、service、opencodePlugin）
plugin/index.js      OpenCode 插件（自包含 V2）：注册 propose_nodes / pass_note 工具并回连 service
panel/index.html     页面外壳，只加载 ./main.js
panel/main.ts        页面逻辑：host 接入、轮询、布局、渲染、交互
panel/styles.ts      全部 CSS（JS 注入 <style>）
panel/original-styles.ts  移植自原版 Blueprint 2.0 的节点卡片/版本叠/标记等样式（AGPL-3.0-only，文件头注明来源）
panel/main.js        构建产物（浏览器 classic IIFE）
service/main.ts      本地 HTTP service：存储、OpenCode 代理调用、消息清洗、方案/纸条/收件/注入
service/templates.ts 原版提示词原文（开场/结构变了/纸条/用户回了/工具说明）
service/main.js      构建产物（Node ESM）
tests/regression.mjs 接口层回归脚本（--mode standalone / --mode host）
```

## 已知边界（MVP）

- 画布节点默认按父子关系自动分层；拖动过的节点固定在保存的 `position` 上，不再随自动布局重排。新节点、没有 `position` 的旧节点仍按自动布局。若要恢复自动布局，当前页面没有「取消固定」按钮，可调 `PATCH /nodes/:id { "position": null }`。
- 画布平移/缩放状态（`host.storage` 的 `bp-view`）是宿主实例级偏好；存储不可用时只在本次会话生效。
- 节点状态只区分 `running` / `idle`（由 `GET /api/session/active` 对照）、`unknown`（OpenCode 不可用）；`error` 预留给后续的逐节点错误检测。
- 全部启动/停止以并发上限 4 执行（见上文）；节点很多（几十个）且 OpenCode 响应慢时，仍可能接近页面 `serviceRequest` 的 20 秒上限。
- 设置里的默认模型/默认类型只在保存时校验一次。之后模型或 agent 从 OpenCode 列表里消失，新建节点不会报错，而是静默回落到 OpenCode 默认模型 / `orchestrator`（设置弹层里该项会保留显示并带提示，方便发现并改掉）。
- 新建弹层的模型下拉在设置了默认模型后没有单独的「跟随 OpenCode」项（首项即默认模型）；想让新节点不带模型，先在设置里把默认模型改回「跟随 OpenCode」。
- 页面宽度 ≤ 640px 时详情栏改为覆盖在画布上方。
- 父子机制面板：画布灰节点（方案待确认）、顶栏「方案 (N)」弹层（确认/拒绝/编辑改加撤）、节点编号（`N1 名字`）与详情栏编号/类型/简介/近况、收件箱「节点收件」区（答→问题卡片 + 快捷回复（只填入输入框）+ 回复、定→知道了）均已实现；项目 brief 可在顶栏「项目 brief」编辑，也可在新建节点弹层的可选 brief 字段写入（仅当目录还没有项目记忆）；决策记录（`.blueprint/决策记录.md`）在方案确认/拒绝与回复收件时追加，并在节点首次开场时注入 `【决策记录】`（超过约 4000 字只取末尾）；`GET /notes`（纸条）只有接口，面板暂未展示纸条列表与回纸条（因此纸条回复不写决策记录）；卡片的新建弹层不填 `description`（方案里的新建项可在方案编辑里改）。
- 提案新建节点的 `directory` 强制跟随提案节点目录；新建节点不带模型（OpenCode 默认）。方案里的 `delete` 只软删目标节点本身入回收站（不级联子节点）；修改已有节点允许用 `after` 改 `parentId`（与面板拖拽/原版“改不换位置”略有放宽）。
