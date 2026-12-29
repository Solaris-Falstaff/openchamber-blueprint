import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import {
  开信息库,
  项目信息,
  记项目信息,
  事务,
  你,
  根Of库
} from "./内核/库.js";
import { 听, 记事件, 事件们 } from "./内核/事件.js";
import {
  节点Of,
  会话的节点,
  节点们,
  归属子节点,
  连下面,
  上一层们,
  开节点,
  改节点,
  挪节点,
  删节点,
  回收节点们,
  恢复节点,
  永久删除节点,
  记会话,
  版本们,
  切版本,
  节点模型,
  设节点模型,
  独立摆放,
  设独立摆放,
  占编号
} from "./内核/节点.js";
import { 分工表文字, 写分工表, 节点文件, 写节点文件, 节点文件相对, 说话算开始 } from "./内核/分工表.js";
import { 方案Of, 提方案, 改方案, 确认方案, 撤方案 } from "./内核/方案.js";
import { 纸条Of, 提纸条, 记送到, 撤纸条, 回纸条们, 纸条上限 } from "./内核/纸条.js";
import {
  待你的,
  放收件,
  回收件,
  你开口,
  关闭收件提醒
} from "./内核/收件.js";
import { 记已知外部类型, 是外部agent类型 } from "./外部agent/目录.js";
import { 开场段, 准备节点关系, 开工话, 继续话, 填 } from "./看得到.js";
import { 节选 } from "./页.js";
import { 会话器Of } from "./会话器.js";
import { 记一轮 } from "./记忆/流水.js";
import { createFlowController, isFlowEnabled, loadConfig as loadFlowConfig } from "./流程/控制器.js";
const PORT = Number(process.env.OPENCHAMBER_SERVICE_PORT ?? "");
const TOKEN = process.env.OPENCHAMBER_SERVICE_TOKEN ?? "";
const DATA_DIR = process.env.OPENCHAMBER_SERVICE_DATA_DIR || path.join(os.tmpdir(), "openchamber-blueprint");
const STORE_FILE = path.join(DATA_DIR, "blueprint.json");
const SETTINGS_FILE = path.join(os.homedir(), ".config", "openchamber", "settings.json");
const DEFAULT_DIRECTORY = path.resolve(os.homedir() || "C:\\Users\\hspcadmin");
const OC_TIMEOUT_MS = 12000;
const MAX_BODY_BYTES = 512 * 1024;
const MESSAGE_LIMIT = 100;
const DEFAULT_START_PROMPT = "请开始工作。";
const DESCRIPTION_MAX = 25;
const NOTE_MAX = 纸条上限;
const DEFAULT_AGENT = "orchestrator";
const MAX_TEMPLATES = 20;
const TEMPLATE_NAME_MAX = 80;
const PROJECT_NAME_MAX = 80;
const PROJECT_DESC_MAX = 200;
const PROJECT_META_KEY = "projectMeta";
const PROJECT_PARENT_SESSION_KEY = "openchamber父会话";
const projectMetaMap = new Map;
function sanitizeProjectMetaEntry(value) {
  if (!isObj(value))
    return null;
  const out = {};
  if (typeof value.displayName === "string") {
    const text = value.displayName.trim().slice(0, PROJECT_NAME_MAX);
    if (text)
      out.displayName = text;
  }
  if (typeof value.description === "string") {
    const text = value.description.trim().slice(0, PROJECT_DESC_MAX);
    if (text)
      out.description = text;
  }
  if (value.starred === true)
    out.starred = true;
  if (typeof value.lastOpenedAt === "number" && Number.isFinite(value.lastOpenedAt))
    out.lastOpenedAt = value.lastOpenedAt;
  if (typeof value.parentSessionId === "string" && value.parentSessionId.trim())
    out.parentSessionId = value.parentSessionId.trim();
  return Object.keys(out).length > 0 ? out : null;
}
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
    if (response.ok || response.status === 404) {
      aliveOcSessions.delete(sessionId);
      return { ok: true };
    }
    return { ok: false, error: `OpenCode DELETE ${pathname} 返回 ${response.status}: ${text.slice(0, 400) || "(空响应)"}` };
  } catch (error) {
    return { ok: false, error: messageOf(error) };
  }
}
const SESSION_DELETE_WAIT_MS = 2000;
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
const MODELS_TTL_MS = 30000;
let modelsCache = null;
const MODELS_BY_DIR_LIMIT = 20;
const modelsByDir = new Map;
let lastKnownModels = null;
function rememberKnownModels(directory, models) {
  if (!models.length)
    return;
  lastKnownModels = models;
  try {
    const key = path.resolve(directory);
    modelsByDir.set(key, models);
    while (modelsByDir.size > MODELS_BY_DIR_LIMIT) {
      const oldest = modelsByDir.keys().next().value;
      if (oldest === undefined)
        break;
      modelsByDir.delete(oldest);
    }
  } catch {}
}
const EMPTY_CATALOG_RETRIES = 5;
const EMPTY_CATALOG_RETRY_MS = 300;
const waitForEmptyCatalogRetry = () => new Promise((resolve) => setTimeout(resolve, EMPTY_CATALOG_RETRY_MS));
const BLOCKED_VARIANTS = {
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
async function fetchModelsOnce(directory) {
  const endpoint = directory === null ? "/api/model" : `/api/model?${new URLSearchParams({ "location[directory]": directory }).toString()}`;
  const response = await ocRequest("GET", endpoint);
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
  return models;
}
async function fetchModels(directory, force = false) {
  const now = Date.now();
  if (!force && modelsCache && modelsCache.directory === directory && now - modelsCache.at < MODELS_TTL_MS) {
    return modelsCache.models;
  }
  let models = await fetchModelsOnce(directory);
  for (let attempt = 0;models.length === 0 && attempt < EMPTY_CATALOG_RETRIES; attempt += 1) {
    await waitForEmptyCatalogRetry();
    models = await fetchModelsOnce(directory);
  }
  if (models.length === 0) {
    models = await fetchModelsOnce(null);
  }
  if (models.length > 0) {
    modelsCache = { at: Date.now(), directory, models };
    rememberKnownModels(directory, models);
  } else if (modelsCache && modelsCache.directory === directory) {
    modelsCache = null;
  }
  return models;
}
function publicModelOf(db, 编号) {
  const ocModel = kernelModelToApi(节点模型(db, 编号));
  if (!ocModel)
    return null;
  const dirRaw = publicDirectoryOf(db, 编号) ?? 根Of库(db) ?? "";
  let models = null;
  if (dirRaw) {
    try {
      models = modelsByDir.get(path.resolve(String(dirRaw))) ?? null;
    } catch {
      models = null;
    }
  }
  if (!models)
    models = lastKnownModels;
  if (!models) {
    return /^deepseek/i.test(ocModel.providerID) || /^dsh/i.test(ocModel.providerID) ? null : ocModel;
  }
  const info = models.find((item) => item.providerID === ocModel.providerID && item.id === ocModel.id);
  if (!info)
    return null;
  if (ocModel.variant && !info.variants.some((variant) => variant.id === ocModel.variant)) {
    return { providerID: ocModel.providerID, id: ocModel.id };
  }
  return ocModel;
}
async function resolveUsableSessionModel(root, kernelModel) {
  const ocModel = kernelModelToApi(kernelModel);
  if (!ocModel)
    return null;
  let models;
  try {
    models = await fetchModels(root);
  } catch (error) {
    console.warn(`[blueprint] 校验会话模型失败，改用默认模型 (${root}): ${messageOf(error)}`);
    return null;
  }
  const info = models.find((item) => item.providerID === ocModel.providerID && item.id === ocModel.id);
  if (!info)
    return null;
  if (ocModel.variant && !info.variants.some((variant) => variant.id === ocModel.variant)) {
    return { providerID: ocModel.providerID, id: ocModel.id };
  }
  return ocModel;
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
const AGENTS_TTL_MS = 30000;
let agentsCache = null;
const AGENT_VALIDATE_RETRIES = 5;
const GENERIC_BUILTIN_AGENT_IDS = new Set(["build", "general", "explore", "plan"]);
function looksIncompleteAgentList(agents) {
  if (agents.length === 0)
    return false;
  if (agents.every((agent) => GENERIC_BUILTIN_AGENT_IDS.has(agent.id)))
    return true;
  return !agents.some((agent) => agent.id === "orchestrator");
}
function mergeAgentLists(base, extra) {
  const out = [];
  const seen = new Set;
  for (const agent of [...base, ...extra]) {
    if (!agent || !agent.id || seen.has(agent.id))
      continue;
    seen.add(agent.id);
    out.push(agent);
  }
  return out;
}
function mergeAgentsWithGlobal(locationAgents, globalAgents) {
  if (globalAgents.length === 0)
    return locationAgents;
  const extras = looksIncompleteAgentList(locationAgents) ? locationAgents.filter((agent) => !GENERIC_BUILTIN_AGENT_IDS.has(agent.id)) : locationAgents;
  return mergeAgentLists(globalAgents, extras);
}
const INTERNAL_AGENTS = ["compaction", "title", "summary", "openchamber-private-review"];
function isInternalAgent(id) {
  return INTERNAL_AGENTS.includes(id);
}
async function fetchAgentsOnce(directory) {
  const endpoint = directory === null ? "/api/agent" : `/api/agent?${new URLSearchParams({ "location[directory]": directory }).toString()}`;
  const response = await ocRequest("GET", endpoint);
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
  return agents;
}
async function fetchAgents(directory, force = false) {
  const now = Date.now();
  if (!force && agentsCache && agentsCache.directory === directory && now - agentsCache.at < AGENTS_TTL_MS) {
    return agentsCache.agents;
  }
  let agents = await fetchAgentsOnce(directory);
  for (let attempt = 0;agents.length === 0 && attempt < EMPTY_CATALOG_RETRIES; attempt += 1) {
    await waitForEmptyCatalogRetry();
    agents = await fetchAgentsOnce(directory);
  }
  if (agents.length === 0) {
    agents = await fetchAgentsOnce(null);
  } else if (looksIncompleteAgentList(agents)) {
    let attempts = 0;
    while (looksIncompleteAgentList(agents) && attempts < EMPTY_CATALOG_RETRIES) {
      await waitForEmptyCatalogRetry();
      attempts += 1;
      try {
        agents = await fetchAgentsOnce(directory);
      } catch {
        break;
      }
    }
    if (looksIncompleteAgentList(agents)) {
      try {
        const globalAgents = await fetchAgentsOnce(null);
        if (globalAgents.length > 0) {
          agents = mergeAgentsWithGlobal(agents, globalAgents);
        } else {
          if (agentsCache && agentsCache.directory === directory)
            agentsCache = null;
          return agents;
        }
      } catch (error) {
        console.warn(`[blueprint] 残缺 agent 列表补全失败 (${directory}): ${messageOf(error)}`);
        if (agentsCache && agentsCache.directory === directory)
          agentsCache = null;
        return agents;
      }
    }
  }
  if (agents.length > 0) {
    agentsCache = { at: Date.now(), directory, agents };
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
  let agents = await fetchAgents(directory);
  if (agents.some((item) => item.id === id))
    return id;
  for (let attempt = 0;attempt < AGENT_VALIDATE_RETRIES; attempt += 1) {
    await waitForEmptyCatalogRetry();
    try {
      agents = await fetchAgents(directory, true);
    } catch (error) {
      console.warn(`[blueprint] 校验 agent ${id} 时强制重拉失败 (${directory}): ${messageOf(error)}`);
      break;
    }
    if (agents.some((item) => item.id === id))
      return id;
  }
  try {
    const globalAgents = await fetchAgentsOnce(null);
    if (globalAgents.some((item) => item.id === id)) {
      const merged = mergeAgentsWithGlobal(agents, globalAgents);
      agentsCache = { at: Date.now(), directory, agents: merged };
      return id;
    }
  } catch (error) {
    console.warn(`[blueprint] 校验 agent ${id} 时读取全局列表失败: ${messageOf(error)}`);
  }
  throw new HttpError(400, "invalid-agent", `agent 不存在: ${id}`);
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
const knownRoots = new Set;
let rootsLoaded = false;
let migrating = false;
let blueprintSeq = 0;
const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
function readBlueprintRaw() {
  try {
    const parsed = JSON.parse(fs.readFileSync(STORE_FILE, "utf8"));
    return isObj(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
function sleepSync(ms) {
  try {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
  } catch {}
}
function writeFileAtomic(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  blueprintSeq = (blueprintSeq + 1) % 1e6;
  const tmp = `${file}.${process.pid}.${blueprintSeq}.tmp`;
  fs.writeFileSync(tmp, text, "utf8");
  for (let attempt = 0;attempt < 10; attempt += 1) {
    try {
      fs.renameSync(tmp, file);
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
    fs.writeFileSync(file, text, "utf8");
  } finally {
    try {
      fs.unlinkSync(tmp);
    } catch {}
  }
}
function projectMetaJson() {
  const out = {};
  for (const dir of [...projectMetaMap.keys()].sort()) {
    const entry = sanitizeProjectMetaEntry(projectMetaMap.get(dir));
    if (entry)
      out[dir] = entry;
  }
  return out;
}
function writeBlueprintFile(settings) {
  const payload = {
    version: 1,
    settings,
    directories: [...knownRoots].sort(),
    [PROJECT_META_KEY]: projectMetaJson(),
    nodes: [],
    trash: [],
    proposals: [],
    notes: [],
    receipts: []
  };
  writeFileAtomic(STORE_FILE, JSON.stringify(payload, null, 2));
}
function loadSettings() {
  return sanitizeSettings(readBlueprintRaw()?.settings);
}
function saveSettings(next) {
  writeBlueprintFile(next);
}
function ensureRootsLoaded() {
  if (rootsLoaded)
    return;
  rootsLoaded = true;
  const raw = readBlueprintRaw();
  if (raw && Array.isArray(raw.directories)) {
    for (const dir of raw.directories) {
      if (typeof dir === "string" && dir.trim())
        knownRoots.add(path.resolve(dir));
    }
  }
  if (raw && isObj(raw[PROJECT_META_KEY])) {
    for (const [dir, value] of Object.entries(raw[PROJECT_META_KEY])) {
      if (!dir.trim())
        continue;
      const entry = sanitizeProjectMetaEntry(value);
      if (entry)
        projectMetaMap.set(path.resolve(dir), entry);
    }
  }
}
function persistDirectories() {
  try {
    writeBlueprintFile(loadSettings());
  } catch (error) {
    console.warn(`[blueprint] blueprint.json 目录列表没写成: ${messageOf(error)}`);
  }
}
function registerRoot(dir) {
  const root = path.resolve(String(dir || DEFAULT_DIRECTORY));
  if (!knownRoots.has(root)) {
    knownRoots.add(root);
    persistDirectories();
  }
  return root;
}
function openRootDb(root) {
  try {
    return 开信息库(root);
  } catch (error) {
    console.warn(`[blueprint] 信息库打不开 (${root}): ${messageOf(error)}`);
    return null;
  }
}
function openOrCreateRootDb(root) {
  const db = 开信息库(root, { 新建: true });
  knownRoots.add(path.resolve(root));
  return db;
}
function rootsWithDb() {
  const out = [];
  for (const root of [...knownRoots]) {
    const db = openRootDb(root);
    if (db)
      out.push({ root, db });
  }
  return out;
}
function syncWorld() {
  ensureRootsLoaded();
  migrateLegacyIfNeeded();
}
function sanitizeLegacyAgent(value) {
  const text = typeof value === "string" ? value.trim() : "";
  return text || DEFAULT_AGENT;
}
function sanitizeLegacyDir(raw) {
  const dirRaw = typeof raw.directory === "string" && raw.directory.trim() ? raw.directory : null;
  return { dirRaw, root: dirRaw ? path.resolve(dirRaw) : DEFAULT_DIRECTORY };
}
function isoOfMs(value, fallback = Date.now()) {
  const ms = typeof value === "number" && Number.isFinite(value) ? value : fallback;
  const d = new Date(ms);
  return Number.isNaN(d.getTime()) ? new Date(fallback).toISOString() : d.toISOString();
}
function kernelReceiptRowOf(号, 编号, raw) {
  const kind = raw.kind === "answer" ? "答" : "定";
  const status = raw.status === "pending" || raw.status == null ? "待你" : "回了";
  const replyText = typeof raw.replyText === "string" ? raw.replyText : null;
  const answeredAt = typeof raw.answeredAt === "number" && Number.isFinite(raw.answeredAt) ? isoOfMs(raw.answeredAt) : null;
  return {
    号,
    节点: 编号,
    类: kind,
    给: 你,
    内容: typeof raw.text === "string" ? raw.text : "",
    状态: status,
    回的话: status === "回了" ? replyText : null,
    时间: isoOfMs(raw.createdAt),
    回时: status === "回了" ? answeredAt : null
  };
}
function migrateLegacyIfNeeded() {
  if (migrating)
    return;
  const raw = readBlueprintRaw();
  if (!raw)
    return;
  if (Array.isArray(raw.directories)) {
    for (const dir of raw.directories) {
      if (typeof dir === "string" && dir.trim())
        knownRoots.add(path.resolve(dir));
    }
  }
  const lists = ["nodes", "trash", "proposals", "notes", "receipts"];
  const hasLegacy = lists.some((key) => Array.isArray(raw[key]) && raw[key].length > 0);
  if (!hasLegacy)
    return;
  migrating = true;
  try {
    runLegacyMigration(raw);
  } catch (error) {
    console.error(`[blueprint] 旧数据迁移失败: ${messageOf(error)}`);
  } finally {
    migrating = false;
  }
}
function runLegacyMigration(raw) {
  const nodesRaw = (Array.isArray(raw.nodes) ? raw.nodes : []).filter(isObj).map((n) => ({ ...sanitizeLegacyDir(n), raw: n }));
  const trashRaw = (Array.isArray(raw.trash) ? raw.trash : []).filter(isObj).map((n) => ({ ...sanitizeLegacyDir(n), raw: n }));
  const proposalsRaw = (Array.isArray(raw.proposals) ? raw.proposals : []).filter(isObj);
  const notesRaw = (Array.isArray(raw.notes) ? raw.notes : []).filter(isObj);
  const receiptsRaw = (Array.isArray(raw.receipts) ? raw.receipts : []).filter(isObj);
  try {
    fs.copyFileSync(STORE_FILE, path.join(DATA_DIR, "blueprint.pre-migration.bak.json"));
  } catch (error) {
    console.warn(`[blueprint] 迁移前备份没写成: ${messageOf(error)}`);
  }
  const active = nodesRaw.filter((x) => typeof x.raw.id === "string" && x.raw.id);
  const trash = trashRaw.filter((x) => typeof x.raw.id === "string" && x.raw.id);
  const allRoots = new Set;
  for (const n of active)
    allRoots.add(n.root);
  for (const n of trash)
    allRoots.add(n.root);
  const recordRootById = new Map;
  for (const n of active)
    recordRootById.set(n.raw.id, n.root);
  for (const n of trash)
    if (!recordRootById.has(n.raw.id))
      recordRootById.set(n.raw.id, n.root);
  for (const p of proposalsRaw) {
    if (typeof p.directory === "string" && p.directory.trim())
      allRoots.add(path.resolve(p.directory));
    else if (typeof p.proposerNodeId === "string" && recordRootById.has(p.proposerNodeId))
      allRoots.add(recordRootById.get(p.proposerNodeId));
  }
  for (const note of notesRaw) {
    for (const key of ["fromNodeId", "toNodeId"]) {
      if (typeof note[key] === "string" && recordRootById.has(note[key]))
        allRoots.add(recordRootById.get(note[key]));
    }
  }
  for (const receipt of receiptsRaw) {
    if (typeof receipt.nodeId === "string" && recordRootById.has(receipt.nodeId))
      allRoots.add(recordRootById.get(receipt.nodeId));
  }
  const legacyNumberSeq = new Map;
  if (isObj(raw.numberSeq)) {
    for (const [dir, value] of Object.entries(raw.numberSeq)) {
      const seq = Number(value);
      if (!Number.isFinite(seq) || seq <= 0)
        continue;
      const root = path.resolve(dir);
      allRoots.add(root);
      legacyNumberSeq.set(root, Math.max(legacyNumberSeq.get(root) || 0, Math.trunc(seq)));
    }
  }
  if (allRoots.size === 0) {
    writeBlueprintFile(sanitizeSettings(raw.settings));
    return;
  }
  const dbByRoot = new Map;
  const seqByRoot = new Map;
  const usedNums = new Map;
  for (const root of allRoots) {
    knownRoots.add(root);
    const db = openOrCreateRootDb(root);
    dbByRoot.set(root, db);
    const used = new Set;
    try {
      for (const row of db.prepare('SELECT "编号" FROM "节点"').all()) {
        const n = Number(String(row.编号).slice(1));
        if (Number.isInteger(n))
          used.add(n);
      }
      for (const row of db.prepare('SELECT "编号" FROM "节点回收"').all()) {
        const n = Number(String(row.编号).slice(1));
        if (Number.isInteger(n))
          used.add(n);
      }
    } catch {}
    usedNums.set(root, used);
    let seq = legacyNumberSeq.get(root) || 0;
    try {
      const existing = Number(项目信息(db, "编号到") || 0);
      if (Number.isFinite(existing) && existing > seq)
        seq = Math.trunc(existing);
    } catch {}
    seqByRoot.set(root, seq);
  }
  const numById = new Map;
  const rootById = new Map;
  const assignNumber = (rec) => {
    const root = rec.root;
    const used = usedNums.get(root);
    let n = typeof rec.raw.number === "number" && Number.isInteger(rec.raw.number) && rec.raw.number > 0 ? rec.raw.number : 0;
    if (!n || used.has(n)) {
      let next = seqByRoot.get(root) || 0;
      do {
        next += 1;
      } while (used.has(next));
      n = next;
    }
    used.add(n);
    if (n > (seqByRoot.get(root) || 0))
      seqByRoot.set(root, n);
    return n;
  };
  for (const n of active) {
    const num = assignNumber(n);
    numById.set(n.raw.id, num);
    rootById.set(n.raw.id, n.root);
  }
  for (const t of trash) {
    const num = assignNumber(t);
    if (!numById.has(t.raw.id))
      numById.set(t.raw.id, num);
    if (!rootById.has(t.raw.id))
      rootById.set(t.raw.id, t.root);
  }
  const activeIds = new Set(active.map((n) => n.raw.id));
  const trashIds = new Set(trash.map((t) => t.raw.id));
  const receiptSeqByRoot = new Map;
  const activeReceiptRows = new Map;
  const trashReceiptRows = new Map;
  const receiptMeta = new Map;
  for (const root of allRoots) {
    const db = dbByRoot.get(root);
    let max = Number(项目信息(db, "收件到") || 0) || 0;
    try {
      for (const row of db.prepare('SELECT "号" FROM "收件"').all()) {
        const n = Number(String(row.号).slice(1));
        if (Number.isInteger(n) && n > max)
          max = n;
      }
    } catch {}
    receiptSeqByRoot.set(root, max);
  }
  for (const receipt of receiptsRaw) {
    const nodeId = typeof receipt.nodeId === "string" ? receipt.nodeId : "";
    const root = rootById.get(nodeId);
    if (!root)
      continue;
    const num = numById.get(nodeId);
    if (!num)
      continue;
    const q = (receiptSeqByRoot.get(root) || 0) + 1;
    receiptSeqByRoot.set(root, q);
    const 号 = `Q${q}`;
    const 编号 = `N${num}`;
    const row = kernelReceiptRowOf(号, 编号, receipt);
    if (activeIds.has(nodeId)) {
      const list = activeReceiptRows.get(root) ?? [];
      list.push(row);
      activeReceiptRows.set(root, list);
    } else if (trashIds.has(nodeId)) {
      const list = trashReceiptRows.get(nodeId) ?? [];
      list.push(row);
      trashReceiptRows.set(nodeId, list);
    }
    if (typeof receipt.id === "string")
      receiptMeta.set(`receipt:${receipt.id}`, { root, 号 });
  }
  const promptFiles = [];
  const touchedRoots = new Set;
  const legacyProposalSeq = typeof raw.proposalSeq === "number" && Number.isFinite(raw.proposalSeq) ? Math.trunc(raw.proposalSeq) : 0;
  const legacyNoteSeq = typeof raw.noteSeq === "number" && Number.isFinite(raw.noteSeq) ? Math.trunc(raw.noteSeq) : 0;
  for (const [root, db] of dbByRoot) {
    const rootActive = active.filter((n) => n.root === root);
    const rootTrash = trash.filter((t) => t.root === root);
    const rootNotes = notesRaw.filter((note) => {
      const src = typeof note.fromNodeId === "string" ? rootById.get(note.fromNodeId) : undefined;
      const dst = typeof note.toNodeId === "string" ? rootById.get(note.toNodeId) : undefined;
      return src === root || dst === root;
    });
    const rootProposals = proposalsRaw.filter((p) => {
      if (typeof p.directory === "string" && p.directory.trim())
        return path.resolve(p.directory) === root;
      return typeof p.proposerNodeId === "string" && rootById.get(p.proposerNodeId) === root;
    });
    const rootActiveReceipts = activeReceiptRows.get(root) ?? [];
    touchedRoots.add(root);
    try {
      事务(db, () => {
        const seq = seqByRoot.get(root) || 0;
        const curSeq = Number(项目信息(db, "编号到") || 0) || 0;
        记项目信息(db, "编号到", Math.max(seq, curSeq));
        记项目信息(db, "openchamber迁移", "1");
        if (legacyProposalSeq > (Number(项目信息(db, "方案到") || 0) || 0))
          记项目信息(db, "方案到", legacyProposalSeq);
        if (legacyNoteSeq > (Number(项目信息(db, "纸条到") || 0) || 0))
          记项目信息(db, "纸条到", legacyNoteSeq);
        if ((receiptSeqByRoot.get(root) || 0) > (Number(项目信息(db, "收件到") || 0) || 0))
          记项目信息(db, "收件到", receiptSeqByRoot.get(root));
        const migratedIds = new Set;
        const mappedIds = new Map;
        try {
          for (const row of db.prepare(`SELECT "键", "值" FROM "项目信息" WHERE "键" LIKE 'openchamber迁移过:%'`).all()) {
            migratedIds.add(String(row.键).slice("openchamber迁移过:".length));
          }
          for (const row of db.prepare(`SELECT "键", "值" FROM "项目信息" WHERE "键" LIKE 'openchamberId:%'`).all()) {
            mappedIds.set(String(row.值), String(row.键).slice("openchamberId:".length));
          }
        } catch {}
        const writeNodeExtras = (编号, rec, dirRaw, extra = {}) => {
          const id = String(rec.id);
          记项目信息(db, `openchamberId:${编号}`, id);
          记项目信息(db, `openchamber提示词:${编号}`, typeof rec.prompt === "string" ? rec.prompt : "");
          记项目信息(db, `openchamber迁移过:${id}`, "1");
          if (dirRaw == null)
            记项目信息(db, `openchamber目录:${编号}`, "");
          else
            记项目信息(db, `openchamber目录:${编号}`, root);
          const model = sanitizeStoredModel(rec.model);
          if (model)
            记项目信息(db, `节点模型:${编号}`, JSON.stringify(apiModelToKernel(model)));
          const position = sanitizePosition(rec.position);
          if (position)
            记项目信息(db, `独立摆放:${编号}`, JSON.stringify(position));
          if (rec.hasRun === true) {
            记项目信息(db, `openchamber已跑过:${编号}`, "1");
            if (extra.actorId !== undefined) {
              try {
                记事件(db, { 谁: 你, 种类: "开始", 节点: 编号 });
              } catch {}
            }
          }
        };
        const layerOrder = new Map;
        for (const rec of rootActive) {
          const r = rec.raw;
          const id = String(r.id);
          if (migratedIds.has(id) || mappedIds.has(id))
            continue;
          const num = numById.get(id) || 0;
          if (!num)
            continue;
          const 编号 = `N${num}`;
          let 上一层 = null;
          if (typeof r.parentId === "string" && r.parentId && r.parentId !== id) {
            const pNum = numById.get(r.parentId);
            const pRoot = rootById.get(r.parentId);
            if (pNum && pRoot === root)
              上一层 = `N${pNum}`;
          }
          const orderKey = 上一层 ?? "";
          const 序 = layerOrder.get(orderKey) ?? 0;
          layerOrder.set(orderKey, 序 + 1);
          const 类型 = sanitizeLegacyAgent(r.agent);
          记已知外部类型(类型);
          const timeIso = isoOfMs(r.createdAt);
          const 名字 = typeof r.title === "string" && r.title.trim() ? r.title : id;
          const 描述 = typeof r.description === "string" ? r.description.trim() : "";
          const 标记值 = r.flag === 1 || r.flag === 2 ? r.flag : 0;
          db.prepare(`INSERT OR IGNORE INTO "节点" ("编号", "类型", "名字", "描述", "上一层", "序", "会话", "专家", "结构到", "缩略", "开它的", "隐藏", "外部", "标记", "时间") VALUES (?, ?, ?, ?, ?, ?, NULL, NULL, 0, ?, '你', 0, NULL, ?, ?)`).run(编号, 类型, 名字, 描述 || null, 上一层, 序, typeof r.lastNote === "string" && r.lastNote ? r.lastNote : null, 标记值, timeIso);
          if (上一层)
            db.prepare(`INSERT OR IGNORE INTO "连线" ("从", "到") VALUES (?, ?)`).run(上一层, 编号);
          if (typeof r.sessionId === "string" && r.sessionId) {
            try {
              记会话(db, 编号, r.sessionId);
            } catch {}
          }
          writeNodeExtras(编号, r, rec.dirRaw, { actorId: id });
          const prompt = typeof r.prompt === "string" ? r.prompt : "";
          if (prompt.trim())
            promptFiles.push({ root, 编号, prompt });
        }
        let batchSeq = Number(db.prepare('SELECT COALESCE(MAX("批次"), 0) AS n FROM "节点回收"').get().n || 0);
        for (const rec of rootTrash) {
          const r = rec.raw;
          const id = String(r.id);
          if (migratedIds.has(id) || mappedIds.has(id))
            continue;
          const num = numById.get(id) || 0;
          if (!num)
            continue;
          const 编号 = `N${num}`;
          if (db.prepare('SELECT 1 FROM "节点回收" WHERE "编号" = ?').get(编号))
            continue;
          let 上一层 = null;
          if (typeof r.parentId === "string" && r.parentId && r.parentId !== id) {
            const pNum = numById.get(r.parentId);
            const pRoot = rootById.get(r.parentId);
            if (pNum && pRoot === root)
              上一层 = `N${pNum}`;
          }
          const 类型 = sanitizeLegacyAgent(r.agent);
          记已知外部类型(类型);
          const timeIso = isoOfMs(r.createdAt);
          const 名字 = typeof r.title === "string" && r.title.trim() ? r.title : id;
          const 描述 = typeof r.description === "string" ? r.description.trim() : "";
          const 标记值 = r.flag === 1 || r.flag === 2 ? r.flag : 0;
          const nodeRow = {
            编号,
            类型,
            名字,
            描述: 描述 || null,
            上一层,
            序: 0,
            会话: typeof r.sessionId === "string" && r.sessionId ? r.sessionId : null,
            专家: null,
            结构到: 0,
            缩略: typeof r.lastNote === "string" && r.lastNote ? r.lastNote : null,
            开它的: 你,
            隐藏: 0,
            外部: null,
            标记: 标记值,
            时间: timeIso
          };
          const versions = typeof r.sessionId === "string" && r.sessionId ? [{ 节点: 编号, 第几版: 1, 会话: r.sessionId, 时间: timeIso, 程序: null }] : [];
          const receiptRows = trashReceiptRows.get(id) ?? [];
          const content = JSON.stringify({
            节点: nodeRow,
            版本: versions,
            收件: receiptRows,
            分支: null,
            文档: typeof r.prompt === "string" ? r.prompt : null,
            母组: null
          });
          batchSeq += 1;
          const deletedAtIso = isoOfMs(r.deletedAt, Date.now());
          db.prepare(`INSERT OR REPLACE INTO "节点回收" ("编号", "批次", "时间", "内容") VALUES (?, ?, ?, ?)`).run(编号, batchSeq, deletedAtIso, content);
          writeNodeExtras(编号, r, rec.dirRaw);
        }
        for (const row of rootActiveReceipts) {
          try {
            db.prepare(`INSERT OR IGNORE INTO "收件" ("号", "节点", "类", "给", "内容", "状态", "回的话", "时间", "回时") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(row.号, row.节点, row.类, row.给, row.内容, row.状态, row.回的话, row.时间, row.回时);
          } catch (error) {
            console.warn(`[blueprint] 迁移收件 ${row.号} 失败: ${messageOf(error)}`);
          }
        }
        for (const note of rootNotes) {
          const fromNum = Number.isInteger(note.fromNumber) && note.fromNumber > 0 ? note.fromNumber : typeof note.fromNodeId === "string" ? numById.get(note.fromNodeId) : undefined;
          const toNum = Number.isInteger(note.toNumber) && note.toNumber > 0 ? note.toNumber : typeof note.toNodeId === "string" ? numById.get(note.toNodeId) : undefined;
          const number = typeof note.number === "number" && Number.isInteger(note.number) && note.number > 0 ? note.number : 0;
          if (!fromNum || !toNum || !number)
            continue;
          const 号 = `P${number}`;
          const statusOld = note.status === "void" ? "不送" : note.status === "replied" || note.replyText !== undefined || note.repliedAt !== undefined ? "回了" : "送了";
          const delivered = statusOld === "回了" || statusOld === "送了";
          const deliveredAt = typeof note.deliveredAt === "number" && Number.isFinite(note.deliveredAt) ? isoOfMs(note.deliveredAt) : null;
          const repliedAt = typeof note.repliedAt === "number" && Number.isFinite(note.repliedAt) ? isoOfMs(note.repliedAt) : null;
          const kernelStatus = note.status === "void" ? "不送" : "送了";
          try {
            db.prepare(`INSERT OR IGNORE INTO "纸条" ("号", "从", "到", "内容", "状态", "时间", "定时", "要回", "回时") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(号, `N${fromNum}`, `N${toNum}`, typeof note.text === "string" ? note.text : "", kernelStatus, isoOfMs(note.createdAt), delivered ? deliveredAt : null, note.reply === true ? 1 : 0, note.status === "replied" ? repliedAt || deliveredAt : null);
            if (note.status === "replied" && typeof note.replyText === "string") {
              记项目信息(db, `openchamber纸条回话:${号}`, note.replyText);
            }
            const cur = Number(项目信息(db, "纸条到") || 0) || 0;
            if (number > cur)
              记项目信息(db, "纸条到", number);
          } catch (error) {
            console.warn(`[blueprint] 迁移纸条 ${号} 失败: ${messageOf(error)}`);
          }
        }
        for (const proposal of rootProposals) {
          const number = typeof proposal.number === "number" && Number.isInteger(proposal.number) && proposal.number > 0 ? proposal.number : 0;
          if (!number)
            continue;
          const 号 = `F${number}`;
          if (方案Of(db, 号))
            continue;
          const items = Array.isArray(proposal.items) ? proposal.items.filter(isObj) : [];
          const extras = {};
          const kernelItems = [];
          const resultMap = {};
          for (const item of items) {
            const key = typeof item.key === "string" && item.key ? item.key : "";
            if (!key)
              continue;
            const numFor = () => {
              if (typeof item.nodeNumber === "number" && Number.isInteger(item.nodeNumber) && item.nodeNumber > 0)
                return item.nodeNumber;
              if (typeof item.nodeId === "string" && numById.has(item.nodeId))
                return numById.get(item.nodeId);
              return 0;
            };
            const kind = item.kind === "edit" || item.kind === "delete" ? item.kind : "new";
            if (kind === "delete") {
              const n = numFor();
              if (!n)
                continue;
              kernelItems.push({ 键: key, 删: `N${n}`, 名字: typeof item.name === "string" ? item.name : "" });
              continue;
            }
            const n = numFor();
            if (kind === "edit") {
              if (!n)
                continue;
              kernelItems.push({
                键: key,
                改: `N${n}`,
                名字: typeof item.name === "string" ? item.name : "",
                类型: sanitizeLegacyAgent(item.type),
                描述: typeof item.description === "string" ? item.description : ""
              });
              if (typeof item.after === "string" && item.after)
                extras[key] = { after: item.after };
              continue;
            }
            if (!n)
              continue;
            kernelItems.push({
              键: key,
              编号: `N${n}`,
              名字: typeof item.name === "string" && item.name ? item.name : key,
              类型: sanitizeLegacyAgent(item.type),
              描述: typeof item.description === "string" ? item.description : "",
              ...typeof item.after === "string" && item.after ? { 接在: item.after } : {}
            });
            resultMap[key] = `N${n}`;
          }
          const 提的 = typeof proposal.proposerNodeId === "string" && numById.has(proposal.proposerNodeId) ? `N${numById.get(proposal.proposerNodeId)}` : "";
          const oldStatus = typeof proposal.status === "string" ? proposal.status : "pending";
          const kernelStatus = oldStatus === "confirmed" ? "确认" : oldStatus === "pending" ? "待定" : "撤了";
          const 结果 = kernelStatus === "确认" && Object.keys(resultMap).length ? JSON.stringify(resultMap) : null;
          try {
            db.prepare(`INSERT OR IGNORE INTO "方案" ("号", "提的", "状态", "节点们", "结果", "提醒已关闭", "时间") VALUES (?, ?, ?, ?, ?, 0, ?)`).run(号, 提的, kernelStatus, JSON.stringify(kernelItems), 结果, isoOfMs(proposal.createdAt));
            if (Object.keys(extras).length)
              记项目信息(db, `openchamber方案附加:${号}`, JSON.stringify(extras));
            if (proposal.result && typeof proposal.result === "object")
              记项目信息(db, `openchamber方案结果:${号}`, JSON.stringify(proposal.result));
            if (oldStatus === "rejected" || oldStatus === "replaced")
              记项目信息(db, `openchamber方案旧状态:${号}`, oldStatus);
            if (typeof proposal.decidedAt === "number" && Number.isFinite(proposal.decidedAt))
              记项目信息(db, `openchamber方案决定时:${号}`, String(proposal.decidedAt));
            const cur = Number(项目信息(db, "方案到") || 0) || 0;
            if (number > cur)
              记项目信息(db, "方案到", number);
          } catch (error) {
            console.warn(`[blueprint] 迁移方案 ${号} 失败: ${messageOf(error)}`);
          }
        }
      });
    } catch (error) {
      console.warn(`[blueprint] 迁移项目 ${root} 失败: ${messageOf(error)}`);
    }
  }
  for (const item of promptFiles) {
    try {
      if (!节点文件(item.root, item.编号).trim())
        写节点文件(item.root, item.编号, item.prompt);
    } catch (error) {
      console.warn(`[blueprint] 节点文件 ${item.编号} 没写成: ${messageOf(error)}`);
    }
  }
  for (const root of touchedRoots) {
    try {
      const db = dbByRoot.get(root);
      const count = db ? Number(db.prepare('SELECT COUNT(*) AS n FROM "节点"').get().n || 0) : 0;
      if (count > 0)
        写分工表(root);
    } catch (error) {
      console.warn(`[blueprint] 分工表没写成 (${root}): ${messageOf(error)}`);
    }
  }
  try {
    writeBlueprintFile(sanitizeSettings(raw.settings));
  } catch (error) {
    console.warn(`[blueprint] blueprint.json 瘦身没写成: ${messageOf(error)}`);
  }
}
function apiModelToKernel(model) {
  if (!model)
    return null;
  const providerID = typeof model.providerID === "string" ? model.providerID.trim() : "";
  const id = typeof model.id === "string" ? model.id.trim() : "";
  if (!providerID || !id)
    return null;
  const effort = typeof model.variant === "string" && model.variant.trim() ? model.variant.trim() : "";
  return { provider: providerID, model: id, ...effort ? { reasoningEffort: effort } : {} };
}
function kernelModelToApi(model) {
  if (!model || typeof model !== "object")
    return null;
  const providerID = typeof model.provider === "string" ? model.provider.trim() : "";
  const id = typeof model.model === "string" ? model.model.trim() : "";
  if (!providerID || !id)
    return null;
  const effort = typeof model.reasoningEffort === "string" ? model.reasoningEffort.trim() : "";
  return effort ? { providerID, id, variant: effort } : { providerID, id };
}
function numOf(编号) {
  const n = Number(String(编号 ?? "").replace(/^N/, ""));
  return Number.isInteger(n) && n >= 0 ? n : 0;
}
function shortRootHash(root) {
  const key = path.resolve(String(root || ""));
  return key ? crypto.createHash("sha1").update(key).digest("hex").slice(0, 8) : "00000000";
}
function storedOpenchamberIdOf(db, 编号) {
  return 项目信息(db, `openchamberId:${编号}`) ?? "";
}
function openchamberIdOf(db, 编号) {
  const stored = storedOpenchamberIdOf(db, 编号);
  if (stored)
    return stored;
  const root = String(根Of库(db) ?? "");
  return `node-${shortRootHash(root)}-${String(编号)}`;
}
function parseFallbackNodeId(id) {
  const match = /^node-([0-9a-f]{8})-(N\d+)$/i.exec(String(id ?? "").trim());
  if (!match)
    return null;
  return { hash: match[1].toLowerCase(), 编号: match[2] };
}
function readJsonInfo(db, key) {
  const raw = 项目信息(db, key);
  if (raw === null || raw === undefined || raw === "")
    return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
function publicDirectoryOf(db, 编号) {
  const raw = 项目信息(db, `openchamber目录:${编号}`);
  if (raw === null || raw === undefined)
    return 根Of库(db);
  return raw === "" ? null : raw;
}
function agentOf(节) {
  const type = 节?.类型;
  if (!type)
    return DEFAULT_AGENT;
  const text = String(type);
  if (!是外部agent类型(text))
    return DEFAULT_AGENT;
  return text;
}
function flagOf(节) {
  if (节?.标记色 === "red")
    return 2;
  return 节?.标记 ? 1 : 0;
}
function positionOfNode(db, 编号) {
  try {
    const p = 独立摆放(db, 编号);
    if (p && Number.isFinite(p.x) && Number.isFinite(p.y))
      return { x: p.x, y: p.y };
  } catch {}
  return null;
}
function isOpenCodeSessionId(sessionId) {
  return /^ses[_-]/i.test(String(sessionId ?? ""));
}
function isForeignSessionId(sessionId) {
  const sid = sessionId ? String(sessionId) : "";
  return !!sid && !isOpenCodeSessionId(sid);
}
function sessionHasRun(db, 编号, sessionId) {
  const sid = sessionId ? String(sessionId) : "";
  if (!sid)
    return false;
  const opened = openedSessionsOf(db, 编号);
  if (opened.includes(sid))
    return true;
  if (isForeignSessionId(sid))
    return true;
  return opened.length === 0 && 项目信息(db, `openchamber已跑过:${编号}`) === "1";
}
function hasRunOf(db, 编号, 节) {
  const node = 节 ?? 节点Of(db, 编号);
  return sessionHasRun(db, 编号, node?.会话);
}
function promptOf(db, 编号) {
  const stored = 项目信息(db, `openchamber提示词:${编号}`);
  if (stored !== null && stored !== undefined)
    return stored;
  const root = String(根Of库(db) ?? "");
  if (!root)
    return "";
  try {
    return 节点文件(root, 编号);
  } catch {
    return "";
  }
}
function locateById(id) {
  const text = String(id ?? "");
  if (!text)
    return null;
  for (const { root, db } of rootsWithDb()) {
    let row;
    try {
      row = db.prepare(`SELECT "键" FROM "项目信息" WHERE "键" LIKE 'openchamberId:%' AND "值" = ?`).get(text);
    } catch {
      continue;
    }
    if (!row)
      continue;
    const 编号 = String(row.键).slice("openchamberId:".length);
    const 节 = 节点Of(db, 编号);
    if (节)
      return { root, db, 编号, 节 };
  }
  const fallback = parseFallbackNodeId(text);
  if (fallback) {
    for (const { root, db } of rootsWithDb()) {
      if (shortRootHash(root) !== fallback.hash)
        continue;
      const 节 = 节点Of(db, fallback.编号);
      if (节)
        return { root, db, 编号: fallback.编号, 节 };
    }
  }
  return null;
}
function findNodeLoc(id) {
  const loc = locateById(id);
  if (!loc)
    throw new HttpError(404, "node-not-found", `节点不存在: ${id}`);
  return loc;
}
function locateBySession(sessionId) {
  const sid = String(sessionId ?? "");
  if (!sid)
    return null;
  for (const { root, db } of rootsWithDb()) {
    let 节 = null;
    try {
      节 = 会话的节点(db, sid, { 含旧版: true });
    } catch {
      节 = null;
    }
    if (节)
      return { root, db, 编号: 节.编号, 节 };
  }
  return null;
}
function resolveNodeRefInDb(db, raw) {
  const text = String(raw ?? "").trim();
  if (!text)
    return null;
  try {
    const byId = db.prepare(`SELECT "键" FROM "项目信息" WHERE "键" LIKE 'openchamberId:%' AND "值" = ?`).get(text);
    if (byId) {
      const 编号 = String(byId.键).slice("openchamberId:".length);
      const 节 = 节点Of(db, 编号);
      if (节)
        return 节;
    }
  } catch {}
  const fallback = parseFallbackNodeId(text);
  if (fallback) {
    try {
      const root = String(根Of库(db) ?? "");
      if (root && shortRootHash(root) === fallback.hash) {
        const 节 = 节点Of(db, fallback.编号);
        if (节)
          return 节;
      }
    } catch {}
  }
  const match = /^[Nn]?(\d+)$/.exec(text);
  if (!match)
    return null;
  const n = Number(match[1]);
  if (!Number.isInteger(n) || n < 0)
    return null;
  return 节点Of(db, `N${n}`);
}
function activeLocations() {
  const out = [];
  for (const { root, db } of rootsWithDb()) {
    let list = [];
    try {
      list = 节点们(db);
    } catch {
      list = [];
    }
    for (const 节 of list)
      out.push({ root, db, 编号: 节.编号, 节 });
  }
  return out;
}
function pendingReceiptsForNode(db, 编号) {
  return 待你的(db).filter((件) => 件.节点 === 编号);
}
function receiptKindOf(list) {
  if (!list.length)
    return null;
  const last = list[list.length - 1];
  return last?.类 === "答" ? "answer" : "confirm";
}
function versionsPayload(db, 编号, 节) {
  const node = 节 ?? 节点Of(db, 编号);
  let list = [];
  try {
    list = 版本们(db, 编号).map((v) => ({
      number: Number(v.第几版) || 0,
      sessionId: v.会话 ?? null,
      createdAt: Date.parse(v.时间) || 0,
      current: !!v.当前
    }));
  } catch {
    list = [];
  }
  const cur = list.find((v) => v.current);
  const hasSession = !!node?.会话;
  const currentVersion = cur ? cur.number : hasSession ? list.length || 1 : list.length + 1;
  return { versions: list, versionCount: list.length, currentVersion };
}
function publicNode(loc, status) {
  const { db, 编号 } = loc;
  const 节 = loc.节;
  const pend = pendingFor(节?.会话);
  const receipts = pendingReceiptsForNode(db, 编号);
  const number = numOf(编号);
  const versions = versionsPayload(db, 编号, 节);
  const parentExists = 节?.上一层 ? !!节点Of(db, 节.上一层) : false;
  const parentId = parentExists ? openchamberIdOf(db, 节.上一层) : null;
  return {
    id: openchamberIdOf(db, 编号),
    number,
    numberLabel: `N${number}`,
    title: 节?.名字 ?? "",
    prompt: promptOf(db, 编号),
    parentId,
    sessionId: 节?.会话 ?? null,
    createdAt: Date.parse(节?.时间 ?? "") || 0,
    directory: publicDirectoryOf(db, 编号),
    status,
    pendingCount: pend.length,
    waitingReason: waitingReasonFor(pend),
    model: publicModelOf(db, 编号),
    agent: agentOf(节),
    error: errorFor(节?.会话),
    position: positionOfNode(db, 编号),
    description: 节?.描述 ?? "",
    hasRun: hasRunOf(db, 编号, 节),
    lastNote: 节?.缩略 ?? "",
    receiptCount: receipts.length,
    receiptKind: receiptKindOf(receipts),
    flag: flagOf(节),
    versions: versions.versions,
    versionCount: versions.versionCount,
    currentVersion: versions.currentVersion
  };
}
function nodeResponse(loc) {
  const 节 = 节点Of(loc.db, loc.编号) ?? loc.节;
  const freshLoc = { ...loc, 节 };
  return publicNode(freshLoc, liveStatus(节?.会话 ?? null, pendingFor(节?.会话)));
}
function allTrashEntries() {
  const out = [];
  for (const { root, db } of rootsWithDb()) {
    let list = [];
    try {
      list = 回收节点们(db);
    } catch {
      list = [];
    }
    for (const entry of list) {
      const 编号 = String(entry?.编号 ?? "");
      if (!编号)
        continue;
      let row = null;
      try {
        row = db.prepare(`SELECT * FROM "节点回收" WHERE "编号" = ?`).get(编号);
      } catch {
        row = null;
      }
      out.push({ root, db, 编号, entry, row });
    }
  }
  return out;
}
function publicTrashEntry(item) {
  const { db, 编号, entry, row } = item;
  const number = numOf(编号);
  let content = null;
  if (row?.内容) {
    try {
      content = JSON.parse(String(row.内容));
    } catch {
      content = null;
    }
  }
  const node = content?.节点 ?? null;
  const id = openchamberIdOf(db, 编号) || `node-${编号}`;
  const deletedAt = Date.parse(String(row?.时间 ?? entry?.时间 ?? "")) || 0;
  const createdAt = node ? Date.parse(String(node.时间 ?? "")) || 0 : deletedAt;
  const title = String(node?.名字 ?? entry?.名字 ?? 编号);
  const prompt = promptOf(db, 编号);
  const parentId = node?.上一层 ? openchamberIdOf(db, String(node.上一层)) || null : null;
  const sessionId = node?.会话 ?? null;
  const model = publicModelOf(db, 编号);
  return {
    id,
    number,
    numberLabel: `N${number}`,
    title,
    prompt,
    parentId,
    sessionId,
    model,
    createdAt,
    deletedAt
  };
}
function findTrashRaw(id) {
  const text = String(id ?? "");
  if (!text)
    return null;
  for (const { root, db } of rootsWithDb()) {
    let row;
    try {
      row = db.prepare(`SELECT "键" FROM "项目信息" WHERE "键" LIKE 'openchamberId:%' AND "值" = ?`).get(text);
    } catch {
      continue;
    }
    if (!row)
      continue;
    const 编号 = String(row.键).slice("openchamberId:".length);
    let recycled = null;
    try {
      recycled = db.prepare(`SELECT * FROM "节点回收" WHERE "编号" = ?`).get(编号);
    } catch {
      recycled = null;
    }
    if (recycled)
      return { root, db, 编号, row: recycled };
    try {
      const listed = 回收节点们(db).some((e) => String(e.编号) === 编号);
      if (listed)
        return { root, db, 编号, row: null };
    } catch {}
  }
  const fallback = parseFallbackNodeId(text);
  if (fallback) {
    for (const { root, db } of rootsWithDb()) {
      if (shortRootHash(root) !== fallback.hash)
        continue;
      const 编号 = fallback.编号;
      let recycled = null;
      try {
        recycled = db.prepare(`SELECT * FROM "节点回收" WHERE "编号" = ?`).get(编号);
      } catch {
        recycled = null;
      }
      if (recycled)
        return { root, db, 编号, row: recycled };
      try {
        const listed = 回收节点们(db).some((e) => String(e.编号) === 编号);
        if (listed)
          return { root, db, 编号, row: null };
      } catch {}
    }
  }
  return null;
}
function proposalStatusOf(db, 方) {
  if (方?.状态 === "待定")
    return "pending";
  if (方?.状态 === "确认")
    return "confirmed";
  const old = 项目信息(db, `openchamber方案旧状态:${方?.号}`);
  if (old === "rejected" || old === "replaced")
    return old;
  let replaced = false;
  try {
    const evs = 事件们(db, { 种类: "撤分工" });
    for (let i = evs.length - 1;i >= 0; i -= 1) {
      const ev = evs[i];
      if (ev && ev.带 && ev.带.号 === 方.号) {
        replaced = !!ev.带.因为;
        break;
      }
    }
  } catch {}
  return replaced ? "replaced" : "rejected";
}
function kernelItemToApi(db, 项, 结果, extras) {
  const key = String(项?.键 ?? "");
  if (项?.删) {
    const 编号 = String(项.删);
    const target = 节点Of(db, 编号);
    return {
      key,
      kind: "delete",
      nodeNumber: numOf(编号),
      numberLabel: 编号,
      ...openchamberIdOf(db, 编号) ? { nodeId: openchamberIdOf(db, 编号) } : {},
      delete: true,
      name: typeof 项.名字 === "string" ? 项.名字 : "",
      ...target ? { targetTitle: target.名字 } : {}
    };
  }
  if (项?.改) {
    const 编号 = String(项.改);
    const target = 节点Of(db, 编号);
    const after = extras?.[key]?.after;
    return {
      key,
      kind: "edit",
      nodeNumber: numOf(编号),
      numberLabel: 编号,
      ...openchamberIdOf(db, 编号) ? { nodeId: openchamberIdOf(db, 编号) } : {},
      name: typeof 项.名字 === "string" ? 项.名字 : "",
      type: typeof 项.类型 === "string" ? 项.类型 : "",
      description: typeof 项.描述 === "string" ? 项.描述 : "",
      ...typeof after === "string" && after ? { after } : {},
      ...target ? { targetTitle: target.名字 } : {}
    };
  }
  const 编号 = typeof 项?.编号 === "string" ? 项.编号 : "";
  const createdNumber = 编号 && 结果[key] ? String(结果[key]) : "";
  const nodeId = createdNumber ? openchamberIdOf(db, createdNumber) : "";
  return {
    key,
    kind: "new",
    ...编号 ? { nodeNumber: numOf(编号), numberLabel: 编号 } : {},
    ...nodeId ? { nodeId } : {},
    name: typeof 项?.名字 === "string" ? 项.名字 : "",
    type: typeof 项?.类型 === "string" ? 项.类型 : "",
    description: typeof 项?.描述 === "string" ? 项.描述 : "",
    ...typeof 项?.接在 === "string" && 项.接在 ? { after: 项.接在 } : {}
  };
}
function proposalResultOf(db, 方, items) {
  if (方?.状态 !== "确认")
    return;
  const stored = readJsonInfo(db, `openchamber方案结果:${方.号}`);
  if (stored && typeof stored === "object")
    return stored;
  const created = [];
  const 结果 = 方?.结果 && typeof 方.结果 === "object" ? 方.结果 : {};
  for (const 项 of 方?.节点们 ?? []) {
    if (!项?.编号)
      continue;
    const 编号 = 结果[项.键] || 项.编号;
    created.push({ key: 项.键, nodeId: openchamberIdOf(db, 编号), number: numOf(编号), title: 节点Of(db, 编号)?.名字 ?? 项.名字 });
  }
  return { created, updated: [], deleted: [] };
}
function publicProposal(root, db, 方) {
  const 号 = String(方?.号 ?? "");
  const number = numOf(号.replace(/^F/, "N")) || Number(号.replace(/^F/, "")) || 0;
  const extras = readJsonInfo(db, `openchamber方案附加:${号}`) || {};
  const 结果 = 方?.结果 && typeof 方.结果 === "object" ? 方.结果 : {};
  const items = (方?.节点们 ?? []).map((项) => kernelItemToApi(db, 项, 结果, extras));
  const 提的节 = 方?.提的 ? 节点Of(db, String(方.提的)) : null;
  const status = proposalStatusOf(db, 方);
  const result = proposalResultOf(db, 方, items);
  const decidedRaw = 项目信息(db, `openchamber方案决定时:${号}`);
  const decidedAt = decidedRaw !== null && Number.isFinite(Number(decidedRaw)) ? Number(decidedRaw) : undefined;
  return {
    id: `proposal-${号}`,
    number: Number(号.replace(/^F/, "")) || 0,
    label: 号,
    status,
    proposerNodeId: 方?.提的 ? openchamberIdOf(db, String(方.提的)) || "" : "",
    proposerSessionId: 提的节?.会话 ?? null,
    ...提的节 ? { proposerNumber: numOf(提的节.编号), proposerTitle: 提的节.名字 } : {},
    directory: root ?? 根Of库(db),
    createdAt: Date.parse(String(方?.时间 ?? "")) || 0,
    ...decidedAt !== undefined ? { decidedAt } : {},
    items,
    ...result ? { result } : {}
  };
}
function normalizeProposalRef(id) {
  const text = String(id ?? "").trim().replace(/^proposal-/i, "");
  if (/^\d+$/.test(text))
    return `F${text}`;
  if (/^[Ff]\d+$/.test(text))
    return `F${text.slice(1)}`;
  return text;
}
function findProposal(id) {
  const 号 = normalizeProposalRef(id);
  if (!号)
    return null;
  for (const { root, db } of rootsWithDb()) {
    let 方 = null;
    try {
      方 = 方案Of(db, 号);
    } catch {
      方 = null;
    }
    if (方)
      return { root, db, 方 };
  }
  return null;
}
function bumpGlobalSeq(db, key, table, prefix) {
  let max = Number(项目信息(db, key) || 0) || 0;
  for (const { db: other } of rootsWithDb()) {
    const kv = Number(项目信息(other, key) || 0) || 0;
    if (kv > max)
      max = kv;
    try {
      for (const row of other.prepare(`SELECT "号" FROM "${table}"`).all()) {
        const n = Number(String(row.号).slice(prefix.length));
        if (Number.isInteger(n) && n > max)
          max = n;
      }
    } catch {}
  }
  if (String(项目信息(db, key) ?? "") !== String(max))
    记项目信息(db, key, max);
}
function publicNote(db, 条) {
  const 号 = String(条?.号 ?? "");
  const number = Number(号.slice(1)) || 0;
  const from编号 = String(条?.从 ?? "");
  const to编号 = String(条?.到 ?? "");
  const fromNode = 节点Of(db, from编号);
  const toNode = 节点Of(db, to编号);
  const repliedAt = 条?.回时 ? Date.parse(String(条.回时)) : NaN;
  const 定时 = 条?.定时 ? Date.parse(String(条.定时)) : NaN;
  let status = "delivered";
  if (条?.状态 === "不送")
    status = "void";
  else if (条?.回时)
    status = "replied";
  const replyText = 条?.回时 ? 项目信息(db, `openchamber纸条回话:${号}`) : null;
  const rootKey = String(根Of库(db) ?? "");
  const rootShort = rootKey ? crypto.createHash("sha1").update(rootKey).digest("hex").slice(0, 8) : "global";
  return {
    id: `note-${rootShort}-${号}`,
    number,
    label: 号,
    fromNodeId: openchamberIdOf(db, from编号),
    fromNumber: numOf(from编号),
    toNodeId: openchamberIdOf(db, to编号),
    toNumber: numOf(to编号),
    ...fromNode ? { fromTitle: fromNode.名字 } : {},
    ...toNode ? { toTitle: toNode.名字 } : {},
    text: 条?.内容 ?? "",
    reply: !!条?.要回,
    status,
    createdAt: Date.parse(String(条?.时间 ?? "")) || 0,
    ...条?.状态 === "送了" && Number.isFinite(定时) ? { deliveredAt: 定时 } : {},
    ...replyText !== null && replyText !== undefined ? { replyText } : {},
    ...Number.isFinite(repliedAt) ? { repliedAt } : {}
  };
}
function publicReceipt(db, 件) {
  const 编号 = String(件?.节点 ?? "");
  const node = 节点Of(db, 编号);
  if (!node)
    return null;
  const id = openchamberIdOf(db, 编号);
  const number = numOf(编号);
  return {
    id: String(件?.号 ?? ""),
    nodeId: id,
    nodeTitle: node.名字,
    nodeNumber: number,
    number,
    numberLabel: `N${number}`,
    kind: 件?.类 === "答" ? "answer" : "confirm",
    text: 件?.内容 ?? "",
    createdAt: Date.parse(String(件?.时间 ?? "")) || 0
  };
}
const ocAgents = new Map;
const aliveOcSessions = new Set;
const idleHandled = new Set;
const lastTurnText = new Map;
function ocAgentOf(sessionId) {
  if (!sessionId)
    return;
  let agent = ocAgents.get(sessionId);
  if (!agent) {
    agent = {
      id: sessionId,
      session: { id: sessionId },
      get status() {
        return sseBusy.get(sessionId) === true ? "running" : "idle";
      },
      steer(text) {
        postPromptRaw(sessionId, String(text), "steer").catch((error) => {
          console.warn(`[blueprint] steer ${sessionId} 没送出去: ${messageOf(error)}`);
        });
      }
    };
    ocAgents.set(sessionId, agent);
  }
  return agent;
}
async function postPromptRaw(sessionId, text, delivery) {
  clearSessionError(sessionId);
  try {
    const payload = { text };
    if (delivery)
      payload.delivery = delivery;
    await ocRequest("POST", sessionPath(sessionId, "/prompt"), payload);
  } catch (error) {
    setSessionError(sessionId, messageOf(error));
    throw error;
  }
  idleHandled.delete(sessionId);
}
function extractCreatedSessionId(created) {
  const data = created;
  const sessionId = data?.data?.id ?? data?.id;
  return typeof sessionId === "string" && sessionId ? sessionId : null;
}
function setProjectMetaParentSession(root, sessionId) {
  const resolved = path.resolve(root);
  const current = projectMetaMap.get(resolved) ?? {};
  if (current.parentSessionId === sessionId)
    return;
  projectMetaMap.set(resolved, { ...current, parentSessionId: sessionId });
  try {
    writeBlueprintFile(loadSettings());
  } catch (error) {
    console.warn(`[blueprint] projectMeta 父会话没写进 blueprint.json: ${messageOf(error)}`);
  }
}
async function probeOcSession(sessionId) {
  try {
    await ocRequest("GET", `/api/session/${encodeURIComponent(sessionId)}`);
    aliveOcSessions.add(sessionId);
    return "alive";
  } catch (error) {
    if (error instanceof OcError) {
      const match = /返回 (\d{3}):/.exec(error.message);
      if (match && Number(match[1]) === 404) {
        aliveOcSessions.delete(sessionId);
        return "missing";
      }
    }
    return "unknown";
  }
}
async function sessionProbeCached(sessionId) {
  if (!sessionId)
    return "missing";
  if (aliveOcSessions.has(sessionId))
    return "alive";
  return probeOcSession(sessionId);
}
function isNotFoundOcError(error) {
  return error instanceof OcError && /返回 404:/.test(error.message);
}
async function parentSessionAlive(sessionId) {
  return await probeOcSession(sessionId) !== "missing";
}
async function ensureProjectParentSession(root) {
  const resolved = path.resolve(root || DEFAULT_DIRECTORY);
  registerRoot(resolved);
  const db = openOrCreateRootDb(resolved);
  let stored = "";
  try {
    stored = String(项目信息(db, PROJECT_PARENT_SESSION_KEY) ?? "").trim();
  } catch {
    stored = "";
  }
  if (!stored) {
    const meta = projectMetaMap.get(resolved);
    if (meta && typeof meta.parentSessionId === "string" && meta.parentSessionId.trim())
      stored = meta.parentSessionId.trim();
  }
  if (stored && await parentSessionAlive(stored)) {
    try {
      if (String(项目信息(db, PROJECT_PARENT_SESSION_KEY) ?? "").trim() !== stored)
        记项目信息(db, PROJECT_PARENT_SESSION_KEY, stored);
    } catch {}
    return stored;
  }
  const body = {
    title: `Blueprint · ${directoryBasename(resolved)}`,
    location: { directory: resolved },
    agent: "build"
  };
  const created = await ocRequest("POST", "/api/session", body);
  const sid = extractCreatedSessionId(created);
  if (!sid) {
    throw new OcError("opencode-bad-response", 502, `创建项目父会话的返回缺少 id: ${JSON.stringify(created).slice(0, 300)}`);
  }
  aliveOcSessions.add(sid);
  try {
    记项目信息(db, PROJECT_PARENT_SESSION_KEY, sid);
  } catch (error) {
    console.warn(`[blueprint] 父会话没记到 ${resolved}: ${messageOf(error)}`);
  }
  setProjectMetaParentSession(resolved, sid);
  return sid;
}
const ocSessionApi = {
  活着的(会话) {
    return 会话 ? ocAgentOf(String(会话)) : undefined;
  },
  在跑(会话) {
    return 会话 ? sseBusy.get(String(会话)) === true : false;
  },
  async 拿(会话, opts = {}) {
    const root = String(opts.根 || DEFAULT_DIRECTORY);
    const db = openRootDb(root);
    const 编号 = String(opts.编号 ?? "");
    if (会话) {
      const sid = String(会话);
      if (isOpenCodeSessionId(sid)) {
        return { agent: ocAgentOf(sid), 会话: sid, 新开: false };
      }
      if (db && 编号) {
        const 节 = 节点Of(db, 编号);
        if (节 && String(节.会话 ?? "") === sid) {
          try {
            记会话(db, 编号, null);
          } catch (error) {
            console.warn(`[blueprint] 清 ${编号} 的 DSH 会话指针失败: ${messageOf(error)}`);
          }
          clearNodeSessionMarkers(db, 编号);
          aliveOcSessions.delete(sid);
          if (!locateBySession(sid))
            dropSessionState(sid);
        }
      }
    }
    const 节 = db ? 节点Of(db, 编号) : null;
    if (!节)
      throw new Error(`没有节点 ${编号}`);
    const parentSessionId = await ensureProjectParentSession(root);
    const body = {
      title: 节.名字,
      agent: agentOf(节),
      parentID: parentSessionId
    };
    const ocModel = await resolveUsableSessionModel(root, opts.模型);
    if (ocModel)
      body.model = ocModel;
    const created = await ocRequest("POST", "/api/session", body);
    const sid = extractCreatedSessionId(created);
    if (!sid) {
      throw new OcError("opencode-bad-response", 502, `创建会话的返回缺少 id: ${JSON.stringify(created).slice(0, 300)}`);
    }
    aliveOcSessions.add(sid);
    idleHandled.delete(sid);
    return { agent: ocAgentOf(sid), 会话: sid, 新开: true };
  },
  async 唤醒(agent, 文) {
    const sid = agent?.session?.id;
    if (!sid)
      throw new Error("没有会话");
    await postPromptRaw(String(sid), String(文), undefined);
  },
  插(agent, 文) {
    if (agent?.steer)
      agent.steer(String(文));
  },
  停() {}
};
const 会话器OfCached = (root) => 会话器Of({ 会话: ocSessionApi }, root);
async function sendPromptToNode(root, db, 编号, coreText, opts = {}) {
  let attempt = 0;
  for (;; ) {
    const 节 = 节点Of(db, 编号);
    if (!节)
      throw new HttpError(404, "node-not-found", `节点不存在: ${openchamberIdOf(db, 编号) || 编号}`);
    const sessionId = 节.会话;
    if (!sessionId)
      throw new HttpError(400, "no-session", "节点没有关联的 OpenCode 会话");
    const opened = openedSessionsOf(db, 编号).includes(sessionId);
    const parts = [];
    let rel = null;
    let openingText = "";
    try {
      if (!opened) {
        openingText = buildOpeningBlock(root, db, 节);
        parts.push(openingText);
        rel = 准备节点关系(root, 编号, { 开场: openingText, 会话: sessionId });
      } else {
        rel = 准备节点关系(root, 编号, { 会话: sessionId });
        if (rel && rel.更新) {
          const body = String(rel.更新).replace(/^【当前关系】\n?/, "");
          const table = 分工表文字(root);
          parts.push(`【当前关系】
【结构变了】
${body}${table ? `

【分工表】
${table}` : ""}`);
        }
      }
    } catch (error) {
      console.warn(`[blueprint] ${编号} 的注入块没拼出来: ${messageOf(error)}`);
    }
    const hasStartHeading = /^【(开工|继续)】/.test(coreText.trimStart());
    if (!opened && !hasStartHeading)
      parts.push(`【开工】
${开工话()}`);
    if (coreText)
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
      if (attempt === 0 && isNotFoundOcError(error)) {
        const current = 节点Of(db, 编号);
        if (current && String(current.会话 ?? "") === sessionId) {
          try {
            await replaceDeadNodeSession(root, db, 编号, sessionId);
            attempt += 1;
            continue;
          } catch (rebuildError) {
            console.warn(`[blueprint] ${编号} 的失效会话没能重建: ${messageOf(rebuildError)}`);
          }
        }
      }
      setSessionError(sessionId, messageOf(error));
      throw error;
    }
    idleHandled.delete(sessionId);
    if (!opened && openingText) {
      try {
        recordOpenedSession(db, 编号, sessionId);
      } catch {}
    }
    try {
      rel?.已送?.(sessionId);
    } catch {}
    return;
  }
}
function openedSessionsOf(db, 编号) {
  const raw = readJsonInfo(db, `openchamber开场:${编号}`);
  return Array.isArray(raw) ? raw.filter((x) => typeof x === "string") : [];
}
function recordOpenedSession(db, 编号, sessionId) {
  const list = openedSessionsOf(db, 编号);
  if (list.includes(sessionId))
    return;
  list.push(sessionId);
  记项目信息(db, `openchamber开场:${编号}`, JSON.stringify(list));
}
function buildOpeningBlock(root, db, 节) {
  let body = "";
  try {
    body = 开场段(root, 节.编号);
  } catch (error) {
    console.warn(`[blueprint] ${节.编号} 的开场没拼出来: ${messageOf(error)}`);
  }
  const decisionLog = readDecisionLog(root);
  const decisionBlock = decisionLog ? `

【决策记录】
${decisionLogForPrompt(decisionLog)}` : "";
  let table = "";
  try {
    table = 分工表文字(root);
  } catch {
    table = "";
  }
  const tableBlock = table ? `

【分工表】
${table}` : "";
  return `【开场】
${body.replace(/\n{3,}/g, `

`).trim()}${decisionBlock}${tableBlock}`;
}
async function replaceDeadNodeSession(root, db, 编号, deadSid) {
  try {
    记会话(db, 编号, null);
  } catch (error) {
    console.warn(`[blueprint] 清 ${编号} 的失效会话指针失败: ${messageOf(error)}`);
  }
  clearNodeSessionMarkers(db, 编号);
  aliveOcSessions.delete(deadSid);
  if (!locateBySession(deadSid))
    dropSessionState(deadSid);
  await 会话器OfCached(root).拿(编号);
  const fresh = 节点Of(db, 编号);
  if (!fresh?.会话)
    throw new HttpError(400, "no-session", "节点没有关联的 OpenCode 会话");
  return { 节: fresh, 会话: String(fresh.会话) };
}
async function ensureUsableNodeSession(root, db, 编号) {
  const 节 = 节点Of(db, 编号);
  if (!节)
    throw new HttpError(404, "node-not-found", `节点不存在: ${openchamberIdOf(db, 编号) || 编号}`);
  if (节.会话) {
    const sid = String(节.会话);
    const probe = await sessionProbeCached(sid);
    if (probe !== "missing")
      return { 节, 会话: sid };
    const replaced = await replaceDeadNodeSession(root, db, 编号, sid);
    return { ...replaced, 新开: true };
  }
  let hasVersions = false;
  try {
    hasVersions = 版本们(db, 编号).length > 0;
  } catch {
    hasVersions = false;
  }
  const nativeForeign = !storedOpenchamberIdOf(db, 编号);
  if (!hasVersions && !nativeForeign)
    throw new HttpError(400, "no-session", "节点没有关联的 OpenCode 会话");
  await 会话器OfCached(root).拿(编号);
  const fresh = 节点Of(db, 编号);
  if (!fresh?.会话)
    throw new HttpError(400, "no-session", "节点没有关联的 OpenCode 会话");
  return { 节: fresh, 会话: String(fresh.会话), 新开: true };
}
const ensureNodeSession = ensureUsableNodeSession;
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
async function pushToNode(root, db, 编号, text, opts = {}) {
  const { 会话 } = await ensureNodeSession(root, db, 编号);
  const running = await isSessionRunning(会话);
  if (running) {
    await sendPromptToNode(root, db, 编号, text, { delivery: "steer" });
    return;
  }
  if (opts.recordStartOnIdle !== false) {
    try {
      记事件(db, { 谁: 你, 种类: "开始", 节点: 编号 });
    } catch {}
  }
  await sendPromptToNode(root, db, 编号, text);
}
const flowKernelApi = {
  async 叫醒(root, 节点, message) {
    const db = openRootDb(root);
    if (!db)
      throw new Error(`信息库不存在: ${root}`);
    await pushToNode(root, db, 节点, message);
  },
  async 放核验收件(root, 节点, content) {
    const db = openRootDb(root);
    if (!db)
      throw new Error(`信息库不存在: ${root}`);
    if (!节点Of(db, 节点))
      throw new Error(`节点不存在: ${节点}`);
    const old = 待你的(db).filter((件) => String(件.节点) === String(节点));
    if (old.length) {
      try {
        关闭收件提醒(db, new Set(old.map((件) => 件.号)));
      } catch (error) {
        console.warn(`[blueprint] 流程旧收件没关掉: ${messageOf(error)}`);
      }
    }
    return String(放收件(db, 节点, "定", clip(content, 4000)));
  },
  async 清会话(root, 节点) {
    const db = openRootDb(root);
    if (!db)
      return;
    const 节 = 节点Of(db, 节点);
    if (!节)
      return;
    if (节.会话) {
      try {
        记会话(db, 节点, null);
      } catch (error) {
        console.warn(`[blueprint] 流程清会话失败 ${节点}: ${messageOf(error)}`);
      }
    }
    try {
      const old = 待你的(db).filter((件) => String(件.节点) === String(节点));
      if (old.length)
        关闭收件提醒(db, new Set(old.map((件) => 件.号)));
    } catch {}
  },
  async 节点存在(root, 节点) {
    const db = openRootDb(root);
    return !!(db && 节点Of(db, 节点));
  }
};
const flowController = createFlowController(flowKernelApi);
function flowControlEnabledAt(root) {
  try {
    return isFlowEnabled(loadFlowConfig(root));
  } catch {
    return false;
  }
}
async function tryFlowSay(loc, text) {
  const { root, 编号 } = loc;
  if (!flowControlEnabledAt(root))
    return null;
  const intake = await flowController.applyIntake(root, 编号, text);
  if (intake && intake.handled) {
    return {
      handled: true,
      kind: "intake",
      command: intake.kind,
      message: intake.message,
      ...intake.taskId ? { taskId: intake.taskId } : {},
      ...intake.runId ? { runId: intake.runId } : {}
    };
  }
  const gate = await flowController.handleGateReply(root, 编号, text, "chat");
  if (gate && gate.handled) {
    return { handled: true, kind: "gate", decision: gate.decision, actionType: gate.actionType, message: gate.message };
  }
  return null;
}
async function tryFlowGateReceiptReply(loc, text) {
  const { root, 编号 } = loc;
  if (!flowControlEnabledAt(root))
    return null;
  const gate = await flowController.handleGateReply(root, 编号, text, "inbox");
  if (gate && gate.handled) {
    return { handled: true, kind: "gate", decision: gate.decision, actionType: gate.actionType, message: gate.message };
  }
  return null;
}
function recordStart(db, 编号) {
  try {
    if (!hasRunOf(db, 编号))
      记项目信息(db, `openchamber已跑过:${编号}`, "1");
    记事件(db, { 谁: 你, 种类: "开始", 节点: 编号 });
  } catch (error) {
    console.warn(`[blueprint] 没记下 ${编号} 的开始: ${messageOf(error)}`);
  }
}
function markTurnActivity(sessionId) {
  if (sessionId) {
    idleHandled.delete(sessionId);
    lastTurnText.delete(sessionId);
  }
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
  const initial = locateBySession(sessionId);
  if (!initial)
    return;
  const text = (await fetchLastAssistantText(sessionId)).trim();
  if (!text) {
    try {
      await flowController.onNodeTurnEnd(initial.root, initial.编号);
    } catch (error) {
      console.warn(`[blueprint] 流程控制面 turn-end(空轮) 失败 (${initial.编号}): ${messageOf(error)}`);
    }
    return;
  }
  if (lastTurnText.get(sessionId) === text)
    return;
  const loc = locateBySession(sessionId) ?? initial;
  const { root, db, 编号 } = loc;
  const 节 = 节点Of(db, 编号);
  if (!节 || 节.会话 !== sessionId)
    return;
  const paragraphs = paragraphsOf(text);
  const firstParagraph = paragraphs[0] ?? "";
  const lastParagraph = paragraphs.pop() ?? "";
  const kind = lastParagraph ? /[?？]/.test(lastParagraph) ? "答" : "定" : "答";
  const receiptText = clip(lastParagraph || text, 500);
  try {
    bumpGlobalSeq(db, "收件到", "收件", "Q");
    const old = 待你的(db).filter((件) => 件.节点 === 编号);
    if (old.length)
      关闭收件提醒(db, new Set(old.map((件) => 件.号)));
    放收件(db, 编号, kind, receiptText);
  } catch (error) {
    console.warn(`[blueprint] ${编号} 的待回复没挂上: ${messageOf(error)}`);
  }
  try {
    回纸条们(db, 编号, tailChars(text, NOTE_MAX * 2));
  } catch (error) {
    console.warn(`[blueprint] ${编号} 的纸条回话没记上: ${messageOf(error)}`);
  }
  try {
    记一轮(root, 编号, { 它说: text, 节点名: 节.名字 || "" });
  } catch (error) {
    console.warn(`[blueprint] ${编号} 这一轮没记进流水: ${messageOf(error)}`);
  }
  lastTurnText.set(sessionId, text);
  try {
    await flowController.onNodeTurnEnd(root, 编号);
  } catch (error) {
    console.warn(`[blueprint] 流程控制面 turn-end 失败 (${编号}): ${messageOf(error)}`);
  }
}
let kernelListenersReady = false;
function registerKernelListeners() {
  if (kernelListenersReady)
    return;
  kernelListenersReady = true;
  听("回纸条", (事件, 库) => {
    try {
      const root = 事件?.根 || 库 && 根Of库(库);
      const 带 = 事件?.带 || {};
      const 到 = 事件?.节点 ? String(事件.节点) : "";
      const 号 = 带.号 ? String(带.号) : "";
      if (!root || !库 || !到 || !号)
        return;
      try {
        记项目信息(库, `openchamber纸条回话:${号}`, String(带.话 ?? ""));
      } catch {}
      const 收节 = 带.从 ? 节点Of(库, String(带.从)) : null;
      const 谁 = 收节 ? `${收节.编号}「${收节.名字}」` : String(带.从 ?? "");
      const 文 = `【纸条回话】
${填(节选("开场.md", "纸条回话"), { 谁, 号, 话: String(带.话 ?? "").trim() || "（它没说话）" })}`;
      pushToNode(root, 库, 到, 文).catch((error) => {
        console.warn(`[blueprint] 纸条 ${号} 的回话没送到 ${到}: ${messageOf(error)}`);
      });
    } catch (error) {
      console.warn(`[blueprint] 回纸条 处理失败: ${messageOf(error)}`);
    }
  });
}
function initWorld() {
  ensureRootsLoaded();
  syncWorld();
  registerKernelListeners();
  try {
    const probe = 节选("开场.md", "开场");
    if (!probe)
      console.warn("[blueprint] 提示词自检: 提示词/开场.md 的【开场】段是空的");
  } catch (error) {
    console.warn(`[blueprint] 提示词自检失败（提示词/开场.md）: ${messageOf(error)}`);
  }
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
    let text = typeof record.text === "string" ? record.text : "";
    if (!text)
      text = collectText(record.content);
    return { id, role: "user", text, tools: [], ...time !== undefined ? { time } : {} };
  }
  if (type === "assistant") {
    const content = record.content;
    const text = collectText(content);
    const tools = collectTools(content);
    const message = { id, role: "assistant", text, tools, ...time !== undefined ? { time } : {} };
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
const LIVE_TEXT_LIMIT = 50 * 1024;
const LIVE_REASONING_LIMIT = 50 * 1024;
const LIVE_TOOL_LIMIT = 30;
const PENDING_LIMIT_PER_SESSION = 50;
const TOOL_NAME_MEMORY = 200;
const SSE_MIN_BACKOFF_MS = 1000;
const SSE_MAX_BACKOFF_MS = 30000;
const SSE_MAX_BUFFER_CHARS = 8 * 1024 * 1024;
const EVENT_TYPES = [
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
const pendingBySession = new Map;
const liveBySession = new Map;
const sseBusy = new Map;
const errorBySession = new Map;
const ERROR_TEXT_LIMIT = 300;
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
  aliveOcSessions.delete(sessionId);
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
const DECISION_LOG_PROMPT_MAX = 4000;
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
function newNodeId() {
  return `node-${crypto.randomBytes(6).toString("hex")}`;
}
function directoryBasename(dir) {
  const norm = dir.replace(/[\\/]+$/, "");
  if (!norm)
    return dir;
  const idx = Math.max(norm.lastIndexOf("\\"), norm.lastIndexOf("/"));
  const name = idx >= 0 ? norm.slice(idx + 1) : norm;
  return name || norm;
}
function statusForKernel(节, active) {
  const sid = 节?.会话;
  if (!sid)
    return "idle";
  if (pendingFor(sid).length > 0)
    return "waiting";
  if (active.has(sid))
    return "running";
  if (sseBusy.get(sid) === true)
    return "running";
  if (errorFor(sid))
    return "error";
  return "idle";
}
function inboxCountOfAll() {
  let count = 0;
  for (const loc of activeLocations())
    count += pendingFor(loc.节?.会话).length;
  return count;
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
  for (const agent of agents)
    记已知外部类型(agent.id);
  sendJson(res, 200, { agents });
}
function handleGetSettings(res) {
  sendJson(res, 200, { settings: loadSettings() });
}
async function handlePatchSettings(req, res) {
  const body = await readJsonBody(req);
  const current = loadSettings();
  const next = {
    defaultAgent: current.defaultAgent,
    defaultModel: current.defaultModel,
    templates: current.templates.map((item) => ({ ...item }))
  };
  const dirRaw = (textField(body, "directory") ?? "").trim();
  const directory = dirRaw || DEFAULT_DIRECTORY;
  if ("defaultAgent" in body) {
    next.defaultAgent = await validateAgent(body.defaultAgent, directory);
    记已知外部类型(next.defaultAgent);
  }
  if ("defaultModel" in body) {
    next.defaultModel = body.defaultModel === null ? null : await validateModel(body.defaultModel, directory);
  }
  if ("templates" in body) {
    const raw = body.templates;
    if (!Array.isArray(raw))
      throw new HttpError(400, "invalid-templates", "templates 必须是数组");
    if (raw.length > MAX_TEMPLATES)
      throw new HttpError(400, "invalid-templates", `templates 最多 ${MAX_TEMPLATES} 条，收到 ${raw.length} 条`);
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
      if (name.length > TEMPLATE_NAME_MAX)
        throw new HttpError(400, "invalid-templates", `模板名称不能超过 ${TEMPLATE_NAME_MAX} 字符`);
      if (!prompt)
        throw new HttpError(400, "invalid-templates", `模板「${name}」的内容不能为空`);
      templates.push({ name, prompt });
    }
    next.templates = templates;
  }
  saveSettings(next);
  sendJson(res, 200, { settings: next });
}
function projectCounts() {
  const counts = new Map;
  for (const loc of activeLocations()) {
    const dir = path.resolve(publicDirectoryOf(loc.db, loc.编号) ?? DEFAULT_DIRECTORY);
    counts.set(dir, (counts.get(dir) ?? 0) + 1);
  }
  return counts;
}
function projectMetaOf(directory) {
  return projectMetaMap.get(path.resolve(directory)) ?? {};
}
function projectOut(directory, nodeCount) {
  const dir = path.resolve(directory);
  const name = directoryBasename(dir);
  const meta = projectMetaOf(dir);
  const out = {
    directory: dir,
    name,
    displayName: meta.displayName || name,
    description: meta.description || "",
    starred: meta.starred === true,
    nodeCount
  };
  if (typeof meta.lastOpenedAt === "number" && Number.isFinite(meta.lastOpenedAt))
    out.lastOpenedAt = meta.lastOpenedAt;
  return out;
}
function projectDirectoryKnown(directory) {
  const resolved = path.resolve(directory);
  if (knownRoots.has(resolved))
    return true;
  return projectCounts().has(resolved);
}
function handleProjects(res, url) {
  const counts = projectCounts();
  const current = (url.searchParams.get("current") ?? "").trim();
  if (current) {
    const resolved = path.resolve(current);
    counts.set(resolved, counts.get(resolved) ?? 0);
  }
  for (const root of knownRoots) {
    if (!counts.has(root) && projectMetaMap.get(root)?.starred === true)
      counts.set(root, 0);
  }
  const projects = [...counts.entries()].map(([directory, nodeCount]) => projectOut(directory, nodeCount)).sort((a, b) => Number(b.starred) - Number(a.starred) || (b.lastOpenedAt ?? 0) - (a.lastOpenedAt ?? 0) || b.nodeCount - a.nodeCount || (a.directory < b.directory ? -1 : a.directory > b.directory ? 1 : 0));
  sendJson(res, 200, { projects });
}
async function handlePatchProject(req, res) {
  const body = await readJsonBody(req);
  const dirRaw = (textField(body, "directory") ?? "").trim();
  if (!dirRaw)
    throw new HttpError(400, "invalid-directory", "缺少 directory");
  const resolved = path.resolve(dirRaw);
  if (!projectDirectoryKnown(resolved)) {
    throw new HttpError(400, "invalid-directory", `未知的项目目录: ${dirRaw}`);
  }
  const has = (key) => Object.prototype.hasOwnProperty.call(body, key);
  if (!has("displayName") && !has("description") && !has("starred") && !has("touch")) {
    throw new HttpError(400, "invalid-project-patch", "至少提供 displayName / description / starred / touch 之一");
  }
  const next = { ...projectMetaOf(resolved) };
  if (has("displayName")) {
    const raw = body.displayName;
    if (raw === null || raw === "")
      delete next.displayName;
    else if (typeof raw !== "string")
      throw new HttpError(400, "invalid-display-name", "displayName 必须是字符串或 null");
    else {
      const text = raw.trim();
      if (text.length > PROJECT_NAME_MAX)
        throw new HttpError(400, "invalid-display-name", `displayName 不能超过 ${PROJECT_NAME_MAX} 字符`);
      if (text)
        next.displayName = text;
      else
        delete next.displayName;
    }
  }
  if (has("description")) {
    const raw = body.description;
    if (raw === null || raw === "")
      delete next.description;
    else if (typeof raw !== "string")
      throw new HttpError(400, "invalid-description", "description 必须是字符串或 null");
    else {
      const text = raw.trim();
      if (text.length > PROJECT_DESC_MAX)
        throw new HttpError(400, "invalid-description", `description 不能超过 ${PROJECT_DESC_MAX} 字符`);
      if (text)
        next.description = text;
      else
        delete next.description;
    }
  }
  if (has("starred")) {
    if (typeof body.starred !== "boolean")
      throw new HttpError(400, "invalid-starred", "starred 必须是布尔值");
    if (body.starred)
      next.starred = true;
    else
      delete next.starred;
  }
  if (has("touch") && body.touch !== undefined && body.touch !== false) {
    next.lastOpenedAt = Date.now();
  }
  const sanitized = sanitizeProjectMetaEntry(next);
  if (sanitized)
    projectMetaMap.set(resolved, sanitized);
  else
    projectMetaMap.delete(resolved);
  if (!knownRoots.has(resolved))
    knownRoots.add(resolved);
  writeBlueprintFile(loadSettings());
  sendJson(res, 200, { ok: true, project: projectOut(resolved, projectCounts().get(resolved) ?? 0) });
}
async function handleOpenProject(req, res) {
  const body = await readJsonBody(req);
  const raw = textField(body, "directory");
  const input = (raw ?? "").trim();
  if (!input)
    throw new HttpError(400, "invalid-directory", "缺少 directory");
  if (/[\x00-\x1f]/.test(input))
    throw new HttpError(400, "invalid-directory", "directory 含有非法控制字符");
  if (!path.isAbsolute(input))
    throw new HttpError(400, "invalid-directory", `directory 必须是绝对路径: ${input}`);
  const resolved = path.resolve(input);
  let stat;
  try {
    stat = fs.statSync(resolved);
  } catch {
    throw new HttpError(404, "invalid-directory", `项目目录不存在: ${resolved}`);
  }
  if (!stat.isDirectory()) {
    throw new HttpError(400, "invalid-directory", `不是文件夹目录: ${resolved}`);
  }
  const dbPath = path.join(resolved, "系统文档", "信息.db");
  let dbStat = null;
  try {
    dbStat = fs.statSync(dbPath);
  } catch {
    dbStat = null;
  }
  if (!dbStat || !dbStat.isFile()) {
    const looksLikeDocsDir = path.basename(resolved).toLowerCase() === "系统文档" || fs.existsSync(path.join(resolved, "信息.db"));
    const hint = looksLikeDocsDir ? "（请提供项目的根目录，而不是 系统文档 目录或其下的文件）" : "";
    throw new HttpError(404, "not-blueprint-project", `这个目录下没有 系统文档\\信息.db，不是 Blueprint 项目${hint}: ${resolved}`);
  }
  const alreadyKnown = projectDirectoryKnown(resolved);
  const root = registerRoot(resolved);
  const current = projectMetaOf(root);
  const nextMeta = sanitizeProjectMetaEntry({ ...current, lastOpenedAt: Date.now() });
  if (nextMeta)
    projectMetaMap.set(root, nextMeta);
  else
    projectMetaMap.delete(root);
  writeBlueprintFile(loadSettings());
  const project = projectOut(root, projectCounts().get(root) ?? 0);
  sendJson(res, 200, { ok: true, project, added: !alreadyKnown });
}
const FLOW_FILE_REL = [".blueprint", "流程图.json"];
const FLOW_LEGACY_FILE_REL = [".blueprint-flow", "config.json"];
const FLOW_LIMITS = { stages: 40, extraGatesPerStage: 20, reviews: 20, routes: 40, text: 200 };
const FLOW_LEGACY_STAGES = [
  { id: "requirement", label: "需求" },
  { id: "design", label: "设计" },
  { id: "develop", label: "开发" },
  { id: "test", label: "测试" },
  { id: "summary", label: "总结" }
];
const FLOW_LEGACY_ROUTES = [
  { id: "feature", label: "需求 / 新功能", phases: ["requirement", "design", "develop", "test", "summary"] },
  { id: "bug", label: "缺陷", phases: ["design", "develop", "test", "summary"] },
  { id: "config", label: "配置 / 开关", phases: ["requirement", "design", "develop", "test", "summary"] },
  {
    id: "data",
    label: "数据 / 脚本",
    phases: ["requirement", "design", "develop", "test", "summary"],
    gates: ["data-review"]
  },
  { id: "quick", label: "极小改动", phases: ["develop", "summary"] },
  { id: "design-only", label: "只做设计", phases: ["requirement", "design", "summary"] }
];
function flowStr(value) {
  return typeof value === "string" ? value.trim() : "";
}
function flowOrdered(start, triage, stages, reviews, routes) {
  return {
    version: 1,
    ...start ? { start } : {},
    ...triage ? { triage } : {},
    stages,
    reviews,
    routes
  };
}
function resolveFlowDirectory(url) {
  const input = (url.searchParams.get("directory") ?? "").trim();
  if (!input)
    throw new HttpError(400, "invalid-directory", "缺少 directory");
  if (/[\x00-\x1f]/.test(input))
    throw new HttpError(400, "invalid-directory", "directory 含有非法控制字符");
  if (!path.isAbsolute(input))
    throw new HttpError(400, "invalid-directory", `directory 必须是绝对路径: ${input}`);
  const resolved = path.resolve(input);
  let stat;
  try {
    stat = fs.statSync(resolved);
  } catch {
    throw new HttpError(404, "invalid-directory", `项目目录不存在: ${resolved}`);
  }
  if (!stat.isDirectory()) {
    throw new HttpError(400, "invalid-directory", `不是文件夹目录: ${resolved}`);
  }
  return resolved;
}
function normalizeFlowInput(input) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    return null;
  const raw = input;
  if (!Array.isArray(raw.stages) || raw.stages.length === 0)
    return null;
  const stages = [];
  const stageIds = new Set;
  const allExtraGateIds = new Set;
  for (const item of raw.stages) {
    if (!item || typeof item !== "object" || Array.isArray(item))
      return null;
    const entry = item;
    const id = flowStr(entry.id);
    const node = flowStr(entry.node);
    if (!id || !node || stageIds.has(id))
      return null;
    stageIds.add(id);
    const stage = { id, label: flowStr(entry.label) || id, node };
    const gate = flowStr(entry.gate);
    if (gate)
      stage.gate = gate;
    if (Array.isArray(entry.extraGates)) {
      const extras = [];
      const localIds = new Set;
      for (const gateItem of entry.extraGates) {
        if (!gateItem || typeof gateItem !== "object" || Array.isArray(gateItem))
          continue;
        const g = gateItem;
        const gid = flowStr(g.id);
        const gnode = flowStr(g.node);
        if (!gid || !gnode || localIds.has(gid) || allExtraGateIds.has(gid))
          continue;
        localIds.add(gid);
        allExtraGateIds.add(gid);
        extras.push({ id: gid, label: flowStr(g.label) || gid, node: gnode });
      }
      if (extras.length > 0)
        stage.extraGates = extras;
    }
    stages.push(stage);
  }
  const reviews = [];
  if (Array.isArray(raw.reviews)) {
    for (const item of raw.reviews) {
      if (!item || typeof item !== "object" || Array.isArray(item))
        continue;
      const entry = item;
      const node = flowStr(entry.node);
      if (!node)
        continue;
      const review = { node };
      const label = flowStr(entry.label);
      const hint = flowStr(entry.hint);
      if (label)
        review.label = label;
      if (hint)
        review.hint = hint;
      reviews.push(review);
    }
  }
  const routes = [];
  if (Array.isArray(raw.routes)) {
    const routeIds = new Set;
    let routeCounter = 0;
    for (const item of raw.routes) {
      if (!item || typeof item !== "object" || Array.isArray(item))
        continue;
      const entry = item;
      let id = flowStr(entry.id);
      if (!id) {
        do {
          routeCounter += 1;
          id = `route-${routeCounter}`;
        } while (routeIds.has(id));
      }
      if (routeIds.has(id))
        continue;
      routeIds.add(id);
      const routeStages = [];
      for (const s of Array.isArray(entry.stages) ? entry.stages : []) {
        const sid = flowStr(s);
        if (sid && stageIds.has(sid) && !routeStages.includes(sid))
          routeStages.push(sid);
      }
      const route = { id, label: flowStr(entry.label) || id, stages: routeStages };
      if (Array.isArray(entry.gates)) {
        const gates = [];
        for (const g of entry.gates) {
          const gid = flowStr(g);
          if (gid && allExtraGateIds.has(gid) && !gates.includes(gid))
            gates.push(gid);
        }
        if (gates.length > 0)
          route.gates = gates;
      }
      routes.push(route);
    }
  }
  return flowOrdered(flowStr(raw.start), flowStr(raw.triage), stages, reviews, routes);
}
function flowFromBlueprintFlow(config) {
  if (!config || typeof config !== "object" || Array.isArray(config))
    return null;
  const rawRoles = config.nodeRoles;
  if (!rawRoles || typeof rawRoles !== "object" || Array.isArray(rawRoles))
    return null;
  const role = (key) => flowStr(rawRoles[key]);
  const stages = [];
  for (const def of FLOW_LEGACY_STAGES) {
    const node = role(`phase:${def.id}`);
    if (!node)
      continue;
    const stage = { id: def.id, label: def.label, node };
    const gate = role(`gate:${def.id}`);
    if (gate)
      stage.gate = gate;
    if (def.id === "design") {
      const dataReview = role("gate:data-review");
      if (dataReview)
        stage.extraGates = [{ id: "data-review", label: "数据变更核验", node: dataReview }];
    }
    stages.push(stage);
  }
  if (stages.length === 0)
    return null;
  const stageIds = new Set(stages.map((stage) => stage.id));
  const extraGateIds = new Set;
  for (const stage of stages)
    for (const gate of stage.extraGates ?? [])
      extraGateIds.add(gate.id);
  const reviews = [];
  const critic = role("review:critic");
  if (critic)
    reviews.push({ node: critic, label: "独立评审 · Critic", hint: "L1/L2 启用" });
  const judge = role("review:judge");
  if (judge)
    reviews.push({ node: judge, label: "L2 独立裁决", hint: "L2 启用" });
  const routes = [];
  for (const def of FLOW_LEGACY_ROUTES) {
    const routeStages = def.phases.filter((id) => stageIds.has(id));
    if (routeStages.length === 0)
      continue;
    const route = { id: def.id, label: def.label, stages: routeStages };
    const gates = (def.gates ?? []).filter((id) => extraGateIds.has(id));
    if (gates.length > 0)
      route.gates = gates;
    routes.push(route);
  }
  return flowOrdered(role("intake"), role("triage"), stages, reviews, routes);
}
function readFlowForDirectory(resolved) {
  let parsedFile = null;
  try {
    parsedFile = JSON.parse(fs.readFileSync(path.join(resolved, ...FLOW_FILE_REL), "utf8"));
  } catch {
    parsedFile = null;
  }
  const fromFile = parsedFile !== null ? normalizeFlowInput(parsedFile) : null;
  if (fromFile)
    return { source: "file", flow: fromFile };
  let parsedLegacy = null;
  try {
    parsedLegacy = JSON.parse(fs.readFileSync(path.join(resolved, ...FLOW_LEGACY_FILE_REL), "utf8"));
  } catch {
    parsedLegacy = null;
  }
  const fromLegacy = parsedLegacy !== null ? flowFromBlueprintFlow(parsedLegacy) : null;
  if (fromLegacy)
    return { source: "blueprint-flow", flow: fromLegacy };
  return null;
}
function handleFlowGet(res, url) {
  const resolved = resolveFlowDirectory(url);
  const found = readFlowForDirectory(resolved);
  if (!found) {
    sendJson(res, 200, { available: false, directory: resolved });
    return;
  }
  sendJson(res, 200, { available: true, directory: resolved, source: found.source, flow: found.flow });
}
function flowWriteText(value, label, opts = {}) {
  if (value === undefined || value === null) {
    if (opts.required)
      throw new HttpError(400, "invalid-flow", `${label} 必填`);
    return "";
  }
  if (typeof value !== "string")
    throw new HttpError(400, "invalid-flow", `${label} 必须是字符串`);
  const text = value.trim();
  if (opts.required && !text)
    throw new HttpError(400, "invalid-flow", `${label} 不能为空`);
  if (text.length > FLOW_LIMITS.text) {
    throw new HttpError(400, "invalid-flow", `${label} 不能超过 ${FLOW_LIMITS.text} 个字符`);
  }
  return text;
}
function normalizeFlowForWrite(body) {
  const start = flowWriteText(body.start, "开始节点");
  const triage = flowWriteText(body.triage, "分诊节点");
  if (!Array.isArray(body.stages) || body.stages.length === 0) {
    throw new HttpError(400, "invalid-flow", "stages 必须是非空数组（至少 1 个阶段）");
  }
  if (body.stages.length > FLOW_LIMITS.stages) {
    throw new HttpError(400, "invalid-flow", `stages 不能超过 ${FLOW_LIMITS.stages} 个阶段`);
  }
  const stages = [];
  const stageIds = new Set;
  const allExtraGateIds = new Set;
  body.stages.forEach((item, index) => {
    const nth = `第 ${index + 1} 个阶段`;
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new HttpError(400, "invalid-flow", `${nth} 必须是对象`);
    }
    const entry = item;
    const id = flowWriteText(entry.id, `${nth} 的 id`, { required: true });
    if (stageIds.has(id))
      throw new HttpError(400, "invalid-flow", `阶段 id 重复：${id}`);
    stageIds.add(id);
    const node = flowWriteText(entry.node, `${nth}（${id}）的节点`, { required: true });
    const stage = { id, label: flowWriteText(entry.label, `${nth}（${id}）的名称`) || id, node };
    const gate = flowWriteText(entry.gate, `${nth}（${id}）的核验台`);
    if (gate)
      stage.gate = gate;
    if (entry.extraGates !== undefined && entry.extraGates !== null) {
      if (!Array.isArray(entry.extraGates)) {
        throw new HttpError(400, "invalid-flow", `${nth}（${id}）的 extraGates 必须是数组`);
      }
      if (entry.extraGates.length > FLOW_LIMITS.extraGatesPerStage) {
        throw new HttpError(400, "invalid-flow", `额外门禁不能超过 ${FLOW_LIMITS.extraGatesPerStage} 个`);
      }
      const extras = [];
      const localIds = new Set;
      entry.extraGates.forEach((gateItem, gateIndex) => {
        const gnth = `${nth}（${id}）第 ${gateIndex + 1} 个额外门禁`;
        if (!gateItem || typeof gateItem !== "object" || Array.isArray(gateItem)) {
          throw new HttpError(400, "invalid-flow", `${gnth} 必须是对象`);
        }
        const g = gateItem;
        const gid = flowWriteText(g.id, `${gnth} 的 id`, { required: true });
        if (localIds.has(gid) || allExtraGateIds.has(gid)) {
          throw new HttpError(400, "invalid-flow", `额外门禁 id 重复：${gid}`);
        }
        localIds.add(gid);
        allExtraGateIds.add(gid);
        extras.push({
          id: gid,
          label: flowWriteText(g.label, `${gnth}（${gid}）的名称`) || gid,
          node: flowWriteText(g.node, `${gnth}（${gid}）的节点`, { required: true })
        });
      });
      if (extras.length > 0)
        stage.extraGates = extras;
    }
    stages.push(stage);
  });
  const reviews = [];
  if (body.reviews !== undefined && body.reviews !== null) {
    if (!Array.isArray(body.reviews))
      throw new HttpError(400, "invalid-flow", "reviews 必须是数组");
    if (body.reviews.length > FLOW_LIMITS.reviews) {
      throw new HttpError(400, "invalid-flow", `reviews 不能超过 ${FLOW_LIMITS.reviews} 个`);
    }
    body.reviews.forEach((item, index) => {
      const nth = `第 ${index + 1} 个横切评审`;
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        throw new HttpError(400, "invalid-flow", `${nth} 必须是对象`);
      }
      const entry = item;
      const review = { node: flowWriteText(entry.node, `${nth} 的节点`, { required: true }) };
      const label = flowWriteText(entry.label, `${nth} 的名称`);
      const hint = flowWriteText(entry.hint, `${nth} 的提示`);
      if (label)
        review.label = label;
      if (hint)
        review.hint = hint;
      reviews.push(review);
    });
  }
  const routes = [];
  if (body.routes !== undefined && body.routes !== null) {
    if (!Array.isArray(body.routes))
      throw new HttpError(400, "invalid-flow", "routes 必须是数组");
    if (body.routes.length > FLOW_LIMITS.routes) {
      throw new HttpError(400, "invalid-flow", `routes 不能超过 ${FLOW_LIMITS.routes} 条`);
    }
    const routeIds = new Set;
    body.routes.forEach((item, index) => {
      const nth = `第 ${index + 1} 条路线`;
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        throw new HttpError(400, "invalid-flow", `${nth} 必须是对象`);
      }
      const entry = item;
      const id = flowWriteText(entry.id, `${nth} 的 id`, { required: true });
      if (routeIds.has(id))
        throw new HttpError(400, "invalid-flow", `路线 id 重复：${id}`);
      routeIds.add(id);
      if (!Array.isArray(entry.stages)) {
        throw new HttpError(400, "invalid-flow", `${nth}（${id}）的 stages 必须是数组`);
      }
      const routeStages = [];
      for (const s of entry.stages) {
        if (typeof s !== "string") {
          throw new HttpError(400, "invalid-flow", `${nth}（${id}）的 stages 只能包含阶段 id 字符串`);
        }
        const sid = s.trim();
        if (!sid)
          throw new HttpError(400, "invalid-flow", `${nth}（${id}）的 stages 含有空 id`);
        if (!stageIds.has(sid)) {
          throw new HttpError(400, "invalid-flow", `${nth}（${id}）引用了不存在的阶段：${sid}`);
        }
        if (!routeStages.includes(sid))
          routeStages.push(sid);
      }
      const route = {
        id,
        label: flowWriteText(entry.label, `${nth}（${id}）的名称`) || id,
        stages: routeStages
      };
      if (entry.gates !== undefined && entry.gates !== null) {
        if (!Array.isArray(entry.gates)) {
          throw new HttpError(400, "invalid-flow", `${nth}（${id}）的 gates 必须是数组`);
        }
        const gates = [];
        for (const g of entry.gates) {
          if (typeof g !== "string") {
            throw new HttpError(400, "invalid-flow", `${nth}（${id}）的 gates 只能包含额外门禁 id 字符串`);
          }
          const gid = g.trim();
          if (!gid)
            throw new HttpError(400, "invalid-flow", `${nth}（${id}）的 gates 含有空 id`);
          if (!allExtraGateIds.has(gid)) {
            throw new HttpError(400, "invalid-flow", `${nth}（${id}）引用了不存在的额外门禁：${gid}`);
          }
          if (!gates.includes(gid))
            gates.push(gid);
        }
        if (gates.length > 0)
          route.gates = gates;
      }
      routes.push(route);
    });
  }
  return flowOrdered(start, triage, stages, reviews, routes);
}
async function handleFlowPut(req, res, url) {
  const resolved = resolveFlowDirectory(url);
  const body = await readJsonBody(req);
  const flow = normalizeFlowForWrite(body);
  const blueprintDir = path.join(resolved, ".blueprint");
  const target = path.join(resolved, ...FLOW_FILE_REL);
  try {
    fs.mkdirSync(blueprintDir, { recursive: true });
    fs.writeFileSync(target, `${JSON.stringify(flow, null, 2)}
`, "utf8");
  } catch (error) {
    throw new HttpError(500, "flow-write-failed", `写入 .blueprint/流程图.json 失败：${messageOf(error)}`);
  }
  sendJson(res, 200, { ok: true, directory: resolved, flow });
}
function handleFlowState(res, url) {
  const resolved = resolveFlowDirectory(url);
  let state;
  try {
    state = flowController.flowState(resolved);
  } catch (error) {
    throw new HttpError(500, "flow-state-failed", `读取流程控制面状态失败：${messageOf(error)}`);
  }
  sendJson(res, 200, { directory: resolved, ...state });
}
const DSH_PROJECT_SCAN_SKIP = new Set(["node_modules", ".git", ".blueprint", "系统文档", "回收站", "System Volume Information", "$RECYCLE.BIN"]);
const DSH_PROJECT_SCAN_MAX_DEPTH = 6;
const DSH_PROJECT_SCAN_MAX_DIRS = 3000;
function collectBlueprintProjectsUnder(dir, out, budget) {
  const walk = (current, depth) => {
    if (budget.seen >= DSH_PROJECT_SCAN_MAX_DIRS || depth > DSH_PROJECT_SCAN_MAX_DEPTH)
      return;
    budget.seen += 1;
    try {
      if (!fs.statSync(current).isDirectory())
        return;
    } catch {
      return;
    }
    try {
      const dbFile = path.join(current, "系统文档", "信息.db");
      if (fs.existsSync(dbFile) && fs.statSync(dbFile).isFile()) {
        out.add(path.resolve(current));
        return;
      }
    } catch {}
    let entries = [];
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (!entry.isDirectory())
        continue;
      if (entry.name.startsWith(".") || DSH_PROJECT_SCAN_SKIP.has(entry.name))
        continue;
      walk(path.join(current, entry.name), depth + 1);
    }
  };
  walk(path.resolve(dir), 0);
}
function handleDshProjects(res) {
  const storeFile = path.join(os.homedir(), ".dsh", "blueprint", "项目存储.json");
  const roots = [];
  let defaultRoot = null;
  try {
    const raw = JSON.parse(fs.readFileSync(storeFile, "utf8"));
    if (raw && typeof raw === "object") {
      if (Array.isArray(raw.roots)) {
        for (const item of raw.roots) {
          if (typeof item === "string" && item.trim())
            roots.push(path.resolve(item.trim()));
          else if (item && typeof item === "object") {
            if (typeof item.root === "string" && item.root.trim())
              roots.push(path.resolve(item.root.trim()));
            else if (typeof item.path === "string" && item.path.trim())
              roots.push(path.resolve(item.path.trim()));
            else if (typeof item.directory === "string" && item.directory.trim())
              roots.push(path.resolve(item.directory.trim()));
          }
        }
      }
      if (typeof raw.defaultRoot === "string" && raw.defaultRoot.trim())
        defaultRoot = path.resolve(raw.defaultRoot.trim());
    }
  } catch {}
  const uniqueRoots = [...new Set(roots)];
  const found = new Set;
  const budget = { seen: 0 };
  for (const root of uniqueRoots)
    collectBlueprintProjectsUnder(root, found, budget);
  if (defaultRoot)
    collectBlueprintProjectsUnder(defaultRoot, found, budget);
  const candidates = [...found].sort((a, b) => a < b ? -1 : a > b ? 1 : 0).map((directory) => ({
    directory,
    name: directoryBasename(directory),
    registered: knownRoots.has(directory)
  }));
  sendJson(res, 200, { ok: true, roots: uniqueRoots, defaultRoot, candidates });
}
function clearNodeSessionMarkers(db, 编号) {
  try {
    db.prepare('DELETE FROM "项目信息" WHERE "键" IN (?, ?)').run(`openchamber开场:${编号}`, `openchamber已跑过:${编号}`);
  } catch (error) {
    console.warn(`[blueprint] 清 ${编号} 的会话标记失败: ${messageOf(error)}`);
  }
}
function clearProjectParentSession(root, db) {
  const resolved = path.resolve(root);
  if (db) {
    try {
      db.prepare('DELETE FROM "项目信息" WHERE "键" = ?').run(PROJECT_PARENT_SESSION_KEY);
    } catch (error) {
      console.warn(`[blueprint] 清 ${resolved} 的父会话记录失败: ${messageOf(error)}`);
    }
  }
  const current = projectMetaMap.get(resolved);
  if (current && "parentSessionId" in current) {
    const next = { ...current };
    delete next.parentSessionId;
    const sanitized = sanitizeProjectMetaEntry(next);
    if (sanitized)
      projectMetaMap.set(resolved, sanitized);
    else
      projectMetaMap.delete(resolved);
    try {
      writeBlueprintFile(loadSettings());
    } catch (error) {
      console.warn(`[blueprint] 清 projectMeta 父会话镜像失败: ${messageOf(error)}`);
    }
  }
}
function projectParentSessionId(root, db) {
  let sid = "";
  if (db) {
    try {
      sid = String(项目信息(db, PROJECT_PARENT_SESSION_KEY) ?? "").trim();
    } catch {
      sid = "";
    }
  }
  if (!sid) {
    const meta = projectMetaMap.get(path.resolve(root));
    if (meta && typeof meta.parentSessionId === "string")
      sid = meta.parentSessionId.trim();
  }
  return sid;
}
function collectProjectSessions(root, db) {
  const ids = new Set;
  const add = (value) => {
    if (typeof value === "string" && value.trim())
      ids.add(value.trim());
  };
  const parentSessionId = projectParentSessionId(root, db);
  if (db) {
    try {
      const nodes = db.prepare('SELECT "编号", "会话" FROM "节点"').all();
      for (const row of nodes)
        add(row?.会话);
    } catch {}
    try {
      const versions = db.prepare('SELECT "节点", "会话" FROM "版本"').all();
      for (const row of versions)
        add(row?.会话);
    } catch {}
    const recycledNumbers = new Set;
    try {
      const rows = db.prepare('SELECT "编号", "内容" FROM "节点回收"').all();
      for (const row of rows) {
        if (row?.编号)
          recycledNumbers.add(String(row.编号));
        try {
          const content = JSON.parse(String(row?.内容 ?? ""));
          add(content?.节点?.会话);
          if (Array.isArray(content?.版本)) {
            for (const version of content.版本)
              add(version?.会话);
          }
        } catch {}
      }
    } catch {}
    for (const 编号 of recycledNumbers) {
      try {
        const rows = db.prepare('SELECT "会话" FROM "版本" WHERE "节点" = ?').all(编号);
        for (const row of rows)
          add(row?.会话);
      } catch {}
    }
  }
  if (parentSessionId)
    ids.delete(parentSessionId);
  return { parentSessionId, nodeSessionIds: [...ids] };
}
function softDeleteNode(root, db, 编号) {
  const 节 = 节点Of(db, 编号);
  if (!节)
    return null;
  const sid = 节.会话 ? String(节.会话) : null;
  const parent = 节.上一层 ?? null;
  let children = [];
  try {
    children = 归属子节点(db, 编号).filter((n) => !n.隐藏);
  } catch {
    children = [];
  }
  for (const child of children) {
    try {
      挪节点(db, child.编号, { 上一层: parent, 谁: 你 });
    } catch (error) {
      console.warn(`[blueprint] 子节点 ${child.编号} 没挪出来: ${messageOf(error)}`);
    }
  }
  try {
    删节点(db, 编号, { 谁: 你, 回收: true });
  } catch (error) {
    throw new HttpError(404, "node-not-found", messageOf(error));
  }
  if (sid && !locateBySession(sid))
    dropSessionState(sid);
  return sid;
}
async function handleDeleteProject(req, res, url) {
  const body = await readJsonBody(req);
  const dirRaw = ((textField(body, "directory") ?? "") || url.searchParams.get("directory") || "").trim();
  if (!dirRaw)
    throw new HttpError(400, "invalid-directory", "缺少 directory");
  const resolved = path.resolve(dirRaw);
  if (!projectDirectoryKnown(resolved)) {
    throw new HttpError(400, "invalid-directory", `未知的项目目录: ${dirRaw}`);
  }
  const targets = activeLocations().filter((loc) => path.resolve(publicDirectoryOf(loc.db, loc.编号) ?? DEFAULT_DIRECTORY) === resolved).map((loc) => ({ root: loc.root, db: loc.db, 编号: loc.编号 }));
  const projectDb = targets[0]?.db ?? rootsWithDb().find((item) => path.resolve(item.root) === resolved)?.db ?? null;
  const { parentSessionId, nodeSessionIds } = collectProjectSessions(resolved, projectDb);
  let removed = 0;
  for (const target of targets) {
    if (!节点Of(target.db, target.编号))
      continue;
    softDeleteNode(target.root, target.db, target.编号);
    removed += 1;
  }
  let sessionsDeleted = 0;
  const sessionErrors = [];
  const deleteSessionQuietly = async (sid) => {
    const result = await deleteOcSession(sid);
    if (result.ok) {
      sessionsDeleted += 1;
    } else {
      const error = result.error ?? "删除 OpenCode 会话失败";
      sessionErrors.push({ sessionId: sid, error });
      console.warn(`[blueprint] 删除项目会话 ${sid} 失败: ${error}`);
    }
    if (!locateBySession(sid))
      dropSessionState(sid);
  };
  for (const sid of nodeSessionIds)
    await deleteSessionQuietly(sid);
  if (parentSessionId)
    await deleteSessionQuietly(parentSessionId);
  clearProjectParentSession(resolved, projectDb);
  const payload = { ok: true, removed, sessionsDeleted };
  if (sessionErrors.length > 0)
    payload.sessionErrors = sessionErrors;
  sendJson(res, 200, payload);
}
async function handleState(res) {
  const locs = activeLocations();
  const trashCount = allTrashEntries().length;
  const inboxCount = inboxCountOfAll();
  try {
    const active = await fetchActiveSessions();
    const nodes = locs.map((loc) => publicNode(loc, statusForKernel(loc.节, active))).sort((a, b) => a.createdAt - b.createdAt || a.number - b.number);
    sendJson(res, 200, {
      nodes,
      liveCount: nodes.filter((node) => node.status === "running").length,
      trashCount,
      inboxCount,
      receiptCount: nodes.reduce((sum, node) => sum + node.receiptCount, 0)
    });
  } catch (error) {
    if (error instanceof OcError) {
      const nodes = locs.map((loc) => publicNode(loc, "unknown")).sort((a, b) => a.createdAt - b.createdAt || a.number - b.number);
      sendJson(res, error.httpStatus, {
        error: error.code,
        detail: error.message,
        nodes,
        liveCount: 0,
        trashCount,
        inboxCount,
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
  const root = path.resolve(directory);
  if (!title)
    throw new HttpError(400, "title-required", "节点名称不能为空");
  let parentLoc = null;
  if (parentId) {
    parentLoc = locateById(parentId);
    if (!parentLoc || parentLoc.root !== root)
      throw new HttpError(400, "parent-not-found", `父节点不存在: ${parentId}`);
  }
  const settings = loadSettings();
  let model;
  if (body.model === undefined) {
    const fallbackModel = settings.defaultModel;
    if (fallbackModel) {
      try {
        model = await validateModel(fallbackModel, directory);
      } catch {
        model = null;
      }
    } else
      model = null;
  } else if (body.model === null)
    model = null;
  else
    model = await validateModel(body.model, directory);
  let agent;
  const rawAgent = body.agent;
  const agentUnset = rawAgent === undefined || rawAgent === null || typeof rawAgent === "string" && !rawAgent.trim();
  if (agentUnset) {
    const fallbackAgent = settings.defaultAgent;
    if (fallbackAgent && fallbackAgent !== DEFAULT_AGENT) {
      try {
        agent = await validateAgent(fallbackAgent, directory);
      } catch {
        agent = DEFAULT_AGENT;
      }
    } else
      agent = DEFAULT_AGENT;
  } else {
    agent = await validateAgent(rawAgent, directory);
  }
  记已知外部类型(agent);
  const parentSessionId = await ensureProjectParentSession(root);
  const sessionBody = { title, agent, parentID: parentSessionId };
  if (model)
    sessionBody.model = model;
  const created = await ocRequest("POST", "/api/session", sessionBody);
  const sessionId = extractCreatedSessionId(created);
  if (!sessionId) {
    throw new OcError("opencode-bad-response", 502, `创建会话的返回缺少 id: ${JSON.stringify(created).slice(0, 300)}`);
  }
  aliveOcSessions.add(sessionId);
  registerRoot(root);
  const db = openOrCreateRootDb(root);
  try {
    const seqRaw = 项目信息(db, "编号到");
    const nodeCount = Number(db.prepare('SELECT COUNT(*) AS n FROM "节点"').get().n || 0);
    if ((seqRaw === null || seqRaw === "") && nodeCount === 0)
      占编号(db);
  } catch {}
  let 编号;
  try {
    编号 = 开节点(db, {
      类型: agent,
      名字: title,
      描述: descriptionRaw || "",
      上一层: parentLoc ? parentLoc.编号 : null,
      谁: 你
    });
  } catch (error) {
    throw new HttpError(400, "invalid-nodes", messageOf(error));
  }
  const nodeId = newNodeId();
  记项目信息(db, `openchamberId:${编号}`, nodeId);
  记项目信息(db, `openchamber提示词:${编号}`, prompt);
  记项目信息(db, `openchamber目录:${编号}`, directory);
  if (prompt.trim()) {
    try {
      if (!节点文件(root, 编号).trim())
        写节点文件(root, 编号, prompt);
    } catch {}
  }
  if (model) {
    try {
      设节点模型(db, 编号, apiModelToKernel(model));
    } catch {}
  }
  try {
    记会话(db, 编号, sessionId);
  } catch (error) {
    console.warn(`[blueprint] ${编号} 的会话没记上: ${messageOf(error)}`);
  }
  const loc = { root, db, 编号, 节: 节点Of(db, 编号) };
  sendJson(res, 201, { node: publicNode(loc, "idle") });
}
async function handlePatchNode(req, res, id) {
  const body = await readJsonBody(req);
  const loc = findNodeLoc(id);
  const { root, db, 编号 } = loc;
  let nextFlag;
  if ("flag" in body) {
    const raw = body.flag;
    if (raw !== 0 && raw !== 1 && raw !== 2) {
      throw new HttpError(400, "invalid-flag", "flag 只能是数字 0（无）、1（黄）或 2（红）");
    }
    nextFlag = raw;
  }
  let positionPatch;
  if ("position" in body) {
    if (body.position === null)
      positionPatch = { kind: "clear" };
    else {
      const position = sanitizePosition(body.position);
      if (!position)
        throw new HttpError(400, "invalid-position", "position 必须是 {x:number, y:number} 对象或 null");
      positionPatch = { kind: "set", value: position };
    }
  }
  const titleRaw = textField(body, "title");
  let nextTitle;
  if (titleRaw !== undefined) {
    const trimmed = titleRaw.trim();
    if (!trimmed)
      throw new HttpError(400, "title-required", "节点名称不能为空");
    nextTitle = trimmed;
  }
  const promptPatch = textField(body, "prompt");
  const descriptionPatch = textField(body, "description");
  let parentPatch;
  if ("parentId" in body) {
    const raw = body.parentId;
    if (raw === null) {
      parentPatch = { target: null };
    } else if (typeof raw === "string" && raw.trim()) {
      const parentLoc = locateById(raw.trim());
      if (!parentLoc)
        throw new HttpError(400, "parent-not-found", `父节点不存在: ${raw}`);
      if (parentLoc.root !== root) {
        throw new HttpError(400, "invalid-parent", "父节点必须和当前节点在同一个项目目录");
      }
      if (parentLoc.编号 === 编号 || 连下面(db, 编号).includes(parentLoc.编号)) {
        throw new HttpError(400, "invalid-parent", "不能接在自己或自己的后代节点后面");
      }
      parentPatch = { target: parentLoc.编号 };
    } else {
      throw new HttpError(400, "invalid-parent", "parentId 必须是节点 id 字符串或 null");
    }
  }
  if (positionPatch) {
    try {
      设独立摆放(db, 编号, positionPatch.kind === "clear" ? null : positionPatch.value);
    } catch (error) {
      throw new HttpError(400, "invalid-position", messageOf(error));
    }
  }
  if (parentPatch && parentPatch.target !== (loc.节?.上一层 ?? null)) {
    try {
      挪节点(db, 编号, { 上一层: parentPatch.target, 谁: 你 });
    } catch (error) {
      throw new HttpError(400, "invalid-parent", messageOf(error));
    }
  }
  if (nextTitle !== undefined) {
    try {
      改节点(db, 编号, { 名字: nextTitle, 谁: 你 });
    } catch (error) {
      throw new HttpError(400, "invalid-nodes", messageOf(error));
    }
  }
  if (descriptionPatch !== undefined) {
    try {
      改节点(db, 编号, { 描述: descriptionPatch.trim(), 谁: 你 });
    } catch (error) {
      throw new HttpError(400, "invalid-nodes", messageOf(error));
    }
  }
  if (promptPatch !== undefined) {
    const oldPrompt = promptOf(db, 编号);
    let fileBefore = "";
    try {
      fileBefore = 节点文件(root, 编号);
    } catch {
      fileBefore = "";
    }
    记项目信息(db, `openchamber提示词:${编号}`, promptPatch);
    try {
      if (!fileBefore.trim() || fileBefore.trim() === oldPrompt.trim())
        写节点文件(root, 编号, promptPatch);
    } catch {}
  }
  if (nextFlag !== undefined) {
    db.prepare('UPDATE "节点" SET "标记" = ? WHERE "编号" = ?').run(nextFlag, 编号);
  }
  const freshLoc = { root, db, 编号, 节: 节点Of(db, 编号) };
  sendJson(res, 200, { node: nodeResponse(freshLoc) });
}
async function handleNodeModel(req, res, id) {
  const body = await readJsonBody(req);
  if (!("model" in body))
    throw new HttpError(400, "invalid-model", "缺少 model 字段（恢复默认请传 null）");
  const loc = findNodeLoc(id);
  const { root, db, 编号 } = loc;
  const dir = publicDirectoryOf(db, 编号) || DEFAULT_DIRECTORY;
  let next;
  if (body.model === null)
    next = null;
  else {
    next = await validateModel(body.model, dir);
    const 节 = 节点Of(db, 编号);
    if (节?.会话) {
      const sid = String(节.会话);
      const probe = isForeignSessionId(sid) ? "missing" : await probeOcSession(sid);
      if (probe === "alive")
        await ocRequest("POST", sessionPath(sid, "/model"), { model: next });
    }
  }
  设节点模型(db, 编号, apiModelToKernel(next));
  sendJson(res, 200, { node: nodeResponse({ root, db, 编号, 节: 节点Of(db, 编号) }) });
}
async function handleNodeAgent(req, res, id) {
  const body = await readJsonBody(req);
  const loc = findNodeLoc(id);
  const { root, db, 编号 } = loc;
  const dir = publicDirectoryOf(db, 编号) || DEFAULT_DIRECTORY;
  const agent = await validateAgent(body.agent, dir);
  记已知外部类型(agent);
  const 节 = 节点Of(db, 编号);
  if (节?.会话) {
    const sid = String(节.会话);
    const probe = isForeignSessionId(sid) ? "missing" : await probeOcSession(sid);
    if (probe === "alive")
      await ocRequest("POST", sessionPath(sid, "/agent"), { agent });
  }
  try {
    改节点(db, 编号, { 类型: agent, 谁: 你 });
  } catch (error) {
    throw new HttpError(400, "invalid-agent", messageOf(error));
  }
  sendJson(res, 200, { node: nodeResponse({ root, db, 编号, 节: 节点Of(db, 编号) }) });
}
async function handleDeleteNode(req, res, id, url) {
  const body = await readJsonBody(req);
  const deleteSession = deleteSessionFlag(url, body);
  const loc = findNodeLoc(id);
  const { root, db, 编号 } = loc;
  if (!节点Of(db, 编号))
    throw new HttpError(404, "node-not-found", `节点不存在: ${id}`);
  const sid = softDeleteNode(root, db, 编号);
  const payload = { ok: true, trashed: true };
  if (deleteSession && sid)
    await applySessionDelete(payload, sid);
  sendJson(res, 200, payload);
}
function handleNodeVersions(res, id) {
  const loc = findNodeLoc(id);
  const payload = versionsPayload(loc.db, loc.编号, loc.节);
  sendJson(res, 200, { ok: true, versions: payload.versions, currentVersion: payload.currentVersion });
}
function handleNodeVersionsCreate(res, id) {
  const loc = findNodeLoc(id);
  try {
    记会话(loc.db, loc.编号, null);
  } catch (error) {
    throw new HttpError(400, "invalid-version", messageOf(error));
  }
  const 节 = 节点Of(loc.db, loc.编号);
  const payload = versionsPayload(loc.db, loc.编号, 节);
  sendJson(res, 200, { ok: true, versions: payload.versions, currentVersion: payload.currentVersion });
}
async function handleNodeVersionsSwitch(req, res, id) {
  const body = await readJsonBody(req);
  const loc = findNodeLoc(id);
  const number = Number(body.number);
  if (!Number.isInteger(number) || number <= 0)
    throw new HttpError(400, "invalid-version", "number 必须是正的版本号");
  try {
    切版本(loc.db, loc.编号, number, { 谁: 你 });
  } catch (error) {
    throw new HttpError(400, "invalid-version", messageOf(error));
  }
  const 节 = 节点Of(loc.db, loc.编号);
  if (节?.会话)
    aliveOcSessions.delete(String(节.会话));
  const payload = versionsPayload(loc.db, loc.编号, 节);
  sendJson(res, 200, { ok: true, versions: payload.versions, currentVersion: payload.currentVersion });
}
function handleTrashList(res) {
  const items = allTrashEntries().map((entry) => publicTrashEntry(entry)).sort((a, b) => Number(b.deletedAt ?? 0) - Number(a.deletedAt ?? 0));
  sendJson(res, 200, { items });
}
async function handleTrashRestore(res, id) {
  const found = findTrashRaw(id);
  if (!found)
    throw new HttpError(404, "trash-not-found", `回收站里没有节点: ${id}`);
  const { root, db, 编号 } = found;
  let restoredNumbers = [编号];
  try {
    const returned = 恢复节点(db, 编号);
    if (Array.isArray(returned) && returned.length > 0)
      restoredNumbers = returned.map((item) => String(item));
  } catch (error) {
    const msg = messageOf(error);
    if (msg.includes("回收站里没有节点"))
      throw new HttpError(404, "trash-not-found", `回收站里没有节点: ${id}`);
    throw new HttpError(400, "restore-failed", msg);
  }
  for (const no of restoredNumbers) {
    const row = 节点Of(db, no);
    const sid = row?.会话 ? String(row.会话) : null;
    if (!sid)
      continue;
    const probe = await probeOcSession(sid);
    if (probe !== "missing")
      continue;
    try {
      记会话(db, no, null);
    } catch (error) {
      console.warn(`[blueprint] 恢复 ${no} 时清失效会话指针失败: ${messageOf(error)}`);
    }
    clearNodeSessionMarkers(db, no);
    if (!locateBySession(sid))
      dropSessionState(sid);
  }
  const 节 = 节点Of(db, 编号);
  if (!节)
    throw new HttpError(404, "trash-not-found", `回收站里没有节点: ${id}`);
  sendJson(res, 200, { node: nodeResponse({ root, db, 编号, 节 }) });
}
async function handleTrashPurge(req, res, id, url) {
  const body = await readJsonBody(req);
  const deleteSession = deleteSessionFlag(url, body);
  const found = findTrashRaw(id);
  if (!found)
    throw new HttpError(404, "trash-not-found", `回收站里没有节点: ${id}`);
  let content = null;
  try {
    content = found.row?.内容 ? JSON.parse(String(found.row.内容)) : null;
  } catch {
    content = null;
  }
  const sid = content?.节点?.会话 ? String(content.节点.会话) : null;
  try {
    永久删除节点(found.db, found.编号);
  } catch (error) {
    const msg = messageOf(error);
    if (msg.includes("回收站里没有节点"))
      throw new HttpError(404, "trash-not-found", `回收站里没有节点: ${id}`);
    throw new HttpError(400, "purge-failed", msg);
  }
  if (sid && !locateBySession(sid))
    dropSessionState(sid);
  const payload = { ok: true };
  if (deleteSession && sid)
    await applySessionDelete(payload, sid);
  sendJson(res, 200, payload);
}
async function handleTrashEmpty(req, res) {
  const body = await readJsonBody(req);
  const deleteSession = truthyFlag(body.deleteSession);
  const entries = allTrashEntries();
  const removedItems = [];
  let removed = 0;
  for (const entry of entries) {
    let content = null;
    try {
      content = entry.row?.内容 ? JSON.parse(String(entry.row.内容)) : null;
    } catch {
      content = null;
    }
    const sid = content?.节点?.会话 ? String(content.节点.会话) : null;
    try {
      永久删除节点(entry.db, entry.编号);
      removed += 1;
      const id = openchamberIdOf(entry.db, entry.编号) || `node-${entry.编号}`;
      if (sid)
        removedItems.push({ id, sessionId: sid });
      if (sid && !locateBySession(sid))
        dropSessionState(sid);
    } catch (error) {
      console.warn(`[blueprint] 清空回收站 ${entry.编号} 失败: ${messageOf(error)}`);
    }
  }
  let sessionsDeleted = 0;
  let sessionsPending = 0;
  const errors = [];
  if (deleteSession && removedItems.length > 0) {
    let sessionsSettled = 0;
    const tasks = removedItems.map((item) => deleteOcSession(item.sessionId).then((result) => {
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
      sessionsPending = removedItems.length - sessionsSettled;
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
    removed,
    sessionsDeleted,
    ...sessionsPending > 0 ? { sessionsPending } : {},
    ...errors.length > 0 ? { sessionDeleteErrors: errors } : {}
  });
}
async function startOne(root, db, 编号, active) {
  const { 会话 } = await ensureNodeSession(root, db, 编号);
  if (active && active.has(会话))
    return { ok: true, alreadyRunning: true };
  const hasRun = sessionHasRun(db, 编号, 会话);
  const heading = hasRun ? `【继续】
${继续话()}` : `【开工】
${开工话()}`;
  const prompt = promptOf(db, 编号);
  const core = prompt.trim() ? `${heading}

${prompt}` : heading;
  await sendPromptToNode(root, db, 编号, core);
  recordStart(db, 编号);
  return { ok: true };
}
async function handleStartNode(res, id) {
  const loc = findNodeLoc(id);
  if (!loc.节?.会话) {
    let hasVersions = false;
    try {
      hasVersions = 版本们(loc.db, loc.编号).length > 0;
    } catch {
      hasVersions = false;
    }
    if (!hasVersions && storedOpenchamberIdOf(loc.db, loc.编号)) {
      throw new HttpError(400, "no-session", "节点没有关联的 OpenCode 会话");
    }
  }
  const active = await fetchActiveSessions();
  const result = await startOne(loc.root, loc.db, loc.编号, active);
  sendJson(res, 200, result);
}
async function stopOne(db, 编号) {
  const 节 = 节点Of(db, 编号);
  const sid = 节?.会话 ? String(节.会话) : null;
  if (!sid || isForeignSessionId(sid))
    throw new HttpError(400, "no-session", "节点没有关联的 OpenCode 会话");
  const wasRunning = sseBusy.get(sid) === true;
  await ocRequest("POST", sessionPath(sid, "/interrupt"));
  if (wasRunning) {
    try {
      记事件(db, { 谁: 你, 种类: "暂停", 节点: 编号 });
    } catch {}
  }
  return { ok: true };
}
async function handleStopNode(res, id) {
  const loc = findNodeLoc(id);
  if (!loc.节?.会话)
    throw new HttpError(400, "no-session", "节点没有关联的 OpenCode 会话");
  const result = await stopOne(loc.db, loc.编号);
  sendJson(res, 200, result);
}
async function handleSayNode(req, res, id) {
  const body = await readJsonBody(req);
  const text = textField(body, "text") ?? "";
  if (!text.trim())
    throw new HttpError(400, "text-required", "消息内容不能为空");
  const loc = findNodeLoc(id);
  const { root, db, 编号 } = loc;
  try {
    const flowReply = await tryFlowSay(loc, text);
    if (flowReply) {
      try {
        你开口(db, 编号, text);
      } catch (error) {
        console.warn(`[blueprint] ${编号} 的待回复没清掉: ${messageOf(error)}`);
      }
      sendJson(res, 200, { ok: true, flow: flowReply });
      return;
    }
  } catch (error) {
    console.warn(`[blueprint] 流程控制面 say 处理失败 (${编号}): ${messageOf(error)}`);
  }
  await ensureNodeSession(root, db, 编号);
  try {
    你开口(db, 编号, text);
  } catch (error) {
    console.warn(`[blueprint] ${编号} 的待回复没清掉: ${messageOf(error)}`);
  }
  try {
    说话算开始(db, 编号);
  } catch {}
  await sendPromptToNode(root, db, 编号, text);
  sendJson(res, 200, { ok: true });
}
async function handleNodeMessages(res, id) {
  const loc = findNodeLoc(id);
  const sid = loc.节?.会话 ? String(loc.节.会话) : null;
  if (!sid)
    throw new HttpError(400, "no-session", "节点没有关联的 OpenCode 会话");
  if (isForeignSessionId(sid)) {
    sendJson(res, 200, { messages: [] });
    return;
  }
  try {
    const response = await ocRequest("GET", sessionPath(sid, `/message?limit=${MESSAGE_LIMIT}&order=asc`));
    reconcileOutcomeFromMessages(sid, response);
    sendJson(res, 200, { messages: cleanMessages(response) });
  } catch (error) {
    if (isNotFoundOcError(error)) {
      sendJson(res, 200, { messages: [] });
      return;
    }
    throw error;
  }
}
function handleNodePending(res, id) {
  const loc = findNodeLoc(id);
  sendJson(res, 200, { pending: pendingFor(loc.节?.会话).map(publicPending) });
}
function pendingDirectoryFilter(url) {
  const raw = (url.searchParams.get("directory") ?? "").trim();
  if (!raw)
    return null;
  try {
    return path.resolve(raw);
  } catch {
    return raw;
  }
}
function sameDirectoryPath(a, b) {
  try {
    const x = path.resolve(a);
    const y = path.resolve(b);
    return process.platform === "win32" ? x.toLowerCase() === y.toLowerCase() : x === y;
  } catch {
    return a === b;
  }
}
function locMatchesDirectoryFilter(loc, filterDir) {
  if (!filterDir)
    return true;
  const nodeDir = publicDirectoryOf(loc.db, loc.编号);
  return !!nodeDir && sameDirectoryPath(nodeDir, filterDir);
}
function handleInbox(res, url) {
  const items = [];
  const filterDir = pendingDirectoryFilter(url);
  for (const loc of activeLocations()) {
    if (!locMatchesDirectoryFilter(loc, filterDir))
      continue;
    const sid = loc.节?.会话 ?? null;
    const nodeId = openchamberIdOf(loc.db, loc.编号);
    const nodeTitle = loc.节?.名字 ?? "";
    for (const item of pendingFor(sid)) {
      const base = { nodeId, nodeTitle, sessionId: sid, kind: item.kind, id: item.id };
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
function handleNodeLive(res, id) {
  const loc = findNodeLoc(id);
  const sid = loc.节?.会话 ?? null;
  const pend = pendingFor(sid);
  const { current, lastRun } = livePayload(sid);
  sendJson(res, 200, {
    status: liveStatus(sid, pend),
    error: errorFor(sid),
    current,
    lastRun,
    pending: pend.map(publicPending)
  });
}
const BULK_CONCURRENCY = 4;
async function runBulkLocs(targets, task) {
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
  const targets = activeLocations().filter((loc) => !!loc.节?.会话);
  const active = await fetchActiveSessions();
  const results = await runBulkLocs(targets, async (loc) => {
    const id = openchamberIdOf(loc.db, loc.编号);
    const title = loc.节?.名字 ?? "";
    try {
      const result = await startOne(loc.root, loc.db, loc.编号, active);
      return { id, title, ok: true, ...result.alreadyRunning ? { alreadyRunning: true } : {} };
    } catch (error) {
      return {
        id,
        title,
        ok: false,
        error: error instanceof HttpError || error instanceof OcError ? error.code : "failed",
        detail: messageOf(error)
      };
    }
  });
  sendJson(res, 200, { ok: results.every((item) => item.ok), results });
}
async function handleStopAll(res) {
  const targets = activeLocations().filter((loc) => !!loc.节?.会话);
  const results = await runBulkLocs(targets, async (loc) => {
    const id = openchamberIdOf(loc.db, loc.编号);
    const title = loc.节?.名字 ?? "";
    try {
      await stopOne(loc.db, loc.编号);
      return { id, title, ok: true };
    } catch (error) {
      return {
        id,
        title,
        ok: false,
        error: error instanceof HttpError || error instanceof OcError ? error.code : "failed",
        detail: messageOf(error)
      };
    }
  });
  sendJson(res, 200, { ok: results.every((item) => item.ok), results });
}
async function validateProposalItems(root, db, proposer编号, rawItems, opts) {
  const { isPatch } = opts;
  if (!Array.isArray(rawItems)) {
    throw new HttpError(400, isPatch ? "invalid-items" : "invalid-nodes", isPatch ? "items 要是方案项的数组" : "nodes 要是一个列表");
  }
  if (rawItems.length === 0)
    throw new HttpError(400, "invalid-nodes", "方案里至少要有一个节点");
  const tooLong = rawItems.filter((item) => Array.from(String(item?.description ?? "")).length > DESCRIPTION_MAX).map((item) => {
    const record = item;
    return String(record?.name || record?.key || "");
  });
  if (tooLong.length) {
    throw new HttpError(400, "description-too-long", `简介不超过 ${DESCRIPTION_MAX} 个字：${tooLong.join("、")} 的太长了，改短再摆。`);
  }
  const agents = await fetchAgents(root);
  for (const agent of agents)
    记已知外部类型(agent.id);
  const agentIds = new Set(agents.map((agent) => agent.id));
  const oldByKey = opts.oldByKey;
  const seenKeys = new Set;
  const seenEdit = new Set;
  const seenDelete = new Set;
  const items = [];
  for (let index = 0;index < rawItems.length; index += 1) {
    const raw = rawItems[index];
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      throw new HttpError(400, "invalid-nodes", isPatch ? "items 每项要写方案项信息" : "nodes 每项要写节点信息");
    }
    const record = raw;
    const keyRaw = typeof record.key === "string" ? record.key.trim() : "";
    if (!keyRaw)
      throw new HttpError(400, "key-required", `第 ${index + 1} 个${isPatch ? "方案项" : "节点"}没写键`);
    if (seenKeys.has(keyRaw))
      throw new HttpError(400, "duplicate-key", `键「${keyRaw}」重复了`);
    seenKeys.add(keyRaw);
    const prev = oldByKey?.get(keyRaw);
    const rawAfter = typeof record.after === "string" && record.after.trim() ? record.after.trim() : typeof record.after === "number" ? String(record.after) : "";
    const rawName = typeof record.name === "string" ? record.name.trim() : "";
    const rawType = typeof record.type === "string" ? record.type.trim() : "";
    const rawDescription = record.description !== undefined && record.description !== null ? String(record.description) : "";
    let kind;
    if (isPatch) {
      const kindRaw = typeof record.kind === "string" ? record.kind.trim() : "";
      kind = kindRaw || prev?.kind || "";
      if (kind !== "new" && kind !== "edit" && kind !== "delete") {
        throw new HttpError(400, "invalid-nodes", `「${keyRaw}」的方案项类型（kind）只能是 new、edit 或 delete`);
      }
    } else {
      const rawTarget = typeof record.node === "string" ? record.node.trim() : record.node !== undefined && record.node !== null ? String(record.node).trim() : "";
      kind = rawTarget ? record.delete === true ? "delete" : "edit" : "new";
    }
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
    let target = null;
    let refText = "";
    if (isPatch) {
      const incomingNodeId = typeof record.nodeId === "string" ? record.nodeId.trim() : "";
      const incomingNode = typeof record.node === "string" ? record.node.trim() : typeof record.node === "number" ? String(record.node) : typeof record.nodeNumber === "string" && record.nodeNumber.trim() ? record.nodeNumber.trim() : typeof record.nodeNumber === "number" && Number.isFinite(record.nodeNumber) ? `N${record.nodeNumber}` : "";
      refText = incomingNode || incomingNodeId || keyRaw;
      if (incomingNodeId) {
        const found = db.prepare(`SELECT "键" FROM "项目信息" WHERE "键" LIKE 'openchamberId:%' AND "值" = ?`).get(incomingNodeId);
        if (found)
          target = 节点Of(db, String(found.键).slice("openchamberId:".length));
      }
      if (!target && incomingNode)
        target = resolveNodeRefInDb(db, incomingNode);
      if (!target && prev && prev.kind === kind && prev.nodeId)
        target = resolveNodeRefInDb(db, prev.nodeId);
    } else {
      const rawTarget = typeof record.node === "string" ? record.node.trim() : record.node !== undefined && record.node !== null ? String(record.node).trim() : "";
      refText = rawTarget;
      target = resolveNodeRefInDb(db, rawTarget);
    }
    if (!target) {
      if (kind === "delete")
        throw new HttpError(400, "node-not-found", `要删的「${refText}」不是图上的节点`);
      throw new HttpError(400, "node-not-found", `要改的「${refText}」不是图上的节点`);
    }
    const 编号 = target.编号;
    if (kind === "delete") {
      if (seenDelete.has(编号))
        throw new HttpError(400, "invalid-nodes", `${refText} 在这份方案里删了两次`);
      seenDelete.add(编号);
      if (编号 === proposer编号 || 上一层们(db, proposer编号).includes(编号)) {
        throw new HttpError(400, "invalid-nodes", `${refText} 是你自己或在你上面：删了你也跟着没了，不能放进你的方案`);
      }
      items.push({
        key: keyRaw,
        kind: "delete",
        nodeNumber: numOf(编号),
        nodeId: openchamberIdOf(db, 编号),
        delete: true,
        name: target.名字
      });
      continue;
    }
    if (seenEdit.has(编号))
      throw new HttpError(400, "invalid-nodes", `${refText} 在这份方案里改了两次`);
    seenEdit.add(编号);
    let type = agentOf(target);
    if (rawType) {
      if (isInternalAgent(rawType))
        throw new HttpError(400, "invalid-agent", `内部 agent 不可用作节点类型: ${rawType}`);
      if (!agentIds.has(rawType)) {
        throw new HttpError(400, "invalid-agent", `${refText} 的类型只能是当前可用 Agent：没有「${rawType}」
${availableAgentsText(agents)}`);
      }
      type = rawType;
    }
    items.push({
      key: keyRaw,
      kind: "edit",
      nodeNumber: numOf(编号),
      nodeId: openchamberIdOf(db, 编号),
      name: rawName || target.名字,
      type,
      description: rawDescription === "" ? target.描述 ?? "" : rawDescription,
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
    const ref = resolveNodeRefInDb(db, item.after);
    if (!ref) {
      throw new HttpError(400, "invalid-nodes", `「${item.key}」接在的「${item.after}」不是这份方案里的键，也不是图上的节点`);
    }
    if (seenDelete.has(ref.编号)) {
      throw new HttpError(400, "invalid-nodes", `「${item.key}」接在的 ${item.after} 要删掉（删一个节点会连它后面的一起删）`);
    }
  }
  for (const item of items) {
    if (item.kind === "edit" && item.after && !seenKeys.has(item.after)) {
      const ref = resolveNodeRefInDb(db, item.after);
      if (!ref) {
        throw new HttpError(400, "invalid-nodes", `「${item.key}」接在的「${item.after}」不是这份方案里的键，也不是图上的节点`);
      }
      if (item.nodeNumber !== undefined && ref.编号 === `N${item.nodeNumber}`) {
        throw new HttpError(400, "invalid-nodes", `「${item.key}」不能接在自己后面`);
      }
      if (seenDelete.has(ref.编号)) {
        throw new HttpError(400, "invalid-nodes", `「${item.key}」接在的 ${item.after} 要删掉（删一个节点会连它后面的一起删）`);
      }
    }
  }
  const extras = {};
  const kernelItems = items.map((item) => {
    if (item.kind === "delete")
      return { 键: item.key, 删: `N${item.nodeNumber}`, 名字: item.name ?? "" };
    if (item.kind === "edit") {
      if (item.after)
        extras[item.key] = { after: item.after };
      return {
        键: item.key,
        改: `N${item.nodeNumber}`,
        名字: item.name ?? "",
        类型: item.type ?? "",
        描述: item.description ?? ""
      };
    }
    return {
      键: item.key,
      ...item.nodeNumber !== undefined ? { 编号: `N${item.nodeNumber}` } : {},
      名字: item.name ?? "",
      类型: item.type ?? "",
      描述: item.description ?? "",
      ...item.after ? { 接在: item.after } : {}
    };
  });
  return { items, kernelItems, extras };
}
function storeProposalExtras(db, 号, extras) {
  const key = `openchamber方案附加:${号}`;
  try {
    if (extras && Object.keys(extras).length)
      记项目信息(db, key, JSON.stringify(extras));
    else
      db.prepare('DELETE FROM "项目信息" WHERE "键" = ?').run(key);
  } catch (error) {
    console.warn(`[blueprint] 方案 ${号} 的附加信息没存上: ${messageOf(error)}`);
  }
}
function proposalHow(db, 方) {
  const st = proposalStatusOf(db, 方);
  return st === "confirmed" ? "确认了" : st === "replaced" ? "被替换了" : "拒绝了";
}
function handleProposalsList(res, url) {
  const allParam = url.searchParams.get("all");
  const all = truthyFlag(allParam) || allParam === "1";
  const list = [];
  for (const { root, db } of rootsWithDb()) {
    let rows = [];
    try {
      rows = db.prepare('SELECT "号" FROM "方案" ORDER BY "rowid"').all();
    } catch {
      rows = [];
    }
    for (const row of rows) {
      const 方 = 方案Of(db, row.号);
      if (!方)
        continue;
      const status = proposalStatusOf(db, 方);
      if (!all && status !== "pending")
        continue;
      list.push(publicProposal(root, db, 方));
    }
  }
  list.sort((a, b) => Number(a.number ?? 0) - Number(b.number ?? 0));
  sendJson(res, 200, { proposals: list });
}
function handleProposalGet(res, id) {
  const found = findProposal(id);
  if (!found)
    throw new HttpError(404, "proposal-not-found", `没有方案 ${id}`);
  sendJson(res, 200, { proposal: publicProposal(found.root, found.db, found.方) });
}
async function handleToolProposeNodes(res, req) {
  const body = await readJsonBody(req);
  const sessionId = (textField(body, "sessionId") ?? "").trim();
  const loc = sessionId ? locateBySession(sessionId) : null;
  if (!loc) {
    sendJson(res, 404, { ok: false, error: "这个会话不是 Blueprint 的节点" });
    return;
  }
  const { root, db, 编号: proposer编号 } = loc;
  try {
    const validated = await validateProposalItems(root, db, proposer编号, body.nodes, { isPatch: false });
    bumpGlobalSeq(db, "方案到", "方案", "F");
    let 号;
    try {
      号 = 提方案(db, proposer编号, validated.kernelItems);
    } catch (error) {
      throw new HttpError(400, "invalid-nodes", messageOf(error));
    }
    storeProposalExtras(db, 号, validated.extras);
    const 方 = 方案Of(db, 号);
    const 新们 = (方?.节点们 ?? []).filter((项) => 项.编号);
    const 清单 = 新们.map((项) => `- ${项.键} → ${项.编号}「${项.名字}」：${节点文件相对(项.编号).replace(/\\/g, "/")}`).join(`
`);
    const text = 新们.length ? `方案 ${号} 摆给用户了。新节点的编号已经定了，确认后就用这些号、以后也不会变：
${清单}
照这些编号把写给每个新节点的那份写进上面的文件，写完这一轮停下。他确认了节点就建出来，你这一件就完了。` : `方案 ${号} 摆给用户了。他确认了，改和删才生效，你这一件就完了；这一轮停下。`;
    sendJson(res, 200, { ok: true, text, proposal: publicProposal(root, db, 方) });
  } catch (error) {
    if (error instanceof HttpError) {
      sendJson(res, error.httpStatus, { ok: false, error: error.detail });
      return;
    }
    if (error instanceof Error && !(error instanceof OcError)) {
      sendJson(res, 400, { ok: false, error: error.message });
      return;
    }
    throw error;
  }
}
async function handleProposalPatch(req, res, id) {
  const body = await readJsonBody(req);
  const found = findProposal(id);
  if (!found)
    throw new HttpError(404, "proposal-not-found", `没有方案 ${id}`);
  const { root, db, 方 } = found;
  if (方.状态 !== "待定")
    throw new HttpError(400, "proposal-not-pending", `方案 ${方.号} 已经${proposalHow(db, 方)}`);
  const proposer节 = 方.提的 ? 节点Of(db, String(方.提的)) : null;
  if (!proposer节)
    throw new HttpError(404, "node-not-found", "提案节点已不在图上");
  const rawItems = body.items;
  if (!Array.isArray(rawItems))
    throw new HttpError(400, "invalid-items", "items 要是方案项的数组");
  const current = publicProposal(root, db, 方);
  const oldByKey = new Map;
  for (const it of current.items ?? [])
    oldByKey.set(String(it.key), it);
  const validated = await validateProposalItems(root, db, String(方.提的), rawItems, { isPatch: true, oldByKey });
  try {
    改方案(db, 方.号, validated.kernelItems);
  } catch (error) {
    throw new HttpError(400, "invalid-nodes", messageOf(error));
  }
  storeProposalExtras(db, 方.号, validated.extras);
  const fresh = 方案Of(db, 方.号);
  sendJson(res, 200, { ok: true, proposal: publicProposal(root, db, fresh) });
}
async function handleProposalConfirm(res, id) {
  const found = findProposal(id);
  if (!found)
    throw new HttpError(404, "proposal-not-found", `没有方案 ${id}`);
  const { root, db, 方 } = found;
  if (方.状态 !== "待定")
    throw new HttpError(400, "proposal-not-pending", `方案 ${方.号} 已经${proposalHow(db, 方)}`);
  const extras = readJsonInfo(db, `openchamber方案附加:${方.号}`) || {};
  const kernelItems = Array.isArray(方.节点们) ? 方.节点们 : [];
  const editPre = new Map;
  const deletePre = new Map;
  for (const 项 of kernelItems) {
    if (项?.改) {
      const 编号 = String(项.改);
      const 节 = 节点Of(db, 编号);
      if (节)
        editPre.set(String(项.键 ?? 编号), { 编号, oldType: agentOf(节) });
    }
    if (项?.删) {
      const 编号 = String(项.删);
      deletePre.set(编号, {
        编号,
        number: numOf(编号),
        title: 节点Of(db, 编号)?.名字 ?? String(项.名字 ?? ""),
        nodeId: openchamberIdOf(db, 编号)
      });
    }
    if (项?.类型)
      记已知外部类型(String(项.类型));
  }
  let 新们;
  try {
    新们 = 确认方案(db, 方.号);
  } catch (error) {
    throw new HttpError(400, "invalid-nodes", messageOf(error));
  }
  const fresh方 = 方案Of(db, 方.号);
  const 结果 = fresh方?.结果 && typeof fresh方.结果 === "object" ? fresh方.结果 : {};
  for (const item of 新们) {
    const 编号 = String(item.编号);
    记项目信息(db, `openchamberId:${编号}`, newNodeId());
    记项目信息(db, `openchamber提示词:${编号}`, "");
    记项目信息(db, `openchamber目录:${编号}`, root);
  }
  const parentSessionId = 新们.length > 0 ? await ensureProjectParentSession(root) : "";
  for (const item of 新们) {
    const 编号 = String(item.编号);
    const 项 = kernelItems.find((x) => x.键 === item.键) || {};
    const type = 项.类型 ? String(项.类型) : DEFAULT_AGENT;
    记已知外部类型(type);
    const body = {
      title: item.名字 || 编号,
      agent: type === "普通" || type === "专家" ? DEFAULT_AGENT : type,
      parentID: parentSessionId
    };
    const created = await ocRequest("POST", "/api/session", body);
    const sid = extractCreatedSessionId(created);
    if (!sid)
      throw new OcError("opencode-bad-response", 502, `创建会话的返回缺少 id: ${JSON.stringify(created).slice(0, 300)}`);
    aliveOcSessions.add(sid);
    记会话(db, 编号, sid);
  }
  for (const 项 of kernelItems) {
    if (!项?.改)
      continue;
    const 编号 = String(项.改);
    const 节 = 节点Of(db, 编号);
    if (!节)
      continue;
    const before = editPre.get(String(项.键 ?? 编号));
    if (before && before.oldType !== agentOf(节) && 节.会话) {
      try {
        await ocRequest("POST", sessionPath(String(节.会话), "/agent"), { agent: agentOf(节) });
      } catch (error) {
        console.warn(`[blueprint] ${编号} 的会话类型没切: ${messageOf(error)}`);
      }
    }
    const after = extras?.[项.键]?.after ?? extras?.[编号]?.after;
    if (typeof after === "string" && after) {
      let parent编号 = null;
      if (Object.prototype.hasOwnProperty.call(结果, after))
        parent编号 = String(结果[after]);
      else {
        const ref = resolveNodeRefInDb(db, after);
        if (ref)
          parent编号 = ref.编号;
      }
      if (parent编号 && parent编号 !== 节.上一层) {
        try {
          挪节点(db, 编号, { 上一层: parent编号, 序: null, 谁: 你 });
        } catch (error) {
          console.warn(`[blueprint] ${编号} 没挪到 ${parent编号} 后面: ${messageOf(error)}`);
        }
      }
    }
  }
  try {
    你开口(db, String(方.提的), "");
  } catch (error) {
    console.warn(`[blueprint] ${方.提的} 的待回复没清掉: ${messageOf(error)}`);
  }
  const createdEntries = 新们.map((item) => {
    const 编号 = String(item.编号);
    return { 编号, key: item.键, nodeId: openchamberIdOf(db, 编号), number: numOf(编号), title: 节点Of(db, 编号)?.名字 ?? item.名字 };
  });
  const updatedEntries = kernelItems.filter((项) => 项?.改 && 节点Of(db, String(项.改))).map((项) => {
    const 编号 = String(项.改);
    const 节 = 节点Of(db, 编号);
    return { 编号, nodeId: openchamberIdOf(db, 编号), number: numOf(编号), title: 节?.名字 ?? "" };
  });
  const deletedEntries = Array.from(deletePre.values());
  const resultObj = {
    created: createdEntries.map(({ 编号, ...rest }) => rest),
    updated: updatedEntries.map(({ 编号, ...rest }) => rest),
    deleted: deletedEntries.map(({ 编号, ...rest }) => rest)
  };
  记项目信息(db, `openchamber方案结果:${方.号}`, JSON.stringify(resultObj));
  记项目信息(db, `openchamber方案决定时:${方.号}`, String(Date.now()));
  const decisionLines = [];
  const parentSuffix = (编号) => {
    if (!编号)
      return "";
    const 节 = 节点Of(db, 编号);
    const parent编号 = 节?.上一层;
    if (!parent编号)
      return "";
    const p = 节点Of(db, parent编号);
    if (!p)
      return "";
    return `（接在 N${numOf(parent编号)}「${p.名字}」后面）`;
  };
  for (const item of createdEntries)
    decisionLines.push(`新建 N${item.number}「${item.title}」${parentSuffix(item.编号)}`);
  for (const item of updatedEntries)
    decisionLines.push(`修改 N${item.number}「${item.title}」${parentSuffix(item.编号)}`);
  for (const item of deletedEntries)
    decisionLines.push(`删除 N${item.number}「${item.title}」`);
  if (decisionLines.length === 0)
    decisionLines.push("（无节点变更）");
  await appendDecisionRecord(root, [`方案 ${方.号} 已确认`, ...decisionLines]);
  const fresh = 方案Of(db, 方.号);
  sendJson(res, 200, {
    ok: true,
    proposal: publicProposal(root, db, fresh),
    created: resultObj.created,
    updated: resultObj.updated,
    deleted: resultObj.deleted
  });
}
async function handleProposalReject(res, id) {
  const found = findProposal(id);
  if (!found)
    throw new HttpError(404, "proposal-not-found", `没有方案 ${id}`);
  const { root, db, 方 } = found;
  if (方.状态 !== "待定")
    throw new HttpError(400, "proposal-not-pending", `方案 ${方.号} 已经${proposalHow(db, 方)}`);
  const before = publicProposal(root, db, 方);
  try {
    撤方案(db, 方.号);
  } catch (error) {
    throw new HttpError(400, "proposal-not-pending", messageOf(error));
  }
  记项目信息(db, `openchamber方案决定时:${方.号}`, String(Date.now()));
  const kindText = { new: "新建", edit: "修改", delete: "删除" };
  const itemLines = (before.items ?? []).map((item) => {
    const num = item.nodeNumber !== undefined ? ` N${item.nodeNumber}` : "";
    const name = item.name ? `「${item.name}」` : "";
    return `${kindText[item.kind] ?? item.kind}${num}${name}（key=${item.key}）`;
  });
  await appendDecisionRecord(root, [`方案 ${方.号} 已拒绝`, ...itemLines.length ? itemLines : ["（无方案项）"]]);
  const fresh = 方案Of(db, 方.号);
  sendJson(res, 200, { ok: true, proposal: publicProposal(root, db, fresh) });
}
function handleNotesList(res) {
  const notes = [];
  for (const { db } of rootsWithDb()) {
    let rows = [];
    try {
      rows = db.prepare('SELECT "号" FROM "纸条" ORDER BY "rowid"').all();
    } catch {
      rows = [];
    }
    for (const row of rows) {
      const 条 = 纸条Of(db, row.号);
      if (条)
        notes.push(publicNote(db, 条));
    }
  }
  notes.sort((a, b) => Number(a.number ?? 0) - Number(b.number ?? 0));
  sendJson(res, 200, { notes });
}
async function handleToolPassNote(res, req) {
  const body = await readJsonBody(req);
  const sessionId = (textField(body, "sessionId") ?? "").trim();
  const loc = sessionId ? locateBySession(sessionId) : null;
  if (!loc) {
    sendJson(res, 404, { ok: false, error: "这个会话不是 Blueprint 的节点" });
    return;
  }
  const { root, db, 编号: from编号 } = loc;
  const rawTo = body.to === undefined || body.to === null ? "" : String(body.to).trim();
  const ref = resolveNodeRefInDb(db, rawTo);
  const to编号 = ref ? ref.编号 : /^\d+$/.test(rawTo) ? `N${Number(rawTo)}` : rawTo;
  const wantReply = body.reply === true || body.reply === "true";
  const content = typeof body.text === "string" ? body.text.trim() : "";
  let 号;
  try {
    号 = 提纸条(db, from编号, to编号, content, { 要回: wantReply });
  } catch (error) {
    sendJson(res, 400, { ok: false, error: messageOf(error) });
    return;
  }
  const from节 = 节点Of(db, from编号);
  const 谁 = from节 ? `${from节.编号}「${from节.名字}」` : from编号;
  const noteBody = 填(节选("开场.md", "纸条"), { 谁, 内容: content });
  const message = [`【纸条】
${noteBody}`, wantReply ? `【纸条要回】
${节选("开场.md", "纸条要回")}` : ""].filter(Boolean).join(`

`);
  try {
    const targetNow = 节点Of(db, to编号);
    if (!targetNow)
      throw new Error("收纸条的节点已不在图上");
    await pushToNode(root, db, to编号, message);
  } catch (error) {
    try {
      撤纸条(db, 号, from编号);
    } catch {}
    sendJson(res, 502, { ok: false, error: `纸条没送到 ${rawTo}：${messageOf(error)}` });
    return;
  }
  try {
    记送到(db, 号);
  } catch (error) {
    console.warn(`[blueprint] 纸条 ${号} 没记成送了: ${messageOf(error)}`);
  }
  const text = wantReply ? `纸条 ${号} 送到 ${rawTo} 了。它这一轮做完，最后说的话会送回给你。` : `纸条 ${号} 送到 ${rawTo} 了。不用等。`;
  sendJson(res, 200, { ok: true, text });
}
function handleReceiptsList(res, url) {
  const items = [];
  const filterDir = pendingDirectoryFilter(url);
  for (const { db } of rootsWithDb()) {
    for (const 件 of 待你的(db)) {
      if (filterDir) {
        const node = 节点Of(db, String(件?.节点 ?? ""));
        const nodeDir = node ? publicDirectoryOf(db, node.编号) : null;
        if (!nodeDir || !sameDirectoryPath(nodeDir, filterDir))
          continue;
      }
      const row = publicReceipt(db, 件);
      if (row)
        items.push(row);
    }
  }
  items.sort((a, b) => Number(a.createdAt ?? 0) - Number(b.createdAt ?? 0));
  sendJson(res, 200, { receipts: items });
}
async function handleReceiptReply(req, res, nodeId) {
  const body = await readJsonBody(req);
  const text = (textField(body, "text") ?? "").trim();
  const loc = findNodeLoc(nodeId);
  const { root, db, 编号 } = loc;
  const pendingForFlow = 待你的(db).filter((件) => String(件.节点) === String(编号));
  if (pendingForFlow.length > 0) {
    try {
      const flowReply = await tryFlowGateReceiptReply(loc, text);
      if (flowReply) {
        for (const 件 of pendingForFlow) {
          try {
            回收件(db, 件.号, text);
          } catch (error) {
            console.warn(`[blueprint] 收件 ${件.号} 没回上: ${messageOf(error)}`);
          }
        }
        sendJson(res, 200, { ok: true, flow: flowReply });
        return;
      }
    } catch (error) {
      console.warn(`[blueprint] 流程控制面收件回复失败 (${编号}): ${messageOf(error)}`);
    }
  }
  await ensureNodeSession(root, db, 编号);
  const pending = 待你的(db).filter((件) => 件.节点 === 编号);
  if (pending.length === 0)
    throw new HttpError(404, "receipt-not-found", "该节点没有待回复的收件");
  const question = String(pending[pending.length - 1]?.内容 ?? "");
  for (const 件 of pending) {
    try {
      回收件(db, 件.号, text);
    } catch (error) {
      console.warn(`[blueprint] 收件 ${件.号} 没回上: ${messageOf(error)}`);
    }
  }
  const 节 = 节点Of(db, 编号);
  await appendDecisionRecord(root, [
    `回复 N${numOf(编号)}「${节?.名字 ?? ""}」的问题`,
    `问：${question || "（空）"}`,
    `回：${text}`
  ]);
  const bodyText = 填(节选("开场.md", "用户回了"), { 问: question, 回: text });
  const message = `【用户回了】
${bodyText}`;
  await pushToNode(root, db, 编号, message);
  sendJson(res, 200, { ok: true });
}
function handleReceiptAck(res, nodeId) {
  const loc = findNodeLoc(nodeId);
  const pending = 待你的(loc.db).filter((件) => 件.节点 === loc.编号);
  if (pending.length) {
    try {
      关闭收件提醒(loc.db, new Set(pending.map((件) => 件.号)));
    } catch (error) {
      console.warn(`[blueprint] ${loc.编号} 的收件没关掉: ${messageOf(error)}`);
    }
  }
  sendJson(res, 200, { ok: true, acked: pending.length });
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
  const loc = findNodeLoc(id);
  const sessionId = loc.节?.会话 ? String(loc.节.会话) : null;
  if (!sessionId)
    throw new HttpError(400, "no-session", "节点没有关联的 OpenCode 会话");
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
    const response = await ocRequest("POST", sessionPath(sessionId, `/permission/${encodeURIComponent(pendingId)}/reply`), payload);
    removePending(sessionId, "permission", pendingId);
    sendJson(res, 200, { ok: true, kind: "permission", id: pendingId, decision, opencode: response });
    return;
  }
  if (body.cancel === true) {
    const message = textField(body, "message");
    const query = message ? `?message=${encodeURIComponent(message)}` : "";
    const response = await ocRequest("DELETE", sessionPath(sessionId, `/form/${encodeURIComponent(pendingId)}${query}`));
    removePending(sessionId, "form", pendingId);
    sendJson(res, 200, { ok: true, kind: "form", id: pendingId, cancelled: true, opencode: response });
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
const PROJECT_MEMORY_MAX = 20000;
function projectMemoryFile(directory) {
  return path.join(path.resolve(directory || DEFAULT_DIRECTORY), ".blueprint", "项目记忆.md");
}
async function route(req, res) {
  if (req.headers.authorization !== `Bearer ${TOKEN}`) {
    sendError(res, 401, "unauthorized", "缺少或错误的 Authorization Bearer token");
    return;
  }
  try {
    syncWorld();
  } catch (error) {
    console.error(`[blueprint] 旧数据迁移检查失败: ${messageOf(error)}`);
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
    if (method === "GET") {
      handleProjects(res, url);
      return;
    }
    if (method === "PATCH") {
      await handlePatchProject(req, res);
      return;
    }
    if (method === "DELETE") {
      await handleDeleteProject(req, res, url);
      return;
    }
    return sendError(res, 405, "method-not-allowed", `${method} /projects`);
  }
  if (pathname === "/projects/open" || pathname === "/projects/add") {
    if (method !== "POST")
      return sendError(res, 405, "method-not-allowed", `${method} ${pathname}`);
    await handleOpenProject(req, res);
    return;
  }
  if (pathname === "/projects/dsh") {
    if (method !== "GET")
      return sendError(res, 405, "method-not-allowed", `${method} /projects/dsh`);
    handleDshProjects(res);
    return;
  }
  if (pathname === "/flow") {
    if (method === "GET") {
      handleFlowGet(res, url);
      return;
    }
    if (method === "PUT") {
      await handleFlowPut(req, res, url);
      return;
    }
    return sendError(res, 405, "method-not-allowed", `${method} /flow`);
  }
  if (pathname === "/flow-state") {
    if (method !== "GET")
      return sendError(res, 405, "method-not-allowed", `${method} /flow-state`);
    handleFlowState(res, url);
    return;
  }
  if (pathname === "/projects/delete") {
    if (method !== "POST")
      return sendError(res, 405, "method-not-allowed", `${method} /projects/delete`);
    await handleDeleteProject(req, res, url);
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
    handleInbox(res, url);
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
    handleReceiptsList(res, url);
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
  const versionsMatch = /^\/nodes\/([^/]+)\/versions(?:\/(switch))?$/.exec(pathname);
  if (versionsMatch) {
    const nodeId = decodeURIComponent(versionsMatch[1]);
    const action = versionsMatch[2] ?? "";
    if (!action) {
      if (method === "GET") {
        handleNodeVersions(res, nodeId);
        return;
      }
      if (method === "POST") {
        handleNodeVersionsCreate(res, nodeId);
        return;
      }
      return sendError(res, 405, "method-not-allowed", `${method} ${pathname}`);
    }
    if (method !== "POST")
      return sendError(res, 405, "method-not-allowed", `${method} ${pathname}`);
    await handleNodeVersionsSwitch(req, res, nodeId);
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
const server = http.createServer((req, res) => {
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
try {
  initWorld();
} catch (error) {
  console.error("[blueprint] world init failed:", messageOf(error));
}
server.listen(PORT, "127.0.0.1", () => {
  console.log(`[blueprint] service listening on 127.0.0.1:${PORT}`);
  runEventStream().catch((error) => {
    console.error("[blueprint] event stream loop stopped:", messageOf(error));
  });
});
