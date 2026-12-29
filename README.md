# Blueprint

OpenChamber 本地扩展（v0.2.0）：一张「多节点 agent 画布」。每个节点对应一个 OpenCode 会话（默认 `agent: orchestrator`，可按节点选择 OpenCode agent 作为节点类型），可以单独或批量启动、停止、发消息、看消息。支持多项目、原版 Blueprint 2.0 内核（每项目 `系统文档\信息.db`）、树状/横排画布与「流程图」视图（`.blueprint\流程图.json` 定义阶段、核验台、评审与任务类型路线）。

- 侧栏面板 + 全屏页面（`contributes.panel` + `contributes.page: true`，同一份 `panel/index.html`）
- 全部数据经 `host.serviceRequest` 走本扩展的本地 service（Node，HTTP JSON），页面不直连网络
- service 通过 OpenChamber 桌面本地代理（`~/.config/openchamber/settings.json` 的 `desktopLocalPort`，不硬编码）调用 OpenCode API
- **连内核也搬**：原版 Blueprint 2.0.10 的内核（节点/连线/版本/事件/方案/纸条/收件/回收站/分工表/注入/记忆，位于 `service/内核/`、`service/记忆/`、`service/页.js`、`service/看得到.js`、`service/快照.js`、`service/会话器.js`）搬进本扩展；节点等数据每个项目一份 SQLite，存于 `<项目目录>/系统文档/信息.db`（`node:sqlite`），`service` 只保留 OpenCode 会话适配、HTTP JSON 接口与旧数据迁移
- `$OPENCHAMBER_SERVICE_DATA_DIR/blueprint.json` 只保留设置（`settings`）、已知项目列表（`directories`）与空数组键 `nodes/trash/proposals/notes/receipts: []`；旧数据启动时自动迁入各项目 `系统文档/信息.db`（原文件先备份为 `blueprint.pre-migration.bak.json`）
- 提示词模板在扩展根目录 `提示词/`（`页.js` 相对定位，改文字不用重启）

## 致谢与引用

- 交互形态参考：[wbohui123-sys/blueprint](https://github.com/wbohui123-sys/blueprint)（DeepSeek Harness 的 Blueprint 2.0 多智能体画布，AGPL-3.0-only）。
- 扩展机制基于 OpenChamber 官方 SDK [`@openchamber/sdk`](https://docs.openchamber.dev/sdk/)。

## 移植来源与许可证

- **移植来源**：面板节点卡片的 UI 样式、DOM 结构、图标与版本叠浮层移植并改写自 [`@wbohui123/blueprint`](https://github.com/wbohui123-sys/blueprint) 2.0.10 的 `blueprint-canvas` 等包（`节点身份.css`、`工程蓝图.css`、`当前运行.css`、`版本叠.js`、`client.js` 等；原包许可 `AGPL-3.0-only`）。原版权归原作者 `wbohui123-sys` 所有；搬运并改写的样式集中在 `panel/original-styles.ts`（文件头部保留来源与许可说明）。
- **内核搬运**：`service/内核/`（含 README）、`service/记忆/`、`提示词/`、`service/页.js`、`service/看得到.js`、`service/快照.js`、`service/会话器.js` 来自同上 [`@wbohui123/blueprint`](https://github.com/wbohui123-sys/blueprint) 2.0.10 的 `defaults` 包（原包许可 `AGPL-3.0-only`），按本扩展的 OpenCode 适配改写：`service/外部agent/目录.js` 用 OpenCode agent id 作为节点类型、`Agent按类型` 留空；`会话器.js`、`看得到.js` 去掉外部 worker/专家大师宿主依赖；`节点.js`/`方案.js` 改用本目录的节点类型校验；`service/会话事件.js` 未搬运。原版权归原作者 `wbohui123-sys` 所有。
- **许可证**：本仓库当前以 **AGPL-3.0-only** 发布（根目录 `LICENSE` 为 AGPL-3.0 全文，`package.json` 的 `"license": "AGPL-3.0-only"`）。此前已提交/发布的旧版本为 MIT；许可证变更不回溯到旧提交，当前仓库及之后版本按 AGPL-3.0-only 执行。

## 版本记录

### 0.2.0（2026-12-28）

首个公开同步到 GitHub 的完整版本（取代早期 0.1.0 MVP；许可证 AGPL-3.0-only）。

- **内核**：原版 Blueprint 2.0.10 内核搬运（节点/版本/事件/方案/纸条/收件/回收站/分工表/项目记忆/会话器/看得到/提示词），每项目一份 SQLite 存在 `<项目>\系统文档\信息.db`；`blueprint.json` 瘦身为设置 + 已知项目 + 项目元数据；旧数据自动迁移备份。
- **界面**：纸面/墨色侧栏、项目列表（编辑/星标/删除/配置流程图）+ 模板区、悬浮工具条、待确认条、详情/对话/composer、状态色与完成状态词、版本叠、方案灰卡、收件箱、回收站、项目 brief、设置。
- **项目与会话**：项目父会话 `Blueprint · <项目名>`，节点会话折叠挂在父会话下；`POST /projects/open` 打开已有项目（含 DSH/原版 Blueprint 项目）；删除项目同时删除其 OpenCode 会话，回收站恢复自动清理失效会话指针；跨宿主兼容（`类型=普通`→orchestrator、DSH 会话/失效会话自动重建、无效模型回落默认、`.blueprint\节点\N??.md` 取 prompt）。
- **待处理**：待确认条/收件箱跟随项目筛选（`GET /inbox|/receipts?directory=`），「全部项目」时每条带项目名标签。
- **画布**：自动布局方向切换（竖排默认 / 横排从左到右，`localStorage['blueprint.canvas.direction']`），横排连线父右→子左，待确认灰卡随方向；拖动位置持久化。
- **流程图视图**：通用流程定义文件 `.blueprint\流程图.json`（开始/分诊/阶段+节点+核验台+额外门禁/横切评审/任务类型路线）+ 界面「配置流程图」面板，接口 `GET/PUT /flow`；旧 `.blueprint-flow\config.json` 只读兼容；流程图可拖动（仅视图内存位置），进入/切路线/切换项目自动重排。
- **测试**：`tests/regression.mjs` standalone 79 条 + host 回归 12 passed / 1 skipped。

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

- 画布布局（原版浅色纸面改版）：左侧约 272px 白色项目侧栏 + 右侧全屏画布；详情栏打开时夹在侧栏与画布之间（左对齐）。画布左上悬浮：黑色方 `B` logo（点一下展开/收起项目侧栏）、`项目列表` 按钮，以及白色细边框悬浮工具条（黑色 SVG 图标 + 中文标签，紧凑直角）：`新建独立节点`（＋）、`全部启动`（▶）、`全部停止`（■）、方向切换钮（当前 `横排`/`竖排`，点一下在从左到右 / 从上到下自动布局之间切换并重排+改连线方向+自动适应画布；偏好存 `localStorage['blueprint.canvas.direction']`，`'横'` 才横排，默认竖排）、`方案 (N)`、`回收站 (N)`、`收件箱 (N)`（N 为所有节点待处理项总数 = `/state.inboxCount`，点开列出全部节点的权限请求与表单，答复后即时移除，空时显示「收件箱是空的」）、`项目 brief`（编辑所选项目的 `.blueprint/项目记忆.md`，见下）、`设置`、`LIVE N`（正在运行的节点数）。工具条窄宽度自动换行；出错或服务不可用时顶部出现错误条。
- 项目侧栏（图 1 风格）：顶部「最近」分组从 `GET /projects` 读取：`全部项目` 行 + 项目卡片（粗体显示名 + 灰色描述/路径·节点数）；右侧三个小图标：✎ 编辑项目显示名与描述（`PATCH /projects { displayName, description }`）、☆/★ 切换星标（`PATCH /projects { starred }`，星标项目排在最前）、🗑 删除项目（二次确认后 `DELETE /projects { directory }`：把该项目下所有节点软删进回收站，并同时删除该项目的 OpenCode 会话（节点当前/历史版本/回收站节点的会话 + 项目父会话），不删磁盘文件/项目元信息其它字段；回收站节点可恢复，但恢复后失效会话的指针会被清掉，需要重新开始会话并会自动重建父会话）。点击项目卡片按该目录筛选画布（`PATCH /projects { touch:true }` 更新最近打开时间），选中项黑框 + 左侧黑条；超过 5 个项目时列表下方显示「还有 N 个」折叠展开。窄宽度（≤760px）侧栏改为覆盖在画布上，选完项目自动收起。
- 模板区（侧栏「模板」分组）：复用 `settings.templates`；`＋ 新建模板` 占位卡打开小弹层（名称 + 内容，保存走 `PATCH /settings { templates }`），模板卡片显示名称 + 内容首行摘要，点击卡片打开「新建独立节点」弹层并预选该模板；右侧 ✎ 打开设置弹层、🗑 确认后删除该模板。
- 待确认浮动条（图 2）：存在 pending 收件或 pending 权限/表单时，在画布左上（工具条下方）出现白色细边框卡片，头部 `待你 N`（待处理总数）与 `待确认 K`（其中 `kind=confirm` 的收件数）。每行：小方块 + `N3「名字」→` + 右侧 `×`；点行选中对应节点并打开详情（权限/表单待办同时展开暂停/表单区），点 `×` 仅在本次会话隐藏该条提醒（sessionStorage 按条目 id 记录，收件箱里仍在；新收件照常显示）。没有待处理项时不显示。
- 项目：每个节点带一个项目目录（`directory`，创建时选择，缺省为服务进程家目录）。侧栏选择某个项目后画布只显示该项目的节点，选「全部项目」显示全部；被筛选项目暂无节点时画布显示对应空态提示。
- 每个项目目录懒创建一个 OpenChamber 项目父会话（`Blueprint · <目录名>`，`agent:"build"`，见 service 接口）；节点会话创建时挂在父会话下（`POST /api/session { parentID }`），OpenChamber 侧栏会把节点会话折叠在父会话下；旧数据/已有节点会话不补建也不改挂（OpenCode 的 update session 不支持改 parentID），只有新建节点、方案确认新建节点、清指针后的新版本会话才挂父会话。删除项目（`DELETE /projects`）会连同父会话一起删除并清掉 `openchamber父会话` 键与 `projectMeta.parentSessionId` 镜像；之后恢复节点再点启动/继续会按需重建新的项目父会话。
- 画布：节点卡片按原版 Blueprint 2.0 紧凑节点卡（`200x88`，白底直角、1px 墨线/状态边）渲染，按父节点分层自动布局，支持两种方向（工具条方向钮切换，偏好存 `localStorage['blueprint.canvas.direction']`，值 `'横'` 才横排，默认/其余值为竖排）：排序（横竖排共用）：节点编号 `node.number` 升序（`N0`=0；缺失时解析 `numberLabel`，仍缺失排最后），相同按 `createdAt`、再按 `id` 稳定兜底（DSH 导入常同一 `createdAt`）。**竖排**（默认）从上到下 tidy 树：`y = PAD + depth * ROW_STEP(160)`（层=行），`x` 用叶子列分配法（后序 DFS、子按排序给叶子 `colCursor++`，列 `x = PAD + col * COL_STEP(280)`；非叶节点 `x = (首子 x + 末子 x) / 2` 居中于子节点范围，父在子中间、子树不与其他父节点错位；共享子/成环用 visited/visiting 防御，孤立节点当叶子，未被根到达的节点按排序补作根），父子连线为父卡底中点 `(x+CARD_W/2, y+CARD_H)` 到子卡顶中点 `(x+CARD_W/2, y)` 的正交折线（中间 y 处横移）；**横排**从左到右，`x = PAD + depth * COL_STEP(280)`（越深越往右），同层沿 `y` 用叶子行分配法（后序 DFS 给叶子 `rowCursor++`，行 `y = PAD + row * ROW_STEP(160)`；非叶节点 `y = (首子 y + 末子 y) / 2` 居中于子节点范围；共享子/成环用 visited/visiting 防御，孤立节点当叶子），父子连线从父卡右缘中点 `(x+CARD_W, y+CARD_H/2)` 三次贝塞尔到子卡左缘中点 `(x, y+CARD_H/2)`（`dx = max(40, |x2-x1|)`，控制点 `(x1+dx/2, y1)`、`(x2-dx/2, y2)`）；待确认方案 ghost 卡竖排向下、横排向右（`+COL_STEP`，同父多子按 `ROW_STEP` 沿 y 错开）。手动拖动/保存的 `position` 为绝对坐标，不随方向切换重排。卡片结构：
  - 左侧整卡高状态条（宽 20px，原版 `node-status-mark`）：`idle` 灰 `#B4B4B4` + `−`；`running` 湖蓝 `#4DBDD6`（纸底 `#F1FAFD`、边线 `#7CCDE0`、深色图标/三格波跳动 `ld-wave`）——只把运行态从浅绿改为湖蓝，其它状态不变；`done` 深绿 `#14A177` + `✓`；`attention` 橙 `#F2601C` + `!`/`?`（`待确认` 借 `wait` 琥珀色 `#E9A100` + `!`）。状态色全部取自原版 token（`--st-*-rail/ink/line/paper`）；`styles.ts` 里表示执行中的小点（`.bp-dot[data-status="running"]`、live 连线、实时输出）也改为湖蓝 `--bp-run`。
  - 顶行（浅灰底 `#F0F0F0`）：左边等宽大写「节点类型 + 编号」（如 `ORCHESTRATOR N3`）；右边两个小方按钮：换类型（`⇄` SVG，弹出 `/agents` 类型菜单，选择后调 `POST /nodes/:id/agent`；菜单在画布层渲染，1.5s 轮询不打断）、删除节点（垃圾桶 SVG，软删入回收站）。
  - 名字行：粗体节点名称（截断）；右侧操作钮组：红旗标记（三态循环 无→黄→红→无，调 `PATCH /nodes/:id { flag }`；黄/红时卡片外圈显示同色标记框）、版本按钮（`v{currentVersion}`，仅 `versionCount > 1 || currentVersion > versionCount` 时显示）、`▶`/`■` 启动/停止（调用现有 `POST /nodes/:id/start`（失败态走 `/retry`，同一处理）/ `stop`）。
  - 下行：摘要（`lastNote || description || prompt || （无任务描述）`，最多两行）；右下角状态词：`执行中`（running）/ `待批准`（waiting）/ `失败`（error）/ `等待指令`（idle 且未跑过）/ `待回答`（idle 且已跑过 + 最新 pending 收件为 answer）/ `待确认`（confirm）/ `完成`（已跑过无待收件）/ `空闲`（兜底）。
  - 卡片左上方外侧六点拖动柄 `⋮⋮`（原版样式 2×3 圆点小方块），只按住它才能拖动卡片；右侧竖排 `+` / `-`、卡片下方居中 `+` 为原版 18px 直角方钮：`+` 打开新建节点弹层并预填父节点为该节点、项目目录为该节点目录（弹层顶部显示「接在 N?「名字」后面」提示，创建后不启动）；`-` 与卡片垃圾桶按钮都走现有软删/回收站流程。
  - 版本浮层（原版版本叠）：点击版本钮在卡片位置叠出会话版本卡，显示 `vN`、创建时间、`正在用` / `在后台跑`、标题（`第 N 版的对话` 或版本标题）与 `最后动 刚才` / `图上现在用的就是这一版` / `停在这里一会儿就切到这一版`；右侧 `↑ n/N ↓`、小方块点、滚轮、`↑↓` 翻；焦点停在非当前版 650ms 自动调 `POST /nodes/:id/versions/switch { number }` 切换并提示「`{名字}` 换成了第 `{n}` 版」；Esc 或点暗幕收起。浮层底部「新」卡（`当前会话尚未开始`）点击/切到它时调 `POST /nodes/:id/versions`。`/state` 尚无版本字段时面板容错为单版本 `v1`（当前会话），切换接口 404 时在浮层内显示错误不崩溃。
  - 灰节点（待确认方案 ghost 卡，`.bp-proposal-ghost`）保持只读：无 `+`/`-`/拖动柄/启停/版本，点击打开方案弹层。
- 画布操作：
  - 拖拽节点：按住卡片左上方外侧的六点拖动柄拖动（按钮点击不会触发拖拽），卡片与连线实时跟随；松开后调 `PATCH /nodes/:id { position }` 保存到项目的内核库 `系统文档/信息.db`（`项目信息` 的 `独立摆放:N#`）。位移小于 4px 视为点击（仍会选中卡片）。保存失败时画布上保留新位置并显示错误条。拖动过的节点固定用其 `position` 渲染；没有 `position` 的节点仍按自动分层布局；连线端点跟随实际坐标。
  - 平移：在空白处按住拖动。画布背景网格始终铺满整个视口（空画布、只有根节点或平移/缩放后都可见），并随画布一起平移、缩放。
  - 缩放：滚轮（或 Ctrl+滚轮）围绕鼠标位置缩放；右下角紧凑白色控件 `＋ 100% － 适应`（`+`/`−` 围绕画布中心步进 10%，范围 40%–180%；`适应` 或双击百分比自动缩放到能看全所有节点，已经能看全时重置 100%；项目筛选生效时只框可见节点）。工具条方向切换钮（显示当前 `横排`/`竖排`、对应方向图标、title「现在从左往右排，点一下改成从上往下」/「现在从上往下排，点一下改成从左往右」、`aria-pressed`）只切换自动布局方向并写 `localStorage['blueprint.canvas.direction']`，随后强制重绘画布并 `fitView()`；**不再**清手动拖动/保存的位置（手动位置保持绝对坐标不变）。
  - 平移与缩放状态存在 `host.storage` 的 `bp-view` 键里，刷新后恢复（存储不可用时忽略，只在本次会话生效）。
- 流程图视图（顶部工具条 `流程图` 按钮，仅当选中具体项目且该项目有流程定义（`.blueprint\流程图.json` 合法，或回退 `.blueprint-flow\config.json` 的 `nodeRoles`）时显示/启用；按钮 `aria-pressed="true"` 表示处于流程图视图，点击在「画布视图（树/横竖排）」↔「流程图视图」切换）：布局由规范化流程定义驱动——第 0 列 `start`、第 1 列 `triage`、之后按 `stages` 顺序每阶段一列（上 `node` 工程师 `y=32`、下 `gate` 核验台 `y=156`，`extraGates` 各占再下一行 `y=280, 404, …`；列标题在上方），最后一列虚拟「结束 · 归档」卡（只读不可选，`pointer-events:none`）；`reviews` 作为横切评审排在阶段列下方一行并排（左侧「横切评审」行标题，卡下方标注 `label（hint）`），不连主链。节点编号（如 `N2`）按当前项目可见节点的 `numberLabel` 匹配，找不到（已删）不画该卡，连线从上一张存在的卡跨过。左下角任务类型切换条来自 `flow.routes`（仅流程图视图显示；没有 `routes` 时隐藏，此时为单一路线、全部阶段与额外门禁激活）：路线 `stages` 包含的阶段激活，其余阶段列保留原位但卡片灰显（`.bp-flow-skipped`：`opacity` 降低 + 虚线边框 + 角标「本路线跳过」，仍可点击）；`routes[].gates` 列出的额外门禁才激活，其余灰显 + 灰虚线；切换路线只改视图变量（不写任何项目数据、1.5s 轮询不重置）并重新自动排版 + `fitView()`。连线（流程图自己的链关系，不是 `parentId`，复用 `edgesEl`/`.bp-edge`，运行中端点 `bp-edge-live`）：主链 `start → triage → 第一个激活阶段 → … → 最后一个激活阶段 → 结束` 水平三次贝塞尔（`dx = max(40, |x2-x1|)`）；阶段内 `node → gate → extraGates` 竖向贝塞尔；跳过阶段的阶段内连线/未激活额外门连线为灰虚线 `.bp-flow-edge-skipped`。渲染复用现有画布容器（`canvasInner`/`nodesEl`/`edgesEl`/平移缩放/`renderedPositions`/`fitView`）与 `buildCard`（状态词/颜色/待确认数/点击选中详情/启停/换类型/删除/版本/收件等交互全保留）；**流程视图可拖动卡片**：拖动只改内存里的 `flowLocalPositions`（不写服务端 `position`、不影响画布视图），连线按拖动后的坐标实时重画；进入/退出流程图视图、切换任务类型路线、切换项目、`/flow` 定义变化（含配置面板保存）都会清空 `flowLocalPositions` 并按当前路线自动排版 + `fitView()`。流程视图下不画待确认方案 ghost 卡、隐藏「横排/竖排」方向钮与「新建独立节点」按钮（`layoutDirection` 与画布手动位置保留）；「全部启动/停止」「收件箱」「方案」「回收站」「项目 brief」「设置」照常可用；切回画布恢复原布局。切换项目重新拉 `/flow`，切到「全部项目」或无流程定义的项目自动退回画布视图。
- 流程图配置面板（侧栏每个项目行操作区的小图标按钮，`title="配置流程图"`；任何具体项目都可用，不依赖已配置）：打开时读取 `GET /flow?directory=<项目>` 预填（若当前是旧 `.blueprint-flow/config.json` 来源，也预填其转换结果并提示「保存后写入 `.blueprint\流程图.json`，以后以新文件为准」）。字段：开始节点、分诊节点（下拉=该项目节点，按编号排序，首项「（无）」）；阶段列表（可增/删/上移/下移）：阶段名称（必填）、工程师节点（必填）、核验台节点（可选）、额外门禁（可多行：门禁名称 + 门禁节点）；任务类型路线列表（可增/删/上移/下移，可留空=走全部阶段）：路线名称、包含阶段 checkbox（按阶段）、启用额外门禁 checkbox（按全部额外门禁）；横切评审列表（可增/删）：评审名称、提示（可空）、节点（必填）。阶段 / 额外门禁 / 路线的机器 `id` 不出现在表单里：已有配置的原 id 保留，新增项自动生成 `stage-N` / `extra-N` / `route-N`；`label` 缺省时写 id。保存 `PUT /flow?directory=`（失败在面板内红字，非法如阶段缺名称/节点会先在面板提示），成功写 `.blueprint\流程图.json` 并关闭弹层、提示「流程图配置已保存（.blueprint\流程图.json）」、重新拉 `/flow`（按钮显隐/流程图视图刷新；正在流程图视图时自动重排 + `fitView()`）；取消/×/点遮罩/Esc 关闭且不保存。弹层 DOM 只在结构性操作（增删移）时重建，1.5s 轮询不触碰弹层，文本输入不丢焦点。
- 点击卡片（非按钮区域）打开左侧详情栏（图 3 风格白底细线）：顶部紧凑行 `N3 | 名称 ✎ ×`（编号方框 + 名称 + 铅笔图标复用内联编辑 + 关闭），下一行状态点/状态词/编号与类型，简介 / 近况 / 项目路径，`运行`/`停止`/`删除节点`（删除需再点一次确认；只从画布移除，不删 OpenCode 会话），失败重试条与内联编辑表单；任务描述、模型/思考强度、节点类型、接在谁后面收进可折叠的「节点信息」分组，保留全部原有功能；保留「待它回话 / 待处理」内联收件区块与权限/表单待办区；消息列表白底黑字（user 浅灰块、assistant 直接排版、tool 小字 `[tool] name`）；底部 composer 输入框与 `↑ 发送` 按钮等高 38px（按钮 min-width 76px，圆角一致），Enter 行为为 Ctrl+Enter 发送（普通 Enter 换行）。
- 新建节点弹层：名称、模板、任务描述、项目目录（选项 = 已知项目 + 当前项目；默认 = 顶栏当前选中的项目，选「全部项目」时用宿主当前目录）、项目目标 / 规则（brief，可选）、父节点（"无（独立节点）"或已有节点）、节点类型（OpenCode agent，选项来自 `/agents`）、模型/思考强度。从卡片四周 `+` 打开时预填父节点 = 该节点、目录 = 该节点目录，并在弹层顶部显示「接在 N?「名字」后面」提示；提交时把 `parentId` 传给 `POST /nodes`，创建后不自动启动。新节点会在 OpenCode 里按所选目录建一个同名会话。详情栏的模型区下方显示「当前类型」并可随时切换（`POST /nodes/:id/agent`）。
  - **brief（可选）**：建节点成功后，若填写了 brief 且所选目录还没有项目记忆（`GET /project-memory` 返回 `exists:false` 或内容为空白），则调 `PUT /project-memory` 写入 `.blueprint/项目记忆.md` 并提示「项目 brief 已写入」；该目录已有内容时**不覆盖**，提示里说明「已有项目记忆，未覆盖（可在「项目 brief」里编辑）」。节点已创建，brief 读取/写入失败只提示、不影响节点。
- 项目 brief（顶栏 `项目 brief` 按钮）：选择项目目录（选项 = `/projects` 的项目、画布里节点的目录、宿主当前目录），加载显示 `<目录>/.blueprint/项目记忆.md` 的内容到文本框；「保存」→ `PUT /project-memory`，成功后显示「已保存（节点下次开场会自动带上）」，失败显示错误。目录还没有项目记忆时显示提示，保存即创建。编辑中的草稿不会被 1.5s 轮询或读取中的响应冲掉。
  - **模板**：下拉首项是「不使用模板」，之后是设置里保存的模板名称（按名称填入，悬停可看内容）。选中后模板内容原样填入「任务描述」，仍可随意修改；每次打开弹层都重置为「不使用模板」。没有模板时下拉禁用。
  - **默认值跟随设置**：节点类型下拉首项显示「默认（<设置里的默认类型>）」，打开弹层时预选的正是设置里的默认类型；模型下拉首项显示「默认（<设置里的默认模型>）」，有默认模型时预选它及其档位，没有默认模型时首项为「默认（跟随 OpenCode）」。直接选首项表示「不指定、由 service 按设置决定」，与预选具体项的效果相同。
- 打开已有项目（侧栏「最近」标题旁 `打开已有项目…` 按钮）：弹层输入项目文件夹绝对路径（需包含 `系统文档\信息.db`，支持 DSH / 原版 Blueprint 项目），`打开` → `POST /projects/open`；失败在弹层内显示中文错误；成功后刷新项目列表、关闭弹层并在该项目有节点时切换筛选到该项目；如果 `~/.dsh/blueprint/项目存储.json` 有项目根，弹层会列出发现的项目候选（点击填入路径）。弹层/输入不受 1.5s 轮询影响；窄宽度下按钮文字省略不破版。
- 设置弹层（顶栏 `⚙ 设置`）：
  - **默认节点类型**：下拉来自 `/agents`，即新建节点不选类型时使用的 OpenCode agent（出厂值 `orchestrator`）。
  - **默认模型 / 思考强度**：首项「跟随 OpenCode（不设置）」+ `/models` 里的模型，再配档位。设为「跟随 OpenCode」时新建节点不带模型字段。
  - **Prompt 模板**：每条一个名称输入框（最多 80 字）+ 内容文本域 + `删除`；底部「+ 添加模板」追加一条空行，最多 20 条。名称或内容为空的行无法保存（完全没填的新行在保存时自动忽略）。
  - `保存` → `PATCH /settings`，成功后关闭弹层并在顶部显示「设置已保存」；失败时弹层内显示错误条、表单保留。打开弹层总是重新读取 service 里的设置，所以别的窗口改过也能看到。
- 每 1.5 秒自动刷新状态；项目筛选保存在页面内，刷新/重绘不会把筛选重置回「全部项目」。详情栏打开时同时刷新该节点最近 100 条消息。节点列表无变化时不重绘，输入框内容不会被刷新打断。**待处理跟随项目筛选**：选中某个项目时，画布左侧待确认条、收件箱弹层（待办权限/表单 + 节点收件）与顶栏 `收件箱 (N)` 计数都只统计/请求当前项目（`GET /inbox?directory=`、`GET /receipts?directory=`；无待处理时轨道条隐藏、弹层空态、按钮 `收件箱 (0)`）；切到「全部项目」时恢复全局汇总，并在待确认条每行、收件箱每条待办与每条收件上显示项目名小标签（`/projects` 的 `displayName`，缺失时取目录 basename）；筛选变化时立即清空旧列表并重新拉取（请求带序号防旧响应覆盖），1.5s 轮询/草稿守卫/轨道条位置保持不变。`/state` 顶层 `inboxCount`/`receiptCount` 仍为全局计数。

## 主题

页面固定为原版 Blueprint 浅色纸面/墨线主题（白底、细灰线、黑字、直角/小圆角）：`--bp-bg:#F6F6F6`、`--bp-panel:#FFFFFF`、`--bp-fg:#171717`、`--bp-primary:#171717`、`--bp-run:#4DBDD6`（执行中湖蓝）、`--bp-grid:#EAEAEA`；无论宿主 `data-oc-theme` 是亮色还是暗色都保持这套浅色 token，避免宿主变量把面板拉回深色。无任何 CDN / 外链，字体走系统字体。

## service 接口

所有请求（包括 `/health` 就绪检查，宿主 SDK 契约要求 ready 请求也带鉴权）均需 `Authorization: Bearer $OPENCHAMBER_SERVICE_TOKEN`。错误统一为 `{ "error": "...", "detail": "..." }` + 相应状态码。

| 方法与路径 | Body | 返回 |
|---|---|---|
| `GET /health` | | `200 {}` |
| `GET /state` | | `200 { nodes: [{id,number,numberLabel,title,prompt,parentId,sessionId,createdAt,directory,status,model,agent,position,description,hasRun,lastNote,receiptCount}], liveCount, trashCount, inboxCount, receiptCount }`（`number` 为项目目录内递增编号 N<number>；`directory` 为节点项目目录，旧数据缺该字段时为 `null`；`model` 为 `{providerID,id,variant?}` 或 `null`=默认模型；`agent` 为 OpenCode agent id，未设置/旧数据为 `orchestrator`；`position` 为 `{x,y}` 或 `null`=按自动分层布局；`description` 为一句简介；`hasRun` 按当前会话（版本）判定：当前 session 成功 start（已记录开场）后为 true，清指针/新版本尚未开工时为 false，DSH 的 `session-<uuid>` 会话视为已跑过 true；`lastNote` 为一轮结束时写回的近况（第一段 ≤80 字）；`receiptCount` 为该节点待回答/待确认收件数；`receiptKind` 为该节点最新一条 pending 收件的类型（`"answer"`/`"confirm"`，没有则为 `null`）；`flag` 为卡片小红旗三态（`0` 无 / `1` 黄 / `2` 红，默认 `0`）；节点版本字段（契约）`versions: [{number, sessionId, createdAt, lastActiveAt?, title?, current}]`（升序）、`versionCount`、`currentVersion`（面板在字段缺失时容错为单版本 `v1`）；`inboxCount` 为 permission/form 待处理总数（语义不变）；顶层 `receiptCount` = 各节点 `receiptCount` 之和）。**DSH 跨宿主兼容**：缺少 `openchamberId:<编号>` 的节点用确定性回退 id `node-<目录sha1前8位>-<编号>`（读时计算，不写库；`locateById`/`resolveNodeRefInDb`/回收站查找都认它）；`类型` 不是 OpenCode agent（`普通`/`专家`/`dsh`/其他自带类型）时对外/建会话按 `orchestrator`，不改内核 `类型`；缺 `openchamber提示词:<编号>` 时 `prompt` 回退读 `.blueprint/节点/<编号>.md`；`model` 若 provider/model 不在 `/api/model`（例如 DSH 的 `deepseek-official`）对外为 `null`；`会话` 为 `session-…` 等非 OpenCode 会话时 `status` 正常为 `idle` 不报错）；OpenCode 不可用时 `502/503 { error, detail, nodes(全部 unknown), liveCount: 0, inboxCount, receiptCount }` |
| `GET /inbox` | 可带 `?directory=<abs>`（不传/空=全部项目） | `200 { items: [{nodeId, nodeTitle, sessionId, kind: "permission"\|"form", id, action?, resources?, message?, form?, ...}] }`：把所有有会话的可见节点（不含回收站）的待办聚合在一起；permission 条目带 `action`/`resources`/`message` 等，form 条目带 `title`/`form`（`Form.Info` 原样）；答复仍走 `POST /nodes/:id/reply`，答复成功或收到对应事件后条目立即从 `/inbox` 消失。**`directory` 筛选**：传入后按节点归属目录（`state.nodes.directory`，`path.resolve` 后比较，Windows 忽略大小写）只返回该项目的待办（权限/表单按节点会话归属；`/inbox` 本身只聚合已知 active 节点的会话，不在已知节点上的 session 本来就不会出现，指定目录时也不返回）；目录不存在/没有匹配节点返回 `200 { items: [] }`（不是 400）；不传或空串保持全局汇总 |
| `GET /projects` | 可带 `?current=<abs>` | `200 { projects: [{directory, name, displayName, description, starred, nodeCount, lastOpenedAt?}] }`：从画布节点（不含回收站）按 `directory` 去重聚合，`name` 为目录 basename（兼容旧字段）；`displayName`（为空回落 `name`）/`description`/`starred`/`lastOpenedAt` 来自 `blueprint.json` 的 `projectMeta[directory]`；已登记的 `starred` 项目即使当前 0 个节点也会列出（普通 0 节点项目不列，除非 `?current=<abs>` 带出当前项目）；排序：`starred` 优先，其次 `lastOpenedAt` 新→旧，再按 `nodeCount` 降序，最后目录路径；旧数据无 `directory` 的节点计入缺省目录（服务进程家目录） |
| `PATCH /projects` | `{directory, displayName?, description?, starred?, touch?}`（至少一项） | 更新项目元信息并持久化到 `blueprint.json` 的 `projectMeta`（保留原有 settings/directories 与迁移哨兵）：`displayName` 字符串（≤80 字，`null`/空串清除）、`description` 字符串（≤200 字，`null`/空串清除）、`starred` 布尔（取消星标即移除）、`touch:true` 更新 `lastOpenedAt=Date.now()`。`directory` 必须是已登记目录或有可见节点的项目目录（否则 `400 invalid-directory`）；缺字段 `400 invalid-project-patch`；超长/类型错分别为 `400 invalid-display-name` / `invalid-description` / `invalid-starred`，校验失败不保存。成功 `200 { ok:true, project }`（该目录完整 project 对象） |
| `POST /projects/open`（别名 `POST /projects/add`） | `{directory}` | 打开/登记一个已有的 Blueprint 项目目录（支持 DSH / 原版 Blueprint 项目）：`directory` 必填、必须是绝对路径且是存在的目录（控制字符/相对路径/不存在/不是目录分别 `400`/`404 invalid-directory`）；目录下必须有 `系统文档/信息.db` 文件，否则 `404 not-blueprint-project`（中文 detail：「这个目录下没有 系统文档\信息.db，不是 Blueprint 项目」；如果传的是 `系统文档` 目录本身会提示提供项目根目录）。合法则 `registerRoot` 写入 `blueprint.json` 的 `directories`、touch `projectMeta[dir].lastOpenedAt`，返回 `200 { ok:true, project:{directory,name,displayName,description,starred,nodeCount,lastOpenedAt}, added }`（首次 `added:true`；已登记/已有节点 `added:false` 幂等）；**不**创建 OpenCode 会话/项目父会话，也**不**改写 DSH 的节点/类型/会话/模型数据。登记后该项目有 active 节点时会出现在 `GET /projects`，点击可筛选画布节点 |
| `GET /projects/dsh` | | 可选发现接口（只读）：读取 `~/.dsh/blueprint/项目存储.json` 的 `roots`（字符串或 `{root,path,directory}` 数组）与 `defaultRoot`，在这些目录下递归查找含 `系统文档/信息.db` 的项目（跳过隐藏目录/`node_modules`/`系统文档`/`.blueprint`/`回收站`，限深度 6），返回 `200 { ok:true, roots, defaultRoot, candidates:[{directory,name,registered}] }`；文件不存在/不可读时返回空候选；不写任何文件 |
| `GET /flow` | `?directory=<abs>` | 读取项目流程定义（只读，GET 不写任何文件）。优先读通用文件 `<directory>\.blueprint\流程图.json`（若存在且合法：`stages` 非空、每项有非空 `id`/`node`、id 唯一；缺 `label` 用 id，`gate`/`extraGates`/`reviews`/`routes` 缺省省略/空数组，routes 里未知的阶段/门禁引用被过滤、缺 `id` 的路线自动 `route-N`）→ `source:"file"`；否则回退读旧 `<directory>\.blueprint-flow\config.json` 的 `nodeRoles`（Blueprint Flow V2 兼容，只读）并转换成同一规范化结构（start=`intake`、triage=`triage`、5 阶段 requirement/design/develop/test/summary（label 需求/设计/开发/测试/总结，node=`phase:<id>`、gate=`gate:<id>`，design 的 extraGates=`[{id:"data-review",label:"数据变更核验",node:"gate:data-review"}]`）、reviews=`review:critic`（独立评审 · Critic / L1/L2 启用）与 `review:judge`（L2 独立裁决 / L2 启用）、routes=内置 6 条 feature/bug/config/data/quick/design-only，`data` 的 `gates:["data-review"]`）→ `source:"blueprint-flow"`；都无/无效 → `200 { available:false, directory }`。合法 → `200 { available:true, directory:<resolved>, source:"file"\|"blueprint-flow", flow:{version:1, start?, triage?, stages:[{id,label,node,gate?,extraGates?}], reviews:[{node,label?,hint?}], routes:[{id,label,stages,gates?}]} }`。`directory` 校验：缺/空白/含控制字符/相对路径/不是目录 → `400 invalid-directory`，不存在 → `404 invalid-directory`。非 GET/PUT → `405` |
| `PUT /flow` | `?directory=<abs>` + body=通用流程定义 JSON | 校验后把规范化定义写入 `<directory>\.blueprint\流程图.json`（`.blueprint` 不存在则创建；UTF-8 pretty JSON，2 空格缩进 + 结尾换行；只写这一个固定文件，不碰 `.blueprint-flow\config.json`）。校验：body 必须是 JSON 对象（坏 JSON → `400 invalid-json` 中文 detail）；`stages` 必须非空数组（≤40），每项对象且 `id` 非空字符串唯一、`node` 非空字符串，`label` 可选、`gate` 可选字符串，`extraGates` 可选数组（每项 `id` 唯一非空、`node` 非空、`label` 可选）；`start`/`triage` 可选字符串；`reviews` 可选数组（每项 `node` 必填、`label`/`hint` 可选）；`routes` 可选数组（每项 `id` 必填唯一、`label` 可选、`stages` 数组且每个 id 必须存在于 `stages`、`gates` 可选数组且每个 id 必须存在于全部额外门禁）；其他类型/超长（文本 >200 字）/引用不存在阶段或门禁 → `400 invalid-flow` 带中文 detail，失败不写文件。成功 `200 { ok:true, directory, flow }`（`flow` 与写入文件内容一致；`routes`/`reviews` 缺省写 `[]`，label 缺省写 id） |
| `DELETE /projects`（别名 `POST /projects/delete`） | `{directory}`（也可用 `?directory=`） | 删除项目：① 先收集该项目的 OpenCode 会话——项目库 active 节点的当前 `会话` 指针 + `版本` 表里所有版本会话、`节点回收` 里此前已删节点副本（`节点.会话` 与 `版本[].会话`，并兜底查这些编号留在 `版本` 表的行）、项目父会话 id（`项目信息 openchamber父会话` 与 `projectMeta[dir].parentSessionId` 镜像）；② 把该项目目录下所有 active 节点逐个按现有删除语义软删入回收站（先上移直属子节点，再 `删节点(回收:true)`，与 `DELETE /nodes/:id` 相同）；③ 逐个 `DELETE /api/session/{sid}` 删除收集到的节点会话（404 当成功，其他错误只记 `console.warn` 并在可选 `sessionErrors` 返回，不让接口失败），最后删项目父会话（失败/404 忽略）；④ 清掉该项目库 `项目信息` 的 `openchamber父会话` 键与 `blueprint.json projectMeta[dir].parentSessionId`（`projectMeta` 的显示名/描述/星标等其它字段保留，不删磁盘文件/`信息.db`）。缺/未知目录 `400 invalid-directory`。成功 `200 { ok:true, removed:N, sessionsDeleted:M, sessionErrors?:[{sessionId,error}] }`。回收站里可恢复节点；**恢复**时（`POST /trash/:id/restore`）若节点的 `sessionId` 经 `GET /api/session/{sid}` 探测为 404（会话已不存在），则保留节点与版本历史、把当前会话指针清空（`记会话(db, 编号, null)`）并清掉 `openchamber开场:<编号>` / `openchamber已跑过:<编号>` 标记：节点 `sessionId=null`、`hasRun=false`，下次 `POST /nodes/:id/start` 会像“清指针的新版本”一样新建项目父会话（若已清）+ 新节点会话（带 `parentID`，版本号追加）+ 发【开场】【开工】；会话仍可 GET 200 或其他探测错误时保持原 `sessionId` 不变。恢复后项目重新出现在 `GET /projects` |
| `GET /project-memory` | `?directory=<abs>`（缺省为服务进程家目录） | 读取 `<directory>/.blueprint/项目记忆.md`（UTF-8）：`200 { ok:true, directory, content, exists }`；不存在/目录不在时为 `{ ok:true, directory, content:"", exists:false }`；其他读取错误 `500 project-memory-unreadable`。`content` 为文件原文（不裁剪空白） |
| `PUT /project-memory` | `{directory, content}`（`directory` 缺省同上） | 写 `<directory>/.blueprint/项目记忆.md`（`.blueprint` 目录不存在则创建；`content` 为空串时写空文件）；`content` 必须为字符串且不超过 20000 字，否则 `400 invalid-content` / `400 content-too-long`；成功 `200 { ok:true, directory }`；写入失败 `500 project-memory-write-failed` |
| `GET /models` | 可带 `?directory=<abs>`（缺省为服务进程家目录） | `200 { models: [{providerID,id,name,variants:[{id}]}] }`，代理 OpenCode `GET /api/model`（精简，30s 缓存）；OpenCode 不可用 `502/503 { error, detail }` |
| `GET /agents` | 可带 `?directory=<abs>`（缺省同 `/models`） | `200 { agents: [{id,name}] }`，代理 OpenCode `GET /api/agent`（精简，30s 缓存），过滤内部 agent（`compaction`、`title`、`summary`、`openchamber-private-review`）；OpenCode 不可用 `502/503 { error, detail }`。**冷目录容错**：从未打开过的目录首次 `GET /api/agent?location[directory]` 可能返回 `[]` **或非空的通用内置残缺列表**（`build/general/explore/plan`，缺 `orchestrator` 与配置的 agent）：空结果仍按 5 次×300ms 请求内重试后回退全局 `/api/agent`；疑似残缺的非空列表（全部是通用内置 id 或缺 `orchestrator`）同样请求内短重试，仍残缺则与全局列表合并（以全局为底，丢弃通用内置脚手架 id，保留目录特有额外 agent）后再缓存并返回，不会把残缺列表缓存 30s。`validateAgent`（POST /nodes、PATCH settings、POST /nodes/:id/agent）若在当前目录列表里找不到目标 id，会 `fetchAgents(directory, true)` 强制绕过缓存重拉最多 5 次（每次间隔 300ms），仍没有则查全局 `/api/agent`；全局含该 id 即视为合法并把合并后的完整列表写回该目录缓存 |
| `GET /settings` | | `200 { settings: { defaultAgent: "orchestrator", defaultModel: {providerID,id,variant?} \| null, templates: [{name,prompt}] } }`（存于 `blueprint.json` 的 `settings`；旧数据无该字段或字段损坏时逐项回落默认值：`orchestrator` / `null` / `[]`；旧存储里已保存的 `defaultAgent`（例如 `build`）保持不变，只改新默认） |
| `PATCH /settings` | `{defaultAgent?, defaultModel?, templates?, directory?}`（任意子集，未传的字段保持不变） | `200 { settings }`（返回保存后的完整设置）。`defaultAgent` 校验同 `POST /nodes`（不存在/内部 agent/非字符串 → `400 invalid-agent`）；`defaultModel` 为 `null` 或 `{providerID,id,variant?}`，校验同 `POST /nodes`（`400 invalid-model` / `400 invalid-variant`，含 hundsun_ai `medium` 拦截）；`templates` 为数组，最多 20 条，每条 `name` 非空且 ≤80 字符、`prompt` 非空（名称/内容会去除首尾空白），否则 `400 invalid-templates`。**任一校验失败即整体不保存**。可选 `directory` 只用于这次校验向哪个项目取 agent/模型列表（缺省为服务进程家目录），不会被保存 |
| `POST /nodes` | `{title, prompt, parentId?, directory?, description?, model?: {providerID,id,variant?} \| null, agent?}` | `201 { node }`（自动分配该目录下一个编号 `number`（N<number>，删除/回收站/方案占号过的号不复用），并重写该目录 `.blueprint/分工表.md`）。`parentId` 为 `string \| null`：缺省/`null` = 根节点，指向已有节点时建立父子关系，指向不存在节点 `400 parent-not-found`。先校验 model 与 agent，再确保该目录的项目父会话存在（首次在该目录建节点时 `POST /api/session {title:"Blueprint · <目录名>", location:{directory}, agent:"build"}`，无 `parentID`；id 存在项目库 `项目信息 openchamber父会话` 并镜像到 `blueprint.json projectMeta[dir].parentSessionId`；若存的 id 被外部删掉 `GET /api/session/{id}` 返回 404 则自动重建并更新存值），然后 `POST /api/session {title, agent, parentID: 父会话id, model?}` 建节点会话（带 parentID 时不再传 `location`）。**显式传入优先**：非法模型 `400 invalid-model`，非法档位 `400 invalid-variant`，非法 agent `400 invalid-agent`；显式 `model: null` = 不带模型（OpenCode 默认）。**未传**时取设置里的默认值：`agent` 缺省/空白 → `settings.defaultAgent`（出厂 `orchestrator`）；`model` 缺省 → `settings.defaultModel`。**默认值失效不会卡住建节点**：回落 OpenCode 默认模型 / `orchestrator`（节点记录 `model: null`） |
| `PATCH /nodes/:id` | `{title?, prompt?, description?, flag?, position?: {x:number, y:number} \| null, parentId?: string \| null}` | `200 { node }`；`parentId` 改父节点（内核 `挪节点`：更新 `上一层`/连线、记 `挪节点` 事件、重写分工表并让新旧父节点的 `结构变了` 生效）：字符串=挂到同目录已有节点下，`null`=改成独立根节点，`parentId` 不变则不动；不存在 `400 parent-not-found`，自己/后代成环、跨项目目录、非字符串非 null 均 `400 invalid-parent` 且不改其它字段；`position` 为数字对象时保存手动位置（落盘该项目 `系统文档/信息.db` 的 `独立摆放:N#`），`null` 清空回自动布局，其它形状 `400 invalid-position` 且不改动任何字段；`flag` 只接受数字 `0`/`1`/`2`（无/黄/红），其它值（如 `3`、`-1`、`"x"`、`"1"`、`null`）`400 invalid-flag` 且不保存；`title`/`description` 变更会重写该目录 `.blueprint/分工表.md`；未知节点 `404 node-not-found`。不改 model/agent（切换模型用 `POST /nodes/:id/model`，切换节点类型用 `POST /nodes/:id/agent`） |
| `POST /nodes/:id/model` | `{model: {providerID,id,variant?} \| null}` | `200 { node }`；非 null 时校验后转发 OpenCode `POST /api/session/{sid}/model`，成功才更新存储（节点无会话、会话是 DSH `session-…` 或 OpenCode 探测 404 时只更新本地记录，不调用 OpenCode）；`null` 恢复默认：仅清空本地记录（OpenCode 没有清空会话模型的接口，会话实际模型以 OpenCode 为准） |
| `POST /nodes/:id/agent` | `{agent}` | `200 { node }`；校验 agent 存在且非内部 agent（否则 `400 invalid-agent`），转发 OpenCode `POST /api/session/{sid}/agent`，成功才更新存储（节点无会话、会话是 DSH `session-…` 或 OpenCode 探测 404 时只更新本地记录）；未知节点 `404` |
| `GET /nodes/:id/versions` | | `200 { ok:true, versions: [{number, sessionId, createdAt, current}], currentVersion }`（来自内核 `版本` 表，按版本号升序） |
| `POST /nodes/:id/versions` | | 新开一版槽位：清空节点的当前会话指针、旧版本保留（`200 { ok:true, versions, currentVersion }`）；下次 start 时自动创建新的 OpenCode 会话（同样带 `parentID=该项目父会话id`）并记成 v(n+1) |
| `POST /nodes/:id/versions/switch` | `{number}` | 把节点会话指针切到第 `number` 版（内核 `切版本` 记录事件）：`200 { ok:true, versions, currentVersion }`；版本号不存在 `400 invalid-version`，未知节点 `404` |
| `DELETE /nodes/:id` | 可带 `{deleteSession?: boolean}` | `200 { ok: true, trashed: true, sessionDeleted?, ... }`；软删入内核回收表（默认保留 OpenCode 会话，`deleteSession=true` 才删会话）。为保持旧接口「只删这一个节点」的语义，删除前先把直属子节点上移到它的上一层（内核 `删节点` 默认连子树回收；方案确认里的 delete 走内核级联回收子树）；未知节点 `404 node-not-found` |
| `POST /nodes/:id/start`（`/retry` 同） | | `200 { ok: true }` 或 `{ ok: true, alreadyRunning: true }`。消息走统一注入：当前会话第一次开工发【开场】+【开工】（该会话未跑过 / 清指针后的新版本同样发【开工】），同会话之后发【继续】；节点 `prompt` 非空时接在【开工】/【继续】之后（为空时只发注入块）；关系快照变了会先加【结构变了】块（见下）。**失效会话自适应**：当前 `会话` 指针不是有效 OpenCode 会话时（DSH 的 `session-<uuid>` 或 `GET /api/session/{sid}` 返回 404，含切版本到已删旧会话）自动清指针（`记会话(db,编号,null)`）+ 清 `openchamber开场:`/`openchamber已跑过:` 标记（保留版本/事件），懒建/404 重建项目父会话并按有效 agent（DSH 类型 → `orchestrator`）/有效 model（无效则不传）新建节点会话、追加版本、发送【开场】+【开工】；已确认存活的 OpenCode 会话走内存缓存，不额外 GET；缓存会话若在 prompt 时返回 404 会重建一次并重发。say/纸条/纸条回话/收件回复同样先经过 `ensureUsableNodeSession` 重建失效/DSH 会话（新会话第一条 prompt 同样带【开场】+【开工】） |
| `POST /nodes/:id/stop` | | `200 { ok: true }`（OpenCode `interrupt`） |
| `POST /nodes/:id/say` | `{text}` | `200 { ok: true }`；消息同样走注入前缀；用户开口会把该节点 pending receipts 标为 answered |
| `GET /nodes/:id/messages` | | `200 { messages: [{id,role,text,tools,time?,cost?,tokens?}] }`（最近 100 条）；节点会话是 DSH `session-<uuid>` 或 OpenCode 返回 404 时按空态返回 `200 { messages: [] }`（不报红） |
| `POST /start-all` | | `200 { ok, results: [{id,title,ok,alreadyRunning?,error?,detail?}] }`。**有限并发**：所有带会话的节点按画布顺序进入一个并发上限为 4 的池子；`results` 顺序始终与节点顺序一致，单个失败不中断其余；开始前只查一次 `/api/session/active`，已在运行的节点记 `alreadyRunning: true` |
| `POST /stop-all` | | `200 { ok, results }`，同一套并发池（上限 4），语义同上 |
| `POST /tools/propose-nodes` | `{sessionId, nodes}` | 插件/内部工具入口，按原版 `propose_nodes` 校验：`nodes` 非空数组；每项 `key` 必填不重复；新节点 `name`、`type`（OpenCode `/api/agent` 过滤后列表，内部 agent 拒绝）、`description`（≤25 字）；`node` 写已有节点编号（`N3`/`3`）表示改/删（`delete:true`，不能删自己或自己上游）；`after` 写同方案 key 或已有节点编号（省略=接在提案节点后，成环报错）。新节点在提议时按提案节点目录分配编号并占号（不复用）；同提案节点旧 pending 方案变为 `replaced`。成功 `200 { ok:true, text:<原版回执文案（方案 F<号> …）>, proposal }`；非节点会话 `404 { ok:false, error:"这个会话不是 Blueprint 的节点" }`；校验错误 `400 { ok:false, error:<中文错误> }` |
| `GET /proposals` | 可带 `?all=1` | `200 { proposals:[{id,number,label,status,proposerNodeId,proposerSessionId,proposerNumber?,proposerTitle?,directory,createdAt,decidedAt?,items:[{key,kind:"new"\|"edit"\|"delete",nodeNumber?,numberLabel?,nodeId?,delete?,name?,type?,description?,after?,targetTitle?}],result?}] }`，默认只返回 `pending`，`?all=1` 返回全部（`pending/confirmed/rejected/replaced`） |
| `GET /proposals/:id` | `id` 可为方案 id / `F1` / 数字 | `200 { proposal }`；不存在 `404 proposal-not-found` |
| `POST /proposals/:id/confirm` | | 按 items 执行：新节点 `POST /api/session` 建会话（`title=name`、`agent=type`、`parentID=该项目父会话id`（按需懒建/复用，同 `POST /nodes`），不启动、`prompt=""`），按 `after`（key→同方案新建节点 / 编号→已有节点 / 无→提案节点）设 `parentId`；改节点（name→title、description、type→agent 并同步 OpenCode 会话、after→parentId）；delete 软删入回收站（保留编号）；方案 `confirmed`；向 `proposal.directory` 的 `.blueprint/决策记录.md` 追加 `方案 F<号> 已确认` 及新建/修改/删除的节点编号、名字与父节点；重写 `.blueprint/分工表.md`；清提案节点 pending receipts。`200 { ok:true, proposal, created:[{key,nodeId,number,title}], updated:[{nodeId,number,title}], deleted:[{nodeId,number,title}] }` |
| `POST /proposals/:id/reject` | | `200 { ok:true, proposal }`；方案 `rejected`，已占编号不复用；向 `proposal.directory` 的 `.blueprint/决策记录.md` 追加 `方案 F<号> 已拒绝` 及方案项摘要（key / kind / 编号 / 名字） |
| `PATCH /proposals/:id` | `{items:[{key,kind:"new"\|"edit"\|"delete",name?,type?,description?,after?,nodeId?,nodeNumber?}]}` | 面板改/加/撤方案项（仅 `pending` 方案）：校验同 `propose_nodes`（key 唯一；new 的 name/type/description≤25 字/after；edit/delete 指向已有节点；成环、接在要删节点后、edit 接自己后报错）；new 项沿用旧方案同 key 已占编号，新 key 分配新编号并由内核 `编号到` 占号（被撤 key 的号不回收）；`200 { ok:true, proposal }`；非法 `400`；已确认/拒绝/替换 `400 proposal-not-pending`；不存在 `404 proposal-not-found` |
| `POST /tools/pass-note` | `{sessionId, to, text, reply?}` | 给同目录节点（`to` 支持 `N3`/`3`/nodeId 兼容）递纸条并立即送：模板【纸条】`{谁}递来一张纸条：…`，`reply` 时附【纸条要回】；目标运行中 `delivery:"steer"`，空闲直接 prompt 叫醒。成功 `200 { ok:true, text:"纸条 P<号> 送到 <to> 了。…" }`（`reply` 时附「它这一轮做完，最后说的话会送回给你。」）；校验错 `400 { ok:false, error }`；送达失败记 `void` 返回 `502 { ok:false, error:"纸条没送到 …" }`；非节点 `404` |
| `GET /notes` | | `200 { notes:[{id,number,label,fromNodeId,fromNumber,fromTitle?,toNodeId,toNumber,toTitle?,text,reply,status:"delivered"\|"replied"\|"void",createdAt,deliveredAt?,replyText?,repliedAt?}] }`（按纸条号） |
| `GET /receipts` | 可带 `?directory=<abs>`（不传/空=全部项目） | `200 { receipts:[{id,nodeId,nodeTitle,nodeNumber,number,numberLabel,kind:"answer"\|"confirm",text,createdAt}] }`，只列可见节点的 `pending` 收件（按创建时间）。**`directory` 筛选**：传入后只返回归属该目录节点的待你收件（按节点 `state.nodes.directory` 同 `/inbox` 比较）；目录不存在/无匹配返回 `200 { receipts: [] }`；不传/空串保持全局 |
| `POST /nodes/:id/receipts/reply` | `{text}` | 清该节点所有 pending receipts 为 `answered` 并送【用户回了】（`问`=pending 收件原文，`回`=text；运行中 `steer`，空闲 prompt）；向节点目录 `.blueprint/决策记录.md` 追加 `回复 N<号>「节点名」的问题` + 原问题 + 用户回复；`200 { ok:true }`；无 pending `404 receipt-not-found` |
| `POST /nodes/:id/receipts/ack` | | 清该节点 pending receipts 为 `acked`（「定」看过即完成，不发消息）；`200 { ok:true, acked: <数量> }` |

### 流程图定义文件（`.blueprint\流程图.json`）

公开的通用流程定义文件，随项目目录存放（与 `.blueprint\节点\*.md` 同目录），`GET / PUT /flow` 与面板「配置流程图」弹层读写同一份文件；UTF-8 JSON、写入时 2 空格缩进 + 结尾换行。示例：

```json
{
  "version": 1,
  "start": "N0",
  "triage": "N1",
  "stages": [
    { "id": "requirement", "label": "需求", "node": "N2", "gate": "N3" },
    { "id": "design", "label": "设计", "node": "N4", "gate": "N5",
      "extraGates": [ { "id": "data-review", "label": "数据变更核验", "node": "N12" } ] }
  ],
  "reviews": [
    { "node": "N13", "label": "独立评审 · Critic", "hint": "L1/L2 启用" },
    { "node": "N14", "label": "L2 独立裁决", "hint": "L2 启用" }
  ],
  "routes": [
    { "id": "feature", "label": "需求 / 新功能", "stages": ["requirement", "design"] },
    { "id": "data", "label": "数据 / 脚本", "stages": ["requirement", "design"], "gates": ["data-review"] }
  ]
}
```

- `version`：固定 `1`（写入总是 1，读取忽略）。
- `start` / `triage`：可选，开始 / 分诊节点编号（字符串，如 `N0`；对应 `/state` 节点的 `numberLabel`，面板按它匹配节点）。
- `stages`：**必填非空数组**，顺序即流程图列的从左到右顺序。每项：`id` 必填且唯一（路线用 id 引用阶段）；`label` 缺省 = id；`node` 必填（工程师节点编号）；`gate` 可选（核验台节点编号）；`extraGates` 可选数组（额外门禁，每项 `id` 必填且唯一、`label` 缺省 = id、`node` 必填；在阶段列内各占一行，只有路线 `gates` 列出时才激活）。
- `reviews`：可选，横切评审（流程图底部一行并排，不连主链）：`node` 必填，`label` / `hint` 可选（展示为 `label（hint）`）。
- `routes`：可选，任务类型路线；省略或空数组 = 单一路线（全部阶段与全部额外门禁激活，流程图不显示路线切换条）。每项：`id` 必填且唯一；`label` 缺省 = id；`stages` 为该路线激活的阶段 id 数组（未列入的阶段灰显「本路线跳过」，主链直接跨过）；`gates` 可选，为该路线激活的额外门禁 id 数组（未列入的灰显 + 灰虚线）。`routes` 里引用不存在阶段/门禁的读取时会被过滤，PUT 时直接 400。
- **优先级 / 兼容**：`GET /flow` 优先读 `.blueprint\流程图.json`（存在且 `stages` 合法 → `source:"file"`）；否则回退旧 `<项目>\.blueprint-flow\config.json` 的 `nodeRoles`（Blueprint Flow V2 / NOMAD 角色映射，只读，`source:"blueprint-flow"`，服务端转换成上面同一结构：5 阶段 requirement/design/develop/test/summary、design 的 `data-review` 额外门禁、critic/judge 横切评审、内置 6 条路线 feature/bug/config/data/quick/design-only）；两者都在时新文件优先；都没有/都无效 → `available:false`（面板不显示「流程图」按钮）。`PUT /flow` 与配置弹层保存只写 `.blueprint\流程图.json`，绝不改 `.blueprint-flow\config.json`。

环境变量（宿主设置）：`OPENCHAMBER_SERVICE_PORT`、`OPENCHAMBER_SERVICE_TOKEN`、`OPENCHAMBER_SERVICE_DATA_DIR`。

> 节点版本浮层（面板已按契约接入，版本数据由内核 `版本` 表提供）：`GET /state` 节点带 `versions` / `versionCount` / `currentVersion`；`GET /nodes/:id/versions` → `{ versions, currentVersion }`；`POST /nodes/:id/versions` 手动新开一版（清指针、旧版保留，下次 start 建新会话成为 v(n+1)）；`POST /nodes/:id/versions/switch { number }` 切版本。字段缺失时面板按单版本 `v1` 当前会话容错；切换接口 404 时浮层内显示错误不崩溃。
>
> 数据位置：节点、连线、版本、事件、方案、纸条、收件、回收站、分工表、关系已读、模型、位置都以每个项目目录的 `系统文档/信息.db`（内核表）为唯一数据源；`/state.status` 仍来自 OpenCode 实时状态（`running`/`waiting`/`idle`/`error`）。旧 `blueprint.json` 的 `nodes/trash/proposals/notes/receipts` 非空时，service 启动或请求时自动迁移：先备份为 `$OPENCHAMBER_SERVICE_DATA_DIR/blueprint.pre-migration.bak.json`，按 `path.resolve(directory)` 分组写入各项目 `系统文档/信息.db`（`项目信息` 里 `openchamber迁移:1` 哨兵 + 每节点 `openchamber迁移过:<id>` 标记保证幂等；无目录的旧节点归服务进程家目录并显示 `directory: null`），最后把 `blueprint.json` 瘦身为 `settings` + `directories` + `projectMeta` + 空数组键（`nodes/trash/proposals/notes/receipts: []`）；之后 `writeBlueprintFile` 始终保留 `projectMeta`（侧栏项目显示名/描述/星标/最近打开时间/父会话 id）。迁移过来的 `prompt`、模型、位置、`hasRun`、回收站内容、已回纸条文本、旧方案 `replaced/rejected` 状态都会保留；`proposalSeq/noteSeq` 写入内核 `项目信息`。之后若又有旧格式记录写入 `blueprint.json`，下次请求会增量迁入并分配下一个空闲编号（原 `numberSeq` 写入内核 `编号到`）。

### 父子机制（Blueprint 2.0：propose_nodes / pass_note / 收件 / 注入 / 文件协议）

- **插件**：manifest `openchamber.contributes.opencodePlugin: "plugin"`，入口 `plugin/index.js`（自包含 V2 插件，无 import）。全局注册 `propose_nodes`、`pass_note` 两个工具（说明与参数 schema 取自原版 `工具.md` / `分工工具.js`）。`execute` 用 `OPENCHAMBER_AGENT_TOOL_URL` 的 origin 调 `POST /api/guests/blueprint/service/request`（body `{method:"POST", path:"/tools/propose-nodes"|"/tools/pass-note", body:JSON}`），把 service 返回的 `text`/`error` 作为 `content` 返回，`metadata.blueprint.ok` 标成功与否，不抛异常。非 Blueprint 节点会话由 service 返回「这个会话不是 Blueprint 的节点」错误文本。
- **编号**：每个节点在其项目目录的 `信息.db` 里有一个整数编号 `N<number>`（内核 `节点` 主键；每库 `编号到` 记最大已分配，从 1 起），回收站里的节点保留它原来的号，删除/拒绝/替换方案释放出来的号永不复用；内核 `占编号` 负责发号，方案项在提议时就带着 `编号` 占号。旧数据迁移把原 `numberSeq` 写进 `编号到`，没有编号的旧节点按 `max+1` 补齐并落盘。
- **方案**：存于内核 `方案` 表（`节点们`、`结果`、`状态`），`方案到` 发 `F<number>`；OpenChamber 的 `pending/confirmed/rejected/replaced` 由内核状态 `待定/确认/撤了` + `撤分工` 事件（被替换带原因）+ `openchamber方案旧状态/方案结果/方案决定时/方案附加:F#` 项目信息映射。确认才真正建/改/删节点；新建节点目录强制跟随提案节点目录；建了不开工。`PATCH /proposals/:id` 支持面板改/加/撤方案项（见接口表）。面板：顶栏「方案 (N)」打开待确认方案弹层（确认/拒绝/编辑：改名字/简介/类型/接在谁后面，撤除某项，添加节点项），画布上 pending 方案的新建项画成虚线灰节点（不可拖拽/不可选中，点击打开方案弹层）。
- **内核表**：`纸条` 表（`P#`，`纸条到`）、`收件` 表（`Q#`，`收件到`，`类` 答/定）、`节点回收` 表（`删节点(回收:true)` 把节点及版本/收件副本打包进 `内容`，恢复时还原）、`版本` 表（`记会话` 每开一条会话记一版）、`事件` 表（`开节点/开始/暂停/改节点/挪节点/删节点/切版本/提分工/确认分工/撤分工/…`）。`prompt` 存 `项目信息 openchamber提示词:N#`，并尽量同步 `.blueprint/节点/N#.md`（创建/迁移时文件缺失才写；`PATCH prompt` 只在现有文件为空或等于旧 prompt 时同步，避免覆盖节点自己写的文件）。
- **纸条**：发送即到（`POST /api/session/{sid}/prompt`，运行中带 `delivery:"steer"`）；目标节点一轮结束（SSE `session.idle`，每轮只处理一次，`execution.succeeded` 不重复触发）时：取该节点最后一条 assistant 文本（截 4000 字）→ 所有 `delivered && reply && 未回` 的纸条置 `replied` 并向发送节点发【纸条回话】（发送节点运行中 `steer`，否则 prompt 叫醒）。
- **收件（答/定）**：同一轮结束处理时取最后一条 assistant 消息的最后一段：含 `?`/`？` → `answer`，否则 `confirm`（空文本当 `answer`），写入 `receipts`（同一节点只保留一件 pending，新的一轮替换旧的）；同时取第一段压成一行 ≤80 字写回节点 `lastNote` 并入分工表。收件箱弹层的「节点收件」区：`答` 卡是问题卡片（左侧强调条 + 问题气泡、显示完整问题文本），下方有三个快捷回复按钮「可以，继续」「先别做」「收到」——点击只把短语填入回复框（可改后再点「回复」/Ctrl+Enter，不会直接发送），草稿存在 `receiptDrafts` 里，1.5s 轮询重绘不会冲掉；`定` 卡仍是「知道了」（`POST /nodes/:id/receipts/ack`）。
- **文件协议**（写入节点所属项目目录，`node:fs/promises`）：`.blueprint/分工表.md` 在结构/近况/标题/类型变化后重写，格式照原版 `分工表.js`（按 `parentId` 树排、每节点一行 `- N1「名字」（type，接在 N0「父」后面）：近况或简介`，缩进 2 空格）；`.blueprint/节点/N<number>.md` 只读用于开场注入（也兼容 `N<number>-*.md`），不自动创建；`.blueprint/项目记忆.md` 存在时一并注入，并可在面板「项目 brief」编辑或由新建节点的 brief 字段写入（只写空白/不存在的记忆，不覆盖已有内容）；`.blueprint/决策记录.md` 由服务端追加（`appendDecisionRecord`，`appendFile` UTF-8，`.blueprint` 不存在则创建，文件不存在时先写 `# 决策记录` 标题；每条 `## <本地时间 YYYY-MM-DD HH:mm:ss> <标题>` + `- ` 条目；写失败只 `console.warn`，不影响主操作）。记录事件：方案确认（`方案 F<号> 已确认` + 新建/修改/删除的编号、名字、父节点）、方案拒绝（`方案 F<号> 已拒绝` + items 的 key/名字/编号摘要）、回复「答」类收件（`回复 N<号>「节点名」的问题` + 问 + 回）。摘要是追加，不覆盖已有内容。
- **注入**（统一走 `sendPromptToNode`）：节点第一次收到 prompt 时最前拼【开场】（原版 `开场.md` 正文：类型/位置/文件夹/节点文件/项目记忆，并附 `【分工表】` 全文）；若该目录 `.blueprint/决策记录.md` 存在且非空，在【开场】正文（含【项目记忆】）之后、【分工表】之前追加 `【决策记录】\n<全文>`，超过约 4000 字时只保留末尾 4000 字并注明截断（记录只随首次开场注入，后续【结构变了】不带）。之后每次发送前由内核 `看得到.js` 的 `准备节点关系` 比较 `项目信息 节点已读关系:N#`（JSON `[会话, 位置四行]`）：只要位置变了，就在消息前拼 `【当前关系】\n【结构变了】\n<位置四行>` + `【分工表】` 全文；发送成功后 `已送(会话)` 记录。首次开场由 `开场段(根, 编号)` 生成（类型/位置/文件夹/节点文件/项目记忆），外面加 `【开场】\n` 再附 `【决策记录】` 与 `【分工表】`。首启 send 用【开工】（`开始`），再次用【继续】（`继续`），有原 `prompt` 时接在后面；发送成功后才记 `开始` 和开场记录（失败不记）。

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

- standalone：鉴权、坏请求、CRUD、父子节点、消息、say、stop、删除、重启持久化、空状态 start-all/stop-all、模型/档位、节点类型/agent、画布位置、多项目、收件箱、设置与模板、批量并发；以及父子机制（14a 编号：按目录递增、删除/占号不复用、旧数据补齐并落盘；14b `propose_nodes` 校验/回执/替换 pending/确认建改删 + 分工表 + 编号保留/拒绝；14c `pass_note` 送出与 steer、纸条回话、收件答/定替换、reply/ack/say 清除；14d 开场/继续/结构变了注入与节点文件、项目记忆、分工表；14e/14f turn-end on `execution.succeeded`；14g 冷目录 agent 列表不缓存空结果；14h 项目 brief `GET/PUT /project-memory` 往返/超限 400/开场带项目记忆内容；14i 决策记录：确认/拒绝/回复收件追加写入 `.blueprint/决策记录.md` 不覆盖已有内容、开场注入 `【决策记录】`；14j 节点 `flag` 0→1→2 落盘与非法值 400；14k `receiptKind` 随 answer/confirm 收件生成与清除；14l `POST /nodes` 的 `parentId` 父子关系与非法父节点 400；另更新 12b/12s 断言以适配注入前缀）；以及内核搬运后的新用例：04/12g/12j/12w/12m/12ac/14a 的持久化断言改为读取项目 `系统文档/信息.db`（`节点`/`节点回收`/`项目信息 节点模型:N#、独立摆放:N#`），保持原有断言意图；15a 旧 `blueprint.json` 迁移（节点/父子/回收站/方案/纸条/收件/编号/模型/位置/flag/hasRun、备份 `blueprint.pre-migration.bak.json`、瘦身与幂等、增量迁移分配 N5）；15b 版本接口（`/state` 版本字段、`POST /nodes/:id/versions` 清指针、start 建新会话成 v2、`/versions/switch` 来回切、非法版本 400）；15c 内核数据源与行为（`节点/事件/版本/项目信息` 表、创建即写 `.blueprint/节点/N1.md` 与 `.blueprint/分工表.md`、删除父节点先把子节点上移成根、恢复父节点后子节点保持上移）；15d 空文本 turn-end 保留已有待回复收件（不静默关闭）且新文本轮次照常替换；15e 清指针后的新版本首启发【开场】+【开工】而非【继续】、`hasRun` 按当前会话判定、同会话再次 start 用【继续】；15f 跨项目同 P1 纸条 `/notes.id` 唯一；15g 全新项目目录 `/models` `/agents` 稳定返回并透传 directory；15h `PATCH /nodes/:id {parentId}` 挂到已有节点/改回根节点/内核 `挪节点` 事件与分工表/新父节点 `结构变了` 注入/非法父节点 400/同请求改 title+description；15i 冷目录 `/api/agent?location[...]` 前 2 次空后第 3 次有列表：`GET /agents` 请求内重试拿到 7 个 agent、首次 `POST /nodes`（orchestrator）直接 201、持续为空时回退全局 `/api/agent`；15j 冷目录 `/api/model?location[...]` 同样重试与回退全局（14g 同步改为“空响应请求内重试成功；持续为空结果不缓存、下次重新拉取”）；16a 项目元信息与删除/恢复（`GET /projects` 带 `displayName/description/starred/lastOpenedAt`；`PATCH /projects` 改名/描述/星标/touch 后 GET 反映、写入 `blueprint.json projectMeta` 且重启后仍在；非法目录/缺字段/超长/类型错 400 且不改；星标空项目仍列出并排最前；`DELETE /projects` 把项目下 2 个 active 节点软删入回收站（另含 1 个此前已软删节点），返回 `removed:2`、`sessionsDeleted:5` 且假 OpenCode 确实收到删除请求——当前会话 + 清指针前的历史版本会话 + 回收站节点会话 + 项目父会话全部删除；`/projects` 不再列该项目、`/trash` 有 3 个节点、其它 `projectMeta` 字段保留而 `parentSessionId` 与 `项目信息 openchamber父会话` 清掉；恢复其中一个节点（会话已 404）后 `sessionId=null`、`hasRun=false`、版本历史保留且 `openchamber开场/已跑过` 标记清掉；再 `POST /nodes/:id/start` 成功、自动重建项目父会话 + 带 `parentID` 的新版本节点会话、首个 prompt 带【开场】【开工】；会话仍存活时恢复保持原 `sessionId`）；16b 项目父会话（新目录首个节点先建 `Blueprint · <目录名>` 父会话：`location=节点目录`、`agent=build`、无 `parentID`，节点会话带 `parentID=父会话id` 且省略 `location`；同目录再建节点复用父会话只新建节点会话且 parentID 相同；另一目录独立建自己的父会话；清指针后新版本会话仍带同一 parentID；父会话被外部删除（404）后再建节点会重建父会话并更新 `项目信息 openchamber父会话` 与 `blueprint.json projectMeta`）；15k 冷目录 agents 非空残缺内置列表（假端 `agentPartialByDirectory` 返回 `build/general/explore/plan`）：瞬时残缺（1 次）时 `POST /nodes {agent:"orchestrator"}` 经请求内多次带 location 重试拿到完整列表并 201、之后 `GET /agents` 命中完整缓存；持续残缺时 6 次带 location 重试 + 1 次全局 `/api/agent` 合并为 7 个（含 orchestrator、无 general/explore、无内部 agent）并缓存，二次 `GET /agents` 不再请求上游；`validateAgent` 回退（假端 `agentOmitByDirectory` 目录列表非残缺但缺 `oracle`）：5 次强制绕过缓存重拉 + 1 次全局 `/api/agent` 后接受 `oracle` 并 201，同时把合并后的 7 个列表写回目录缓存；16c 打开已有 DSH 项目（夹具为 `信息库版本 16`、`节点.类型='普通'`、`会话=session-<uuid>`、`节点模型:N0={provider:"deepseek-official",...}`、无 `openchamberId/openchamber提示词`、有 `.blueprint/节点/N0.md` 和待确认收件）：假端 `POST /projects/open` 非法路径/缺 `系统文档\信息.db`/传 `系统文档` 本身分别 400/404 且 detail 明确；合法目录 `added:true`、写入 `blueprint.json directories`/`projectMeta.lastOpenedAt`、不创建 OpenCode 会话；再次 `POST /projects/add` 幂等 `added:false`；`/projects` 列出该项目；`/state` 节点 id 为稳定回退 `node-<sha1目录前8位>-N0`、`agent=orchestrator`、`prompt` 来自 `.blueprint/节点/N0.md`、`model=null`（`deepseek-official` 不在 `/api/model`）、`hasRun=true`、`status=idle`，读两次 id 不变且未写 `openchamberId`/父会话/类型/会话；`/proposals`/`/notes`/`/trash`/`/inbox` 均 200，DSH 收件 Q1 在 `/receipts` 以回退 nodeId 显示；DSH `session-<uuid>` 的 `/messages` 返回 200 空态、`/versions`/PATCH 可用回退 id 解析且不改 `类型`；`POST /start` 时假端 `GET /api/session/session-<uuid>` 404 → service 清指针/标记、新建项目父会话 + 节点会话（`parentID`、`agent=orchestrator`、无 `model` 字段）、发【开场】+【开工】+节点文件任务、追加版本（versionCount 1→2）、节点库 `类型` 仍 `普通` 且无 `openchamberId`；收件回复发【用户回了】；随后删除新会话再 `/say` 会重建第三个会话并重发【开场】+【开工】+消息；16d 待处理跟随项目筛选：临时项目 A/B 各造 pending 收件（A `答` / B `定`）与 pending 待办（A 权限 `per_16d_A` / B 表单 `frm_16d_B`）：`GET /receipts?directory=A` 只返回 A 的、`?directory=B` 只返回 B 的，不带参数及 `?directory=` 返回全部（含 A+B）；`GET /inbox?directory=A` 只返回 A 权限、`?directory=B` 只返回 B 表单、不带参数含两边；不存在的绝对目录两个接口都返回 `200` 空数组；`/state` 顶层 `inboxCount/receiptCount` 仍等于全部节点 `pendingCount/receiptCount` 之和（全局语义不变），且 A/B 筛选结果条数分别等于对应节点 state 计数；16e legacy `.blueprint-flow/config.json`（真实 15 个角色 `nodeRoles` + 额外字段）`GET /flow?directory=` → `200 available:true, source:"blueprint-flow"`，`flow` 转换正确：start N0/triage N1、5 阶段（id/label/工程师 node/核验台 gate 对应 N2..N11，design 的 extraGates=[{id:"data-review",label:"数据变更核验",node:"N12"}]）、reviews N13/N14 带 label+hint、6 条 routes（bug 4 阶段无 requirement、quick 只有 develop/summary、design-only 只有 requirement/design/summary、data 带 `gates:["data-review"]`）、config.json 未被改写且不生成 `.blueprint/流程图.json`、二次请求一致；16f 通用 `.blueprint/流程图.json` 读取（source:"file"；label 缺省=id、空 gate 省略、extraGates label 缺省=id、无效 review 项跳过、route 未知阶段/门禁过滤、缺 id 路线自动 `route-1`）、同项目有 legacy 时通用文件优先、通用文件无效（stages 空/阶段缺 node）时回退 legacy 或 `available:false`、无文件/无有效阶段节点 → `available:false`、目录校验（缺/空白/相对/文件 → 400，不存在 → 404，`POST /flow` → 405）；16g `PUT /flow` 保存通用定义（含 start/triage/gate/extraGates/reviews/routes）→ `200 {ok:true, flow}`，`.blueprint/流程图.json` 内容为 pretty JSON（2 空格 + 结尾换行）且与返回 flow 一致，`GET /flow` 回读一致（source:"file"）；最小 body（只有 stages）缺省 routes/reviews 为 `[]`、label=id、无 gate/extraGates；PUT 到有 legacy 的项目不改 `.blueprint-flow/config.json` 且新文件优先；`/state`、`/projects` 不受影响；16h `PUT /flow` 非法 body（空/缺 stages/stages 空或非数组/阶段非对象/缺 id/缺 node/空 node/id 重复/start 非字符串/reviews、routes、extraGates 形状错/未知阶段或门禁引用）→ `400 invalid-flow` 且 detail 为中文、不写文件；坏 JSON → `400`（中文 detail）不写文件；PUT 目录缺/相对/不存在 → 400/404 invalid-directory；`PATCH /flow` → 405；之后合法 PUT 正常写入。共 79 条。
- host：真实 OpenCode 建节点/启动/回复/say/停止/删除；`/models` 与模型/档位切换；`/agents` 与节点类型切换；节点标题统一 `reg-` 前缀，只操作自己创建的节点 id，结束后清理节点与对应的 OpenCode 会话（`DELETE /api/session/<sid>`）。若 `/state` 里存在非本轮创建的节点，`start-all`/`stop-all` 用例会 SKIP（避免启动/停止别人的节点）。
- 每条用例打印 `PASS`/`FAIL`（或 `SKIP`），最后汇总；有 FAIL 时退出码 1，否则 0。

## 开发

```sh
bun install
bun run build   # panel/main.ts -> panel/main.js（浏览器 IIFE）；service/服务.ts -> service/服务.js（bun build --no-bundle --target=node 转译）；service/main.ts -> service/main.js（Node ESM 薄入口，运行时 import ./服务.js）
bun run check   # openchamber-guest-check
node tests/regression.mjs --mode standalone   # 接口回归
```

> Windows 注意：如果 `bun run build` 报 `bun is not installed in %PATH%`，是因为 bin shim（`openchamber-guest-bundle`）通过 `#!/usr/bin/env bun` 找的是 `bun.exe`，而不是 npm 的 `bun.cmd`。把 `bun.exe` 所在目录（例如 `D:\NodeJs\node_modules\bun\bin`）临时加到 `PATH` 再运行即可。
>
> 为什么 service 不直接由 `openchamber-guest-bundle --node` 打包：Bun 的打包器会改写中文标识符并把内核里 `开一个` / `开它的` 这类标识符合并碰撞（实测报 `开_3 is not a function`）。所以实现放在 `service/服务.ts`，用 `bun build --no-bundle --target=node` 只转译（保留中文标识符与相对导入），`service/main.ts` 只做动态 `import('./服务.js')`；构建脚本已在 `package.json` 的 `build` 中串好。

布局：

```
package.json         manifest（openchamber.contributes: panel、page、service、opencodePlugin）
plugin/index.js      OpenCode 插件（自包含 V2）：注册 propose_nodes / pass_note 工具并回连 service
panel/index.html     页面外壳，只加载 ./main.js
panel/main.ts        页面逻辑：host 接入、轮询、布局、渲染、交互
panel/styles.ts      全部 CSS（JS 注入 <style>）
panel/original-styles.ts  移植自原版 Blueprint 2.0 的节点卡片/版本叠/标记等样式（AGPL-3.0-only，文件头注明来源）
panel/main.js        构建产物（浏览器 classic IIFE）
service/main.ts      极薄入口：动态 import ./服务.js（让 guest-check 能静态看到 OPENCHAMBER_SERVICE_PORT）
service/服务.ts      OpenChamber 适配层：HTTP JSON 接口、OpenCode 会话代理、旧 blueprint.json 迁移、事件流转发
service/服务.js      构建产物：bun build --no-bundle --target=node 转译的 Node ESM（同目录相对导入内核）
service/内核/        原版 Blueprint 2.0.10 内核（库/节点/事件/方案/纸条/收件/版本/分工表/图纸…，含 README）
service/记忆/        原版记忆模块（流水/梦/文字/index/README）
service/外部agent/目录.js  外部 agent 目录适配：OpenCode agent id 即节点类型，Agent按类型 留空
service/页.js        读 `提示词/` 的节选/改节工具
service/看得到.js    开场段/准备节点关系/开工话/继续话（去掉专家大师宿主依赖）
service/快照.js      快照路径辅助（service 暂未调用记快照）
service/会话器.js    节点 ↔ OpenCode 会话适配（失败不记会话、拿到 OpenCode id 后记版本）
提示词/              原版提示词模板（开场.md/工具.md/分段说明.md…，service 运行时按 URL 读取）
tests/regression.mjs 接口层回归脚本（--mode standalone / --mode host）
```

## 已知边界

- 画布节点默认按父子关系自动分层，工具条方向钮在竖排（默认，从上到下）和横排（从左到右流程图）之间切换并记住 `localStorage['blueprint.canvas.direction']`；拖动过或服务端存有 `position` 的节点固定在保存的绝对位置，不随自动布局/方向切换重排；新节点、没有 `position` 的旧节点按当前方向的自动布局。切换方向只重排自动节点（不清手动位置）。
- 画布平移/缩放状态（`host.storage` 的 `bp-view`）是宿主实例级偏好；存储不可用时只在本次会话生效。
- 流程图视图（`GET/PUT /flow` + 工具条「流程图」按钮 + 侧栏项目行「配置流程图」按钮）以 `.blueprint\流程图.json` 为准，旧 `.blueprint-flow\config.json` 只读兜底（两者都在时新文件优先；保存配置只写 `.blueprint\流程图.json`，不改旧文件）；流程图视图位置只在内存 `flowLocalPositions`（拖动不写服务端 `position`、不影响画布布局），进入/退出流程图视图、切换路线、切换项目、流程定义变化（含保存配置）都会清空并自动排版 + `fitView()`；任务类型切换只改视图变量（不写数据）；节点按编号 `numberLabel` 匹配，不存在的不画；`/flow` 只在切换/重选项目、配置面板保存或刷新页面时重新读取，运行中手工修改 `.blueprint\流程图.json` 不会自动刷新按钮（切换一次项目或刷新即可）；流程配置面板的 `id`（stage-N/extra-N/route-N）自动生成，不提供界面编辑。
- 节点状态只区分 `running` / `idle`（由 `GET /api/session/active` 对照）、`unknown`（OpenCode 不可用）；`error` 预留给后续的逐节点错误检测。
- 全部启动/停止以并发上限 4 执行（见上文）；节点很多（几十个）且 OpenCode 响应慢时，仍可能接近页面 `serviceRequest` 的 20 秒上限。
- 设置里的默认模型/默认类型只在保存时校验一次。之后模型或 agent 从 OpenCode 列表里消失，新建节点不会报错，而是静默回落到 OpenCode 默认模型 / `orchestrator`（设置弹层里该项会保留显示并带提示，方便发现并改掉）。
- 新建弹层的模型下拉在设置了默认模型后没有单独的「跟随 OpenCode」项（首项即默认模型）；想让新节点不带模型，先在设置里把默认模型改回「跟随 OpenCode」。
- 页面宽度 ≤ 760px 时项目侧栏改为覆盖在画布上方（选完项目自动收起），≤ 640px 时详情栏也改为覆盖在画布上方。
- 项目父会话只影响新创建的 OpenCode 会话：OpenChamber 的 `Update session` 不支持修改 `parentID`，所以升级前已有的节点会话不会改挂、也不补建父会话；旧会话在 OpenChamber 侧栏里仍按原样显示。
- `DELETE /projects` 同时删除 OpenCode 会话后，回收站里节点的 `sessionId` 仍指向已删除的旧会话；恢复时仅在 `GET /api/session/{sid}` 返回 404 才清空指针和会话标记（其他网络/5xx 错误不破坏数据），旧版本条目保留在版本表里但对应的旧会话已失效，恢复节点后请直接重新开始（会追加新版本并重建项目父会话）。
- 父子机制面板：画布灰节点（方案待确认）、顶栏「方案 (N)」弹层（确认/拒绝/编辑改加撤）、节点编号（`N1 名字`）与详情栏编号/类型/简介/近况、收件箱「节点收件」区（答→问题卡片 + 快捷回复（只填入输入框）+ 回复、定→知道了）均已实现；项目 brief 可在顶栏「项目 brief」编辑，也可在新建节点弹层的可选 brief 字段写入（仅当目录还没有项目记忆）；决策记录（`.blueprint/决策记录.md`）在方案确认/拒绝与回复收件时追加，并在节点首次开场时注入 `【决策记录】`（超过约 4000 字只取末尾）；`GET /notes`（纸条）只有接口，面板暂未展示纸条列表与回纸条（因此纸条回复不写决策记录）；卡片的新建弹层不填 `description`（方案里的新建项可在方案编辑里改）。
- 提案新建节点的 `directory` 强制跟随提案节点目录；新建节点不带模型（OpenCode 默认）。方案确认里的 `delete` 走内核 `删节点`（会连子树一起收进回收站）；修改已有节点允许用 `after` 改 `parentId`（与面板拖拽/原版“改不换位置”略有放宽）；直接调 `DELETE /nodes/:id` 时先把直属子节点上移到上一层再只回收该节点，以保持旧接口契约。
- 旧数据迁移在 service 启动/请求时自动执行（宿主因扩展文件变更自动重启 service 也会触发）：迁移前 `blueprint.pre-migration.bak.json` 保留旧 `blueprint.json` 全量，迁移幂等（`openchamber迁移:1` 哨兵 + `openchamber迁移过:<id>`）；迁移后的 `prompt` 会尽量写到 `.blueprint/节点/N#.md`（文件缺失时），模型/位置/回收站/方案/纸条/收件/编号都会带上。
- `POST /nodes/:id/stop` 仍对 OpenCode 发 `interrupt`（保持旧契约总是成功处理），只有事件流里该会话确实在跑（`sseBusy`）时才在内核记 `暂停`；节点 `开始` 在 start 成功后记（并置旧 `hasRun` 标记）；`DELETE /nodes/:id` 上移过的子节点在父节点恢复后不会自动挂回原父节点，需要再拖/挪节点。
- 未接原版宿主能力：`/teams`、外部 Codex/Claude Code 分支、专家/大师卡、做梦模型（`记忆/` 模块已搬但 service 未接做梦）、`记快照`/`记原话` 暂不在 service 调用；内核 `节点类型` 直接等于 OpenCode agent id（`/agents` 动态登记），`跑它的` 恒为 `dsh`。
