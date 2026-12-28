/**
 * Verbatim prompt text taken from the original Blueprint 2.0.10 defaults
 * (`defaults/package/提示词/开场.md`, `工具.md`). Section bodies are copied
 * exactly as the original `节选(文件, 名)` returns them (between `【名字】` and
 * the next `【`); the service adds the `【段名】` heading itself so the
 * injected blocks stay recognisable in transcripts.
 */

/** `开场.md` → 【开场】（正文，`{名字}` 由程序填） */
export const OPENING_BODY = `你是图上的 {类型}节点。

{位置}

项目的文件夹是 {文件夹}，这就是你的任务空间；外面的（包括上级目录里的说明文件）不是你的活，缺工具、缺接口、缺资料，问用户。当前关系帮助你找到协作者，工作以写给你的任务和实际收到的交接为准。

需要别的节点做什么、改什么，不要写成文档留在项目里，没人看；交付的时候直接和用户说，下一步由用户判断。要让某个节点知道的，可以用 pass_note 递纸条。默认不主动和别的节点联动，用户明确有这个意思时才递。

需要了解其他节点时，查 \`.blueprint/分工表.md\`。

写给你的（\`.blueprint/节点/\` 里你的那一份）：

{节点文件}

{项目记忆}

要退回旧版本、查用户的原话、参考别的项目，看 \`.blueprint/系统.md\`。`;

/** `开场.md` → 【项目记忆】（装在开场的 `{项目记忆}` 位置） */
export const PROJECT_MEMORY_BODY = `这个项目到现在的样子，是系统读你们和用户的全部对话整理的（{时间}），会过时；和文件里写的、用户现在说的不一样，以那边为准。

{内容}`;

/** `开场.md` → 【结构变了】 */
export const RELATION_CHANGED_TEMPLATE = `{位置}`;

/** `开场.md` → 【开工】 */
export const START_BODY = `开始`;

/** `开场.md` → 【继续】 */
export const CONTINUE_BODY = `继续`;

/** `开场.md` → 【纸条】 */
export const NOTE_BODY = `{谁}递来一张纸条：

{内容}`;

/** `开场.md` → 【纸条要回】 */
export const NOTE_REPLY_BODY = `它要你回话：你这一轮做完时最后说的话，会送回给它。`;

/** `开场.md` → 【纸条回话】 */
export const NOTE_ANSWER_BODY = `{谁}做完了你递的纸条 {号}，它最后说：

{话}`;

/** `开场.md` → 【用户回了】 */
export const RECEIPT_REPLY_BODY = `你放进收件箱的这一件，用户回了。

问：{问}

回：{回}`;

/** `工具.md` → 【propose_nodes】（`{Agent目录}` 换成当前可用的 agent 说明） */
export const PROPOSE_NODES_TOOL_DOC = `把分工方案摆到图上供用户确认。根据每个新节点的职责、需要的能力和用户偏好，从当前目录选最合适的 Agent。同一份方案可以选用不同的 Agent。

当前可选 Agent（type 填 OpenCode 当前可用的 agent id：orchestrator、build、plan、explorer、oracle、designer、fixer，以 /agents 实际列表为准）
{Agent目录}

nodes 里每项用不重复的 key 标识。新节点填名字 name、所选 Agent 的 type 和一句简介 description（卡上和分工表显示，最多 25 个字）。after 填已有节点编号或同一份方案里另一项的 key，省略就接在你后面。

要改图上已有的节点，node 写它的编号，只填要改的 Agent、名字或简介，省略 after。删除填 node 和 delete=true，接在它后面的也会删除。你自己和你上面的节点不能删。图上已有的节点用编号修改，避免重复新建。

方案会替换你上次待确认的方案。用户能改、能加、能撤，确认后才生效，新节点由用户开工。回执里的新编号已经定好，照编号把各自的职责、边界和交付写进对应文件，写完就停下。只需要帮手一起完成手上的工作时，用你自己的子 Agent 工具，用户也能在图上看到和停止它们。`;

/** `工具.md` → 【pass_note】 */
export const PASS_NOTE_TOOL_DOC = `给图上另一个节点递一张纸条，马上送到：它停着就开始处理，在做就插进它这一轮。to 写那个节点的编号；text 写要让它知道或请它做的事，它读不到你的对话，写到单看这张纸条就明白。reply 写 true，它这一轮做完时最后说的话会送回给你、叫醒你接着做；不写就不用回，交出去以后不用等。`;

/** `分工工具.js` 的 `简介上限` */
export const DESCRIPTION_MAX = 25;

/** `纸条.js` 的 `纸条上限` */
export const NOTE_MAX = 2000;
