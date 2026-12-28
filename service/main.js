// service/main.ts
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
var PORT = Number(process.env.OPENCHAMBER_SERVICE_PORT ?? "");
var TOKEN = process.env.OPENCHAMBER_SERVICE_TOKEN ?? "";
var DATA_DIR = process.env.OPENCHAMBER_SERVICE_DATA_DIR || path.join(os.tmpdir(), "openchamber-blueprint");
var STORE_FILE = path.join(DATA_DIR, "blueprint.json");
var SETTINGS_FILE = path.join(os.homedir(), ".config", "openchamber", "settings.json");
var DEFAULT_DIRECTORY = os.homedir() || "C:\\Users\\hspcadmin";
var OC_TIMEOUT_MS = 12000;
var MAX_BODY_BYTES = 512 * 1024;
var MESSAGE_LIMIT = 100;
var DEFAULT_START_PROMPT = "请开始工作。";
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
  agentsCache = { at: now, directory, agents };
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
    agent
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
      return { version: 1, nodes, trash, settings: sanitizeSettings(parsed.settings) };
    }
  } catch {}
  return { version: 1, nodes: [], trash: [], settings: defaultSettings() };
}
function saveStore(store) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${STORE_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(store, null, 2), "utf8");
  fs.renameSync(tmp, STORE_FILE);
}
function publicNode(node, status) {
  const pend = pendingFor(node.sessionId);
  return {
    id: node.id,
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
    position: node.position ?? null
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
  return {
    id: node.id,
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
      return;
    }
    case "session.idle": {
      const sessionID = asString(data.sessionID);
      if (!sessionID)
        return;
      sseBusy.set(sessionID, false);
      finishLiveRun(sessionID);
      return;
    }
    case "session.execution.started": {
      const sessionID = asString(data.sessionID);
      if (!sessionID)
        return;
      sseBusy.set(sessionID, true);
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
async function promptSession(sessionId, text) {
  clearSessionError(sessionId);
  try {
    await ocRequest("POST", sessionPath(sessionId, "/prompt"), { text });
  } catch (error) {
    setSessionError(sessionId, messageOf(error));
    throw error;
  }
}
async function startNode(node, active) {
  if (!node.sessionId)
    throw new HttpError(400, "no-session", "节点没有关联的 OpenCode 会话");
  clearSessionError(node.sessionId);
  if (active.has(node.sessionId))
    return { ok: true, alreadyRunning: true };
  const text = node.prompt.trim() ? node.prompt : DEFAULT_START_PROMPT;
  await promptSession(node.sessionId, text);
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
    const nodes = store.nodes.map((node) => publicNode(node, statusFor(node, active)));
    sendJson(res, 200, {
      nodes,
      liveCount: nodes.filter((node) => node.status === "running").length,
      trashCount: store.trash.length,
      inboxCount: inboxCountOf(store)
    });
  } catch (error) {
    if (error instanceof OcError) {
      sendJson(res, error.httpStatus, {
        error: error.code,
        detail: error.message,
        nodes: store.nodes.map((node) => publicNode(node, "unknown")),
        liveCount: 0,
        trashCount: store.trash.length,
        inboxCount: inboxCountOf(store)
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
  const effectiveParent = parentId && store.nodes.some((node2) => node2.id === parentId) ? parentId : null;
  const node = {
    id: newNodeId(),
    title,
    prompt,
    parentId: effectiveParent,
    sessionId,
    createdAt: Date.now(),
    directory,
    ...model ? { model } : {},
    agent
  };
  store.nodes.push(node);
  saveStore(store);
  sendJson(res, 201, { node: publicNode(node, "idle") });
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
    node: publicNode(target, liveStatus(target.sessionId, pendingFor(target.sessionId)))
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
  sendJson(res, 200, {
    node: publicNode(target, liveStatus(target.sessionId, pendingFor(target.sessionId)))
  });
}
async function handlePatchNode(req, res, id) {
  const body = await readJsonBody(req);
  const store = loadStore();
  const node = findNode(store, id);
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
  saveStore(store);
  sendJson(res, 200, { node: publicNode(node, liveStatus(node.sessionId, pendingFor(node.sessionId))) });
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
function handleTrashRestore(res, id) {
  const store = loadStore();
  const item = findTrashNode(store, id);
  store.trash = store.trash.filter((node) => node.id !== id);
  const existing = store.nodes.find((node) => node.id === id);
  if (existing) {
    saveStore(store);
    sendJson(res, 200, {
      node: publicNode(existing, liveStatus(existing.sessionId, pendingFor(existing.sessionId)))
    });
    return;
  }
  const parentAlive = item.parentId !== null && store.nodes.some((node) => node.id === item.parentId);
  const restored = {
    id: item.id,
    title: item.title,
    prompt: item.prompt,
    parentId: parentAlive ? item.parentId : null,
    sessionId: item.sessionId,
    createdAt: item.createdAt,
    ...item.directory !== undefined ? { directory: item.directory } : {},
    ...item.model !== undefined ? { model: item.model } : {},
    ...item.position ? { position: item.position } : {},
    agent: item.agent || DEFAULT_AGENT
  };
  store.nodes.push(restored);
  saveStore(store);
  sendJson(res, 200, {
    node: publicNode(restored, liveStatus(restored.sessionId, pendingFor(restored.sessionId)))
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
  await promptSession(node.sessionId, text);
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
      handleTrashRestore(res, id);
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
