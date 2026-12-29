# Blueprint

OpenChamber 本地扩展：**每个节点 = 一个 OpenCode 会话**，在一个画布上编排多会话流程——单独/批量启动、发消息、收结果，按项目保存节点、会话与协作记录。

![画布竖排视图](docs/screenshots/canvas-vertical.png)

画布竖排（tidy 树自动布局）：顶部第二行是流程控制面状态行。

![流程图视图](docs/screenshots/flow-view.png)

流程图视图：按任务类型路线看阶段、核验台与评审节点；底部切换路线。

![节点详情与对话](docs/screenshots/node-detail.png)

节点详情：状态、简介与对话记录；发消息、收件回复都在详情里完成。

## 安装

在 OpenChamber 的 **设置 → 扩展** 里粘贴仓库地址安装（或打开 `openchamber://extensions/install?url=https%3A%2F%2Fgithub.com%2FSolaris-Falstaff%2Fopenchamber-blueprint`），然后在设置里完成批准。

也可以直接调本机 OpenChamber API（默认端口 `57123`；如实例开了访问认证，按你的实例附带鉴权头）：

```sh
# 1) 安装本地目录（也支持 git：把 path 换成 "url":"https://github.com/Solaris-Falstaff/openchamber-blueprint"）
curl -X POST http://127.0.0.1:57123/api/guests -H "Content-Type: application/json" \
  -d '{"path":"C:/Users/<you>/.config/openchamber/extensions/blueprint"}'

# 2) 授权 service 能力（值必须是该扩展请求的完整列表，本扩展为 ["service"]；可先 GET /api/guests 看 capabilities.requested）
curl -X PUT http://127.0.0.1:57123/api/guests/blueprint/capabilities -H "Content-Type: application/json" \
  -d '{"granted":["service"]}'
```

安装后侧栏出现 **Blueprint** 面板，也可从扩展页面菜单全屏打开。第 2 步等同于设置页批准对话框；未授权前第一次 `serviceRequest` 会返回 `NO_SERVICE`。

## 使用

- **项目**：侧栏列出已知项目，点项目卡片筛选画布，选「全部项目」看全部；「打开已有项目…」可接入含 `系统文档\信息.db` 的目录（含原版 Blueprint/DSH 项目）。每个项目的数据（节点、版本、事件、收件、方案）都在自己的 `系统文档\信息.db`，节点会话挂在项目父会话 `Blueprint · <项目名>` 下。
- **节点**：`新建独立节点` 填名称/任务描述/父节点/节点类型(OpenCode agent)/模型；卡片 `▶`/`■` 启动/停止，详情栏输入框直接说话；卡片六点拖动可保存位置，`+`/`-` 新建子节点/删除（删除进回收站）；`设置` 里可配默认类型、默认模型和 prompt 模板。
- **视图**：工具条方向钮切 **竖排**（默认 tidy 树，父节点居中于子节点）/ **横排**（从左到右）；项目有 `.blueprint\流程图.json` 或 `.blueprint-flow\config.json` 时出现 `流程图` 按钮，按阶段路线看节点（核验台、评审、额外门禁；切换路线只改视图）。
- **待处理**：顶栏 `收件箱 (N)` 汇总节点的权限请求、表单与两种收件——`答`（问题要你回）和 `定`（确认即可，「知道了」/回复）；画布左侧待确认条可快速跳转。
- **项目设置**：侧栏项目行可改显示名/描述、星标、删除（软删节点进回收站并移除该项目的 OpenCode 会话）、`配置流程图`（保存到 `.blueprint\流程图.json`）；顶栏 `项目 brief` 编辑 `.blueprint\项目记忆.md`，节点首次开场自动带上。

### DSH 项目兼容

打开已有项目（`POST /projects/open` 或面板「打开已有项目」）即可复用原版 Blueprint/DSH 的数据：`类型=普通`/`专家` 的节点按 `orchestrator` 跑；旧的 `session-…`/失效会话在下次启动时自动清指针并重建（挂到项目父会话）；`prompt` 缺省回退读 `.blueprint\节点\N?.md`；不在 OpenCode 目录里的模型回落默认模型。

## 流程控制面

项目目录有 `.blueprint-flow\config.json`（含 `nodeRoles` 角色到节点编号映射）即启用；没有该文件的项目不受影响。

- **发起**：在 `intake` 节点对话里发 `提交任务 [任务号] [类型] [风险] 描述` 或 `提交任务 [类型] [风险] 描述`（`新任务`、`/flow` 同义；任务号可省，自动生成）。不写类型/风险的自然语言会交给分诊节点写 `.blueprint-flow\triage.json` 后启动。
- **推进**：worker 写阶段产物、结束本轮后控制面做程序硬检；通过则当前核验台收到一件「定」核验收件。在核验台节点回复 `通过` 或 `退回 <原因>`（对话或收件箱都行）：通过推进下一阶段，`summary` 通过后运行完成并归档；退回同阶段返工，超过 `maxReworks` 进入 blocked 并归档。
- **不入模型**：发起命令与核验回复由控制面直接消费，不发给模型；同一时间只允许一个未完成运行。
- **状态文件**：都在项目目录下——`.blueprint-flow\runtime.json`（当前运行）、`gate-log.jsonl`（硬检/评审/派工/决定记录）、`hook-errors.log`；任务目录 `flow-runs\active\<runId>\` 在 done/blocked 后移到 `flow-runs\archive\<runId>\`。
- **接口与面板**：`GET /flow-state?directory=<项目>` 返回当前运行摘要；面板顶栏第二行显示一行控制面状态（等待核验时带核验台节点编号），命中命令/核验回复时顶部横幅显示回执。
- **更多**：6 条任务类型路线、L0/L1/L2 风险语义、各阶段产物硬检阈值、额外门禁与 Critic/Judge 评审规则见 `service/流程/`（`flow-engine.mjs`、`flow-checks.mjs`、`gate-protocol.mjs`、`控制器.js`）与派工文案，本文不展开。

## 已知边界

- **不做 on-tool 写权限边界**：worker 能写什么/跑什么靠流程提示词约束，控制面只校验产物在任务目录内；也不做沙箱提权/审批，`testCommand` 由 service 进程同步执行（默认超时 120 秒）。
- **不注入会话内通知**：控制面消息显示在面板状态行与 say/收件回复的回执横幅，不写进 OpenCode 会话；核验台没有模型展示轮次（直接放「定」收件，不给核验台建会话）。
- **OpenCode 偶发 `DIRECTORY_UNREACHABLE`**：OpenCode 对非系统盘/外接盘偶尔会报这个错（例如 Windows 上 D:、E: 盘），重发那一步即可，不是扩展或数据丢失。
- 旧 `.blueprint-flow\config.json` 只读兜底；`GET/PUT /flow` 以 `.blueprint\流程图.json` 为准，保存配置只写新文件。手动拖动/服务端 `position` 是绝对坐标，不随换方向重排。
- L1/L2 的 Critic/Judge 评审文件与 `data-review` 额外门已实现，standalone 回归覆盖的是 L0 路线、分诊与控制器自检。

## 开发与测试

```sh
bun install
bun run build    # panel/main.ts -> panel/main.js；service/服务.ts -> service/服务.js；service/main.ts -> service/main.js
bunx openchamber-guest-check
node tests/regression.mjs --mode standalone   # 83 条：临时端口/数据目录 + 进程内假 OpenCode，不碰真实数据
node tests/regression.mjs --mode host         # 可选：经运行中的 OpenChamber 走真实链路
```

> Windows：如果 `bun run build` 报找不到 `bun`，先把 `D:\NodeJs\node_modules\bun\bin` 加进 `PATH`（`$env:PATH="D:\NodeJs\node_modules\bun\bin;$env:PATH"`）。构建产物（`panel/main.js`、`service/服务.js`、`service/main.js`）随仓库提交，OpenChamber 只加载 JS。

目录结构：

- `panel/` 面板页面（`main.ts` 轮询/画布/流程图/详情/收件箱，`styles.ts`、`original-styles.ts` 样式，`index.html`，构建产物 `main.js`）
- `service/` 本地 service：`服务.ts`（HTTP 接口 + OpenCode 会话适配）、`内核/`（原版 Blueprint 2.0.10 内核）、`流程/`（原生 BFNOMAD 流程控制面）、`记忆/`、`会话器.js`、`看得到.js`、`页.js`、`快照.js`、`外部agent/`
- `plugin/` OpenCode 插件（注册 `propose_nodes` / `pass_note` 工具，回连 service）
- `提示词/` 开场/工具等提示词模板
- `tests/regression.mjs` 接口级功能回归
- `docs/screenshots/` 本文截图

<details>
<summary>接口速查（均需 <code>Authorization: Bearer &lt;service token&gt;</code>）</summary>

| 路径 | 用途 |
|---|---|
| `GET /state`、`GET /projects`、`POST /projects/open`、`PATCH/DELETE /projects` | 节点状态、项目列表/打开/改名/星标/删除 |
| `POST /nodes`、`PATCH/DELETE /nodes/:id`、`POST /nodes/:id/(start\|stop\|say\|retry\|model\|agent\|versions)` | 节点增删改与运行控制；`say` 发给节点（流程控制面启用时会先拦截流程命令/核验回复） |
| `GET /nodes/:id/messages`、`GET /notes`、`GET /receipts`、`GET /inbox`、`POST /nodes/:id/receipts/(reply\|ack)` | 对话、纸条、收件与待办回复 |
| `GET /proposals`、`POST /proposals/:id/(confirm\|reject)`、`PATCH /proposals/:id` | 方案查看/确认/拒绝/编辑 |
| `GET\|PUT /flow?directory=`、`GET /flow-state?directory=` | 流程定义（`.blueprint\流程图.json`）与流程控制面摘要 |
| `GET\|PUT /project-memory`、`GET /models`、`GET /agents`、`GET\|PATCH /settings` | 项目 brief、模型/agent 目录、设置与模板 |
| `GET /health`、`POST /start-all`、`POST /stop-all`、`POST /tools/propose-nodes`、`POST /tools/pass-note` | 就绪检查、批量并发启停（上限 4）、插件工具入口 |
</details>

## 版本历史

- **v0.2.1**（2026-12-29）：画布竖排 tidy 树自动布局（`7ca7cb2`，横竖排共用节点排序）；原生流程控制面（`90cf347`，BFNOMAD Blueprint Flow V2 移植，见「流程控制面」）；standalone 测试 83 条。
- **v0.2.0**（2026-12-28）：首个公开版——Blueprint 2.0 内核搬运、画布与流程图视图、多项目会话、DSH 项目兼容、方向切换与流程配置面板。
- v0.1.0：早期 MVP，已由 0.2.0 取代。

---

> 许可证：AGPL-3.0-only（见 `LICENSE`）。交互形态与内核搬运自 [wbohui123-sys/blueprint](https://github.com/wbohui123-sys/blueprint) 2.0.10（AGPL-3.0-only），移植与改写范围见 git 历史及 `panel/original-styles.ts`、`service/内核/README.md` 文件头说明。
