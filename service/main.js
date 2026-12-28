// service/main.ts
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";

// service/templates.ts
var OPENING_BODY = `你是图上的 {类型}节点。

{位置}

项目的文件夹是 {文件夹}，这就是你的任务空间；外面的（包括上级目录里的说明文件）不是你的活，缺工具、缺接口、缺资料，问用户。当前关系帮助你找到协作者，工作以写给你的任务和实际收到的交接为准。

需要别的节点做什么、改什么，不要写成文档留在项目里，没人看；交付的时候直接和用户说，下一步由用户判断。要让某个节点知道的，可以用 pass_note 递纸条。默认不主动和别的节点联动，用户明确有这个意思时才递。

需要了解其他节点时，查 \`.blueprint/分工表.md\`。

写给你的（\`.blueprint/节点/\` 里你的那一份）：

{节点文件}

{项目记忆}

要退回旧版本、查用户的原话、参考别的项目，看 \`.blueprint/系统.md\`。`;
var PROJECT_MEMORY_BODY = `这个项目到现在的样子，是系统读你们和用户的全部对话整理的（{时间}），会过时；和文件里写的、用户现在说的不一样，以那边为准。

{内容}`;
var RELATION_CHANGED_TEMPLATE = `{位置}`;
var START_BODY = `开始`;
var CONTINUE_BODY = `继续`;
var NOTE_BODY = `{谁}递来一张纸条：

{内容}`;
var NOTE_REPLY_BODY = `它要你回话：你这一轮做完时最后说的话，会送回给它。`;
var NOTE_ANSWER_BODY = `{谁}做完了你递的纸条 {号}，它最后说：

{话}`;
var RECEIPT_REPLY_BODY = `你放进收件箱的这一件，用户回了。

问：{问}

回：{回}`;
var DESCRIPTION_MAX = 25;
var NOTE_MAX = 2000;

// service/main.ts
var PORT = Number(process.env.OPENCHAMBER_SERVICE_PORT ?? "");
var TOKEN = process.env.OPENCHAMBER_SERVICE_TOKEN ?? "";
var DATA_DIR = process.env.OPENCHAMBER_SERVICE_DATA_DIR || path.join(os.tmpdir(), "openchamber-blueprint");
var STORE_FILE = path.join(DATA_DIR, "blueprint.json");
var SETTINGS_FILE = path.join(os.homedir(), ".config", "openchamber", "settings.json");
var DEFAULT_DIRECTORY = os.homedir() || "C:\\Users\\hspcadmin";
var OC_TIMEOUT_MS = 12000;
var MAX_BODY_BYTES = 512 * 1024;
var MESSAGE_LIMIT = 100;
var DEFAULT_AGENT = "orchestrator";
var MAX_TEMPLATES = 20;
var TEMPLATE_NAME_MAX = 80;
function defaultSettings() {
  return { defaultAgent: DEFAULT_AGENT, defaultModel: null, templates: [] };
}
function sanitizeSettings(value) {
  const out = defaultSettings();
  if (!value || typeof value !== "object" || Array.isArray(value))
    return out;
  const record = value;
  if (typeof record.defaultAgent === "string" && record.defaultAgent.trim()) {
    out.defaultAgent = record.defaultAgent.trim();
  }
  const model = sanitizeStoredModel(record.defaultModel);
  if (model)
    out.defaultModel = model;
  if (Array.isArray(record.templates)) {
    for (const item of record.templates) {
      if (!item || typeof item !== "object" || Array.isArray(item))
        continue;
      const entry = item;
      const name = typeof entry.name === "string" ? entry.name.trim() : "";
      const prompt = typeof entry.prompt === "string" ? entry.prompt.trim() : "";
      if (!name || !prompt)
        continue;
      out.templates.push({ name, prompt });
      if (out.templates.length >= MAX_TEMPLATES)
        break;
    }
  }
  return out;
}

class OcError extends Error {
  code;
  httpStatus;
  constructor(code, httpStatus, message) {
    super(message);
    this.code = code;
    this.httpStatus = httpStatus;
    this.name = "OcError";
  }
}

class HttpError extends Error {
  httpStatus;
  code;
  detail;
  constructor(httpStatus, code, detail) {
    super(detail);
    this.httpStatus = httpStatus;
    this.code = code;
    this.detail = detail;
    this.name = "HttpError";
  }
}
function messageOf(error) {
  if (error instanceof Error)
    return error.message;
  return String(error);
}
function readDesktopPort() {
  let raw;
  try {
    raw = fs.readFileSync(SETTINGS_FILE, "utf8");
  } catch (error) {
    throw new OcError("settings-unreadable", 503, `无法读取 OpenChamber 设置 ${SETTINGS_FILE}: ${messageOf(error)}`);
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new OcError("settings-unreadable", 503, `无法解析 OpenChamber 设置 ${SETTINGS_FILE}: ${messageOf(error)}`);
  }
  const port = Number(parsed?.desktopLocalPort);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new OcError("settings-unreadable", 503, "OpenChamber 设置里没有有效的 desktopLocalPort");
  }
  return port;
}
async function ocRequest(method, pathname, body) {
  const port = readDesktopPort();
  const url = `http://127.0.0.1:${port}${pathname}`;
  let response;
  try {
    const headers = { Accept: "application/json" };
    if (body !== undefined)
      headers["Content-Type"] = "application/json";
    response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(OC_TIMEOUT_MS)
    });
  } catch (error) {
    throw new OcError("opencode-unreachable", 502, `无法连接 OpenChamber 本地代理 (${method} ${pathname}): ${messageOf(error)}`);
  }
  let text = "";
  try {
    text = await response.text();
  } catch {}
  if (!response.ok) {
    throw new OcError("opencode-failed", 502, `OpenCode ${method} ${pathname} 返回 ${response.status}: ${text.slice(0, 400) || "(空响应)"}`);
  }
  if (!text)
    return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
function sessionPath(sessionId, suffix) {
  return `/api/session/${encodeURIComponent(sessionId)}${suffix}`;
}
async function deleteOcSession(sessionId) {
  const pathname = sessionPath(sessionId, "");
  try {
    const port = readDesktopPort();
    const url = `http://127.0.0.1:${port}${pathname}`;
    let response;
    try {
      response = await fetch(url, {
        method: "DELETE",
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(OC_TIMEOUT_MS)
      });
    } catch (error) {
      return { ok: false, error: `无法连接 OpenChamber 本地代理 (DELETE ${pathname}): ${messageOf(error)}` };
    }
    let text = "";
    try {
      text = await response.text();
    } catch {}
    if (response.ok || response.status === 404)
      return { ok: true };
    return { ok: false, error: `OpenCode DELETE ${pathname} 返回 ${response.status}: ${text.slice(0, 400) || "(空响应)"}` };
  } catch (error) {
    return { ok: false, error: messageOf(error) };
  }
}
var SESSION_DELETE_WAIT_MS = 2000;
async function deleteOcSessionBounded(sessionId, waitMs = SESSION_DELETE_WAIT_MS) {
  const task = deleteOcSession(sessionId);
  let timer;
  const pending = new Promise((resolve) => {
    timer = setTimeout(() => resolve("pending"), waitMs);
  });
  const outcome = await Promise.race([task, pending]);
  if (timer !== undefined)
    clearTimeout(timer);
  if (outcome === "pending") {
    task.then((result) => {
      if (!result.ok)
        console.warn(`[blueprint] background session delete failed for ${sessionId}: ${result.error ?? "unknown"}`);
    });
    return { state: "pending" };
  }
  return outcome.ok ? { state: "deleted" } : { state: "failed", error: outcome.error ?? "删除 OpenCode 会话失败" };
}
async function applySessionDelete(payload, sessionId) {
  const outcome = await deleteOcSessionBounded(sessionId);
  if (outcome.state === "deleted")
    payload.sessionDeleted = true;
  else if (outcome.state === "pending")
    payload.sessionDeletePending = true;
  else
    payload.sessionDeleteError = outcome.error;
}
async function fetchActiveSessions() {
  const response = await ocRequest("GET", "/api/session/active");
  const active = new Set;
  const data = response?.data;
  if (Array.isArray(data)) {
    for (const item of data) {
      if (typeof item === "string")
        active.add(item);
      else if (item && typeof item === "object") {
        const record = item;
        const id = typeof record.id === "string" ? record.id : typeof record.sessionId === "string" ? record.sessionId : null;
        if (id && (record.type === undefined || record.type === "running"))
          active.add(id);
      }
    }
    return active;
  }
  if (data && typeof data === "object") {
    for (const [sessionId, info] of Object.entries(data)) {
      if (info === "running") {
        active.add(sessionId);
        continue;
      }
      if (info && typeof info === "object") {
        const type = info.type;
        if (type === undefined || type === "running")
          active.add(sessionId);
      }
    }
  }
  return active;
}
var MODELS_TTL_MS = 30000;
var modelsCache = null;
var BLOCKED_VARIANTS = {
  hundsun_ai: ["medium"]
};
function isBlockedVariant(providerID, variantID) {
  const blocked = BLOCKED_VARIANTS[providerID];
  return Array.isArray(blocked) && blocked.includes(variantID);
}
function filterBlockedVariants(providerID, variants) {
  return variants.filter((variant) => !isBlockedVariant(providerID, variant.id));
}
function normalizeVariants(value) {
  if (!Array.isArray(value))
    return [];
  const out = [];
  for (const item of value) {
    if (typeof item === "string" && item)
      out.push({ id: item });
    else if (item && typeof item === "object" && !Array.isArray(item)) {
      const id = item.id;
      if (typeof id === "string" && id)
        out.push({ id });
    }
  }
  return out;
}
async function fetchModels(directory, force = false) {
  const now = Date.now();
  if (!force && modelsCache && modelsCache.directory === directory && now - modelsCache.at < MODELS_TTL_MS) {
    return modelsCache.models;
  }
  const query = new URLSearchParams({ "location[directory]": directory });
  const response = await ocRequest("GET", `/api/model?${query.toString()}`);
  const data = response?.data ?? response;
  if (!Array.isArray(data)) {
    throw new OcError("opencode-bad-response", 502, `OpenCode 模型列表返回格式异常: ${JSON.stringify(response).slice(0, 300)}`);
  }
  const models = [];
  for (const item of data) {
    if (!item || typeof item !== "object" || Array.isArray(item))
      continue;
    const record = item;
    const providerID = typeof record.providerID === "string" ? record.providerID : "";
    const id = typeof record.id === "string" ? record.id : typeof record.modelID === "string" ? record.modelID : "";
    if (!providerID || !id)
      continue;
    if (record.enabled === false)
      continue;
    const name = typeof record.name === "string" && record.name ? record.name : id;
    models.push({ providerID, id, name, variants: filterBlockedVariants(providerID, normalizeVariants(record.variants)) });
  }
  modelsCache = { at: now, directory, models };
  return models;
}
async function validateModel(raw, directory) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new HttpError(400, "invalid-model", "model 必须是 {providerID, id, variant?} 对象");
  }
  const record = raw;
  const providerID = typeof record.providerID === "string" ? record.providerID.trim() : "";
  const id = typeof record.id === "string" ? record.id.trim() : "";
  if (!providerID || !id)
    throw new HttpError(400, "invalid-model", "model 缺少 providerID 或 id");
  const models = await fetchModels(directory);
  const info = models.find((item) => item.providerID === providerID && item.id === id);
  if (!info)
    throw new HttpError(400, "invalid-model", `模型不存在: ${providerID}/${id}`);
  let variant;
  if (record.variant !== undefined && record.variant !== null && record.variant !== "") {
    if (typeof record.variant !== "string") {
      throw new HttpError(400, "invalid-variant", "variant 必须是字符串");
    }
    if (isBlockedVariant(providerID, record.variant)) {
      throw new HttpError(400, "invalid-variant", `模型 ${providerID}/${id} 不支持档位: ${record.variant}`);
    }
    if (!info.variants.some((item) => item.id === record.variant)) {
      throw new HttpError(400, "invalid-variant", `模型 ${providerID}/${id} 不支持档位: ${record.variant}`);
    }
    variant = record.variant;
  }
  return variant ? { providerID, id, variant } : { providerID, id };
}
var AGENTS_TTL_MS = 30000;
var agentsCache = null;
var INTERNAL_AGENTS = ["compaction", "title", "summary", "openchamber-private-review"];
function isInternalAgent(id) {
  return INTERNAL_AGENTS.includes(id);
}
async function fetchAgents(directory, force = false) {
  const now = Date.now();
  if (!force && agentsCache && agentsCache.directory === directory && now - agentsCache.at < AGENTS_TTL_MS) {
    return agentsCache.agents;
  }
  const query = new URLSearchParams({ "location[directory]": directory });
  const response = await ocRequest("GET", `/api/agent?${query.toString()}`);
  const data = response?.data ?? response;
  if (!Array.isArray(data)) {
    throw new OcError("opencode-bad-response", 502, `OpenCode agent 列表返回格式异常: ${JSON.stringify(response).slice(0, 300)}`);
  }
  const agents = [];
  for (const item of data) {
    if (!item || typeof item !== "object" || Array.isArray(item))
      continue;
    const record = item;
    const id = typeof record.id === "string" ? record.id.trim() : "";
    if (!id || isInternalAgent(id))
      continue;
    const name = typeof record.name === "string" && record.name ? record.name : id;
    agents.push({ id, name });
  }
  if (agents.length > 0) {
    agentsCache = { at: now, directory, agents };
  } else if (agentsCache && agentsCache.directory === directory) {
    agentsCache = null;
  }
  return agents;
}
async function validateAgent(raw, directory) {
  if (typeof raw !== "string" || !raw.trim()) {
    throw new HttpError(400, "invalid-agent", "agent 必须是 agent id 字符串");
  }
  const id = raw.trim();
  if (isInternalAgent(id)) {
    throw new HttpError(400, "invalid-agent", `内部 agent 不可用作节点类型: ${id}`);
  }
  const agents = await fetchAgents(directory);
  if (!agents.some((item) => item.id === id)) {
    throw new HttpError(400, "invalid-agent", `agent 不存在: ${id}`);
  }
  return id;
}
function sanitizeStoredModel(value) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    return null;
  const record = value;
  const providerID = typeof record.providerID === "string" ? record.providerID : "";
  const id = typeof record.id === "string" ? record.id : "";
  if (!providerID || !id)
    return null;
  const variant = typeof record.variant === "string" && record.variant ? record.variant : undefined;
  return variant ? { providerID, id, variant } : { providerID, id };
}
function sanitizePosition(value) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    return null;
  const record = value;
  const { x, y } = record;
  if (typeof x !== "number" || !Number.isFinite(x) || typeof y !== "number" || !Number.isFinite(y))
    return null;
  return { x, y };
}
function sanitizeNode(value) {
  if (!value || typeof value !== "object")
    return null;
  const record = value;
  if (typeof record.id !== "string" || !record.id)
    return null;
  const model = sanitizeStoredModel(record.model);
  const agent = typeof record.agent === "string" && record.agent.trim() ? record.agent.trim() : DEFAULT_AGENT;
  const position = sanitizePosition(record.position);
  const number = typeof record.number === "number" && Number.isInteger(record.number) && record.number > 0 ? record.number : undefined;
  const description = typeof record.description === "string" ? record.description : undefined;
  const hasRun = record.hasRun === true ? true : undefined;
  const seenRelationKey = typeof record.seenRelationKey === "string" && record.seenRelationKey ? record.seenRelationKey : undefined;
  const lastNote = typeof record.lastNote === "string" && record.lastNote ? record.lastNote : undefined;
  const flag = record.flag === 0 || record.flag === 1 || record.flag === 2 ? record.flag : undefined;
  return {
    id: record.id,
    title: typeof record.title === "string" ? record.title : record.id,
    prompt: typeof record.prompt === "string" ? record.prompt : "",
    parentId: typeof record.parentId === "string" && record.parentId ? record.parentId : null,
    sessionId: typeof record.sessionId === "string" && record.sessionId ? record.sessionId : null,
    createdAt: typeof record.createdAt === "number" ? record.createdAt : Date.now(),
    ...typeof record.directory === "string" ? { directory: record.directory } : {},
    ...model ? { model } : {},
    ...position ? { position } : {},
    agent,
    ...number !== undefined ? { number } : {},
    ...description !== undefined ? { description } : {},
    ...hasRun !== undefined ? { hasRun } : {},
    ...seenRelationKey !== undefined ? { seenRelationKey } : {},
    ...lastNote !== undefined ? { lastNote } : {},
    ...flag !== undefined ? { flag } : {}
  };
}
function sanitizeTrashNode(value) {
  const node = sanitizeNode(value);
  if (!node)
    return null;
  const deletedAt = value.deletedAt;
  return {
    ...node,
    deletedAt: typeof deletedAt === "number" && Number.isFinite(deletedAt) ? deletedAt : Date.now()
  };
}
function nodeDirectory(node) {
  return node.directory ?? DEFAULT_DIRECTORY;
}
function sanitizeRecordList(value) {
  if (!Array.isArray(value))
    return [];
  const out = [];
  for (const item of value) {
    if (!item || typeof item !== "object" || Array.isArray(item))
      continue;
    const record = item;
    if (typeof record.id !== "string" || !record.id)
      continue;
    out.push(record);
  }
  return out;
}
function ensureNumbering(store) {
  let changed = false;
  if (!store.numberSeq || typeof store.numberSeq !== "object") {
    store.numberSeq = {};
    changed = true;
  }
  const seq = store.numberSeq;
  const bump = (dir, value) => {
    if (!Number.isInteger(value) || value <= 0)
      return;
    if ((seq[dir] ?? 0) < value) {
      seq[dir] = value;
      changed = true;
    }
  };
  for (const node of store.nodes) {
    const n = node.number;
    if (typeof n === "number")
      bump(nodeDirectory(node), n);
  }
  for (const node of store.trash) {
    const n = node.number;
    if (typeof n === "number")
      bump(nodeDirectory(node), n);
  }
  for (const proposal of store.proposals) {
    if (!proposal || !Array.isArray(proposal.items))
      continue;
    const dir = typeof proposal.directory === "string" && proposal.directory ? proposal.directory : DEFAULT_DIRECTORY;
    for (const item of proposal.items) {
      if (item && item.kind === "new" && typeof item.nodeNumber === "number")
        bump(dir, item.nodeNumber);
    }
  }
  for (const node of store.nodes) {
    if (typeof node.number === "number" && node.number > 0)
      continue;
    const dir = nodeDirectory(node);
    seq[dir] = (seq[dir] ?? 0) + 1;
    node.number = seq[dir];
    changed = true;
  }
  for (const node of store.trash) {
    if (typeof node.number === "number" && node.number > 0)
      continue;
    const dir = nodeDirectory(node);
    seq[dir] = (seq[dir] ?? 0) + 1;
    node.number = seq[dir];
    changed = true;
  }
  return changed;
}
function loadStore() {
  try {
    const raw = fs.readFileSync(STORE_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.nodes)) {
      const nodes = parsed.nodes.map(sanitizeNode).filter((node) => node !== null);
      const trash = [];
      const seen = new Set;
      if (Array.isArray(parsed.trash)) {
        for (const item of parsed.trash) {
          const trashed = sanitizeTrashNode(item);
          if (!trashed || seen.has(trashed.id))
            continue;
          seen.add(trashed.id);
          trash.push(trashed);
        }
      }
      const numberSeqRaw = parsed.numberSeq && typeof parsed.numberSeq === "object" && !Array.isArray(parsed.numberSeq) ? parsed.numberSeq : {};
      const numberSeq = {};
      for (const [dir, value] of Object.entries(numberSeqRaw)) {
        if (typeof value === "number" && Number.isInteger(value) && value > 0)
          numberSeq[dir] = value;
      }
      const store = {
        version: 1,
        nodes,
        trash,
        settings: sanitizeSettings(parsed.settings),
        numberSeq,
        proposalSeq: typeof parsed.proposalSeq === "number" && Number.isInteger(parsed.proposalSeq) && parsed.proposalSeq >= 0 ? parsed.proposalSeq : 0,
        noteSeq: typeof parsed.noteSeq === "number" && Number.isInteger(parsed.noteSeq) && parsed.noteSeq >= 0 ? parsed.noteSeq : 0,
        proposals: sanitizeRecordList(parsed.proposals),
        notes: sanitizeRecordList(parsed.notes),
        receipts: sanitizeRecordList(parsed.receipts)
      };
      for (const item of store.proposals) {
        if (!Array.isArray(item.items))
          item.items = [];
        if (typeof item.status !== "string")
          item.status = "pending";
        if (typeof item.directory !== "string" || !item.directory)
          item.directory = DEFAULT_DIRECTORY;
      }
      for (const note of store.notes) {
        if (typeof note.status !== "string")
          note.status = "void";
        if (typeof note.reply !== "boolean")
          note.reply = false;
      }
      for (const receipt of store.receipts) {
        if (typeof receipt.status !== "string")
          receipt.status = "pending";
        if (receipt.kind !== "answer" && receipt.kind !== "confirm")
          receipt.kind = "answer";
      }
      let maxProposal = store.proposalSeq;
      for (const p of store.proposals)
        if (typeof p.number === "number" && p.number > maxProposal)
          maxProposal = p.number;
      if (maxProposal !== store.proposalSeq)
        store.proposalSeq = maxProposal;
      let maxNote = store.noteSeq;
      for (const n of store.notes)
        if (typeof n.number === "number" && n.number > maxNote)
          maxNote = n.number;
      if (maxNote !== store.noteSeq)
        store.noteSeq = maxNote;
      const numberingChanged = ensureNumbering(store);
      if (numberingChanged) {
        try {
          saveStore(store);
        } catch {}
      }
      return store;
    }
  } catch {}
  return {
    version: 1,
    nodes: [],
    trash: [],
    settings: defaultSettings(),
    numberSeq: {},
    proposalSeq: 0,
    noteSeq: 0,
    proposals: [],
    notes: [],
    receipts: []
  };
}
var saveStoreCounter = 0;
function sleepSync(ms) {
  try {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
  } catch {}
}
function saveStore(store) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const text = JSON.stringify(store, null, 2);
  saveStoreCounter = (saveStoreCounter + 1) % 1e6;
  const tmp = `${STORE_FILE}.${process.pid}.${saveStoreCounter}.tmp`;
  fs.writeFileSync(tmp, text, "utf8");
  for (let attempt = 0;attempt < 10; attempt += 1) {
    try {
      fs.renameSync(tmp, STORE_FILE);
      return;
    } catch (error) {
      const code = error?.code;
      if (code !== "EPERM" && code !== "EACCES" && code !== "EBUSY") {
        try {
          fs.unlinkSync(tmp);
        } catch {}
        throw error;
      }
      sleepSync(15);
    }
  }
  try {
    fs.writeFileSync(STORE_FILE, text, "utf8");
  } finally {
    try {
      fs.unlinkSync(tmp);
    } catch {}
  }
}
function receiptCountFor(receipts, nodeId) {
  if (!Array.isArray(receipts))
    return 0;
  let count = 0;
  for (const receipt of receipts) {
    if (receipt && receipt.nodeId === nodeId && receipt.status === "pending")
      count += 1;
  }
  return count;
}
function receiptKindFor(receipts, nodeId) {
  if (!Array.isArray(receipts))
    return null;
  let kind = null;
  for (const receipt of receipts) {
    if (receipt && receipt.nodeId === nodeId && receipt.status === "pending")
      kind = receipt.kind;
  }
  return kind;
}
function nodeFlagValue(flag) {
  return flag === 1 || flag === 2 ? flag : 0;
}
function publicNode(node, status, receipts) {
  const pend = pendingFor(node.sessionId);
  const number = typeof node.number === "number" && node.number > 0 ? node.number : 0;
  return {
    id: node.id,
    number,
    numberLabel: `N${number}`,
    title: node.title,
    prompt: node.prompt,
    parentId: node.parentId,
    sessionId: node.sessionId,
    createdAt: node.createdAt,
    directory: node.directory ?? null,
    status,
    pendingCount: pend.length,
    waitingReason: waitingReasonFor(pend),
    model: node.model ?? null,
    agent: node.agent || DEFAULT_AGENT,
    error: errorFor(node.sessionId),
    position: node.position ?? null,
    description: node.description ?? "",
    hasRun: node.hasRun === true,
    lastNote: node.lastNote ?? "",
    receiptCount: receiptCountFor(receipts, node.id),
    receiptKind: receiptKindFor(receipts, node.id),
    flag: nodeFlagValue(node.flag)
  };
}
function directoryBasename(dir) {
  const norm = dir.replace(/[\\/]+$/, "");
  if (!norm)
    return dir;
  const idx = Math.max(norm.lastIndexOf("\\"), norm.lastIndexOf("/"));
  const name = idx >= 0 ? norm.slice(idx + 1) : norm;
  return name || norm;
}
function handleProjects(res, url) {
  const store = loadStore();
  const counts = new Map;
  for (const node of store.nodes) {
    const dir = node.directory ?? DEFAULT_DIRECTORY;
    counts.set(dir, (counts.get(dir) ?? 0) + 1);
  }
  const current = (url.searchParams.get("current") ?? "").trim();
  if (current)
    counts.set(current, counts.get(current) ?? 0);
  const projects = [...counts.entries()].map(([directory, nodeCount]) => ({ directory, name: directoryBasename(directory), nodeCount })).sort((a, b) => b.nodeCount - a.nodeCount || (a.directory < b.directory ? -1 : a.directory > b.directory ? 1 : 0));
  sendJson(res, 200, { projects });
}
function publicTrashNode(node) {
  const number = typeof node.number === "number" && node.number > 0 ? node.number : 0;
  return {
    id: node.id,
    number,
    numberLabel: `N${number}`,
    title: node.title,
    prompt: node.prompt,
    parentId: node.parentId,
    sessionId: node.sessionId,
    model: node.model ?? null,
    createdAt: node.createdAt,
    deletedAt: node.deletedAt
  };
}
function statusFor(node, active) {
  if (!node.sessionId)
    return "idle";
  if (pendingFor(node.sessionId).length > 0)
    return "waiting";
  if (active.has(node.sessionId))
    return "running";
  if (sseBusy.get(node.sessionId) === true)
    return "running";
  if (errorFor(node.sessionId))
    return "error";
  return "idle";
}
function newNodeId() {
  return `node-${crypto.randomBytes(6).toString("hex")}`;
}
function nodeLabel(node) {
  return `N${node.number ?? 0}「${node.title ?? ""}」`;
}
function oneLine(text) {
  return String(text ?? "").replace(/\s+/g, " ").trim();
}
function parseNodeNumber(raw) {
  const text = String(raw ?? "").trim();
  const match = /^[Nn]?(\d+)$/.exec(text);
  if (!match)
    return null;
  const value = Number(match[1]);
  return Number.isInteger(value) && value > 0 ? value : null;
}
function findNodeByNumber(store, directory, value) {
  const dir = directory ?? DEFAULT_DIRECTORY;
  const inDir = store.nodes.filter((node) => nodeDirectory(node) === dir && node.number === value);
  if (inDir.length >= 1)
    return inDir[0];
  const anywhere = store.nodes.filter((node) => node.number === value);
  return anywhere.length === 1 ? anywhere[0] : null;
}
function resolveNodeRef(store, directory, raw) {
  const text = String(raw ?? "").trim();
  if (!text)
    return null;
  const byId = store.nodes.find((node) => node.id === text);
  if (byId)
    return byId;
  const parsed = parseNodeNumber(text);
  if (parsed === null)
    return null;
  return findNodeByNumber(store, directory, parsed);
}
function nodesForDirectory(store, directory) {
  return store.nodes.filter((node) => nodeDirectory(node) === directory);
}
function directParentOf(store, node) {
  if (!node.parentId)
    return null;
  return store.nodes.find((item) => item.id === node.parentId) ?? null;
}
function directChildrenOf(store, node) {
  return store.nodes.filter((item) => item.parentId === node.id && item.id !== node.id);
}
function labelList(nodes) {
  const list = nodes.filter((node) => !!node).sort((a, b) => (a.number ?? 0) - (b.number ?? 0)).map((node) => `N${node.number ?? 0}「${oneLine(node.title)}」`);
  return list.length ? list.join("、") : "无";
}
function positionOf(store, node) {
  const parent = directParentOf(store, node);
  const children = directChildrenOf(store, node);
  return [
    `当前节点 ${labelList([node])}`,
    `直接上游 ${labelList([parent])}`,
    `并行伙伴 无`,
    `直接下游 ${labelList(children)}`
  ].join(`
`);
}
function divisionTableText(store, directory) {
  const nodes = nodesForDirectory(store, directory);
  if (nodes.length === 0)
    return "";
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const lines = [];
  const visited = new Set;
  const childrenOf = new Map;
  for (const node of nodes) {
    const parentId = node.parentId && byId.has(node.parentId) && node.parentId !== node.id ? node.parentId : null;
    const list = childrenOf.get(parentId) ?? [];
    list.push(node);
    childrenOf.set(parentId, list);
  }
  const place = (node, depth) => {
    if (visited.has(node.id))
      return;
    visited.add(node.id);
    const parent = directParentOf(store, node);
    const parentSuffix = parent ? `，接在 ${labelList([parent])}后面` : "";
    const type = node.agent || DEFAULT_AGENT;
    const summary = oneLine(node.lastNote) || oneLine(node.description);
    lines.push(`${"  ".repeat(depth)}- ${nodeLabel(node)}（${type}${parentSuffix}）${summary ? `：${summary}` : ""}`);
    for (const child of childrenOf.get(node.id) ?? [])
      place(child, depth + 1);
  };
  for (const rootNode of childrenOf.get(null) ?? [])
    place(rootNode, 0);
  for (const node of nodes)
    if (!visited.has(node.id))
      place(node, 0);
  return lines.join(`
`);
}
function nodeFileRel(number) {
  return `.blueprint/节点/N${number}.md`;
}
function readNodeFile(directory, number) {
  const dir = path.join(directory, ".blueprint", "节点");
  try {
    const exact = path.join(dir, `N${number}.md`);
    if (fs.existsSync(exact))
      return fs.readFileSync(exact, "utf8").trim();
    const prefix = `N${number}`;
    const names = fs.readdirSync(dir).filter((name) => name.endsWith(".md") && name.startsWith(prefix) && !/^\d/.test(name.slice(prefix.length))).sort();
    if (names.length)
      return fs.readFileSync(path.join(dir, names[0]), "utf8").trim();
  } catch {}
  return "";
}
function projectMemoryFile(directory) {
  return path.join(path.resolve(directory || DEFAULT_DIRECTORY), ".blueprint", "项目记忆.md");
}
function readProjectMemory(directory) {
  try {
    const file = projectMemoryFile(directory);
    const stat = fs.statSync(file);
    const content = fs.readFileSync(file, "utf8").trim();
    return content ? { content, at: stat.mtimeMs } : null;
  } catch {
    return null;
  }
}
var PROJECT_MEMORY_MAX = 20000;
function localTimeString(ms = Date.now()) {
  const d = new Date(ms);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}
async function appendDecisionRecord(directory, entryLines) {
  try {
    const dir = path.resolve(directory || DEFAULT_DIRECTORY);
    const file = path.join(dir, ".blueprint", "决策记录.md");
    await fs.promises.mkdir(path.dirname(file), { recursive: true });
    let head = "";
    let gap = "";
    try {
      const stat = await fs.promises.stat(file);
      if (stat.size === 0) {
        head = `# 决策记录

`;
      } else {
        const existing = await fs.promises.readFile(file, "utf8");
        if (existing && !existing.endsWith(`

`))
          gap = existing.endsWith(`
`) ? `
` : `

`;
      }
    } catch {
      head = `# 决策记录

`;
    }
    const title = String(entryLines[0] ?? "");
    const lines = [`## ${localTimeString()} ${title}`];
    for (const line of entryLines.slice(1)) {
      lines.push(`- ${String(line).replace(/\r?\n/g, `
  `)}`);
    }
    const block = `${lines.join(`
`)}

`;
    await fs.promises.appendFile(file, `${head}${gap}${block}`, "utf8");
  } catch (error) {
    console.warn(`[blueprint] 决策记录写入失败 (${directory}): ${messageOf(error)}`);
  }
}
function readDecisionLog(directory) {
  try {
    const file = path.join(path.resolve(directory || DEFAULT_DIRECTORY), ".blueprint", "决策记录.md");
    return fs.readFileSync(file, "utf8").trim();
  } catch {
    return "";
  }
}
var DECISION_LOG_PROMPT_MAX = 4000;
function decisionLogForPrompt(text) {
  const chars = Array.from(text);
  if (chars.length <= DECISION_LOG_PROMPT_MAX)
    return text;
  return `（记录较长，仅保留末尾约 ${DECISION_LOG_PROMPT_MAX} 字）
${chars.slice(-DECISION_LOG_PROMPT_MAX).join("")}`;
}
async function handleGetProjectMemory(res, url) {
  const dirRaw = (url.searchParams.get("directory") ?? "").trim();
  const directory = dirRaw || DEFAULT_DIRECTORY;
  try {
    const content = await fs.promises.readFile(projectMemoryFile(directory), "utf8");
    sendJson(res, 200, { ok: true, directory, content, exists: true });
  } catch (error) {
    if (error?.code === "ENOENT") {
      sendJson(res, 200, { ok: true, directory, content: "", exists: false });
      return;
    }
    throw new HttpError(500, "project-memory-unreadable", `读取项目记忆失败: ${messageOf(error)}`);
  }
}
async function handlePutProjectMemory(req, res) {
  const body = await readJsonBody(req);
  const dirRaw = (textField(body, "directory") ?? "").trim();
  const directory = dirRaw || DEFAULT_DIRECTORY;
  const content = body.content;
  if (typeof content !== "string") {
    throw new HttpError(400, "invalid-content", "content 必须是字符串");
  }
  const length = Array.from(content).length;
  if (length > PROJECT_MEMORY_MAX) {
    throw new HttpError(400, "content-too-long", `项目记忆不超过 ${PROJECT_MEMORY_MAX} 个字，收到 ${length} 个字`);
  }
  try {
    const file = projectMemoryFile(directory);
    await fs.promises.mkdir(path.dirname(file), { recursive: true });
    await fs.promises.writeFile(file, content, "utf8");
  } catch (error) {
    throw new HttpError(500, "project-memory-write-failed", `写入项目记忆失败: ${messageOf(error)}`);
  }
  sendJson(res, 200, { ok: true, directory });
}
function formatMemoryTime(ms) {
  const d = new Date(ms);
  if (Number.isNaN(d.getTime()))
    return "";
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日 ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
async function writeDivisionTable(directory, store) {
  try {
    const dir = path.resolve(directory);
    const text = divisionTableText(store, directory);
    const file = path.join(dir, ".blueprint", "分工表.md");
    await fs.promises.mkdir(path.dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.tmp`;
    await fs.promises.writeFile(tmp, text ? `${text}
` : "", "utf8");
    await fs.promises.rename(tmp, file);
  } catch (error) {
    console.warn(`[blueprint] 分工表没写成 (${directory}): ${messageOf(error)}`);
  }
}
async function refreshDivisionTable(directory) {
  await writeDivisionTable(directory, loadStore());
}
function fillTemplate(template, values) {
  return String(template).replace(/\{([^{}\s]+)\}/g, (whole, name) => Object.prototype.hasOwnProperty.call(values, name) ? String(values[name] ?? "") : whole);
}
function relationKeyOf(store, node) {
  const directory = nodeDirectory(node);
  const position = positionOf(store, node);
  const table = divisionTableText(store, directory);
  const hash = crypto.createHash("sha256").update(table).digest("hex").slice(0, 16);
  return `${position}
#${hash}`;
}
function buildOpeningText(store, node) {
  const directory = nodeDirectory(node);
  const number = node.number ?? 0;
  const nodeContent = readNodeFile(directory, number);
  const memory = readProjectMemory(directory);
  const memoryText = memory ? fillTemplate(PROJECT_MEMORY_BODY, { 时间: formatMemoryTime(memory.at), 内容: memory.content }) : "";
  const body = fillTemplate(OPENING_BODY, {
    名字: node.title,
    编号: `N${number}`,
    类型: node.agent || DEFAULT_AGENT,
    位置: `【当前关系】
${positionOf(store, node)}`,
    文件夹: path.resolve(directory),
    分工表: divisionTableText(store, directory),
    节点文件: nodeContent || "（还没有写给你的文件）",
    项目记忆: memoryText
  }).replace(/\n{3,}/g, `

`).trim();
  const table = divisionTableText(store, directory);
  const tableBlock = table ? `

【分工表】
${table}` : "";
  const decisionLog = readDecisionLog(directory);
  const decisionBlock = decisionLog ? `

【决策记录】
${decisionLogForPrompt(decisionLog)}` : "";
  return `【开场】
${body}${decisionBlock}${tableBlock}`;
}
function buildRelationChangedText(store, node) {
  const position = positionOf(store, node);
  const body = fillTemplate(RELATION_CHANGED_TEMPLATE, { 位置: position });
  const head = body.includes(position) ? body : [body, position].filter(Boolean).join(`

`);
  const table = divisionTableText(store, nodeDirectory(node));
  return `【当前关系】
【结构变了】
${head}${table ? `

【分工表】
${table}` : ""}`;
}
async function sendPromptToNode(nodeId, coreText, opts = {}) {
  const store = loadStore();
  const node = store.nodes.find((item) => item.id === nodeId);
  if (!node)
    throw new HttpError(404, "node-not-found", `节点不存在: ${nodeId}`);
  if (!node.sessionId)
    throw new HttpError(400, "no-session", "节点没有关联的 OpenCode 会话");
  const sessionId = node.sessionId;
  const relationKey = relationKeyOf(store, node);
  const parts = [];
  if (!node.seenRelationKey) {
    parts.push(buildOpeningText(store, node));
  } else if (node.seenRelationKey !== relationKey) {
    parts.push(buildRelationChangedText(store, node));
  }
  parts.push(coreText);
  const text = parts.join(`

`);
  clearSessionError(sessionId);
  try {
    const payload = { text };
    if (opts.delivery)
      payload.delivery = opts.delivery;
    await ocRequest("POST", sessionPath(sessionId, "/prompt"), payload);
  } catch (error) {
    setSessionError(sessionId, messageOf(error));
    throw error;
  }
  idleHandled.delete(sessionId);
  markNodeFields(nodeId, { seenRelationKey: relationKey });
}
function markNodeFields(nodeId, patch) {
  try {
    const fresh = loadStore();
    const target = fresh.nodes.find((item) => item.id === nodeId);
    if (!target)
      return;
    Object.assign(target, patch);
    saveStore(fresh);
  } catch (error) {
    console.warn(`[blueprint] node state not saved (${nodeId}): ${messageOf(error)}`);
  }
}
async function isSessionRunning(sessionId) {
  if (sseBusy.get(sessionId) === true)
    return true;
  try {
    const active = await fetchActiveSessions();
    return active.has(sessionId);
  } catch {
    return false;
  }
}
async function sendToNode(node, coreText) {
  if (!node.sessionId)
    throw new HttpError(400, "no-session", "节点没有关联的 OpenCode 会话");
  const running = await isSessionRunning(node.sessionId);
  await sendPromptToNode(node.id, coreText, running ? { delivery: "steer" } : {});
}
function pendingReceiptsFor(store, nodeId) {
  return store.receipts.filter((receipt) => receipt.nodeId === nodeId && receipt.status === "pending");
}
function settleReceipts(store, nodeId, status, replyText) {
  let changed = 0;
  const now = Date.now();
  for (const receipt of store.receipts) {
    if (receipt.nodeId !== nodeId || receipt.status !== "pending")
      continue;
    receipt.status = status;
    receipt.answeredAt = now;
    if (replyText !== undefined)
      receipt.replyText = replyText;
    changed += 1;
  }
  return changed;
}
var idleHandled = new Set;
function markTurnActivity(sessionId) {
  if (sessionId)
    idleHandled.delete(sessionId);
}
function triggerTurnEnd(sessionId) {
  if (idleHandled.has(sessionId))
    return;
  idleHandled.add(sessionId);
  handleNodeTurnEnd(sessionId).catch((error) => {
    console.error(`[blueprint] turn-end handling failed for ${sessionId}: ${messageOf(error)}`);
  });
}
function availableAgentsText(agents) {
  if (!agents.length)
    return "当前没有可用 Agent，请用户在「Agent 选择」检查。仍可改名或删除已有节点。";
  return agents.map((agent) => `- ${agent.name}（type=${agent.id} · 沿用 Agent 默认模型）`).join(`
`);
}
function tailChars(text, max) {
  const chars = Array.from(text);
  return chars.length > max ? `${chars.slice(0, max).join("")}……` : text;
}
function paragraphsOf(text) {
  return String(text ?? "").split(/\r?\n\s*\r?\n/).map((part) => part.trim()).filter(Boolean);
}
async function fetchLastAssistantText(sessionId) {
  try {
    const response = await ocRequest("GET", sessionPath(sessionId, `/message?limit=${MESSAGE_LIMIT}&order=asc`));
    const messages = cleanMessages(response);
    for (let index = messages.length - 1;index >= 0; index -= 1) {
      const message = messages[index];
      if (message.role === "assistant" && message.text.trim())
        return message.text;
    }
  } catch (error) {
    console.warn(`[blueprint] 读不到 ${sessionId} 的消息: ${messageOf(error)}`);
  }
  const live = liveBySession.get(sessionId);
  if (live?.lastRun?.text?.trim())
    return live.lastRun.text;
  if (live?.current?.text?.trim())
    return live.current.text;
  return "";
}
async function handleNodeTurnEnd(sessionId) {
  const initial = loadStore();
  const initialNode = initial.nodes.find((item) => item.sessionId === sessionId);
  if (!initialNode)
    return;
  const text = (await fetchLastAssistantText(sessionId)).trim();
  const store = loadStore();
  const node = store.nodes.find((item) => item.id === initialNode.id);
  if (!node)
    return;
  const now = Date.now();
  const firstParagraph = paragraphsOf(text)[0] ?? "";
  const lastParagraph = paragraphsOf(text).pop() ?? "";
  const kind = lastParagraph ? /[?？]/.test(lastParagraph) ? "answer" : "confirm" : "answer";
  const receiptText = clip(lastParagraph || text, 500);
  for (const old of pendingReceiptsFor(store, node.id)) {
    old.status = "acked";
    old.answeredAt = now;
  }
  store.receipts.push({
    id: `receipt-${crypto.randomBytes(5).toString("hex")}`,
    nodeId: node.id,
    kind,
    text: receiptText,
    createdAt: now,
    status: "pending"
  });
  if (store.receipts.length > 1000) {
    const finished = store.receipts.filter((item) => item.status !== "pending");
    const drop = new Set(finished.slice(0, finished.length - 500).map((item) => item.id));
    if (drop.size)
      store.receipts = store.receipts.filter((item) => !drop.has(item.id));
  }
  const note = Array.from(oneLine(firstParagraph)).slice(0, 80).join("");
  if (note)
    node.lastNote = note;
  const replyText = tailChars(text, NOTE_MAX * 2);
  const notesToAnswer = store.notes.filter((item) => item.toNodeId === node.id && item.status === "delivered" && item.reply === true && item.repliedAt === undefined);
  const answerJobs = [];
  for (const item of notesToAnswer) {
    item.status = "replied";
    item.replyText = replyText;
    item.repliedAt = now;
    const fromNode = store.nodes.find((candidate) => candidate.id === item.fromNodeId);
    if (fromNode) {
      answerJobs.push({
        fromNodeId: item.fromNodeId,
        fromLabel: nodeLabel(node),
        noteLabel: `P${item.number}`,
        replyText: replyText.trim() || "（它没说话）"
      });
    }
  }
  saveStore(store);
  await refreshDivisionTable(nodeDirectory(node));
  for (const job of answerJobs) {
    const body = fillTemplate(NOTE_ANSWER_BODY, { 谁: job.fromLabel, 号: job.noteLabel, 话: job.replyText });
    const message = `【纸条回话】
${body}`;
    try {
      const fresh = loadStore();
      const fromNode = fresh.nodes.find((candidate) => candidate.id === job.fromNodeId);
      if (fromNode)
        await sendToNode(fromNode, message);
    } catch (error) {
      console.warn(`[blueprint] 纸条回话没送到 ${job.fromNodeId}: ${messageOf(error)}`);
    }
  }
}
function proposalLabel(proposal) {
  return `F${proposal.number}`;
}
function publicProposalItem(store, item) {
  const target = item.nodeId ? store.nodes.find((node) => node.id === item.nodeId) : undefined;
  return {
    key: item.key,
    kind: item.kind,
    ...item.nodeNumber !== undefined ? { nodeNumber: item.nodeNumber, numberLabel: `N${item.nodeNumber}` } : {},
    ...item.nodeId ? { nodeId: item.nodeId } : {},
    ...item.delete ? { delete: true } : {},
    ...item.name !== undefined ? { name: item.name } : {},
    ...item.type !== undefined ? { type: item.type } : {},
    ...item.description !== undefined ? { description: item.description } : {},
    ...item.after !== undefined ? { after: item.after } : {},
    ...target ? { targetTitle: target.title } : {}
  };
}
function publicProposal(store, proposal) {
  const proposer = store.nodes.find((node) => node.id === proposal.proposerNodeId);
  return {
    id: proposal.id,
    number: proposal.number,
    label: proposalLabel(proposal),
    status: proposal.status,
    proposerNodeId: proposal.proposerNodeId,
    proposerSessionId: proposal.proposerSessionId,
    ...proposer ? { proposerNumber: proposer.number, proposerTitle: proposer.title } : {},
    directory: proposal.directory,
    createdAt: proposal.createdAt,
    ...proposal.decidedAt !== undefined ? { decidedAt: proposal.decidedAt } : {},
    items: proposal.items.map((item) => publicProposalItem(store, item)),
    ...proposal.result ? { result: proposal.result } : {}
  };
}
async function handleToolProposeNodes(res, req) {
  const body = await readJsonBody(req);
  const sessionId = (textField(body, "sessionId") ?? "").trim();
  const rawNodes = body.nodes;
  const before = loadStore();
  const proposer = sessionId ? before.nodes.find((node) => node.sessionId === sessionId) : undefined;
  if (!proposer) {
    sendJson(res, 404, { ok: false, error: "这个会话不是 Blueprint 的节点" });
    return;
  }
  const directory = nodeDirectory(proposer);
  try {
    if (!Array.isArray(rawNodes) || rawNodes.length === 0) {
      throw new HttpError(400, "invalid-nodes", "方案里至少要有一个节点");
    }
    const agents = await fetchAgents(directory);
    const agentIds = new Set(agents.map((agent) => agent.id));
    const tooLong = rawNodes.filter((item) => Array.from(String(item?.description ?? "")).length > DESCRIPTION_MAX).map((item) => {
      const record = item;
      return String(record?.name || record?.key || "");
    });
    if (tooLong.length) {
      throw new HttpError(400, "description-too-long", `简介不超过 ${DESCRIPTION_MAX} 个字：${tooLong.join("、")} 的太长了，改短再摆。`);
    }
    const seenKeys = new Set;
    const seenEdit = new Set;
    const seenDelete = new Set;
    const items = [];
    for (let index = 0;index < rawNodes.length; index += 1) {
      const raw = rawNodes[index];
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
        throw new HttpError(400, "invalid-nodes", "nodes 每项要写节点信息");
      }
      const record = raw;
      const keyRaw = typeof record.key === "string" ? record.key.trim() : "";
      if (!keyRaw)
        throw new HttpError(400, "key-required", `第 ${index + 1} 个节点没写键`);
      if (seenKeys.has(keyRaw))
        throw new HttpError(400, "duplicate-key", `键「${keyRaw}」重复了`);
      seenKeys.add(keyRaw);
      const rawTarget = typeof record.node === "string" ? record.node.trim() : record.node !== undefined && record.node !== null ? String(record.node).trim() : "";
      const rawAfter = typeof record.after === "string" && record.after.trim() ? record.after.trim() : typeof record.after === "number" ? String(record.after) : "";
      const rawName = typeof record.name === "string" ? record.name.trim() : "";
      const rawType = typeof record.type === "string" ? record.type.trim() : "";
      const rawDescription = record.description !== undefined && record.description !== null ? String(record.description) : "";
      if (rawTarget) {
        const target = resolveNodeRef(before, directory, rawTarget);
        if (!target) {
          if (record.delete === true)
            throw new HttpError(400, "node-not-found", `要删的「${rawTarget}」不是图上的节点`);
          throw new HttpError(400, "node-not-found", `要改的「${rawTarget}」不是图上的节点`);
        }
        if (record.delete === true) {
          if (seenDelete.has(target.id))
            throw new HttpError(400, "invalid-nodes", `${rawTarget} 在这份方案里删了两次`);
          seenDelete.add(target.id);
          if (target.id === proposer.id) {
            throw new HttpError(400, "invalid-nodes", `${rawTarget} 是你自己或在你上面：删了你也跟着没了，不能放进你的方案`);
          }
          let ancestor = directParentOf(before, proposer);
          const guard = new Set;
          while (ancestor && !guard.has(ancestor.id)) {
            guard.add(ancestor.id);
            if (ancestor.id === target.id) {
              throw new HttpError(400, "invalid-nodes", `${rawTarget} 是你自己或在你上面：删了你也跟着没了，不能放进你的方案`);
            }
            ancestor = directParentOf(before, ancestor);
          }
          items.push({
            key: keyRaw,
            kind: "delete",
            nodeNumber: target.number,
            nodeId: target.id,
            delete: true,
            name: target.title
          });
          continue;
        }
        if (seenEdit.has(target.id))
          throw new HttpError(400, "invalid-nodes", `${rawTarget} 在这份方案里改了两次`);
        seenEdit.add(target.id);
        let type = target.agent || DEFAULT_AGENT;
        if (rawType) {
          if (!agentIds.has(rawType)) {
            throw new HttpError(400, "invalid-agent", `${rawTarget} 的类型只能是当前可用 Agent：没有「${rawType}」
${availableAgentsText(agents)}`);
          }
          type = rawType;
        }
        items.push({
          key: keyRaw,
          kind: "edit",
          nodeNumber: target.number,
          nodeId: target.id,
          name: rawName || target.title,
          type,
          description: rawDescription === "" ? target.description ?? "" : rawDescription,
          ...rawAfter ? { after: rawAfter } : {}
        });
        continue;
      }
      const name = rawName;
      if (!name)
        throw new HttpError(400, "name-required", `「${keyRaw}」没写名字`);
      if (!rawType) {
        throw new HttpError(400, "type-required", `请为「${name || keyRaw}」选择 Agent，填写 type。
${availableAgentsText(agents)}`);
      }
      if (isInternalAgent(rawType)) {
        throw new HttpError(400, "invalid-agent", `内部 agent 不可用作节点类型: ${rawType}`);
      }
      if (!agentIds.has(rawType)) {
        throw new HttpError(400, "invalid-agent", `${rawType} 现在开不了，请按「Agent 选择」的当前目录重新选择。
${availableAgentsText(agents)}`);
      }
      items.push({
        key: keyRaw,
        kind: "new",
        name,
        type: rawType,
        description: rawDescription,
        ...rawAfter ? { after: rawAfter } : {}
      });
    }
    for (const item of items) {
      if (!item.after)
        continue;
      if (seenKeys.has(item.after)) {
        const trail = new Set([item.key]);
        let cursor = item.after;
        while (cursor && seenKeys.has(cursor)) {
          if (trail.has(cursor)) {
            throw new HttpError(400, "invalid-nodes", `方案里的节点接成了环（${[...trail].join(" → ")} → ${cursor}）`);
          }
          trail.add(cursor);
          const nextItem = items.find((candidate) => candidate.key === cursor);
          cursor = nextItem?.after && seenKeys.has(nextItem.after) ? nextItem.after : undefined;
        }
        continue;
      }
      const ref = resolveNodeRef(before, directory, item.after);
      if (!ref) {
        throw new HttpError(400, "invalid-nodes", `「${item.key}」接在的「${item.after}」不是这份方案里的键，也不是图上的节点`);
      }
      if (seenDelete.has(ref.id)) {
        throw new HttpError(400, "invalid-nodes", `「${item.key}」接在的 ${item.after} 要删掉（删一个节点会连它后面的一起删）`);
      }
    }
    for (const item of items) {
      if (item.kind === "edit" && item.after) {
        const ref = seenKeys.has(item.after) ? null : resolveNodeRef(before, directory, item.after);
        if (!ref) {
          if (seenKeys.has(item.after))
            continue;
          throw new HttpError(400, "invalid-nodes", `「${item.key}」接在的「${item.after}」不是这份方案里的键，也不是图上的节点`);
        }
        if (ref.id === item.nodeId)
          throw new HttpError(400, "invalid-nodes", `「${item.key}」不能接在自己后面`);
        if (seenDelete.has(ref.id))
          throw new HttpError(400, "invalid-nodes", `「${item.key}」接在的 ${item.after} 要删掉（删一个节点会连它后面的一起删）`);
      }
    }
    const store = loadStore();
    const proposerNow = store.nodes.find((node) => node.id === proposer.id);
    if (!proposerNow)
      throw new HttpError(404, "node-not-found", "提案节点已不在图上");
    ensureNumbering(store);
    for (const item of items) {
      if (item.kind !== "new")
        continue;
      store.numberSeq[directory] = (store.numberSeq[directory] ?? 0) + 1;
      item.nodeNumber = store.numberSeq[directory];
    }
    const now = Date.now();
    for (const old of store.proposals) {
      if (old.status === "pending" && old.proposerNodeId === proposer.id) {
        old.status = "replaced";
        old.decidedAt = now;
      }
    }
    store.proposalSeq = (store.proposalSeq ?? 0) + 1;
    const number = store.proposalSeq;
    const proposal = {
      id: `proposal-${crypto.randomBytes(5).toString("hex")}`,
      number,
      proposerNodeId: proposer.id,
      proposerSessionId: sessionId,
      status: "pending",
      createdAt: now,
      directory,
      items
    };
    store.proposals.push(proposal);
    saveStore(store);
    const newItems = items.filter((item) => item.kind === "new" && item.nodeNumber !== undefined);
    const label = proposalLabel(proposal);
    let text;
    if (newItems.length) {
      const lines = newItems.map((item) => `- ${item.key} → N${item.nodeNumber}「${item.name ?? ""}」：${nodeFileRel(item.nodeNumber).replace(/\\/g, "/")}`).join(`
`);
      text = `方案 ${label} 摆给用户了。新节点的编号已经定了，确认后就用这些号、以后也不会变：
${lines}
照这些编号把写给每个新节点的那份写进上面的文件，写完这一轮停下。他确认了节点就建出来，你这一件就完了。`;
    } else {
      text = `方案 ${label} 摆给用户了。他确认了，改和删才生效，你这一件就完了；这一轮停下。`;
    }
    sendJson(res, 200, { ok: true, text, proposal: publicProposal(store, proposal) });
  } catch (error) {
    if (error instanceof HttpError) {
      sendJson(res, error.httpStatus, { ok: false, error: error.detail });
      return;
    }
    throw error;
  }
}
function handleProposalsList(res, url) {
  const store = loadStore();
  const all = truthyFlag(url.searchParams.get("all")) || url.searchParams.get("all") === "1";
  const list = store.proposals.filter((proposal) => all || proposal.status === "pending").sort((a, b) => a.number - b.number).map((proposal) => publicProposal(store, proposal));
  sendJson(res, 200, { proposals: list });
}
function resolveAfterParentId(store, proposal, item, createdByKey, keys) {
  if (!item.after)
    return null;
  if (keys.has(item.after))
    return createdByKey.get(item.after) ?? null;
  const ref = resolveNodeRef(store, proposal.directory, item.after);
  return ref ? ref.id : null;
}
async function handleProposalConfirm(res, id) {
  const store = loadStore();
  const proposal = store.proposals.find((item) => item.id === id);
  if (!proposal)
    throw new HttpError(404, "proposal-not-found", `没有方案 ${id}`);
  if (proposal.status !== "pending") {
    const how = proposal.status === "confirmed" ? "确认了" : proposal.status === "rejected" ? "拒绝了" : "被替换了";
    throw new HttpError(400, "proposal-not-pending", `方案 ${proposalLabel(proposal)} 已经${how}`);
  }
  const proposer = store.nodes.find((node) => node.id === proposal.proposerNodeId);
  if (!proposer)
    throw new HttpError(404, "node-not-found", "提案节点已不在图上");
  const directory = proposal.directory;
  const keys = new Set(proposal.items.map((item) => item.key));
  const createdByKey = new Map;
  const createdSummary = [];
  const newItems = proposal.items.filter((item) => item.kind === "new");
  const editItems = proposal.items.filter((item) => item.kind === "edit");
  const deleteItems = proposal.items.filter((item) => item.kind === "delete");
  const pendingNew = [...newItems];
  let guard = 0;
  while (pendingNew.length) {
    guard += 1;
    if (guard > newItems.length * newItems.length + 10)
      throw new HttpError(400, "invalid-nodes", "方案里的节点接成了环");
    const index = pendingNew.findIndex((item2) => !item2.after || !keys.has(item2.after) || createdByKey.has(item2.after));
    if (index < 0)
      throw new HttpError(400, "invalid-nodes", "方案里的节点接成了环");
    const [item] = pendingNew.splice(index, 1);
    const sessionBody = {
      title: item.name ?? item.key,
      agent: item.type || DEFAULT_AGENT,
      location: { directory }
    };
    const created = await ocRequest("POST", "/api/session", sessionBody);
    const data = created;
    const sessionId = data?.data?.id ?? data?.id;
    if (typeof sessionId !== "string" || !sessionId) {
      throw new OcError("opencode-bad-response", 502, `创建会话的返回缺少 id: ${JSON.stringify(created).slice(0, 300)}`);
    }
    const afterKeyParent = item.after && keys.has(item.after) ? createdByKey.get(item.after) : undefined;
    const existingParent = item.after && !keys.has(item.after) ? resolveNodeRef(store, directory, item.after) : undefined;
    const parentId = afterKeyParent ?? existingParent?.id ?? proposer.id;
    const node = {
      id: newNodeId(),
      number: item.nodeNumber,
      title: item.name ?? item.key,
      prompt: "",
      parentId,
      sessionId,
      createdAt: Date.now(),
      directory,
      agent: item.type || DEFAULT_AGENT,
      ...item.description ? { description: item.description } : {}
    };
    store.nodes.push(node);
    createdByKey.set(item.key, node.id);
    item.nodeId = node.id;
    createdSummary.push({ key: item.key, nodeId: node.id, number: node.number ?? 0, title: node.title });
  }
  const updatedSummary = [];
  for (const item of editItems) {
    const target = item.nodeId ? store.nodes.find((node) => node.id === item.nodeId) : undefined;
    if (!target)
      continue;
    if (item.name !== undefined)
      target.title = item.name;
    if (item.description !== undefined)
      target.description = item.description;
    if (item.type && item.type !== (target.agent || DEFAULT_AGENT)) {
      if (target.sessionId) {
        await ocRequest("POST", sessionPath(target.sessionId, "/agent"), { agent: item.type });
      }
      target.agent = item.type;
    }
    if (item.after) {
      const parentId = resolveAfterParentId(store, proposal, item, createdByKey, keys);
      if (parentId && parentId !== target.id)
        target.parentId = parentId;
    }
    updatedSummary.push({ nodeId: target.id, number: target.number ?? 0, title: target.title });
  }
  const deletedSummary = [];
  for (const item of deleteItems) {
    const index = store.nodes.findIndex((node) => node.id === item.nodeId);
    if (index < 0)
      continue;
    const [removed] = store.nodes.splice(index, 1);
    const trashed = { ...removed, deletedAt: Date.now() };
    store.trash = store.trash.filter((entry) => entry.id !== removed.id);
    store.trash.push(trashed);
    deletedSummary.push({ nodeId: removed.id, number: removed.number ?? 0, title: removed.title });
    for (const other of store.proposals) {
      if (other.status === "pending" && other.proposerNodeId === removed.id) {
        other.status = "replaced";
        other.decidedAt = Date.now();
      }
    }
    if (removed.sessionId && !store.nodes.some((node) => node.sessionId === removed.sessionId))
      dropSessionState(removed.sessionId);
  }
  proposal.status = "confirmed";
  proposal.decidedAt = Date.now();
  proposal.result = { created: createdSummary, updated: updatedSummary, deleted: deletedSummary };
  settleReceipts(store, proposer.id, "answered", "");
  saveStore(store);
  const dirs = new Set([directory]);
  for (const item of editItems) {
    const node = store.nodes.find((candidate) => candidate.id === item.nodeId);
    if (node)
      dirs.add(nodeDirectory(node));
  }
  for (const item of deleteItems) {
    const trashed = store.trash.find((candidate) => candidate.id === item.nodeId);
    if (trashed)
      dirs.add(nodeDirectory(trashed));
  }
  const decisionLines = [];
  const parentSuffix = (nodeId) => {
    const node = nodeId ? store.nodes.find((candidate) => candidate.id === nodeId) : undefined;
    const parent = node && node.parentId ? store.nodes.find((candidate) => candidate.id === node.parentId) : undefined;
    return parent ? `（接在 N${parent.number ?? 0}「${parent.title}」后面）` : "";
  };
  for (const item of createdSummary)
    decisionLines.push(`新建 N${item.number}「${item.title}」${parentSuffix(item.nodeId)}`);
  for (const item of updatedSummary)
    decisionLines.push(`修改 N${item.number}「${item.title}」${parentSuffix(item.nodeId)}`);
  for (const item of deletedSummary)
    decisionLines.push(`删除 N${item.number}「${item.title}」`);
  if (decisionLines.length === 0)
    decisionLines.push("（无节点变更）");
  await appendDecisionRecord(directory, [`方案 ${proposalLabel(proposal)} 已确认`, ...decisionLines]);
  for (const dir of dirs)
    await refreshDivisionTable(dir);
  sendJson(res, 200, {
    ok: true,
    proposal: publicProposal(store, proposal),
    created: createdSummary,
    updated: updatedSummary,
    deleted: deletedSummary
  });
}
async function handleProposalReject(res, id) {
  const store = loadStore();
  const proposal = store.proposals.find((item) => item.id === id);
  if (!proposal)
    throw new HttpError(404, "proposal-not-found", `没有方案 ${id}`);
  if (proposal.status !== "pending") {
    const how = proposal.status === "confirmed" ? "确认了" : proposal.status === "rejected" ? "拒绝了" : "被替换了";
    throw new HttpError(400, "proposal-not-pending", `方案 ${proposalLabel(proposal)} 已经${how}`);
  }
  proposal.status = "rejected";
  proposal.decidedAt = Date.now();
  saveStore(store);
  const kindText = { new: "新建", edit: "修改", delete: "删除" };
  const itemLines = (proposal.items ?? []).map((item) => {
    const num = item.nodeNumber !== undefined ? ` N${item.nodeNumber}` : "";
    const name = item.name ? `「${item.name}」` : "";
    return `${kindText[item.kind] ?? item.kind}${num}${name}（key=${item.key}）`;
  });
  await appendDecisionRecord(proposal.directory, [`方案 ${proposalLabel(proposal)} 已拒绝`, ...itemLines.length ? itemLines : ["（无方案项）"]]);
  sendJson(res, 200, { ok: true, proposal: publicProposal(store, proposal) });
}
function handleProposalGet(res, id) {
  const store = loadStore();
  const proposal = store.proposals.find((item) => item.id === id || proposalLabel(item) === id || String(item.number) === id);
  if (!proposal)
    throw new HttpError(404, "proposal-not-found", `没有方案 ${id}`);
  sendJson(res, 200, { proposal: publicProposal(store, proposal) });
}
async function handleProposalPatch(req, res, id) {
  const body = await readJsonBody(req);
  const store = loadStore();
  const proposal = store.proposals.find((item) => item.id === id || proposalLabel(item) === id || String(item.number) === id);
  if (!proposal)
    throw new HttpError(404, "proposal-not-found", `没有方案 ${id}`);
  if (proposal.status !== "pending") {
    const how = proposal.status === "confirmed" ? "确认了" : proposal.status === "rejected" ? "拒绝了" : "被替换了";
    throw new HttpError(400, "proposal-not-pending", `方案 ${proposalLabel(proposal)} 已经${how}`);
  }
  const proposer = store.nodes.find((node) => node.id === proposal.proposerNodeId);
  if (!proposer)
    throw new HttpError(404, "node-not-found", "提案节点已不在图上");
  const directory = proposal.directory;
  const rawItems = body.items;
  if (!Array.isArray(rawItems)) {
    throw new HttpError(400, "invalid-items", "items 要是方案项的数组");
  }
  if (rawItems.length === 0) {
    throw new HttpError(400, "invalid-nodes", "方案里至少要有一个节点");
  }
  const agents = await fetchAgents(directory);
  const agentIds = new Set(agents.map((agent) => agent.id));
  const tooLong = rawItems.filter((item) => Array.from(String(item?.description ?? "")).length > DESCRIPTION_MAX).map((item) => {
    const record = item;
    return String(record?.name || record?.key || "");
  });
  if (tooLong.length) {
    throw new HttpError(400, "description-too-long", `简介不超过 ${DESCRIPTION_MAX} 个字：${tooLong.join("、")} 的太长了，改短再摆。`);
  }
  const oldByKey = new Map;
  for (const item of proposal.items)
    oldByKey.set(item.key, item);
  const seenKeys = new Set;
  const seenEdit = new Set;
  const seenDelete = new Set;
  const items = [];
  for (let index = 0;index < rawItems.length; index += 1) {
    const raw = rawItems[index];
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      throw new HttpError(400, "invalid-nodes", "items 每项要写方案项信息");
    }
    const record = raw;
    const keyRaw = typeof record.key === "string" ? record.key.trim() : "";
    if (!keyRaw)
      throw new HttpError(400, "key-required", `第 ${index + 1} 个方案项没写键`);
    if (seenKeys.has(keyRaw))
      throw new HttpError(400, "duplicate-key", `键「${keyRaw}」重复了`);
    seenKeys.add(keyRaw);
    const prev = oldByKey.get(keyRaw);
    const kindRaw = typeof record.kind === "string" ? record.kind.trim() : "";
    const kind = kindRaw || prev?.kind || "";
    const rawAfter = typeof record.after === "string" && record.after.trim() ? record.after.trim() : typeof record.after === "number" ? String(record.after) : "";
    const rawName = typeof record.name === "string" ? record.name.trim() : "";
    const rawType = typeof record.type === "string" ? record.type.trim() : "";
    const rawDescription = record.description !== undefined && record.description !== null ? String(record.description) : "";
    if (kind === "new") {
      const name = rawName;
      if (!name)
        throw new HttpError(400, "name-required", `「${keyRaw}」没写名字`);
      if (!rawType) {
        throw new HttpError(400, "type-required", `请为「${name || keyRaw}」选择 Agent，填写 type。
${availableAgentsText(agents)}`);
      }
      if (isInternalAgent(rawType)) {
        throw new HttpError(400, "invalid-agent", `内部 agent 不可用作节点类型: ${rawType}`);
      }
      if (!agentIds.has(rawType)) {
        throw new HttpError(400, "invalid-agent", `${rawType} 现在开不了，请按「Agent 选择」的当前目录重新选择。
${availableAgentsText(agents)}`);
      }
      const item = {
        key: keyRaw,
        kind: "new",
        name,
        type: rawType,
        description: rawDescription,
        ...rawAfter ? { after: rawAfter } : {}
      };
      if (prev && prev.kind === "new" && typeof prev.nodeNumber === "number")
        item.nodeNumber = prev.nodeNumber;
      items.push(item);
      continue;
    }
    if (kind === "edit" || kind === "delete") {
      let target = null;
      const incomingNodeId = typeof record.nodeId === "string" ? record.nodeId.trim() : "";
      const incomingNode = typeof record.node === "string" ? record.node.trim() : typeof record.node === "number" ? String(record.node) : typeof record.nodeNumber === "string" && record.nodeNumber.trim() ? record.nodeNumber.trim() : typeof record.nodeNumber === "number" && Number.isFinite(record.nodeNumber) ? `N${record.nodeNumber}` : "";
      if (incomingNodeId)
        target = store.nodes.find((node) => node.id === incomingNodeId) ?? null;
      if (!target && incomingNode)
        target = resolveNodeRef(store, directory, incomingNode);
      if (!target && prev && prev.kind === kind && prev.nodeId) {
        target = store.nodes.find((node) => node.id === prev.nodeId) ?? null;
      }
      if (!target) {
        const ref = incomingNode || incomingNodeId || keyRaw;
        if (kind === "delete")
          throw new HttpError(400, "node-not-found", `要删的「${ref}」不是图上的节点`);
        throw new HttpError(400, "node-not-found", `要改的「${ref}」不是图上的节点`);
      }
      if (kind === "delete") {
        if (seenDelete.has(target.id))
          throw new HttpError(400, "invalid-nodes", `${target.title} 在这份方案里删了两次`);
        seenDelete.add(target.id);
        if (target.id === proposer.id) {
          throw new HttpError(400, "invalid-nodes", `${target.title} 是你自己或在你上面：删了你也跟着没了，不能放进你的方案`);
        }
        let ancestor = directParentOf(store, proposer);
        const guard = new Set;
        while (ancestor && !guard.has(ancestor.id)) {
          guard.add(ancestor.id);
          if (ancestor.id === target.id) {
            throw new HttpError(400, "invalid-nodes", `${target.title} 是你自己或在你上面：删了你也跟着没了，不能放进你的方案`);
          }
          ancestor = directParentOf(store, ancestor);
        }
        items.push({
          key: keyRaw,
          kind: "delete",
          nodeNumber: target.number,
          nodeId: target.id,
          delete: true,
          name: target.title
        });
        continue;
      }
      if (seenEdit.has(target.id))
        throw new HttpError(400, "invalid-nodes", `${target.title} 在这份方案里改了两次`);
      seenEdit.add(target.id);
      let type = target.agent || DEFAULT_AGENT;
      if (rawType) {
        if (!agentIds.has(rawType)) {
          throw new HttpError(400, "invalid-agent", `${target.title} 的类型只能是当前可用 Agent：没有「${rawType}」
${availableAgentsText(agents)}`);
        }
        type = rawType;
      }
      items.push({
        key: keyRaw,
        kind: "edit",
        nodeNumber: target.number,
        nodeId: target.id,
        name: rawName || target.title,
        type,
        description: rawDescription === "" ? target.description ?? "" : rawDescription,
        ...rawAfter ? { after: rawAfter } : {}
      });
      continue;
    }
    throw new HttpError(400, "invalid-nodes", `「${keyRaw}」的方案项类型（kind）只能是 new、edit 或 delete`);
  }
  for (const item of items) {
    if (!item.after)
      continue;
    if (seenKeys.has(item.after)) {
      const trail = new Set([item.key]);
      let cursor = item.after;
      while (cursor && seenKeys.has(cursor)) {
        if (trail.has(cursor)) {
          throw new HttpError(400, "invalid-nodes", `方案里的节点接成了环（${[...trail].join(" → ")} → ${cursor}）`);
        }
        trail.add(cursor);
        const nextItem = items.find((candidate) => candidate.key === cursor);
        cursor = nextItem?.after && seenKeys.has(nextItem.after) ? nextItem.after : undefined;
      }
      continue;
    }
    const ref = resolveNodeRef(store, directory, item.after);
    if (!ref) {
      throw new HttpError(400, "invalid-nodes", `「${item.key}」接在的「${item.after}」不是这份方案里的键，也不是图上的节点`);
    }
    if (seenDelete.has(ref.id)) {
      throw new HttpError(400, "invalid-nodes", `「${item.key}」接在的 ${item.after} 要删掉（删一个节点会连它后面的一起删）`);
    }
  }
  for (const item of items) {
    if (item.kind === "edit" && item.after) {
      if (seenKeys.has(item.after))
        continue;
      const ref = resolveNodeRef(store, directory, item.after);
      if (!ref) {
        throw new HttpError(400, "invalid-nodes", `「${item.key}」接在的「${item.after}」不是这份方案里的键，也不是图上的节点`);
      }
      if (ref.id === item.nodeId)
        throw new HttpError(400, "invalid-nodes", `「${item.key}」不能接在自己后面`);
      if (seenDelete.has(ref.id))
        throw new HttpError(400, "invalid-nodes", `「${item.key}」接在的 ${item.after} 要删掉（删一个节点会连它后面的一起删）`);
    }
  }
  ensureNumbering(store);
  const usedNumbers = new Set;
  for (const item of items) {
    if (item.kind === "new" && typeof item.nodeNumber === "number")
      usedNumbers.add(item.nodeNumber);
  }
  for (const item of items) {
    if (item.kind !== "new" || typeof item.nodeNumber === "number")
      continue;
    store.numberSeq[directory] = (store.numberSeq[directory] ?? 0) + 1;
    while (usedNumbers.has(store.numberSeq[directory]))
      store.numberSeq[directory] += 1;
    item.nodeNumber = store.numberSeq[directory];
    usedNumbers.add(item.nodeNumber);
  }
  proposal.items = items;
  saveStore(store);
  sendJson(res, 200, { ok: true, proposal: publicProposal(store, proposal) });
}
function publicNote(store, note) {
  const fromNode = store.nodes.find((node) => node.id === note.fromNodeId);
  const toNode = store.nodes.find((node) => node.id === note.toNodeId);
  return {
    id: note.id,
    number: note.number,
    label: `P${note.number}`,
    fromNodeId: note.fromNodeId,
    fromNumber: note.fromNumber,
    toNodeId: note.toNodeId,
    toNumber: note.toNumber,
    ...fromNode ? { fromTitle: fromNode.title } : {},
    ...toNode ? { toTitle: toNode.title } : {},
    text: note.text,
    reply: note.reply === true,
    status: note.status,
    createdAt: note.createdAt,
    ...note.deliveredAt !== undefined ? { deliveredAt: note.deliveredAt } : {},
    ...note.replyText !== undefined ? { replyText: note.replyText } : {},
    ...note.repliedAt !== undefined ? { repliedAt: note.repliedAt } : {}
  };
}
function handleNotesList(res) {
  const store = loadStore();
  const notes = [...store.notes].sort((a, b) => a.number - b.number).map((note) => publicNote(store, note));
  sendJson(res, 200, { notes });
}
async function handleToolPassNote(res, req) {
  const body = await readJsonBody(req);
  const sessionId = (textField(body, "sessionId") ?? "").trim();
  const store = loadStore();
  const fromNode = sessionId ? store.nodes.find((node) => node.sessionId === sessionId) : undefined;
  if (!fromNode) {
    sendJson(res, 404, { ok: false, error: "这个会话不是 Blueprint 的节点" });
    return;
  }
  const directory = nodeDirectory(fromNode);
  const rawTo = body.to === undefined || body.to === null ? "" : String(body.to).trim();
  const target = resolveNodeRef(store, directory, rawTo);
  if (!target) {
    sendJson(res, 400, { ok: false, error: `图上没有节点 ${rawTo}：to 写分工表里的节点编号` });
    return;
  }
  if (target.id === fromNode.id) {
    sendJson(res, 400, { ok: false, error: "纸条不能递给自己" });
    return;
  }
  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text) {
    sendJson(res, 400, { ok: false, error: "纸条是空的：text 写要让它知道或请它做的事" });
    return;
  }
  if (Array.from(text).length > NOTE_MAX) {
    sendJson(res, 400, { ok: false, error: `纸条不超过 ${NOTE_MAX} 个字，改短再递` });
    return;
  }
  const wantReply = body.reply === true || body.reply === "true";
  store.noteSeq = (store.noteSeq ?? 0) + 1;
  const note = {
    id: `note-${crypto.randomBytes(5).toString("hex")}`,
    number: store.noteSeq,
    fromNodeId: fromNode.id,
    fromNumber: fromNode.number ?? 0,
    toNodeId: target.id,
    toNumber: target.number ?? 0,
    text,
    reply: wantReply,
    status: "delivered",
    createdAt: Date.now()
  };
  store.notes.push(note);
  saveStore(store);
  const bodyText = fillTemplate(NOTE_BODY, { 谁: nodeLabel(fromNode), 内容: text });
  const message = [`【纸条】
${bodyText}`, wantReply ? `【纸条要回】
${NOTE_REPLY_BODY}` : ""].filter(Boolean).join(`

`);
  try {
    const targetNow = loadStore().nodes.find((node) => node.id === target.id);
    if (!targetNow)
      throw new Error("收纸条的节点已不在图上");
    await sendToNode(targetNow, message);
  } catch (error) {
    const fresh2 = loadStore();
    const saved2 = fresh2.notes.find((item) => item.id === note.id);
    if (saved2) {
      saved2.status = "void";
      saveStore(fresh2);
    }
    sendJson(res, 502, { ok: false, error: `纸条没送到 ${rawTo}：${messageOf(error)}` });
    return;
  }
  const fresh = loadStore();
  const saved = fresh.notes.find((item) => item.id === note.id);
  if (saved) {
    saved.status = "delivered";
    saved.deliveredAt = Date.now();
    saveStore(fresh);
  }
  const label = `P${note.number}`;
  const receipt = wantReply ? `纸条 ${label} 送到 ${rawTo} 了。它这一轮做完，最后说的话会送回给你。` : `纸条 ${label} 送到 ${rawTo} 了。不用等。`;
  sendJson(res, 200, { ok: true, text: receipt });
}
function handleReceiptsList(res) {
  const store = loadStore();
  const items = [];
  for (const receipt of store.receipts) {
    if (!receipt || receipt.status !== "pending")
      continue;
    const node = store.nodes.find((item) => item.id === receipt.nodeId);
    if (!node)
      continue;
    items.push({
      id: receipt.id,
      nodeId: node.id,
      nodeTitle: node.title,
      nodeNumber: node.number ?? 0,
      number: node.number ?? 0,
      numberLabel: `N${node.number ?? 0}`,
      kind: receipt.kind,
      text: receipt.text,
      createdAt: receipt.createdAt
    });
  }
  items.sort((a, b) => Number(a.createdAt ?? 0) - Number(b.createdAt ?? 0));
  sendJson(res, 200, { receipts: items });
}
async function handleReceiptReply(req, res, nodeId) {
  const body = await readJsonBody(req);
  const text = (textField(body, "text") ?? "").trim();
  const store = loadStore();
  const node = findNode(store, nodeId);
  if (!node.sessionId)
    throw new HttpError(400, "no-session", "节点没有关联的 OpenCode 会话");
  const pending = pendingReceiptsFor(store, node.id);
  if (pending.length === 0)
    throw new HttpError(404, "receipt-not-found", "该节点没有待回复的收件");
  const question = pending[pending.length - 1].text ?? "";
  settleReceipts(store, node.id, "answered", text);
  saveStore(store);
  await appendDecisionRecord(nodeDirectory(node), [
    `回复 N${node.number ?? 0}「${node.title}」的问题`,
    `问：${question || "（空）"}`,
    `回：${text}`
  ]);
  const bodyText = fillTemplate(RECEIPT_REPLY_BODY, { 问: question, 回: text });
  const message = `【用户回了】
${bodyText}`;
  const fresh = loadStore();
  const target = fresh.nodes.find((item) => item.id === node.id);
  if (!target)
    throw new HttpError(404, "node-not-found", `节点不存在: ${nodeId}`);
  await sendToNode(target, message);
  sendJson(res, 200, { ok: true });
}
function handleReceiptAck(res, nodeId) {
  const store = loadStore();
  findNode(store, nodeId);
  const changed = settleReceipts(store, nodeId, "acked");
  if (changed > 0)
    saveStore(store);
  sendJson(res, 200, { ok: true, acked: changed });
}
function normalizeTime(value) {
  if (typeof value === "number" && Number.isFinite(value))
    return value;
  if (value && typeof value === "object") {
    const created = value.created;
    if (typeof created === "number" && Number.isFinite(created))
      return created;
  }
  return;
}
function collectText(content) {
  if (!Array.isArray(content))
    return "";
  const parts = [];
  for (const item of content) {
    if (item && typeof item === "object") {
      const record = item;
      if (record.type === "text" && typeof record.text === "string")
        parts.push(record.text);
    }
  }
  return parts.join(`
`);
}
function collectTools(content) {
  if (!Array.isArray(content))
    return [];
  const tools = [];
  for (const item of content) {
    if (item && typeof item === "object") {
      const record = item;
      if (record.type === "tool") {
        const name = typeof record.name === "string" && record.name ? record.name : typeof record.tool === "string" && record.tool ? record.tool : "tool";
        tools.push(name);
      }
    }
  }
  return tools;
}
function cleanMessage(raw, index) {
  if (!raw || typeof raw !== "object")
    return null;
  const record = raw;
  const id = typeof record.id === "string" && record.id ? record.id : `msg-${index}`;
  const type = typeof record.type === "string" ? record.type : "";
  const time = normalizeTime(record.time);
  if (type === "user") {
    let text2 = typeof record.text === "string" ? record.text : "";
    if (!text2)
      text2 = collectText(record.content);
    return { id, role: "user", text: text2, tools: [], ...time !== undefined ? { time } : {} };
  }
  if (type === "assistant") {
    const content = record.content;
    const text2 = collectText(content);
    const tools2 = collectTools(content);
    const message = { id, role: "assistant", text: text2, tools: tools2, ...time !== undefined ? { time } : {} };
    if (typeof record.cost === "number")
      message.cost = record.cost;
    if (record.tokens && typeof record.tokens === "object")
      message.tokens = record.tokens;
    return message;
  }
  const text = typeof record.text === "string" && record.text ? record.text : collectText(record.content);
  const tools = collectTools(record.content);
  if (!text && tools.length === 0)
    return null;
  return { id, role: "other", text, tools, ...time !== undefined ? { time } : {} };
}
function cleanMessages(response) {
  const data = Array.isArray(response) ? response : response?.data;
  if (!Array.isArray(data))
    return [];
  const cleaned = [];
  data.forEach((raw, index) => {
    const message = cleanMessage(raw, index);
    if (message)
      cleaned.push(message);
  });
  return cleaned.slice(-MESSAGE_LIMIT);
}
var LIVE_TEXT_LIMIT = 50 * 1024;
var LIVE_REASONING_LIMIT = 50 * 1024;
var LIVE_TOOL_LIMIT = 30;
var PENDING_LIMIT_PER_SESSION = 50;
var TOOL_NAME_MEMORY = 200;
var SSE_MIN_BACKOFF_MS = 1000;
var SSE_MAX_BACKOFF_MS = 30000;
var SSE_MAX_BUFFER_CHARS = 8 * 1024 * 1024;
var EVENT_TYPES = [
  "permission.asked",
  "permission.replied",
  "form.created",
  "form.replied",
  "form.cancelled",
  "session.status",
  "session.idle",
  "session.execution.started",
  "session.execution.succeeded",
  "session.execution.failed",
  "session.execution.interrupted",
  "session.text.started",
  "session.text.delta",
  "session.text.ended",
  "session.reasoning.started",
  "session.reasoning.delta",
  "session.reasoning.ended",
  "session.tool.input.started",
  "session.tool.called",
  "session.tool.progress",
  "session.tool.success",
  "session.tool.failed"
];
var pendingBySession = new Map;
var liveBySession = new Map;
var sseBusy = new Map;
var errorBySession = new Map;
var ERROR_TEXT_LIMIT = 300;
function asString(value) {
  return typeof value === "string" ? value : undefined;
}
function asStringArray(value) {
  if (!Array.isArray(value))
    return [];
  return value.filter((item) => typeof item === "string");
}
function clip(text, max) {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}
function setSessionError(sessionId, message) {
  if (!sessionId)
    return;
  const text = clip(message.replace(/\s+/g, " ").trim() || "执行失败", ERROR_TEXT_LIMIT);
  errorBySession.set(sessionId, { message: text, at: Date.now() });
}
function clearSessionError(sessionId) {
  if (!sessionId)
    return;
  errorBySession.delete(sessionId);
}
function errorFor(sessionId) {
  if (!sessionId)
    return null;
  return errorBySession.get(sessionId)?.message ?? null;
}
function structuredErrorText(value) {
  if (typeof value === "string")
    return value;
  if (value === undefined || value === null)
    return "执行失败";
  if (typeof value !== "object" || Array.isArray(value))
    return String(value);
  const record = value;
  const message = asString(record.message) ?? asString(record.detail);
  if (message && message.trim())
    return message;
  const nested = record.error ?? record.data ?? record.cause;
  if (nested !== undefined && nested !== value) {
    const inner = structuredErrorText(nested);
    if (inner && inner !== "执行失败")
      return inner;
  }
  const type = asString(record.type) ?? asString(record.name) ?? asString(record.code);
  if (type)
    return type;
  const response = record.response && typeof record.response === "object" ? record.response : null;
  if (response && typeof response.body === "string" && response.body.trim())
    return response.body.trim();
  try {
    const json = JSON.stringify(record);
    return json && json !== "{}" ? json : "执行失败";
  } catch {
    return "执行失败";
  }
}
function interruptionText(reason) {
  switch (reason) {
    case "shutdown":
      return "执行被中断（shutdown）";
    case "superseded":
      return "执行被中断（superseded）";
    case "inactivity":
      return "执行被中断（inactivity）";
    default:
      return `执行被中断（${reason || "unknown"}）`;
  }
}
function dropSessionState(sessionId) {
  if (!sessionId)
    return;
  pendingBySession.delete(sessionId);
  liveBySession.delete(sessionId);
  sseBusy.delete(sessionId);
  errorBySession.delete(sessionId);
}
function pendingFor(sessionId) {
  if (!sessionId)
    return [];
  return pendingBySession.get(sessionId) ?? [];
}
function addPending(sessionId, item) {
  const list = pendingBySession.get(sessionId) ?? [];
  const existing = list.findIndex((it) => it.kind === item.kind && it.id === item.id);
  if (existing >= 0)
    list[existing] = item;
  else
    list.push(item);
  while (list.length > PENDING_LIMIT_PER_SESSION)
    list.shift();
  pendingBySession.set(sessionId, list);
}
function removePending(sessionId, kind, id) {
  if (!id)
    return;
  if (sessionId) {
    const list = pendingBySession.get(sessionId);
    if (!list)
      return;
    const next = list.filter((it) => !(it.kind === kind && it.id === id));
    if (next.length === list.length)
      return;
    if (next.length)
      pendingBySession.set(sessionId, next);
    else
      pendingBySession.delete(sessionId);
    return;
  }
  for (const [sid, list] of [...pendingBySession]) {
    const next = list.filter((it) => !(it.kind === kind && it.id === id));
    if (next.length === list.length)
      continue;
    if (next.length)
      pendingBySession.set(sid, next);
    else
      pendingBySession.delete(sid);
  }
}
function publicPending(item) {
  if (item.kind === "permission") {
    return {
      kind: "permission",
      id: item.id,
      sessionID: item.sessionID,
      action: item.action,
      resources: item.resources,
      ...item.save !== undefined ? { save: item.save } : {},
      ...item.metadata !== undefined ? { metadata: item.metadata } : {},
      ...item.source !== undefined ? { source: item.source } : {},
      ...item.message !== undefined ? { message: item.message } : {}
    };
  }
  return { kind: "form", id: item.id, sessionID: item.sessionID, title: item.title, form: item.form };
}
function waitingReasonFor(list) {
  if (list.length === 0)
    return null;
  const first = list[0];
  if (first.kind === "permission")
    return `permission: ${first.action}`;
  return `form: ${first.title || first.id}`;
}
function newRun(startedAt) {
  return {
    ...startedAt !== undefined ? { startedAt } : {},
    textParts: [],
    reasoningParts: [],
    tools: [],
    toolIndex: new Map,
    toolNames: new Map
  };
}
function liveFor(sessionId) {
  let state = liveBySession.get(sessionId);
  if (!state) {
    state = { current: newRun(), lastRun: null };
    liveBySession.set(sessionId, state);
  }
  return state;
}
function runHasContent(run) {
  return run.tools.length > 0 || run.textParts.some((part) => part.text.length > 0) || run.reasoningParts.some((part) => part.text.length > 0);
}
function appendPart(parts, id, delta, limit) {
  if (!delta)
    return;
  const last = parts[parts.length - 1];
  let target;
  if (last && last.id === id)
    target = last;
  else {
    target = parts.find((part) => part.id === id);
    if (!target) {
      target = { id, text: "" };
      parts.push(target);
    }
  }
  target.text += delta;
  let total = 0;
  for (const part of parts)
    total += part.text.length;
  let excess = total - limit * 2;
  while (excess > 0 && parts.length > 0) {
    const first = parts[0];
    if (first.text.length <= excess) {
      excess -= first.text.length;
      parts.shift();
    } else {
      first.text = first.text.slice(excess);
      excess = 0;
    }
  }
}
function setPartText(parts, id, text, limit) {
  if (!text && !parts.some((part) => part.id === id))
    return;
  const existing = parts.find((part) => part.id === id);
  if (existing)
    existing.text = text;
  else
    parts.push({ id, text });
  let total = 0;
  for (const part of parts)
    total += part.text.length;
  let excess = total - limit * 2;
  while (excess > 0 && parts.length > 0) {
    const first = parts[0];
    if (first.text.length <= excess) {
      excess -= first.text.length;
      parts.shift();
    } else {
      first.text = first.text.slice(excess);
      excess = 0;
    }
  }
}
function partsText(parts, limit) {
  let text = parts.map((part) => part.text).join("");
  if (text.length > limit)
    text = text.slice(text.length - limit);
  return text;
}
function snapshotRun(run) {
  return {
    text: partsText(run.textParts, LIVE_TEXT_LIMIT),
    reasoning: partsText(run.reasoningParts, LIVE_REASONING_LIMIT),
    tools: run.tools.slice(-LIVE_TOOL_LIMIT).map((tool) => ({ ...tool })),
    ...run.startedAt !== undefined ? { startedAt: run.startedAt } : {}
  };
}
function summarizeToolInput(input) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    return;
  const record = input;
  for (const key of ["command", "filePath", "path", "pattern", "url", "query", "description", "prompt"]) {
    const value = record[key];
    if (typeof value === "string" && value.trim())
      return clip(value.replace(/\s+/g, " ").trim(), 120);
  }
  for (const value of Object.values(record)) {
    if (typeof value === "string" && value.trim())
      return clip(value.replace(/\s+/g, " ").trim(), 120);
  }
  try {
    const json = JSON.stringify(input);
    return json && json !== "{}" ? clip(json, 120) : undefined;
  } catch {
    return;
  }
}
function upsertTool(run, id, name, state, detail, time) {
  const existing = run.toolIndex.get(id);
  if (existing) {
    existing.name = name;
    existing.state = state;
    if (detail !== undefined)
      existing.detail = detail;
    existing.time = time;
    return;
  }
  const tool = { name, state, ...detail !== undefined ? { detail } : {}, time };
  run.toolIndex.set(id, tool);
  run.tools.push(tool);
  while (run.tools.length > LIVE_TOOL_LIMIT) {
    const evicted = run.tools.shift();
    if (!evicted)
      break;
    for (const [key, value] of run.toolIndex) {
      if (value === evicted) {
        run.toolIndex.delete(key);
        break;
      }
    }
  }
}
function rememberToolName(run, id, name) {
  run.toolNames.set(id, name);
  while (run.toolNames.size > TOOL_NAME_MEMORY) {
    const oldest = run.toolNames.keys().next().value;
    if (oldest === undefined)
      break;
    run.toolNames.delete(oldest);
  }
}
function startLiveRun(sessionId, now) {
  const live = liveFor(sessionId);
  live.current = newRun(now);
}
function finishLiveRun(sessionId) {
  const live = liveBySession.get(sessionId);
  if (!live)
    return;
  if (runHasContent(live.current))
    live.lastRun = snapshotRun(live.current);
  live.current = newRun();
}
function livePayload(sessionId) {
  const live = sessionId ? liveBySession.get(sessionId) : undefined;
  if (!live)
    return { current: { text: "", reasoning: "", tools: [] }, lastRun: null };
  return { current: snapshotRun(live.current), lastRun: live.lastRun };
}
function liveStatus(sessionId, pend) {
  if (pend.length > 0)
    return "waiting";
  if (!sessionId)
    return "idle";
  const live = liveBySession.get(sessionId);
  if (live && (runHasContent(live.current) || live.current.startedAt !== undefined))
    return "running";
  if (sseBusy.get(sessionId) === true)
    return "running";
  if (errorFor(sessionId))
    return "error";
  return "idle";
}
function handleStreamEvent(raw) {
  if (!raw || typeof raw !== "object")
    return;
  const record = raw;
  const type = asString(record.type) ?? "";
  const data = record.data && typeof record.data === "object" && !Array.isArray(record.data) ? record.data : null;
  if (!type || !data)
    return;
  const now = typeof record.created === "number" && Number.isFinite(record.created) ? record.created : Date.now();
  switch (type) {
    case "permission.asked": {
      const sessionID = asString(data.sessionID);
      const id = asString(data.id);
      if (!sessionID || !id)
        return;
      addPending(sessionID, {
        kind: "permission",
        id,
        sessionID,
        action: asString(data.action) ?? "unknown",
        resources: asStringArray(data.resources),
        ...Array.isArray(data.save) ? { save: asStringArray(data.save) } : {},
        ...data.metadata && typeof data.metadata === "object" ? { metadata: data.metadata } : {},
        ...data.source !== undefined ? { source: data.source } : {},
        ...typeof data.message === "string" ? { message: data.message } : {}
      });
      return;
    }
    case "permission.replied": {
      removePending(asString(data.sessionID), "permission", asString(data.requestID) ?? "");
      return;
    }
    case "form.created": {
      const form = data.form && typeof data.form === "object" && !Array.isArray(data.form) ? data.form : null;
      const id = form ? asString(form.id) : undefined;
      const sessionID = form ? asString(form.sessionID) ?? asString(data.sessionID) : undefined;
      if (!form || !id || !sessionID)
        return;
      addPending(sessionID, { kind: "form", id, sessionID, title: asString(form.title) ?? "", form });
      return;
    }
    case "form.replied":
    case "form.cancelled": {
      removePending(asString(data.sessionID), "form", asString(data.id) ?? "");
      return;
    }
    case "session.status": {
      const sessionID = asString(data.sessionID);
      const status = data.status && typeof data.status === "object" ? data.status : null;
      const statusType = status ? asString(status.type) : undefined;
      if (!sessionID || !statusType)
        return;
      sseBusy.set(sessionID, statusType !== "idle");
      if (statusType !== "idle")
        markTurnActivity(sessionID);
      return;
    }
    case "session.idle": {
      const sessionID = asString(data.sessionID);
      if (!sessionID)
        return;
      sseBusy.set(sessionID, false);
      finishLiveRun(sessionID);
      triggerTurnEnd(sessionID);
      return;
    }
    case "session.execution.started": {
      const sessionID = asString(data.sessionID);
      if (!sessionID)
        return;
      sseBusy.set(sessionID, true);
      markTurnActivity(sessionID);
      clearSessionError(sessionID);
      startLiveRun(sessionID, now);
      return;
    }
    case "session.execution.succeeded": {
      const sessionID = asString(data.sessionID);
      if (!sessionID)
        return;
      sseBusy.set(sessionID, false);
      clearSessionError(sessionID);
      finishLiveRun(sessionID);
      triggerTurnEnd(sessionID);
      return;
    }
    case "session.execution.failed": {
      const sessionID = asString(data.sessionID);
      if (!sessionID)
        return;
      sseBusy.set(sessionID, false);
      setSessionError(sessionID, structuredErrorText(data.error));
      finishLiveRun(sessionID);
      return;
    }
    case "session.execution.interrupted": {
      const sessionID = asString(data.sessionID);
      if (!sessionID)
        return;
      sseBusy.set(sessionID, false);
      const reason = asString(data.reason) ?? "unknown";
      if (reason === "user")
        clearSessionError(sessionID);
      else
        setSessionError(sessionID, interruptionText(reason));
      finishLiveRun(sessionID);
      return;
    }
    case "session.text.delta":
    case "session.text.ended":
    case "session.reasoning.delta":
    case "session.reasoning.ended": {
      const sessionID = asString(data.sessionID);
      if (!sessionID)
        return;
      const live = liveFor(sessionID);
      const parts = type.startsWith("session.text") ? live.current.textParts : live.current.reasoningParts;
      const limit = type.startsWith("session.text") ? LIVE_TEXT_LIMIT : LIVE_REASONING_LIMIT;
      const messageID = asString(data.assistantMessageID) ?? "message";
      const ordinal = typeof data.ordinal === "number" && Number.isFinite(data.ordinal) ? data.ordinal : 0;
      const partID = `${messageID}#${ordinal}`;
      if (type.endsWith(".delta")) {
        appendPart(parts, partID, asString(data.delta) ?? "", limit);
      } else {
        const full = asString(data.text);
        if (full !== undefined)
          setPartText(parts, partID, full, limit);
      }
      return;
    }
    case "session.tool.input.started": {
      const sessionID = asString(data.sessionID);
      const id = asString(data.id);
      if (!sessionID || !id)
        return;
      const live = liveFor(sessionID);
      const name = asString(data.name) ?? "tool";
      rememberToolName(live.current, id, name);
      upsertTool(live.current, id, name, "input", undefined, now);
      return;
    }
    case "session.tool.called": {
      const sessionID = asString(data.sessionID);
      const id = asString(data.id);
      if (!sessionID || !id)
        return;
      const live = liveFor(sessionID);
      const name = live.current.toolNames.get(id) ?? "tool";
      upsertTool(live.current, id, name, "called", summarizeToolInput(data.input), now);
      return;
    }
    case "session.tool.progress": {
      const sessionID = asString(data.sessionID);
      const id = asString(data.id);
      if (!sessionID || !id)
        return;
      const live = liveFor(sessionID);
      const name = live.current.toolNames.get(id) ?? "tool";
      upsertTool(live.current, id, name, "progress", undefined, now);
      return;
    }
    case "session.tool.success": {
      const sessionID = asString(data.sessionID);
      const id = asString(data.id);
      if (!sessionID || !id)
        return;
      const live = liveFor(sessionID);
      const name = live.current.toolNames.get(id) ?? "tool";
      upsertTool(live.current, id, name, "success", undefined, now);
      return;
    }
    case "session.tool.failed": {
      const sessionID = asString(data.sessionID);
      const id = asString(data.id);
      if (!sessionID || !id)
        return;
      const live = liveFor(sessionID);
      const name = live.current.toolNames.get(id) ?? "tool";
      const errorRecord = data.error && typeof data.error === "object" ? data.error : null;
      const detail = errorRecord ? asString(errorRecord.message) ?? asString(errorRecord.name) ?? clip(JSON.stringify(errorRecord), 120) : undefined;
      upsertTool(live.current, id, name, "failed", detail, now);
      return;
    }
    default:
      return;
  }
}
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
function eventStreamUrl(useTypeFilter) {
  const port = readDesktopPort();
  if (!useTypeFilter)
    return `http://127.0.0.1:${port}/api/event`;
  const params = new URLSearchParams;
  for (const type of EVENT_TYPES)
    params.append("types", type);
  return `http://127.0.0.1:${port}/api/event?${params.toString()}`;
}
async function runEventStream() {
  let everConnected = false;
  let useTypeFilter = true;
  let backoff = SSE_MIN_BACKOFF_MS;
  let lastLoggedFailure = "";
  for (;; ) {
    const controller = new AbortController;
    let reader = null;
    let connected = false;
    try {
      const response = await fetch(eventStreamUrl(useTypeFilter), {
        headers: { Accept: "text/event-stream" },
        signal: controller.signal
      });
      if (response.status === 400 && useTypeFilter) {
        useTypeFilter = false;
        await response.text().catch(() => "");
        console.error("[blueprint] event stream rejected types filter (400), retrying without filter");
        continue;
      }
      if (!response.ok || !response.body) {
        const text = await response.text().catch(() => "");
        throw new Error(`HTTP ${response.status} ${text.slice(0, 200)}`);
      }
      if (everConnected) {
        sseBusy.clear();
      }
      everConnected = true;
      connected = true;
      backoff = SSE_MIN_BACKOFF_MS;
      lastLoggedFailure = "";
      console.log("[blueprint] event stream connected");
      reader = response.body.getReader();
      const decoder = new TextDecoder;
      let buffer = "";
      let dataLines = [];
      const feedLine = (rawLine) => {
        const line = rawLine.endsWith("\r") ? rawLine.slice(0, -1) : rawLine;
        if (line === "") {
          if (dataLines.length === 0)
            return;
          const payload = dataLines.join(`
`);
          dataLines = [];
          let parsed;
          try {
            parsed = JSON.parse(payload);
          } catch {
            return;
          }
          try {
            handleStreamEvent(parsed);
          } catch (error) {
            console.error("[blueprint] event handler failed:", messageOf(error));
          }
          return;
        }
        if (line.startsWith(":"))
          return;
        if (line.startsWith("data:")) {
          const value = line.slice(5);
          dataLines.push(value.startsWith(" ") ? value.slice(1) : value);
        }
      };
      for (;; ) {
        const { value, done } = await reader.read();
        if (done)
          break;
        buffer += decoder.decode(value, { stream: true });
        let newlineIndex;
        while ((newlineIndex = buffer.indexOf(`
`)) >= 0) {
          feedLine(buffer.slice(0, newlineIndex));
          buffer = buffer.slice(newlineIndex + 1);
        }
        if (buffer.length > SSE_MAX_BUFFER_CHARS) {
          buffer = "";
          dataLines = [];
        }
      }
      throw new Error("stream ended");
    } catch (error) {
      if (!connected && !lastLoggedFailure) {
        lastLoggedFailure = messageOf(error);
        console.error(`[blueprint] event stream unavailable: ${lastLoggedFailure}`);
      } else if (connected) {
        console.error(`[blueprint] event stream disconnected: ${messageOf(error)}`);
      }
    } finally {
      try {
        reader?.releaseLock();
      } catch {}
      try {
        controller.abort();
      } catch {}
    }
    const wait = backoff;
    backoff = Math.min(SSE_MAX_BACKOFF_MS, backoff * 2);
    await delay(wait);
  }
}
function sendJson(res, status, payload) {
  const text = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(text),
    "Cache-Control": "no-store"
  });
  res.end(text);
}
function sendError(res, status, error, detail, extra) {
  sendJson(res, status, { error, ...detail !== undefined ? { detail } : {}, ...extra ?? {} });
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new HttpError(413, "payload-too-large", `请求体超过 ${MAX_BODY_BYTES} 字节`));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", (error) => reject(error));
  });
}
async function readJsonBody(req) {
  const raw = await readBody(req);
  if (!raw.trim())
    return {};
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new HttpError(400, "invalid-json", "请求体不是合法的 JSON");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new HttpError(400, "invalid-json", "请求体必须是 JSON 对象");
  }
  return parsed;
}
function textField(body, key) {
  const value = body[key];
  return typeof value === "string" ? value : undefined;
}
function truthyFlag(value) {
  return value === true || value === 1 || value === "true" || value === "1";
}
function deleteSessionFlag(url, body) {
  return truthyFlag(url.searchParams.get("deleteSession")) || truthyFlag(body.deleteSession);
}
function findNode(store, id) {
  const node = store.nodes.find((item) => item.id === id);
  if (!node)
    throw new HttpError(404, "node-not-found", `节点不存在: ${id}`);
  return node;
}
async function startNode(node, active) {
  if (!node.sessionId)
    throw new HttpError(400, "no-session", "节点没有关联的 OpenCode 会话");
  if (active.has(node.sessionId))
    return { ok: true, alreadyRunning: true };
  const store = loadStore();
  const fresh = store.nodes.find((item) => item.id === node.id) ?? node;
  const hasRun = fresh.hasRun === true;
  const heading = hasRun ? `【继续】
${CONTINUE_BODY}` : `【开工】
${START_BODY}`;
  const core = fresh.prompt.trim() ? `${heading}

${fresh.prompt}` : heading;
  await sendPromptToNode(fresh.id, core);
  if (!hasRun)
    markNodeFields(fresh.id, { hasRun: true });
  return { ok: true };
}
async function stopNode(node) {
  if (!node.sessionId)
    throw new HttpError(400, "no-session", "节点没有关联的 OpenCode 会话");
  await ocRequest("POST", sessionPath(node.sessionId, "/interrupt"));
  return { ok: true };
}
async function handleState(res) {
  const store = loadStore();
  try {
    const active = await fetchActiveSessions();
    const nodes = store.nodes.map((node) => publicNode(node, statusFor(node, active), store.receipts));
    sendJson(res, 200, {
      nodes,
      liveCount: nodes.filter((node) => node.status === "running").length,
      trashCount: store.trash.length,
      inboxCount: inboxCountOf(store),
      receiptCount: nodes.reduce((sum, node) => sum + node.receiptCount, 0)
    });
  } catch (error) {
    if (error instanceof OcError) {
      const nodes = store.nodes.map((node) => publicNode(node, "unknown", store.receipts));
      sendJson(res, error.httpStatus, {
        error: error.code,
        detail: error.message,
        nodes,
        liveCount: 0,
        trashCount: store.trash.length,
        inboxCount: inboxCountOf(store),
        receiptCount: nodes.reduce((sum, node) => sum + node.receiptCount, 0)
      });
      return;
    }
    throw error;
  }
}
async function handleCreateNode(req, res) {
  const body = await readJsonBody(req);
  const title = (textField(body, "title") ?? "").trim();
  const prompt = textField(body, "prompt") ?? "";
  const descriptionRaw = (textField(body, "description") ?? "").trim();
  const parentRaw = (textField(body, "parentId") ?? "").trim();
  const parentId = parentRaw || null;
  const dirRaw = (textField(body, "directory") ?? "").trim();
  const directory = dirRaw || DEFAULT_DIRECTORY;
  if (!title)
    throw new HttpError(400, "title-required", "节点名称不能为空");
  const before = loadStore();
  if (parentId && !before.nodes.some((node2) => node2.id === parentId)) {
    throw new HttpError(400, "parent-not-found", `父节点不存在: ${parentId}`);
  }
  let model;
  if (body.model === undefined) {
    const fallbackModel = before.settings.defaultModel;
    if (fallbackModel) {
      try {
        model = await validateModel(fallbackModel, directory);
      } catch {
        model = null;
      }
    } else {
      model = null;
    }
  } else if (body.model === null) {
    model = null;
  } else {
    model = await validateModel(body.model, directory);
  }
  let agent;
  const rawAgent = body.agent;
  const agentUnset = rawAgent === undefined || rawAgent === null || typeof rawAgent === "string" && !rawAgent.trim();
  if (agentUnset) {
    const fallbackAgent = before.settings.defaultAgent;
    if (fallbackAgent && fallbackAgent !== DEFAULT_AGENT) {
      try {
        agent = await validateAgent(fallbackAgent, directory);
      } catch {
        agent = DEFAULT_AGENT;
      }
    } else {
      agent = DEFAULT_AGENT;
    }
  } else {
    agent = await validateAgent(rawAgent, directory);
  }
  const sessionBody = { title, agent, location: { directory } };
  if (model)
    sessionBody.model = model;
  const created = await ocRequest("POST", "/api/session", sessionBody);
  const data = created;
  const sessionId = data?.data?.id ?? data?.id;
  if (typeof sessionId !== "string" || !sessionId) {
    throw new OcError("opencode-bad-response", 502, `创建会话的返回缺少 id: ${JSON.stringify(created).slice(0, 300)}`);
  }
  const store = loadStore();
  ensureNumbering(store);
  store.numberSeq[directory] = (store.numberSeq[directory] ?? 0) + 1;
  const effectiveParent = parentId && store.nodes.some((node2) => node2.id === parentId) ? parentId : null;
  const node = {
    id: newNodeId(),
    number: store.numberSeq[directory],
    title,
    prompt,
    parentId: effectiveParent,
    sessionId,
    createdAt: Date.now(),
    directory,
    ...model ? { model } : {},
    agent,
    ...descriptionRaw ? { description: descriptionRaw } : {}
  };
  store.nodes.push(node);
  saveStore(store);
  await writeDivisionTable(directory, store);
  sendJson(res, 201, { node: publicNode(node, "idle", store.receipts) });
}
async function handleModels(res, url) {
  const dirRaw = (url.searchParams.get("directory") ?? "").trim();
  const directory = dirRaw || DEFAULT_DIRECTORY;
  const models = await fetchModels(directory);
  sendJson(res, 200, { models });
}
async function handleAgents(res, url) {
  const dirRaw = (url.searchParams.get("directory") ?? "").trim();
  const directory = dirRaw || DEFAULT_DIRECTORY;
  const agents = await fetchAgents(directory);
  sendJson(res, 200, { agents });
}
function handleGetSettings(res) {
  const store = loadStore();
  sendJson(res, 200, { settings: store.settings });
}
async function handlePatchSettings(req, res) {
  const body = await readJsonBody(req);
  const store = loadStore();
  const next = {
    defaultAgent: store.settings.defaultAgent,
    defaultModel: store.settings.defaultModel,
    templates: store.settings.templates.map((item) => ({ ...item }))
  };
  const dirRaw = (textField(body, "directory") ?? "").trim();
  const directory = dirRaw || DEFAULT_DIRECTORY;
  if ("defaultAgent" in body) {
    next.defaultAgent = await validateAgent(body.defaultAgent, directory);
  }
  if ("defaultModel" in body) {
    next.defaultModel = body.defaultModel === null ? null : await validateModel(body.defaultModel, directory);
  }
  if ("templates" in body) {
    const raw = body.templates;
    if (!Array.isArray(raw)) {
      throw new HttpError(400, "invalid-templates", "templates 必须是数组");
    }
    if (raw.length > MAX_TEMPLATES) {
      throw new HttpError(400, "invalid-templates", `templates 最多 ${MAX_TEMPLATES} 条，收到 ${raw.length} 条`);
    }
    const templates = [];
    for (const item of raw) {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        throw new HttpError(400, "invalid-templates", "每条模板必须是 {name, prompt} 对象");
      }
      const entry = item;
      const name = typeof entry.name === "string" ? entry.name.trim() : "";
      const prompt = typeof entry.prompt === "string" ? entry.prompt.trim() : "";
      if (!name)
        throw new HttpError(400, "invalid-templates", "模板名称不能为空");
      if (name.length > TEMPLATE_NAME_MAX) {
        throw new HttpError(400, "invalid-templates", `模板名称不能超过 ${TEMPLATE_NAME_MAX} 字符`);
      }
      if (!prompt)
        throw new HttpError(400, "invalid-templates", `模板「${name}」的内容不能为空`);
      templates.push({ name, prompt });
    }
    next.templates = templates;
  }
  const fresh = loadStore();
  fresh.settings = next;
  saveStore(fresh);
  sendJson(res, 200, { settings: next });
}
async function handleNodeModel(req, res, id) {
  const body = await readJsonBody(req);
  if (!("model" in body)) {
    throw new HttpError(400, "invalid-model", "缺少 model 字段（恢复默认请传 null）");
  }
  const store = loadStore();
  const node = findNode(store, id);
  let next;
  if (body.model === null) {
    next = null;
  } else {
    next = await validateModel(body.model, node.directory || DEFAULT_DIRECTORY);
    if (node.sessionId) {
      await ocRequest("POST", sessionPath(node.sessionId, "/model"), { model: next });
    }
  }
  const fresh = loadStore();
  const target = findNode(fresh, id);
  target.model = next;
  saveStore(fresh);
  sendJson(res, 200, {
    node: publicNode(target, liveStatus(target.sessionId, pendingFor(target.sessionId)), fresh.receipts)
  });
}
async function handleNodeAgent(req, res, id) {
  const body = await readJsonBody(req);
  const store = loadStore();
  const node = findNode(store, id);
  const agent = await validateAgent(body.agent, node.directory || DEFAULT_DIRECTORY);
  if (node.sessionId) {
    await ocRequest("POST", sessionPath(node.sessionId, "/agent"), { agent });
  }
  const fresh = loadStore();
  const target = findNode(fresh, id);
  target.agent = agent;
  saveStore(fresh);
  await writeDivisionTable(nodeDirectory(target), fresh);
  sendJson(res, 200, {
    node: publicNode(target, liveStatus(target.sessionId, pendingFor(target.sessionId)), fresh.receipts)
  });
}
async function handlePatchNode(req, res, id) {
  const body = await readJsonBody(req);
  const store = loadStore();
  const node = findNode(store, id);
  let nextFlag;
  if ("flag" in body) {
    const raw = body.flag;
    if (raw !== 0 && raw !== 1 && raw !== 2) {
      throw new HttpError(400, "invalid-flag", "flag 只能是数字 0（无）、1（黄）或 2（红）");
    }
    nextFlag = raw;
  }
  if ("position" in body) {
    if (body.position === null) {
      node.position = null;
    } else {
      const position = sanitizePosition(body.position);
      if (!position) {
        throw new HttpError(400, "invalid-position", "position 必须是 {x:number, y:number} 对象或 null");
      }
      node.position = position;
    }
  }
  const title = textField(body, "title");
  if (title !== undefined) {
    const trimmed = title.trim();
    if (!trimmed)
      throw new HttpError(400, "title-required", "节点名称不能为空");
    node.title = trimmed;
  }
  const prompt = textField(body, "prompt");
  if (prompt !== undefined)
    node.prompt = prompt;
  const description = textField(body, "description");
  if (description !== undefined)
    node.description = description.trim();
  if (nextFlag !== undefined)
    node.flag = nextFlag;
  saveStore(store);
  if (title !== undefined || description !== undefined)
    await writeDivisionTable(nodeDirectory(node), store);
  sendJson(res, 200, { node: publicNode(node, liveStatus(node.sessionId, pendingFor(node.sessionId)), store.receipts) });
}
async function handleDeleteNode(req, res, id, url) {
  const body = await readJsonBody(req);
  const deleteSession = deleteSessionFlag(url, body);
  const store = loadStore();
  const index = store.nodes.findIndex((node) => node.id === id);
  if (index < 0)
    throw new HttpError(404, "node-not-found", `节点不存在: ${id}`);
  const [removed] = store.nodes.splice(index, 1);
  const trashed = { ...removed, deletedAt: Date.now() };
  store.trash = store.trash.filter((item) => item.id !== removed.id);
  store.trash.push(trashed);
  saveStore(store);
  const sid = removed.sessionId;
  if (sid && !store.nodes.some((node) => node.sessionId === sid))
    dropSessionState(sid);
  for (const proposal of store.proposals) {
    if (proposal.status === "pending" && proposal.proposerNodeId === removed.id) {
      proposal.status = "replaced";
      proposal.decidedAt = Date.now();
    }
  }
  saveStore(store);
  await writeDivisionTable(nodeDirectory(removed), store);
  const payload = { ok: true, trashed: true };
  if (deleteSession && sid)
    await applySessionDelete(payload, sid);
  sendJson(res, 200, payload);
}
function handleTrashList(res) {
  const store = loadStore();
  const items = [...store.trash].sort((a, b) => b.deletedAt - a.deletedAt).map(publicTrashNode);
  sendJson(res, 200, { items });
}
function findTrashNode(store, id) {
  const item = store.trash.find((node) => node.id === id);
  if (!item)
    throw new HttpError(404, "trash-not-found", `回收站里没有节点: ${id}`);
  return item;
}
async function handleTrashRestore(res, id) {
  const store = loadStore();
  const item = findTrashNode(store, id);
  store.trash = store.trash.filter((node) => node.id !== id);
  const existing = store.nodes.find((node) => node.id === id);
  if (existing) {
    saveStore(store);
    sendJson(res, 200, {
      node: publicNode(existing, liveStatus(existing.sessionId, pendingFor(existing.sessionId)), store.receipts)
    });
    return;
  }
  const parentAlive = item.parentId !== null && store.nodes.some((node) => node.id === item.parentId);
  const restored = {
    id: item.id,
    number: item.number,
    title: item.title,
    prompt: item.prompt,
    parentId: parentAlive ? item.parentId : null,
    sessionId: item.sessionId,
    createdAt: item.createdAt,
    ...item.directory !== undefined ? { directory: item.directory } : {},
    ...item.model !== undefined ? { model: item.model } : {},
    ...item.position ? { position: item.position } : {},
    agent: item.agent || DEFAULT_AGENT,
    ...item.description !== undefined ? { description: item.description } : {},
    ...item.hasRun !== undefined ? { hasRun: item.hasRun } : {},
    ...item.seenRelationKey !== undefined ? { seenRelationKey: item.seenRelationKey } : {},
    ...item.lastNote !== undefined ? { lastNote: item.lastNote } : {}
  };
  ensureNumbering(store);
  store.nodes.push(restored);
  saveStore(store);
  await writeDivisionTable(nodeDirectory(restored), store);
  sendJson(res, 200, {
    node: publicNode(restored, liveStatus(restored.sessionId, pendingFor(restored.sessionId)), store.receipts)
  });
}
async function handleTrashPurge(req, res, id, url) {
  const body = await readJsonBody(req);
  const deleteSession = deleteSessionFlag(url, body);
  const store = loadStore();
  const item = findTrashNode(store, id);
  store.trash = store.trash.filter((node) => node.id !== id);
  saveStore(store);
  if (item.sessionId && !store.nodes.some((node) => node.sessionId === item.sessionId))
    dropSessionState(item.sessionId);
  const payload = { ok: true };
  if (deleteSession && item.sessionId)
    await applySessionDelete(payload, item.sessionId);
  sendJson(res, 200, payload);
}
async function handleTrashEmpty(req, res) {
  const body = await readJsonBody(req);
  const deleteSession = truthyFlag(body.deleteSession);
  const store = loadStore();
  const items = store.trash;
  store.trash = [];
  saveStore(store);
  for (const item of items) {
    if (item.sessionId && !store.nodes.some((node) => node.sessionId === item.sessionId))
      dropSessionState(item.sessionId);
  }
  let sessionsDeleted = 0;
  let sessionsPending = 0;
  const errors = [];
  if (deleteSession) {
    const targets = items.filter((item) => typeof item.sessionId === "string" && item.sessionId.length > 0);
    let sessionsSettled = 0;
    const tasks = targets.map((item) => deleteOcSession(item.sessionId).then((result) => {
      sessionsSettled += 1;
      return { item, result };
    }));
    let timer;
    const outcome = await Promise.race([
      Promise.all(tasks).then((results) => ({ done: true, results })),
      new Promise((resolve) => {
        timer = setTimeout(() => resolve({ done: false }), SESSION_DELETE_WAIT_MS);
      })
    ]);
    if (timer !== undefined)
      clearTimeout(timer);
    if (outcome.done) {
      for (const { item, result } of outcome.results) {
        if (result.ok)
          sessionsDeleted += 1;
        else
          errors.push({ id: item.id, sessionId: item.sessionId, error: result.error ?? "删除 OpenCode 会话失败" });
      }
    } else {
      sessionsPending = targets.length - sessionsSettled;
      for (const task of tasks) {
        task.then(({ item, result }) => {
          if (!result.ok)
            console.warn(`[blueprint] background session delete failed for ${item.sessionId}: ${result.error ?? "unknown"}`);
        });
      }
    }
  }
  sendJson(res, 200, {
    ok: true,
    removed: items.length,
    sessionsDeleted,
    ...sessionsPending > 0 ? { sessionsPending } : {},
    ...errors.length > 0 ? { sessionDeleteErrors: errors } : {}
  });
}
async function handleStartNode(res, id) {
  const store = loadStore();
  const node = findNode(store, id);
  if (!node.sessionId)
    throw new HttpError(400, "no-session", "节点没有关联的 OpenCode 会话");
  const active = await fetchActiveSessions();
  const result = await startNode(node, active);
  sendJson(res, 200, result);
}
async function handleStopNode(res, id) {
  const store = loadStore();
  const node = findNode(store, id);
  if (!node.sessionId)
    throw new HttpError(400, "no-session", "节点没有关联的 OpenCode 会话");
  const result = await stopNode(node);
  sendJson(res, 200, result);
}
async function handleSayNode(req, res, id) {
  const body = await readJsonBody(req);
  const text = textField(body, "text") ?? "";
  if (!text.trim())
    throw new HttpError(400, "text-required", "消息内容不能为空");
  const store = loadStore();
  const node = findNode(store, id);
  if (!node.sessionId)
    throw new HttpError(400, "no-session", "节点没有关联的 OpenCode 会话");
  if (settleReceipts(store, node.id, "answered", "") > 0)
    saveStore(store);
  await sendPromptToNode(node.id, text);
  sendJson(res, 200, { ok: true });
}
function reconcileOutcomeFromMessages(sessionId, response) {
  const data = Array.isArray(response) ? response : response?.data;
  if (!Array.isArray(data))
    return;
  for (let index = data.length - 1;index >= 0; index -= 1) {
    const item = data[index];
    if (!item || typeof item !== "object")
      continue;
    const record = item;
    if (record.type !== "idle")
      continue;
    const outcome = asString(record.outcome);
    if (outcome === "succeeded")
      clearSessionError(sessionId);
    else if (outcome === "failed" && !errorFor(sessionId))
      setSessionError(sessionId, structuredErrorText(record.error));
    return;
  }
}
async function handleNodeMessages(res, id) {
  const store = loadStore();
  const node = findNode(store, id);
  if (!node.sessionId)
    throw new HttpError(400, "no-session", "节点没有关联的 OpenCode 会话");
  const response = await ocRequest("GET", sessionPath(node.sessionId, `/message?limit=${MESSAGE_LIMIT}&order=asc`));
  reconcileOutcomeFromMessages(node.sessionId, response);
  sendJson(res, 200, { messages: cleanMessages(response) });
}
function handleNodePending(res, id) {
  const store = loadStore();
  const node = findNode(store, id);
  sendJson(res, 200, { pending: pendingFor(node.sessionId).map(publicPending) });
}
function handleInbox(res) {
  const store = loadStore();
  const items = [];
  for (const node of store.nodes) {
    for (const item of pendingFor(node.sessionId)) {
      const base = { nodeId: node.id, nodeTitle: node.title, sessionId: node.sessionId, kind: item.kind, id: item.id };
      if (item.kind === "permission") {
        items.push({
          ...base,
          action: item.action,
          resources: item.resources,
          ...item.save !== undefined ? { save: item.save } : {},
          ...item.metadata !== undefined ? { metadata: item.metadata } : {},
          ...item.source !== undefined ? { source: item.source } : {},
          ...item.message !== undefined ? { message: item.message } : {}
        });
      } else {
        items.push({ ...base, title: item.title, form: item.form });
      }
    }
  }
  sendJson(res, 200, { items });
}
function inboxCountOf(store) {
  let count = 0;
  for (const node of store.nodes)
    count += pendingFor(node.sessionId).length;
  return count;
}
function handleNodeLive(res, id) {
  const store = loadStore();
  const node = findNode(store, id);
  const pend = pendingFor(node.sessionId);
  const { current, lastRun } = livePayload(node.sessionId);
  sendJson(res, 200, {
    status: liveStatus(node.sessionId, pend),
    error: errorFor(node.sessionId),
    current,
    lastRun,
    pending: pend.map(publicPending)
  });
}
async function handleReplyNode(req, res, id) {
  const body = await readJsonBody(req);
  const kind = textField(body, "kind");
  const pendingId = textField(body, "id");
  if (kind !== "permission" && kind !== "form") {
    throw new HttpError(400, "kind-required", "kind 必须是 permission 或 form");
  }
  if (!pendingId)
    throw new HttpError(400, "id-required", "缺少待办 id");
  const store = loadStore();
  const node = findNode(store, id);
  if (!node.sessionId)
    throw new HttpError(400, "no-session", "节点没有关联的 OpenCode 会话");
  const sessionId = node.sessionId;
  const item = pendingFor(sessionId).find((it) => it.kind === kind && it.id === pendingId);
  if (!item)
    throw new HttpError(404, "pending-not-found", `该节点没有待处理的 ${kind}: ${pendingId}`);
  if (item.kind === "permission") {
    const decision = textField(body, "decision");
    if (decision !== "once" && decision !== "always" && decision !== "reject") {
      throw new HttpError(400, "invalid-decision", "decision 必须是 once、always 或 reject");
    }
    const message = textField(body, "message");
    const payload = { decision };
    if (message !== undefined)
      payload.message = message;
    const response2 = await ocRequest("POST", sessionPath(sessionId, `/permission/${encodeURIComponent(pendingId)}/reply`), payload);
    removePending(sessionId, "permission", pendingId);
    sendJson(res, 200, { ok: true, kind: "permission", id: pendingId, decision, opencode: response2 });
    return;
  }
  if (body.cancel === true) {
    const message = textField(body, "message");
    const query = message ? `?message=${encodeURIComponent(message)}` : "";
    const response2 = await ocRequest("DELETE", sessionPath(sessionId, `/form/${encodeURIComponent(pendingId)}${query}`));
    removePending(sessionId, "form", pendingId);
    sendJson(res, 200, { ok: true, kind: "form", id: pendingId, cancelled: true, opencode: response2 });
    return;
  }
  const rawBody = body.body;
  if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
    throw new HttpError(400, "body-required", 'form 回复缺少 body（应为 {"answer": {...}}）');
  }
  const bodyRecord = rawBody;
  const answer = bodyRecord.answer && typeof bodyRecord.answer === "object" && !Array.isArray(bodyRecord.answer) ? bodyRecord.answer : bodyRecord;
  const response = await ocRequest("POST", sessionPath(sessionId, `/form/${encodeURIComponent(pendingId)}/reply`), { answer });
  removePending(sessionId, "form", pendingId);
  sendJson(res, 200, { ok: true, kind: "form", id: pendingId, opencode: response });
}
var BULK_CONCURRENCY = 4;
async function runBulk(targets, task) {
  const results = new Array(targets.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(BULK_CONCURRENCY, targets.length) }, async () => {
    for (;; ) {
      const index = cursor;
      cursor += 1;
      if (index >= targets.length)
        return;
      results[index] = await task(targets[index]);
    }
  });
  await Promise.all(workers);
  return results;
}
async function handleStartAll(res) {
  const store = loadStore();
  const targets = store.nodes.filter((node) => node.sessionId);
  const active = await fetchActiveSessions();
  const results = await runBulk(targets, async (node) => {
    try {
      const result = await startNode(node, active);
      return { id: node.id, title: node.title, ok: true, ...result.alreadyRunning ? { alreadyRunning: true } : {} };
    } catch (error) {
      return {
        id: node.id,
        title: node.title,
        ok: false,
        error: error instanceof HttpError || error instanceof OcError ? error.code : "failed",
        detail: messageOf(error)
      };
    }
  });
  sendJson(res, 200, { ok: results.every((item) => item.ok), results });
}
async function handleStopAll(res) {
  const store = loadStore();
  const targets = store.nodes.filter((node) => node.sessionId);
  const results = await runBulk(targets, async (node) => {
    try {
      await stopNode(node);
      return { id: node.id, title: node.title, ok: true };
    } catch (error) {
      return {
        id: node.id,
        title: node.title,
        ok: false,
        error: error instanceof HttpError || error instanceof OcError ? error.code : "failed",
        detail: messageOf(error)
      };
    }
  });
  sendJson(res, 200, { ok: results.every((item) => item.ok), results });
}
async function route(req, res) {
  if (req.headers.authorization !== `Bearer ${TOKEN}`) {
    sendError(res, 401, "unauthorized", "缺少或错误的 Authorization Bearer token");
    return;
  }
  const url = new URL(req.url ?? "/", "http://127.0.0.1");
  const pathname = url.pathname;
  const method = (req.method ?? "GET").toUpperCase();
  if (pathname === "/health") {
    if (method !== "GET")
      return sendError(res, 405, "method-not-allowed", `${method} /health`);
    sendJson(res, 200, {});
    return;
  }
  if (pathname === "/state") {
    if (method !== "GET")
      return sendError(res, 405, "method-not-allowed", `${method} /state`);
    await handleState(res);
    return;
  }
  if (pathname === "/models") {
    if (method !== "GET")
      return sendError(res, 405, "method-not-allowed", `${method} /models`);
    await handleModels(res, url);
    return;
  }
  if (pathname === "/agents") {
    if (method !== "GET")
      return sendError(res, 405, "method-not-allowed", `${method} /agents`);
    await handleAgents(res, url);
    return;
  }
  if (pathname === "/projects") {
    if (method !== "GET")
      return sendError(res, 405, "method-not-allowed", `${method} /projects`);
    handleProjects(res, url);
    return;
  }
  if (pathname === "/project-memory") {
    if (method === "GET") {
      await handleGetProjectMemory(res, url);
      return;
    }
    if (method === "PUT") {
      await handlePutProjectMemory(req, res);
      return;
    }
    return sendError(res, 405, "method-not-allowed", `${method} /project-memory`);
  }
  if (pathname === "/settings") {
    if (method === "GET") {
      handleGetSettings(res);
      return;
    }
    if (method === "PATCH") {
      await handlePatchSettings(req, res);
      return;
    }
    return sendError(res, 405, "method-not-allowed", `${method} /settings`);
  }
  if (pathname === "/trash") {
    if (method !== "GET")
      return sendError(res, 405, "method-not-allowed", `${method} /trash`);
    handleTrashList(res);
    return;
  }
  if (pathname === "/inbox") {
    if (method !== "GET")
      return sendError(res, 405, "method-not-allowed", `${method} /inbox`);
    handleInbox(res);
    return;
  }
  if (pathname === "/proposals") {
    if (method !== "GET")
      return sendError(res, 405, "method-not-allowed", `${method} /proposals`);
    handleProposalsList(res, url);
    return;
  }
  const proposalMatch = /^\/proposals\/([^/]+)(?:\/(confirm|reject))?$/.exec(pathname);
  if (proposalMatch) {
    const proposalId = decodeURIComponent(proposalMatch[1]);
    const action = proposalMatch[2] ?? "";
    if (!action) {
      if (method === "GET") {
        handleProposalGet(res, proposalId);
        return;
      }
      if (method === "PATCH") {
        await handleProposalPatch(req, res, proposalId);
        return;
      }
      return sendError(res, 405, "method-not-allowed", `${method} ${pathname}`);
    }
    if (method !== "POST")
      return sendError(res, 405, "method-not-allowed", `${method} ${pathname}`);
    if (action === "confirm") {
      await handleProposalConfirm(res, proposalId);
      return;
    }
    await handleProposalReject(res, proposalId);
    return;
  }
  if (pathname === "/receipts") {
    if (method !== "GET")
      return sendError(res, 405, "method-not-allowed", `${method} /receipts`);
    handleReceiptsList(res);
    return;
  }
  if (pathname === "/notes") {
    if (method !== "GET")
      return sendError(res, 405, "method-not-allowed", `${method} /notes`);
    handleNotesList(res);
    return;
  }
  if (pathname === "/tools/propose-nodes") {
    if (method !== "POST")
      return sendError(res, 405, "method-not-allowed", `${method} /tools/propose-nodes`);
    await handleToolProposeNodes(res, req);
    return;
  }
  if (pathname === "/tools/pass-note") {
    if (method !== "POST")
      return sendError(res, 405, "method-not-allowed", `${method} /tools/pass-note`);
    await handleToolPassNote(res, req);
    return;
  }
  const receiptsMatch = /^\/nodes\/([^/]+)\/receipts\/(reply|ack)$/.exec(pathname);
  if (receiptsMatch) {
    const nodeId = decodeURIComponent(receiptsMatch[1]);
    const action = receiptsMatch[2];
    if (method !== "POST")
      return sendError(res, 405, "method-not-allowed", `${method} ${pathname}`);
    if (action === "reply") {
      await handleReceiptReply(req, res, nodeId);
      return;
    }
    handleReceiptAck(res, nodeId);
    return;
  }
  if (pathname === "/trash/empty") {
    if (method !== "POST")
      return sendError(res, 405, "method-not-allowed", `${method} /trash/empty`);
    await handleTrashEmpty(req, res);
    return;
  }
  const trashMatch = /^\/trash\/([^/]+)(?:\/(restore))?$/.exec(pathname);
  if (trashMatch) {
    const id = decodeURIComponent(trashMatch[1]);
    const action = trashMatch[2] ?? "";
    if (action === "restore") {
      if (method !== "POST")
        return sendError(res, 405, "method-not-allowed", `${method} ${pathname}`);
      await handleTrashRestore(res, id);
      return;
    }
    if (method !== "DELETE")
      return sendError(res, 405, "method-not-allowed", `${method} ${pathname}`);
    await handleTrashPurge(req, res, id, url);
    return;
  }
  if (pathname === "/nodes") {
    if (method !== "POST")
      return sendError(res, 405, "method-not-allowed", `${method} /nodes`);
    await handleCreateNode(req, res);
    return;
  }
  if (pathname === "/start-all") {
    if (method !== "POST")
      return sendError(res, 405, "method-not-allowed", `${method} /start-all`);
    await handleStartAll(res);
    return;
  }
  if (pathname === "/stop-all") {
    if (method !== "POST")
      return sendError(res, 405, "method-not-allowed", `${method} /stop-all`);
    await handleStopAll(res);
    return;
  }
  const nodeMatch = /^\/nodes\/([^/]+)(?:\/(start|retry|stop|say|messages|pending|reply|live|model|agent))?$/.exec(pathname);
  if (nodeMatch) {
    const id = decodeURIComponent(nodeMatch[1]);
    const action = nodeMatch[2] ?? "";
    if (!action) {
      if (method === "PATCH")
        return handlePatchNode(req, res, id);
      if (method === "DELETE")
        return handleDeleteNode(req, res, id, url);
      return sendError(res, 405, "method-not-allowed", `${method} ${pathname}`);
    }
    if (action === "start" || action === "retry") {
      if (method !== "POST")
        return sendError(res, 405, "method-not-allowed", `${method} ${pathname}`);
      await handleStartNode(res, id);
      return;
    }
    if (action === "stop") {
      if (method !== "POST")
        return sendError(res, 405, "method-not-allowed", `${method} ${pathname}`);
      await handleStopNode(res, id);
      return;
    }
    if (action === "say") {
      if (method !== "POST")
        return sendError(res, 405, "method-not-allowed", `${method} ${pathname}`);
      await handleSayNode(req, res, id);
      return;
    }
    if (action === "messages") {
      if (method !== "GET")
        return sendError(res, 405, "method-not-allowed", `${method} ${pathname}`);
      await handleNodeMessages(res, id);
      return;
    }
    if (action === "pending") {
      if (method !== "GET")
        return sendError(res, 405, "method-not-allowed", `${method} ${pathname}`);
      handleNodePending(res, id);
      return;
    }
    if (action === "reply") {
      if (method !== "POST")
        return sendError(res, 405, "method-not-allowed", `${method} ${pathname}`);
      await handleReplyNode(req, res, id);
      return;
    }
    if (action === "live") {
      if (method !== "GET")
        return sendError(res, 405, "method-not-allowed", `${method} ${pathname}`);
      handleNodeLive(res, id);
      return;
    }
    if (action === "model") {
      if (method !== "POST")
        return sendError(res, 405, "method-not-allowed", `${method} ${pathname}`);
      await handleNodeModel(req, res, id);
      return;
    }
    if (action === "agent") {
      if (method !== "POST")
        return sendError(res, 405, "method-not-allowed", `${method} ${pathname}`);
      await handleNodeAgent(req, res, id);
      return;
    }
  }
  sendError(res, 404, "not-found", `${method} ${pathname}`);
}
var server = http.createServer((req, res) => {
  route(req, res).catch((error) => {
    if (res.headersSent) {
      res.end();
      return;
    }
    if (error instanceof HttpError) {
      sendError(res, error.httpStatus, error.code, error.detail);
      return;
    }
    if (error instanceof OcError) {
      sendError(res, error.httpStatus, error.code, error.message);
      return;
    }
    sendError(res, 500, "internal", messageOf(error));
  });
});
server.on("error", (error) => {
  console.error("[blueprint] service error:", messageOf(error));
  process.exit(1);
});
server.listen(PORT, "127.0.0.1", () => {
  console.log(`[blueprint] service listening on 127.0.0.1:${PORT}`);
  runEventStream().catch((error) => {
    console.error("[blueprint] event stream loop stopped:", messageOf(error));
  });
});
