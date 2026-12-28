/**
 * Blueprint OpenCode plugin (V2): registers the two parenting tools that the
 * original Blueprint 2.0 exposes to its nodes:
 *   - propose_nodes: propose new/edited/deleted nodes (the user confirms)
 *   - pass_note: deliver a note to another node (immediate, optional reply)
 *
 * Self-contained (no imports). Each call is forwarded to the blueprint service
 * through the OpenChamber guest service proxy at
 * `${new URL(process.env.OPENCHAMBER_AGENT_TOOL_URL).origin}/api/guests/blueprint/service/request`
 * with body `{ method, path, body }`; the service answers `{ status, body }`
 * where `body` is the JSON text returned by the service (`{ ok, text }` or
 * `{ ok:false, error }`). Non-node sessions are refused by the service and the
 * error text is returned to the model as ordinary tool output.
 */

const PROPOSE_NODES_DESCRIPTION = `把分工方案摆到图上供用户确认。根据每个新节点的职责、需要的能力和用户偏好，从当前目录选最合适的 Agent。同一份方案可以选用不同的 Agent。

当前可选 Agent（type 填 OpenCode 当前可用的 agent id：orchestrator、build、plan、explorer、oracle、designer、fixer，以 /agents 实际列表为准）
- orchestrator（type=orchestrator）
- build（type=build）
- plan（type=plan）
- explorer（type=explorer）

nodes 里每项用不重复的 key 标识。新节点填名字 name、所选 Agent 的 type 和一句简介 description（卡上和分工表显示，最多 25 个字）。after 填已有节点编号或同一份方案里另一项的 key，省略就接在你后面。

要改图上已有的节点，node 写它的编号，只填要改的 Agent、名字或简介，省略 after。删除填 node 和 delete=true，接在它后面的也会删除。你自己和你上面的节点不能删。图上已有的节点用编号修改，避免重复新建。

方案会替换你上次待确认的方案。用户能改、能加、能撤，确认后才生效，新节点由用户开工。回执里的新编号已经定好，照编号把各自的职责、边界和交付写进对应文件，写完就停下。只需要帮手一起完成手上的工作时，用你自己的子 Agent 工具，用户也能在图上看到和停止它们。`;

const PASS_NOTE_DESCRIPTION = `给图上另一个节点递一张纸条，马上送到：它停着就开始处理，在做就插进它这一轮。to 写那个节点的编号；text 写要让它知道或请它做的事，它读不到你的对话，写到单看这张纸条就明白。reply 写 true，它这一轮做完时最后说的话会送回给你、叫醒你接着做；不写就不用回，交出去以后不用等。`;

const PROPOSE_NODES_INPUT = {
  type: 'object',
  additionalProperties: false,
  required: ['nodes'],
  properties: {
    nodes: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['key'],
        properties: {
          key: { type: 'string', description: '方案里的临时名，同一份方案里不重复' },
          node: { type: 'string', description: '改或删图上已有的节点时写它的编号（改：只写要改的几样，不写 after）' },
          delete: { type: 'boolean', description: '写 true＝删掉 node 这个节点，连接在它后面的一起删；别的几样不用写' },
          name: { type: 'string' },
          type: { type: 'string', description: '新节点填所选 Agent 对应的 type，改已有节点时可省略' },
          description: { type: 'string', maxLength: 25, description: '一句简介，不超过 25 个字（卡上显示这一句）' },
          after: { type: 'string', description: '接在谁后面：已有节点的编号，或这份方案里另一项的 key；不写就接在你后面' },
        },
      },
    },
  },
};

const PASS_NOTE_INPUT = {
  type: 'object',
  additionalProperties: false,
  required: ['to', 'text'],
  properties: {
    to: { type: 'string', description: '收纸条的节点编号' },
    text: { type: 'string', maxLength: 2000, description: '纸条的话，不超过 2000 个字' },
    reply: { type: 'boolean', description: '要不要它做完把话回给你' },
  },
};

function serviceOrigin() {
  const raw = process.env.OPENCHAMBER_AGENT_TOOL_URL;
  if (!raw) return null;
  try {
    return new URL(raw).origin;
  } catch {
    return null;
  }
}

async function callBlueprintService(pathname, payload) {
  const origin = serviceOrigin();
  if (!origin) {
    return { ok: false, error: 'Blueprint 服务地址不可用：缺少 OPENCHAMBER_AGENT_TOOL_URL' };
  }
  let response;
  try {
    response = await fetch(`${origin}/api/guests/blueprint/service/request`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ method: 'POST', path: pathname, body: JSON.stringify(payload) }),
    });
  } catch (error) {
    return { ok: false, error: `Blueprint 服务不可达：${error && error.message ? error.message : String(error)}` };
  }
  const envelopeText = await response.text().catch(() => '');
  if (!response.ok) {
    return { ok: false, error: `Blueprint 服务返回 HTTP ${response.status}：${envelopeText.slice(0, 300) || '(空响应)'}` };
  }
  let envelope;
  try {
    envelope = JSON.parse(envelopeText);
  } catch {
    return { ok: false, error: `Blueprint 服务响应无法解析：${envelopeText.slice(0, 200)}` };
  }
  let parsed = null;
  if (envelope && typeof envelope.body === 'string' && envelope.body) {
    try {
      parsed = JSON.parse(envelope.body);
    } catch {
      parsed = null;
    }
  }
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: `Blueprint 服务返回了空响应（HTTP ${envelope && typeof envelope.status === 'number' ? envelope.status : '?'}）` };
  }
  if (parsed.ok === true) {
    return { ok: true, text: typeof parsed.text === 'string' ? parsed.text : '' };
  }
  return { ok: false, error: typeof parsed.error === 'string' && parsed.error ? parsed.error : `Blueprint 服务拒绝请求（HTTP ${envelope && typeof envelope.status === 'number' ? envelope.status : '?'}）` };
}

function toolResult(result) {
  return {
    content: result.ok ? result.text : String(result.error || 'Blueprint 工具调用失败'),
    metadata: { blueprint: { ok: result.ok === true } },
  };
}

export default {
  id: 'blueprint-tools',
  setup: async (ctx) => {
    await ctx.tool.transform((tools) => {
      tools.add({
        name: 'propose_nodes',
        description: PROPOSE_NODES_DESCRIPTION,
        input: PROPOSE_NODES_INPUT,
        options: {},
        async execute(input, context) {
          try {
            const args = input && typeof input === 'object' ? input : {};
            const sessionId = context && (context.sessionID || context.sessionId || context.session_id);
            const result = await callBlueprintService('/tools/propose-nodes', {
              sessionId: typeof sessionId === 'string' ? sessionId : '',
              nodes: args.nodes,
            });
            return toolResult(result);
          } catch (error) {
            return { content: `propose_nodes 失败：${error && error.message ? error.message : String(error)}`, metadata: { blueprint: { ok: false } } };
          }
        },
      });
      tools.add({
        name: 'pass_note',
        description: PASS_NOTE_DESCRIPTION,
        input: PASS_NOTE_INPUT,
        options: {},
        async execute(input, context) {
          try {
            const args = input && typeof input === 'object' ? input : {};
            const sessionId = context && (context.sessionID || context.sessionId || context.session_id);
            const result = await callBlueprintService('/tools/pass-note', {
              sessionId: typeof sessionId === 'string' ? sessionId : '',
              to: args.to,
              text: args.text,
              ...(args.reply !== undefined ? { reply: args.reply } : {}),
            });
            return toolResult(result);
          } catch (error) {
            return { content: `pass_note 失败：${error && error.message ? error.message : String(error)}`, metadata: { blueprint: { ok: false } } };
          }
        },
      });
    });
  },
};
