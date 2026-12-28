/**
 * Blueprint local service.
 *
 * Runs under the OpenChamber host (ELECTRON_RUN_AS_NODE=1), listens on
 * 127.0.0.1:$OPENCHAMBER_SERVICE_PORT and speaks JSON. Every request must
 * carry `Authorization: Bearer $OPENCHAMBER_SERVICE_TOKEN`.
 *
 * Node state lives in $OPENCHAMBER_SERVICE_DATA_DIR/blueprint.json (never in
 * the extension folder, which would trigger a reload). OpenCode is reached
 * through OpenChamber's unauthenticated desktop proxy on
 * http://127.0.0.1:<desktopLocalPort>/api/... where desktopLocalPort is read
 * from ~/.config/openchamber/settings.json (never hard coded).
 */
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  OPENING_BODY,
  PROJECT_MEMORY_BODY,
  RELATION_CHANGED_TEMPLATE,
  START_BODY,
  CONTINUE_BODY,
  NOTE_BODY,
  NOTE_REPLY_BODY,
  NOTE_ANSWER_BODY,
  RECEIPT_REPLY_BODY,
  DESCRIPTION_MAX,
  NOTE_MAX,
} from './templates.ts';

const PORT = Number(process.env.OPENCHAMBER_SERVICE_PORT ?? '');
const TOKEN = process.env.OPENCHAMBER_SERVICE_TOKEN ?? '';
const DATA_DIR = process.env.OPENCHAMBER_SERVICE_DATA_DIR || path.join(os.tmpdir(), 'openchamber-blueprint');
const STORE_FILE = path.join(DATA_DIR, 'blueprint.json');
const SETTINGS_FILE = path.join(os.homedir(), '.config', 'openchamber', 'settings.json');
const DEFAULT_DIRECTORY = os.homedir() || 'C:\\Users\\hspcadmin';
const OC_TIMEOUT_MS = 12_000;
const MAX_BODY_BYTES = 512 * 1024;
const MESSAGE_LIMIT = 100;
const DEFAULT_START_PROMPT = '请开始工作。';

/** `waiting` = the node has at least one unanswered permission request or form. */
type NodeStatus = 'running' | 'waiting' | 'idle' | 'error' | 'unknown';

/**
 * Model selection of a node, in the shape OpenCode's `POST /api/session` and
 * `POST /api/session/{id}/model` expect (`id`, not `modelID`; `variant` is one
 * of the model's `variants[].id` from `GET /api/model`).
 */
type NodeModel = { providerID: string; id: string; variant?: string };

/** Trimmed `GET /api/model` entry passed to the panel. */
type ModelInfo = { providerID: string; id: string; name: string; variants: Array<{ id: string }> };

/** Trimmed `GET /api/agent` entry passed to the panel (internal agents are filtered out). */
type AgentInfo = { id: string; name: string };

/** Node type (OpenCode agent) used when the node does not name one. */
const DEFAULT_AGENT = 'orchestrator';

/** Manually pinned canvas position (card top-left, canvas px). Absent/null = auto layout. */
type NodePosition = { x: number; y: number };

type StoredNode = {
  id: string;
  title: string;
  prompt: string;
  parentId: string | null;
  sessionId: string | null;
  createdAt: number;
  /** Absent = created before multi-project support; reads as null below. */
  directory?: string;
  /** Absent/null = default model (also how legacy nodes without the field are read). */
  model?: NodeModel | null;
  /** OpenCode agent id (node type); legacy nodes without the field read as `orchestrator`. */
  agent?: string;
  /** Manually placed canvas position; absent/null = auto layered layout (legacy nodes). */
  position?: NodePosition | null;
  /** Blueprint node number within its project directory (N<number>); never reused. */
  number?: number;
  /** One-line node description (shown on the card / in 分工表). */
  description?: string;
  /** True after the first successful start; 开工 vs 继续 and legacy fallback. */
  hasRun?: boolean;
  /** Last relation snapshot sent to the node's session (opening / 结构变了). */
  seenRelationKey?: string;
  /** Last short summary (first paragraph of the last assistant reply, <=80 chars). */
  lastNote?: string;
  /** Small flag on the card: 0 = none, 1 = yellow, 2 = red (`PATCH /nodes/:id { flag }`). */
  flag?: 0 | 1 | 2;
};

/** One item of a `propose_nodes` proposal. */
type ProposalItem = {
  key: string;
  kind: 'new' | 'edit' | 'delete';
  /** New: reserved node number. Edit/delete: existing node's number. */
  nodeNumber?: number;
  /** Edit/delete: target node id. New: created node id once confirmed. */
  nodeId?: string;
  delete?: boolean;
  name?: string;
  type?: string;
  description?: string;
  /** Parent reference: another item's key, an existing node's number (`N3`/`3`), or omitted (= proposer). */
  after?: string;
};

type ProposalStatus = 'pending' | 'confirmed' | 'rejected' | 'replaced';

type Proposal = {
  id: string;
  /** Proposal number 1, 2, 3… (displayed as F<number>, like the original). */
  number: number;
  proposerNodeId: string;
  proposerSessionId: string;
  status: ProposalStatus;
  createdAt: number;
  decidedAt?: number;
  directory: string;
  items: ProposalItem[];
  result?: {
    created: Array<{ key: string; nodeId: string; number: number; title: string }>;
    updated: Array<{ nodeId: string; number: number; title: string }>;
    deleted: Array<{ nodeId: string; number: number; title: string }>;
  };
};

type NoteStatus = 'delivered' | 'replied' | 'void';

type Note = {
  id: string;
  /** Note number 1, 2, 3… (displayed as P<number>, like the original). */
  number: number;
  fromNodeId: string;
  fromNumber: number;
  toNodeId: string;
  toNumber: number;
  text: string;
  reply: boolean;
  status: NoteStatus;
  createdAt: number;
  deliveredAt?: number;
  replyText?: string;
  repliedAt?: number;
};

type ReceiptKind = 'answer' | 'confirm';
type ReceiptStatus = 'pending' | 'answered' | 'acked';

type Receipt = {
  id: string;
  nodeId: string;
  kind: ReceiptKind;
  text: string;
  createdAt: number;
  status: ReceiptStatus;
  answeredAt?: number;
  /** User's reply text when answered via /receipts/reply. */
  replyText?: string;
};

/** A soft-deleted node kept in the recycle bin (`deletedAt` = epoch ms). */
type TrashedNode = StoredNode & { deletedAt: number };

/** User preferences persisted alongside the nodes in blueprint.json. */
type BlueprintSettings = {
  /** Node type (OpenCode agent) used when POST /nodes does not name one. */
  defaultAgent: string;
  /** Model used when POST /nodes does not pass one; null = OpenCode default. */
  defaultModel: NodeModel | null;
  /** Reusable prompt templates for the create modal. */
  templates: Array<{ name: string; prompt: string }>;
};

const MAX_TEMPLATES = 20;
const TEMPLATE_NAME_MAX = 80;

function defaultSettings(): BlueprintSettings {
  return { defaultAgent: DEFAULT_AGENT, defaultModel: null, templates: [] };
}

/**
 * Tolerant read of the persisted `settings` field: every bad or missing piece
 * falls back to its default, so a hand-edited / half-written store still loads.
 */
function sanitizeSettings(value: unknown): BlueprintSettings {
  const out = defaultSettings();
  if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
  const record = value as Record<string, unknown>;
  if (typeof record.defaultAgent === 'string' && record.defaultAgent.trim()) {
    out.defaultAgent = record.defaultAgent.trim();
  }
  const model = sanitizeStoredModel(record.defaultModel);
  if (model) out.defaultModel = model;
  if (Array.isArray(record.templates)) {
    for (const item of record.templates) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      const entry = item as Record<string, unknown>;
      const name = typeof entry.name === 'string' ? entry.name.trim() : '';
      const prompt = typeof entry.prompt === 'string' ? entry.prompt.trim() : '';
      if (!name || !prompt) continue;
      out.templates.push({ name, prompt });
      if (out.templates.length >= MAX_TEMPLATES) break;
    }
  }
  return out;
}

type StoreFile = {
  version: 1;
  nodes: StoredNode[];
  trash: TrashedNode[];
  settings: BlueprintSettings;
  /** Per-directory last allocated node number (numbering never reuses a value). */
  numberSeq: Record<string, number>;
  proposalSeq: number;
  noteSeq: number;
  proposals: Proposal[];
  notes: Note[];
  receipts: Receipt[];
};

type PublicNode = {
  id: string;
  /** Node number within its project directory (N<number>); always allocated. */
  number: number;
  /** Display label `N<number>`. */
  numberLabel: string;
  title: string;
  prompt: string;
  parentId: string | null;
  sessionId: string | null;
  createdAt: number;
  /** Project directory of the node; null = legacy node created before the field was recorded. */
  directory: string | null;
  status: NodeStatus;
  pendingCount: number;
  waitingReason: string | null;
  model: NodeModel | null;
  /** OpenCode agent id (node type); 'orchestrator' when unset/legacy. */
  agent: string;
  /** Short failure summary while the session has a recorded error; otherwise null. */
  error: string | null;
  /** Manually placed canvas position; null = auto layered layout. */
  position: NodePosition | null;
  /** One-line description (card/分工表). */
  description: string;
  /** First start already happened (start/retry sends 继续 instead of 开工). */
  hasRun: boolean;
  /** Last short summary from the last turn end (近况). */
  lastNote: string;
  /** Number of pending receipts (待回答/待确认) for this node. */
  receiptCount: number;
  /** Kind of this node's newest pending receipt ('answer' | 'confirm'), or null when none. */
  receiptKind: ReceiptKind | null;
  /** Small card flag: 0 = none, 1 = yellow, 2 = red. */
  flag: 0 | 1 | 2;
};

type CleanMessage = {
  id: string;
  role: 'user' | 'assistant' | 'other';
  text: string;
  tools: string[];
  time?: number;
  cost?: number;
  tokens?: unknown;
};

/** An error coming from OpenCode / OpenChamber proxy / settings. */
class OcError extends Error {
  constructor(
    readonly code: string,
    readonly httpStatus: number,
    message: string,
  ) {
    super(message);
    this.name = 'OcError';
  }
}

/** An error we answer ourselves (bad input, missing node, ...). */
class HttpError extends Error {
  constructor(
    readonly httpStatus: number,
    readonly code: string,
    readonly detail: string,
  ) {
    super(detail);
    this.name = 'HttpError';
  }
}

function messageOf(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error);
}

// ---------------------------------------------------------------------------
// OpenChamber desktop proxy / OpenCode API
// ---------------------------------------------------------------------------

function readDesktopPort(): number {
  let raw: string;
  try {
    raw = fs.readFileSync(SETTINGS_FILE, 'utf8');
  } catch (error) {
    throw new OcError('settings-unreadable', 503, `无法读取 OpenChamber 设置 ${SETTINGS_FILE}: ${messageOf(error)}`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new OcError('settings-unreadable', 503, `无法解析 OpenChamber 设置 ${SETTINGS_FILE}: ${messageOf(error)}`);
  }
  const port = Number((parsed as { desktopLocalPort?: unknown } | null)?.desktopLocalPort);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new OcError('settings-unreadable', 503, 'OpenChamber 设置里没有有效的 desktopLocalPort');
  }
  return port;
}

async function ocRequest(method: string, pathname: string, body?: unknown): Promise<unknown> {
  const port = readDesktopPort();
  const url = `http://127.0.0.1:${port}${pathname}`;
  let response: Response;
  try {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(OC_TIMEOUT_MS),
    });
  } catch (error) {
    throw new OcError('opencode-unreachable', 502, `无法连接 OpenChamber 本地代理 (${method} ${pathname}): ${messageOf(error)}`);
  }
  let text = '';
  try {
    text = await response.text();
  } catch {
    // keep whatever we got
  }
  if (!response.ok) {
    throw new OcError('opencode-failed', 502, `OpenCode ${method} ${pathname} 返回 ${response.status}: ${text.slice(0, 400) || '(空响应)'}`);
  }
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

function sessionPath(sessionId: string, suffix: string): string {
  return `/api/session/${encodeURIComponent(sessionId)}${suffix}`;
}

/**
 * Deletes one OpenCode session (`DELETE /api/session/{sessionId}`).
 * An already-missing session (404) counts as success. Never throws: returns
 * `{ ok:false, error }` so callers may still remove the Blueprint node and
 * report the failure in the response (`sessionDeleteError`).
 */
async function deleteOcSession(sessionId: string): Promise<{ ok: boolean; error?: string }> {
  const pathname = sessionPath(sessionId, '');
  try {
    const port = readDesktopPort();
    const url = `http://127.0.0.1:${port}${pathname}`;
    let response: Response;
    try {
      response = await fetch(url, {
        method: 'DELETE',
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(OC_TIMEOUT_MS),
      });
    } catch (error) {
      return { ok: false, error: `无法连接 OpenChamber 本地代理 (DELETE ${pathname}): ${messageOf(error)}` };
    }
    let text = '';
    try {
      text = await response.text();
    } catch {
      // keep whatever error text we got
    }
    if (response.ok || response.status === 404) return { ok: true };
    return { ok: false, error: `OpenCode DELETE ${pathname} 返回 ${response.status}: ${text.slice(0, 400) || '(空响应)'}` };
  } catch (error) {
    return { ok: false, error: messageOf(error) };
  }
}

/**
 * How long a DELETE/trash response waits for OpenCode's session deletion.
 * OpenCode cleanup can stretch on a busy/large session; past this bound the
 * request answers `sessionDeletePending: true` and the deletion finishes in
 * the background instead of stalling the HTTP response.
 */
const SESSION_DELETE_WAIT_MS = 2000;

type SessionDeleteOutcome =
  | { state: 'deleted' }
  | { state: 'failed'; error: string }
  | { state: 'pending' };

async function deleteOcSessionBounded(sessionId: string, waitMs = SESSION_DELETE_WAIT_MS): Promise<SessionDeleteOutcome> {
  const task = deleteOcSession(sessionId);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const pending = new Promise<'pending'>((resolve) => {
    timer = setTimeout(() => resolve('pending'), waitMs);
  });
  const outcome = await Promise.race([task, pending]);
  if (timer !== undefined) clearTimeout(timer);
  if (outcome === 'pending') {
    void task.then((result) => {
      if (!result.ok) console.warn(`[blueprint] background session delete failed for ${sessionId}: ${result.error ?? 'unknown'}`);
    });
    return { state: 'pending' };
  }
  return outcome.ok ? { state: 'deleted' } : { state: 'failed', error: outcome.error ?? '删除 OpenCode 会话失败' };
}

/** Writes the bounded session-delete outcome into a response payload. */
async function applySessionDelete(payload: Record<string, unknown>, sessionId: string): Promise<void> {
  const outcome = await deleteOcSessionBounded(sessionId);
  if (outcome.state === 'deleted') payload.sessionDeleted = true;
  else if (outcome.state === 'pending') payload.sessionDeletePending = true;
  else payload.sessionDeleteError = outcome.error;
}

async function fetchActiveSessions(): Promise<Set<string>> {
  const response = await ocRequest('GET', '/api/session/active');
  const active = new Set<string>();
  const data = (response as { data?: unknown } | null)?.data;
  if (Array.isArray(data)) {
    for (const item of data) {
      if (typeof item === 'string') active.add(item);
      else if (item && typeof item === 'object') {
        const record = item as { id?: unknown; sessionId?: unknown; type?: unknown };
        const id = typeof record.id === 'string' ? record.id : typeof record.sessionId === 'string' ? record.sessionId : null;
        if (id && (record.type === undefined || record.type === 'running')) active.add(id);
      }
    }
    return active;
  }
  if (data && typeof data === 'object') {
    for (const [sessionId, info] of Object.entries(data as Record<string, unknown>)) {
      if (info === 'running') {
        active.add(sessionId);
        continue;
      }
      if (info && typeof info === 'object') {
        const type = (info as { type?: unknown }).type;
        if (type === undefined || type === 'running') active.add(sessionId);
      }
    }
  }
  return active;
}

// ---------------------------------------------------------------------------
// Models (`GET /api/model` via the desktop proxy)
//
// Actual response shape (verified against the running OpenCode):
//   { location, data: [{ id, modelID, providerID, type: "chat", name,
//                        variants: [{ id, body?, settings? }], enabled, ... }] }
// `variants` is optional. Options always come from this list (never hard coded),
// minus the provider-specific variants blocked below.
// ---------------------------------------------------------------------------

const MODELS_TTL_MS = 30_000;
let modelsCache: { at: number; directory: string; models: ModelInfo[] } | null = null;

/**
 * Variants a provider lists in `GET /api/model` but its gateway rejects at
 * inference time. Known case: hundsun_ai lists `medium`, yet its gateway
 * refuses it. These are hidden from `GET /models` and refused by variant
 * validation for that provider only (other providers are untouched).
 */
const BLOCKED_VARIANTS: Record<string, readonly string[]> = {
  hundsun_ai: ['medium'],
};

function isBlockedVariant(providerID: string, variantID: string): boolean {
  const blocked = BLOCKED_VARIANTS[providerID];
  return Array.isArray(blocked) && blocked.includes(variantID);
}

function filterBlockedVariants(providerID: string, variants: Array<{ id: string }>): Array<{ id: string }> {
  return variants.filter((variant) => !isBlockedVariant(providerID, variant.id));
}

function normalizeVariants(value: unknown): Array<{ id: string }> {
  if (!Array.isArray(value)) return [];
  const out: Array<{ id: string }> = [];
  for (const item of value) {
    if (typeof item === 'string' && item) out.push({ id: item });
    else if (item && typeof item === 'object' && !Array.isArray(item)) {
      const id = (item as { id?: unknown }).id;
      if (typeof id === 'string' && id) out.push({ id });
    }
  }
  return out;
}

async function fetchModels(directory: string, force = false): Promise<ModelInfo[]> {
  const now = Date.now();
  if (!force && modelsCache && modelsCache.directory === directory && now - modelsCache.at < MODELS_TTL_MS) {
    return modelsCache.models;
  }
  const query = new URLSearchParams({ 'location[directory]': directory });
  const response = await ocRequest('GET', `/api/model?${query.toString()}`);
  const data = (response as { data?: unknown } | null)?.data ?? response;
  if (!Array.isArray(data)) {
    throw new OcError('opencode-bad-response', 502, `OpenCode 模型列表返回格式异常: ${JSON.stringify(response).slice(0, 300)}`);
  }
  const models: ModelInfo[] = [];
  for (const item of data) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const record = item as Record<string, unknown>;
    const providerID = typeof record.providerID === 'string' ? record.providerID : '';
    const id = typeof record.id === 'string' ? record.id : typeof record.modelID === 'string' ? record.modelID : '';
    if (!providerID || !id) continue;
    if (record.enabled === false) continue;
    const name = typeof record.name === 'string' && record.name ? record.name : id;
    models.push({ providerID, id, name, variants: filterBlockedVariants(providerID, normalizeVariants(record.variants)) });
  }
  modelsCache = { at: now, directory, models };
  return models;
}

/** Validates `{providerID, id, variant?}` against `GET /api/model`. */
async function validateModel(raw: unknown, directory: string): Promise<NodeModel> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new HttpError(400, 'invalid-model', 'model 必须是 {providerID, id, variant?} 对象');
  }
  const record = raw as Record<string, unknown>;
  const providerID = typeof record.providerID === 'string' ? record.providerID.trim() : '';
  const id = typeof record.id === 'string' ? record.id.trim() : '';
  if (!providerID || !id) throw new HttpError(400, 'invalid-model', 'model 缺少 providerID 或 id');
  const models = await fetchModels(directory);
  const info = models.find((item) => item.providerID === providerID && item.id === id);
  if (!info) throw new HttpError(400, 'invalid-model', `模型不存在: ${providerID}/${id}`);
  let variant: string | undefined;
  if (record.variant !== undefined && record.variant !== null && record.variant !== '') {
    if (typeof record.variant !== 'string') {
      throw new HttpError(400, 'invalid-variant', 'variant 必须是字符串');
    }
    // Explicit refusal (not only "missing from the filtered list") so the
    // gateway-rejected variant stays a 400 invalid-variant on every write path.
    if (isBlockedVariant(providerID, record.variant)) {
      throw new HttpError(400, 'invalid-variant', `模型 ${providerID}/${id} 不支持档位: ${record.variant}`);
    }
    if (!info.variants.some((item) => item.id === record.variant)) {
      throw new HttpError(400, 'invalid-variant', `模型 ${providerID}/${id} 不支持档位: ${record.variant}`);
    }
    variant = record.variant;
  }
  return variant ? { providerID, id, variant } : { providerID, id };
}

// ---------------------------------------------------------------------------
// Agents (`GET /api/agent` via the desktop proxy) = Blueprint node types
//
// Actual response shape (verified against the running OpenCode):
//   { location, data: [{ id, name, system, mode, hidden, permissions, ... }] }
// Only `id` and `name` are kept. Built-in plumbing agents are hidden from the
// list and refused on write (see INTERNAL_AGENTS).
// ---------------------------------------------------------------------------

const AGENTS_TTL_MS = 30_000;
let agentsCache: { at: number; directory: string; agents: AgentInfo[] } | null = null;

/**
 * Built-in OpenCode agents that are internal plumbing rather than a node type
 * the user should pick: context compaction, session title generation, session
 * summarising and OpenChamber's own private review. Explicit list (not the
 * `hidden` flag from /api/agent) so a new plumbing agent is a conscious change.
 */
const INTERNAL_AGENTS: readonly string[] = ['compaction', 'title', 'summary', 'openchamber-private-review'];

function isInternalAgent(id: string): boolean {
  return INTERNAL_AGENTS.includes(id);
}

async function fetchAgents(directory: string, force = false): Promise<AgentInfo[]> {
  const now = Date.now();
  if (!force && agentsCache && agentsCache.directory === directory && now - agentsCache.at < AGENTS_TTL_MS) {
    return agentsCache.agents;
  }
  const query = new URLSearchParams({ 'location[directory]': directory });
  const response = await ocRequest('GET', `/api/agent?${query.toString()}`);
  const data = (response as { data?: unknown } | null)?.data ?? response;
  if (!Array.isArray(data)) {
    throw new OcError('opencode-bad-response', 502, `OpenCode agent 列表返回格式异常: ${JSON.stringify(response).slice(0, 300)}`);
  }
  const agents: AgentInfo[] = [];
  for (const item of data) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const record = item as Record<string, unknown>;
    const id = typeof record.id === 'string' ? record.id.trim() : '';
    if (!id || isInternalAgent(id)) continue;
    const name = typeof record.name === 'string' && record.name ? record.name : id;
    agents.push({ id, name });
  }
  // An empty result can come from a cold directory (`/api/agent` returns []
  // the first time a never-opened project directory is queried): never cache
  // it, so the next request fetches again instead of serving "no agents" for
  // the whole TTL.
  if (agents.length > 0) {
    agentsCache = { at: now, directory, agents };
  } else if (agentsCache && agentsCache.directory === directory) {
    agentsCache = null;
  }
  return agents;
}

/**
 * Validates that `raw` is an agent id from `GET /api/agent` and not one of the
 * internal plumbing agents. Returns the trimmed id.
 */
async function validateAgent(raw: unknown, directory: string): Promise<string> {
  if (typeof raw !== 'string' || !raw.trim()) {
    throw new HttpError(400, 'invalid-agent', 'agent 必须是 agent id 字符串');
  }
  const id = raw.trim();
  if (isInternalAgent(id)) {
    throw new HttpError(400, 'invalid-agent', `内部 agent 不可用作节点类型: ${id}`);
  }
  const agents = await fetchAgents(directory);
  if (!agents.some((item) => item.id === id)) {
    throw new HttpError(400, 'invalid-agent', `agent 不存在: ${id}`);
  }
  return id;
}

// ---------------------------------------------------------------------------
// Persistent store
// ---------------------------------------------------------------------------

function sanitizeStoredModel(value: unknown): NodeModel | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const providerID = typeof record.providerID === 'string' ? record.providerID : '';
  const id = typeof record.id === 'string' ? record.id : '';
  if (!providerID || !id) return null;
  const variant = typeof record.variant === 'string' && record.variant ? record.variant : undefined;
  return variant ? { providerID, id, variant } : { providerID, id };
}

/**
 * Accepts only `{x:number, y:number}` with finite numbers (JSON has no NaN, but
 * `null` / strings / missing fields all reject). Returns null for anything else.
 */
function sanitizePosition(value: unknown): NodePosition | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const { x, y } = record;
  if (typeof x !== 'number' || !Number.isFinite(x) || typeof y !== 'number' || !Number.isFinite(y)) return null;
  return { x, y };
}

function sanitizeNode(value: unknown): StoredNode | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as Record<string, unknown>;
  if (typeof record.id !== 'string' || !record.id) return null;
  const model = sanitizeStoredModel(record.model);
  // Legacy nodes have no `agent` field: they fall back to the default type.
  const agent = typeof record.agent === 'string' && record.agent.trim() ? record.agent.trim() : DEFAULT_AGENT;
  // Legacy nodes have no `position` field (and an invalid one is ignored): they render on auto layout.
  const position = sanitizePosition(record.position);
  const number =
    typeof record.number === 'number' && Number.isInteger(record.number) && record.number > 0 ? record.number : undefined;
  const description = typeof record.description === 'string' ? record.description : undefined;
  const hasRun = record.hasRun === true ? true : undefined;
  const seenRelationKey = typeof record.seenRelationKey === 'string' && record.seenRelationKey ? record.seenRelationKey : undefined;
  const lastNote = typeof record.lastNote === 'string' && record.lastNote ? record.lastNote : undefined;
  const flag = record.flag === 0 || record.flag === 1 || record.flag === 2 ? record.flag : undefined;
  return {
    id: record.id,
    title: typeof record.title === 'string' ? record.title : record.id,
    prompt: typeof record.prompt === 'string' ? record.prompt : '',
    parentId: typeof record.parentId === 'string' && record.parentId ? record.parentId : null,
    sessionId: typeof record.sessionId === 'string' && record.sessionId ? record.sessionId : null,
    createdAt: typeof record.createdAt === 'number' ? record.createdAt : Date.now(),
    ...(typeof record.directory === 'string' ? { directory: record.directory } : {}),
    ...(model ? { model } : {}),
    ...(position ? { position } : {}),
    agent,
    ...(number !== undefined ? { number } : {}),
    ...(description !== undefined ? { description } : {}),
    ...(hasRun !== undefined ? { hasRun } : {}),
    ...(seenRelationKey !== undefined ? { seenRelationKey } : {}),
    ...(lastNote !== undefined ? { lastNote } : {}),
    ...(flag !== undefined ? { flag } : {}),
  };
}

function sanitizeTrashNode(value: unknown): TrashedNode | null {
  const node = sanitizeNode(value);
  if (!node) return null;
  const deletedAt = (value as { deletedAt?: unknown }).deletedAt;
  return {
    ...node,
    deletedAt: typeof deletedAt === 'number' && Number.isFinite(deletedAt) ? deletedAt : Date.now(),
  };
}

/** Directory a node belongs to (legacy nodes without `directory` count under DEFAULT_DIRECTORY). */
function nodeDirectory(node: { directory?: string }): string {
  return node.directory ?? DEFAULT_DIRECTORY;
}

function sanitizeRecordList<T>(value: unknown): T[] {
  if (!Array.isArray(value)) return [];
  const out: T[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const record = item as Record<string, unknown>;
    if (typeof record.id !== 'string' || !record.id) continue;
    out.push(record as unknown as T);
  }
  return out;
}

/**
 * Allocates numbers to legacy nodes/trash items that have none and lifts each
 * directory's sequence above every already-used number (nodes, trash and
 * proposal-reserved numbers). Mutates `store` and returns whether it changed.
 */
function ensureNumbering(store: StoreFile): boolean {
  let changed = false;
  if (!store.numberSeq || typeof store.numberSeq !== 'object') {
    store.numberSeq = {};
    changed = true;
  }
  const seq = store.numberSeq;
  const bump = (dir: string, value: number): void => {
    if (!Number.isInteger(value) || value <= 0) return;
    if ((seq[dir] ?? 0) < value) {
      seq[dir] = value;
      changed = true;
    }
  };
  for (const node of store.nodes) {
    const n = node.number;
    if (typeof n === 'number') bump(nodeDirectory(node), n);
  }
  for (const node of store.trash) {
    const n = node.number;
    if (typeof n === 'number') bump(nodeDirectory(node), n);
  }
  for (const proposal of store.proposals) {
    if (!proposal || !Array.isArray(proposal.items)) continue;
    const dir = typeof proposal.directory === 'string' && proposal.directory ? proposal.directory : DEFAULT_DIRECTORY;
    for (const item of proposal.items) {
      if (item && item.kind === 'new' && typeof item.nodeNumber === 'number') bump(dir, item.nodeNumber);
    }
  }
  for (const node of store.nodes) {
    if (typeof node.number === 'number' && node.number > 0) continue;
    const dir = nodeDirectory(node);
    seq[dir] = (seq[dir] ?? 0) + 1;
    node.number = seq[dir];
    changed = true;
  }
  for (const node of store.trash) {
    if (typeof node.number === 'number' && node.number > 0) continue;
    const dir = nodeDirectory(node);
    seq[dir] = (seq[dir] ?? 0) + 1;
    node.number = seq[dir];
    changed = true;
  }
  return changed;
}

function loadStore(): StoreFile {
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Record<string, unknown> | null;
    if (parsed && Array.isArray(parsed.nodes)) {
      const nodes = parsed.nodes.map(sanitizeNode).filter((node): node is StoredNode => node !== null);
      // Legacy stores have no `trash` field: treat it as empty. A node id can
      // appear at most once in the trash.
      const trash: TrashedNode[] = [];
      const seen = new Set<string>();
      if (Array.isArray(parsed.trash)) {
        for (const item of parsed.trash) {
          const trashed = sanitizeTrashNode(item);
          if (!trashed || seen.has(trashed.id)) continue;
          seen.add(trashed.id);
          trash.push(trashed);
        }
      }
      const numberSeqRaw = parsed.numberSeq && typeof parsed.numberSeq === 'object' && !Array.isArray(parsed.numberSeq)
        ? (parsed.numberSeq as Record<string, unknown>)
        : {};
      const numberSeq: Record<string, number> = {};
      for (const [dir, value] of Object.entries(numberSeqRaw)) {
        if (typeof value === 'number' && Number.isInteger(value) && value > 0) numberSeq[dir] = value;
      }
      const store: StoreFile = {
        version: 1,
        nodes,
        trash,
        settings: sanitizeSettings(parsed.settings),
        numberSeq,
        proposalSeq: typeof parsed.proposalSeq === 'number' && Number.isInteger(parsed.proposalSeq) && parsed.proposalSeq >= 0 ? parsed.proposalSeq : 0,
        noteSeq: typeof parsed.noteSeq === 'number' && Number.isInteger(parsed.noteSeq) && parsed.noteSeq >= 0 ? parsed.noteSeq : 0,
        proposals: sanitizeRecordList<Proposal>(parsed.proposals),
        notes: sanitizeRecordList<Note>(parsed.notes),
        receipts: sanitizeRecordList<Receipt>(parsed.receipts),
      };
      // Legacy stores have none of the new arrays/sequences: keep sane defaults.
      for (const item of store.proposals) {
        if (!Array.isArray(item.items)) item.items = [];
        if (typeof item.status !== 'string') item.status = 'pending';
        if (typeof item.directory !== 'string' || !item.directory) item.directory = DEFAULT_DIRECTORY;
      }
      for (const note of store.notes) {
        if (typeof note.status !== 'string') note.status = 'void';
        if (typeof note.reply !== 'boolean') note.reply = false;
      }
      for (const receipt of store.receipts) {
        if (typeof receipt.status !== 'string') receipt.status = 'pending';
        if (receipt.kind !== 'answer' && receipt.kind !== 'confirm') receipt.kind = 'answer';
      }
      // Lift sequences above stored max (old stores have no sequences at all).
      let maxProposal = store.proposalSeq;
      for (const p of store.proposals) if (typeof p.number === 'number' && p.number > maxProposal) maxProposal = p.number;
      if (maxProposal !== store.proposalSeq) store.proposalSeq = maxProposal;
      let maxNote = store.noteSeq;
      for (const n of store.notes) if (typeof n.number === 'number' && n.number > maxNote) maxNote = n.number;
      if (maxNote !== store.noteSeq) store.noteSeq = maxNote;
      const numberingChanged = ensureNumbering(store);
      if (numberingChanged) {
        try {
          saveStore(store);
        } catch {
          // A read-only store still serves the in-memory numbers.
        }
      }
      return store;
    }
  } catch {
    // Missing or corrupt file: start empty.
  }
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
    receipts: [],
  };
}

let saveStoreCounter = 0;

function sleepSync(ms: number): void {
  try {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
  } catch {
    /* ignore: best-effort wait only */
  }
}

/**
 * Atomic write of the store. On Windows `rename` over an existing file fails
 * with EPERM/EACCES/EBUSY while another process (tests, editors) momentarily
 * reads it, so retry a few times and fall back to an in-place overwrite.
 */
function saveStore(store: StoreFile): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const text = JSON.stringify(store, null, 2);
  saveStoreCounter = (saveStoreCounter + 1) % 1_000_000;
  const tmp = `${STORE_FILE}.${process.pid}.${saveStoreCounter}.tmp`;
  fs.writeFileSync(tmp, text, 'utf8');
  for (let attempt = 0; attempt < 10; attempt += 1) {
    try {
      fs.renameSync(tmp, STORE_FILE);
      return;
    } catch (error) {
      const code = (error as NodeJS.ErrnoException | null)?.code;
      if (code !== 'EPERM' && code !== 'EACCES' && code !== 'EBUSY') {
        try {
          fs.unlinkSync(tmp);
        } catch {
          /* ignore */
        }
        throw error;
      }
      sleepSync(15);
    }
  }
  try {
    fs.writeFileSync(STORE_FILE, text, 'utf8');
  } finally {
    try {
      fs.unlinkSync(tmp);
    } catch {
      /* ignore */
    }
  }
}

function receiptCountFor(receipts: Receipt[] | undefined, nodeId: string): number {
  if (!Array.isArray(receipts)) return 0;
  let count = 0;
  for (const receipt of receipts) {
    if (receipt && receipt.nodeId === nodeId && receipt.status === 'pending') count += 1;
  }
  return count;
}

/** Kind of the newest pending receipt of a node (null when it has none). */
function receiptKindFor(receipts: Receipt[] | undefined, nodeId: string): ReceiptKind | null {
  if (!Array.isArray(receipts)) return null;
  let kind: ReceiptKind | null = null;
  for (const receipt of receipts) {
    if (receipt && receipt.nodeId === nodeId && receipt.status === 'pending') kind = receipt.kind;
  }
  return kind;
}

function nodeFlagValue(flag: StoredNode['flag']): 0 | 1 | 2 {
  return flag === 1 || flag === 2 ? flag : 0;
}

function publicNode(node: StoredNode, status: NodeStatus, receipts?: Receipt[]): PublicNode {
  const pend = pendingFor(node.sessionId);
  const number = typeof node.number === 'number' && node.number > 0 ? node.number : 0;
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
    description: node.description ?? '',
    hasRun: node.hasRun === true,
    lastNote: node.lastNote ?? '',
    receiptCount: receiptCountFor(receipts, node.id),
    receiptKind: receiptKindFor(receipts, node.id),
    flag: nodeFlagValue(node.flag),
  };
}

/** Last path segment of a directory (`C:\a\b` -> `b`); used as the project name. */
function directoryBasename(dir: string): string {
  const norm = dir.replace(/[\\/]+$/, '');
  if (!norm) return dir;
  const idx = Math.max(norm.lastIndexOf('\\'), norm.lastIndexOf('/'));
  const name = idx >= 0 ? norm.slice(idx + 1) : norm;
  return name || norm;
}

/** One entry of `GET /projects`. */
type ProjectInfo = { directory: string; name: string; nodeCount: number };

/**
 * GET /projects[?current=<abs>]
 *
 * Aggregates the canvas nodes (`store.nodes`, never the recycle bin) by their
 * stored `directory`: `{ projects: [{ directory, name, nodeCount }] }` with
 * `name` = directory basename and `nodeCount` descending (ties broken by
 * directory path for a stable order). Legacy nodes without a stored directory
 * count under DEFAULT_DIRECTORY — the directory they were created in.
 * The optional `?current=<abs>` query adds the caller's current project even
 * when it has no nodes (nodeCount 0).
 */
function handleProjects(res: http.ServerResponse, url: URL): void {
  const store = loadStore();
  const counts = new Map<string, number>();
  for (const node of store.nodes) {
    const dir = node.directory ?? DEFAULT_DIRECTORY;
    counts.set(dir, (counts.get(dir) ?? 0) + 1);
  }
  const current = (url.searchParams.get('current') ?? '').trim();
  if (current) counts.set(current, counts.get(current) ?? 0);
  const projects: ProjectInfo[] = [...counts.entries()]
    .map(([directory, nodeCount]) => ({ directory, name: directoryBasename(directory), nodeCount }))
    .sort(
      (a, b) =>
        b.nodeCount - a.nodeCount ||
        (a.directory < b.directory ? -1 : a.directory > b.directory ? 1 : 0),
    );
  sendJson(res, 200, { projects });
}

/** Shape returned by `GET /trash`. */
function publicTrashNode(node: TrashedNode): {
  id: string;
  number: number;
  numberLabel: string;
  title: string;
  prompt: string;
  parentId: string | null;
  sessionId: string | null;
  model: NodeModel | null;
  createdAt: number;
  deletedAt: number;
} {
  const number = typeof node.number === 'number' && node.number > 0 ? node.number : 0;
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
    deletedAt: node.deletedAt,
  };
}

/**
 * `waiting` (unanswered permission/form) wins over everything, then the active
 * session list from OpenCode, then the event-stream busy flag as a correction
 * (it can report "busy" before /api/session/active catches up), then a recorded
 * failure, then idle.
 */
function statusFor(node: StoredNode, active: Set<string>): NodeStatus {
  if (!node.sessionId) return 'idle';
  if (pendingFor(node.sessionId).length > 0) return 'waiting';
  if (active.has(node.sessionId)) return 'running';
  if (sseBusy.get(node.sessionId) === true) return 'running';
  if (errorFor(node.sessionId)) return 'error';
  return 'idle';
}

function newNodeId(): string {
  return `node-${crypto.randomBytes(6).toString('hex')}`;
}

// ---------------------------------------------------------------------------
// Blueprint 2.0 parenting: node numbers, 分工表 file protocol, injection
// blocks, proposals (propose_nodes), notes (pass_note) and receipts (答/定)
// ---------------------------------------------------------------------------

function nodeLabel(node: { number?: number; title?: string }): string {
  return `N${node.number ?? 0}「${node.title ?? ''}」`;
}

function oneLine(text: string | undefined): string {
  return String(text ?? '').replace(/\s+/g, ' ').trim();
}

/** Parses an existing node reference: `N3`, `n3` or `3` → 3; anything else → null. */
function parseNodeNumber(raw: unknown): number | null {
  const text = String(raw ?? '').trim();
  const match = /^[Nn]?(\d+)$/.exec(text);
  if (!match) return null;
  const value = Number(match[1]);
  return Number.isInteger(value) && value > 0 ? value : null;
}

/** Finds a visible node by number within the given directory (fallback: unique across all directories). */
function findNodeByNumber(store: StoreFile, directory: string | null | undefined, value: number): StoredNode | null {
  const dir = directory ?? DEFAULT_DIRECTORY;
  const inDir = store.nodes.filter((node) => nodeDirectory(node) === dir && node.number === value);
  if (inDir.length >= 1) return inDir[0];
  const anywhere = store.nodes.filter((node) => node.number === value);
  return anywhere.length === 1 ? anywhere[0] : null;
}

/** Resolves a node reference: an id (compat) or a node number (`N3` / `3`) within `directory`. */
function resolveNodeRef(store: StoreFile, directory: string | null | undefined, raw: unknown): StoredNode | null {
  const text = String(raw ?? '').trim();
  if (!text) return null;
  const byId = store.nodes.find((node) => node.id === text);
  if (byId) return byId;
  const parsed = parseNodeNumber(text);
  if (parsed === null) return null;
  return findNodeByNumber(store, directory, parsed);
}

function nodesForDirectory(store: StoreFile, directory: string): StoredNode[] {
  return store.nodes.filter((node) => nodeDirectory(node) === directory);
}

/** Direct parent of `node` on the visible canvas (null when root or parent is gone/trashed). */
function directParentOf(store: StoreFile, node: StoredNode): StoredNode | null {
  if (!node.parentId) return null;
  return store.nodes.find((item) => item.id === node.parentId) ?? null;
}

/** Visible children of `node` in creation order (array order). */
function directChildrenOf(store: StoreFile, node: StoredNode): StoredNode[] {
  return store.nodes.filter((item) => item.parentId === node.id && item.id !== node.id);
}

/** Sorted labels for `位置Of` lines: `N1「甲」、N2「乙」` or `无`. */
function labelList(nodes: Array<StoredNode | null | undefined>): string {
  const list = nodes
    .filter((node): node is StoredNode => !!node)
    .sort((a, b) => (a.number ?? 0) - (b.number ?? 0))
    .map((node) => `N${node.number ?? 0}「${oneLine(node.title)}」`);
  return list.length ? list.join('、') : '无';
}

/**
 * `看得到.js` 的 位置Of（本扩展是单父树，没有并行母组）：
 * 当前节点 / 直接上游 / 并行伙伴 / 直接下游 四行。
 */
function positionOf(store: StoreFile, node: StoredNode): string {
  const parent = directParentOf(store, node);
  const children = directChildrenOf(store, node);
  return [
    `当前节点 ${labelList([node])}`,
    `直接上游 ${labelList([parent])}`,
    `并行伙伴 无`,
    `直接下游 ${labelList(children)}`,
  ].join('\n');
}

/**
 * `分工表.js` 的 分工表文字，按目录过滤可见节点，按 parentId 树排，
 * 每个节点一行：缩进 + `- N1「名字」（类型，接在 N0「父」后面）：近况或简介`。
 */
function divisionTableText(store: StoreFile, directory: string): string {
  const nodes = nodesForDirectory(store, directory);
  if (nodes.length === 0) return '';
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const lines: string[] = [];
  const visited = new Set<string>();
  const childrenOf = new Map<string | null, StoredNode[]>();
  for (const node of nodes) {
    const parentId = node.parentId && byId.has(node.parentId) && node.parentId !== node.id ? node.parentId : null;
    const list = childrenOf.get(parentId) ?? [];
    list.push(node);
    childrenOf.set(parentId, list);
  }
  const place = (node: StoredNode, depth: number): void => {
    if (visited.has(node.id)) return;
    visited.add(node.id);
    const parent = directParentOf(store, node);
    const parentSuffix = parent ? `，接在 ${labelList([parent])}后面` : '';
    const type = node.agent || DEFAULT_AGENT;
    const summary = oneLine(node.lastNote) || oneLine(node.description);
    lines.push(`${'  '.repeat(depth)}- ${nodeLabel(node)}（${type}${parentSuffix}）${summary ? `：${summary}` : ''}`);
    for (const child of childrenOf.get(node.id) ?? []) place(child, depth + 1);
  };
  for (const rootNode of childrenOf.get(null) ?? []) place(rootNode, 0);
  // Guard against a broken parent cycle: show any leftover node once at the root.
  for (const node of nodes) if (!visited.has(node.id)) place(node, 0);
  return lines.join('\n');
}

/** Relative path of a node's task file inside its project directory (POSIX form for prompts). */
function nodeFileRel(number: number): string {
  return `.blueprint/节点/N${number}.md`;
}

function nodeFilePath(directory: string, number: number): string {
  return path.join(directory, '.blueprint', '节点', `N${number}.md`);
}

/** Reads `.blueprint/节点/N<number>.md` (falling back to `N<number>-名字.md`), '' when absent. */
function readNodeFile(directory: string, number: number): string {
  const dir = path.join(directory, '.blueprint', '节点');
  try {
    const exact = path.join(dir, `N${number}.md`);
    if (fs.existsSync(exact)) return fs.readFileSync(exact, 'utf8').trim();
    const prefix = `N${number}`;
    const names = fs
      .readdirSync(dir)
      .filter((name) => name.endsWith('.md') && name.startsWith(prefix) && !/^\d/.test(name.slice(prefix.length)))
      .sort();
    if (names.length) return fs.readFileSync(path.join(dir, names[0]), 'utf8').trim();
  } catch {
    // missing directory/file
  }
  return '';
}

/** `.blueprint/项目记忆.md` path for a project directory (resolved, never relative). */
function projectMemoryFile(directory: string): string {
  return path.join(path.resolve(directory || DEFAULT_DIRECTORY), '.blueprint', '项目记忆.md');
}

/** Reads `.blueprint/项目记忆.md` (content + mtime) when present. */
function readProjectMemory(directory: string): { content: string; at: number } | null {
  try {
    const file = projectMemoryFile(directory);
    const stat = fs.statSync(file);
    const content = fs.readFileSync(file, 'utf8').trim();
    return content ? { content, at: stat.mtimeMs } : null;
  } catch {
    return null;
  }
}

/** Max characters accepted by `PUT /project-memory` (brief). */
const PROJECT_MEMORY_MAX = 20000;

/** Local time string (`YYYY-MM-DD HH:mm:ss`) used for 决策记录 entries. */
function localTimeString(ms = Date.now()): string {
  const d = new Date(ms);
  const p = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

/**
 * Appends one decision-record entry to `<directory>/.blueprint/决策记录.md`.
 * `entryLines[0]` is the entry heading; the rest become `- ` bullets. The file
 * is only appended to (created with a `# 决策记录` heading the first time), so
 * earlier content is never lost. Never throws: a failed write only logs.
 */
async function appendDecisionRecord(directory: string, entryLines: string[]): Promise<void> {
  try {
    const dir = path.resolve(directory || DEFAULT_DIRECTORY);
    const file = path.join(dir, '.blueprint', '决策记录.md');
    await fs.promises.mkdir(path.dirname(file), { recursive: true });
    let head = '';
    let gap = '';
    try {
      const stat = await fs.promises.stat(file);
      if (stat.size === 0) {
        head = '# 决策记录\n\n';
      } else {
        const existing = await fs.promises.readFile(file, 'utf8');
        if (existing && !existing.endsWith('\n\n')) gap = existing.endsWith('\n') ? '\n' : '\n\n';
      }
    } catch {
      head = '# 决策记录\n\n';
    }
    const title = String(entryLines[0] ?? '');
    const lines = [`## ${localTimeString()} ${title}`];
    for (const line of entryLines.slice(1)) {
      lines.push(`- ${String(line).replace(/\r?\n/g, '\n  ')}`);
    }
    const block = `${lines.join('\n')}\n\n`;
    await fs.promises.appendFile(file, `${head}${gap}${block}`, 'utf8');
  } catch (error) {
    console.warn(`[blueprint] 决策记录写入失败 (${directory}): ${messageOf(error)}`);
  }
}

/** Reads `.blueprint/决策记录.md`; '' when absent or blank. */
function readDecisionLog(directory: string): string {
  try {
    const file = path.join(path.resolve(directory || DEFAULT_DIRECTORY), '.blueprint', '决策记录.md');
    return fs.readFileSync(file, 'utf8').trim();
  } catch {
    return '';
  }
}

const DECISION_LOG_PROMPT_MAX = 4000;

/** Prompt copy of the decision log: kept whole up to 4000 chars, else the tail (newest entries). */
function decisionLogForPrompt(text: string): string {
  const chars = Array.from(text);
  if (chars.length <= DECISION_LOG_PROMPT_MAX) return text;
  return `（记录较长，仅保留末尾约 ${DECISION_LOG_PROMPT_MAX} 字）\n${chars.slice(-DECISION_LOG_PROMPT_MAX).join('')}`;
}

/** `GET /project-memory?directory=<abs>` → `{ ok, directory, content, exists }`. */
async function handleGetProjectMemory(res: http.ServerResponse, url: URL): Promise<void> {
  const dirRaw = (url.searchParams.get('directory') ?? '').trim();
  const directory = dirRaw || DEFAULT_DIRECTORY;
  try {
    const content = await fs.promises.readFile(projectMemoryFile(directory), 'utf8');
    sendJson(res, 200, { ok: true, directory, content, exists: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException | null)?.code === 'ENOENT') {
      sendJson(res, 200, { ok: true, directory, content: '', exists: false });
      return;
    }
    throw new HttpError(500, 'project-memory-unreadable', `读取项目记忆失败: ${messageOf(error)}`);
  }
}

/** `PUT /project-memory` body `{ directory, content }` → writes `.blueprint/项目记忆.md`. */
async function handlePutProjectMemory(req: http.IncomingMessage, res: http.ServerResponse): Promise<void> {
  const body = await readJsonBody(req);
  const dirRaw = (textField(body, 'directory') ?? '').trim();
  const directory = dirRaw || DEFAULT_DIRECTORY;
  const content = body.content;
  if (typeof content !== 'string') {
    throw new HttpError(400, 'invalid-content', 'content 必须是字符串');
  }
  const length = Array.from(content).length;
  if (length > PROJECT_MEMORY_MAX) {
    throw new HttpError(400, 'content-too-long', `项目记忆不超过 ${PROJECT_MEMORY_MAX} 个字，收到 ${length} 个字`);
  }
  try {
    const file = projectMemoryFile(directory);
    await fs.promises.mkdir(path.dirname(file), { recursive: true });
    await fs.promises.writeFile(file, content, 'utf8');
  } catch (error) {
    throw new HttpError(500, 'project-memory-write-failed', `写入项目记忆失败: ${messageOf(error)}`);
  }
  sendJson(res, 200, { ok: true, directory });
}

function formatMemoryTime(ms: number): string {
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/** Writes one directory's `.blueprint/分工表.md`. Never throws (logs a warning only). */
async function writeDivisionTable(directory: string, store: StoreFile): Promise<void> {
  try {
    const dir = path.resolve(directory);
    const text = divisionTableText(store, directory);
    const file = path.join(dir, '.blueprint', '分工表.md');
    await fs.promises.mkdir(path.dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.tmp`;
    await fs.promises.writeFile(tmp, text ? `${text}\n` : '', 'utf8');
    await fs.promises.rename(tmp, file);
  } catch (error) {
    console.warn(`[blueprint] 分工表没写成 (${directory}): ${messageOf(error)}`);
  }
}

/** Rewrites the 分工表 for one directory from the current store snapshot. */
async function refreshDivisionTable(directory: string): Promise<void> {
  await writeDivisionTable(directory, loadStore());
}

function fillTemplate(template: string, values: Record<string, string>): string {
  return String(template).replace(/\{([^{}\s]+)\}/g, (whole, name: string) =>
    Object.prototype.hasOwnProperty.call(values, name) ? String(values[name] ?? '') : whole,
  );
}

/** Relation snapshot for a node: 位置Of + hash of the directory's 分工表文字. */
function relationKeyOf(store: StoreFile, node: StoredNode): string {
  const directory = nodeDirectory(node);
  const position = positionOf(store, node);
  const table = divisionTableText(store, directory);
  const hash = crypto.createHash('sha256').update(table).digest('hex').slice(0, 16);
  return `${position}\n#${hash}`;
}

function buildOpeningText(store: StoreFile, node: StoredNode): string {
  const directory = nodeDirectory(node);
  const number = node.number ?? 0;
  const nodeContent = readNodeFile(directory, number);
  const memory = readProjectMemory(directory);
  const memoryText = memory
    ? fillTemplate(PROJECT_MEMORY_BODY, { 时间: formatMemoryTime(memory.at), 内容: memory.content })
    : '';
  const body = fillTemplate(OPENING_BODY, {
    名字: node.title,
    编号: `N${number}`,
    类型: node.agent || DEFAULT_AGENT,
    位置: `【当前关系】\n${positionOf(store, node)}`,
    文件夹: path.resolve(directory),
    分工表: divisionTableText(store, directory),
    节点文件: nodeContent || '（还没有写给你的文件）',
    项目记忆: memoryText,
  })
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  const table = divisionTableText(store, directory);
  const tableBlock = table ? `\n\n【分工表】\n${table}` : '';
  const decisionLog = readDecisionLog(directory);
  const decisionBlock = decisionLog ? `\n\n【决策记录】\n${decisionLogForPrompt(decisionLog)}` : '';
  return `【开场】\n${body}${decisionBlock}${tableBlock}`;
}

function buildRelationChangedText(store: StoreFile, node: StoredNode): string {
  const position = positionOf(store, node);
  const body = fillTemplate(RELATION_CHANGED_TEMPLATE, { 位置: position });
  const head = body.includes(position) ? body : [body, position].filter(Boolean).join('\n\n');
  const table = divisionTableText(store, nodeDirectory(node));
  return `【当前关系】\n【结构变了】\n${head}${table ? `\n\n【分工表】\n${table}` : ''}`;
}

/**
 * Sends one prompt to a node's session with the original Blueprint injection:
 *  - first prompt to this node (seenRelationKey unset) → 【开场】 first;
 *  - afterwards, when the relation snapshot changed → 【结构变了】 first;
 *  - `coreText` follows after a blank line.
 * `delivery` ('steer' etc.) is passed through when set.
 * On success the node's seenRelationKey is updated to the snapshot that was sent.
 */
async function sendPromptToNode(nodeId: string, coreText: string, opts: { delivery?: string } = {}): Promise<void> {
  const store = loadStore();
  const node = store.nodes.find((item) => item.id === nodeId);
  if (!node) throw new HttpError(404, 'node-not-found', `节点不存在: ${nodeId}`);
  if (!node.sessionId) throw new HttpError(400, 'no-session', '节点没有关联的 OpenCode 会话');
  const sessionId = node.sessionId;
  const relationKey = relationKeyOf(store, node);
  const parts: string[] = [];
  if (!node.seenRelationKey) {
    parts.push(buildOpeningText(store, node));
  } else if (node.seenRelationKey !== relationKey) {
    parts.push(buildRelationChangedText(store, node));
  }
  parts.push(coreText);
  const text = parts.join('\n\n');
  clearSessionError(sessionId);
  try {
    const payload: Record<string, unknown> = { text };
    if (opts.delivery) payload.delivery = opts.delivery;
    await ocRequest('POST', sessionPath(sessionId, '/prompt'), payload);
  } catch (error) {
    setSessionError(sessionId, messageOf(error));
    throw error;
  }
  // Sending a prompt starts a new turn on the event stream: allow the next idle to be handled.
  idleHandled.delete(sessionId);
  markNodeFields(nodeId, { seenRelationKey: relationKey });
}

/** Reload-modify-save one node's stored fields (keeps concurrent changes to other fields). */
function markNodeFields(nodeId: string, patch: Partial<StoredNode>): void {
  try {
    const fresh = loadStore();
    const target = fresh.nodes.find((item) => item.id === nodeId);
    if (!target) return;
    Object.assign(target, patch);
    saveStore(fresh);
  } catch (error) {
    console.warn(`[blueprint] node state not saved (${nodeId}): ${messageOf(error)}`);
  }
}

/** Session id of a running node: OpenCode's active list first, then the SSE busy flag. */
async function isSessionRunning(sessionId: string): Promise<boolean> {
  if (sseBusy.get(sessionId) === true) return true;
  try {
    const active = await fetchActiveSessions();
    return active.has(sessionId);
  } catch {
    return false;
  }
}

/** System-initiated delivery to a node: steer when running, plain prompt when idle. */
async function sendToNode(node: StoredNode, coreText: string): Promise<void> {
  if (!node.sessionId) throw new HttpError(400, 'no-session', '节点没有关联的 OpenCode 会话');
  const running = await isSessionRunning(node.sessionId);
  await sendPromptToNode(node.id, coreText, running ? { delivery: 'steer' } : {});
}

// --- receipts helpers --------------------------------------------------------

function pendingReceiptsFor(store: StoreFile, nodeId: string): Receipt[] {
  return store.receipts.filter((receipt) => receipt.nodeId === nodeId && receipt.status === 'pending');
}

/** Marks every pending receipt of a node as answered/acked; returns how many changed. */
function settleReceipts(store: StoreFile, nodeId: string, status: ReceiptStatus, replyText?: string): number {
  let changed = 0;
  const now = Date.now();
  for (const receipt of store.receipts) {
    if (receipt.nodeId !== nodeId || receipt.status !== 'pending') continue;
    receipt.status = status;
    receipt.answeredAt = now;
    if (replyText !== undefined) receipt.replyText = replyText;
    changed += 1;
  }
  return changed;
}

// --- activity/turn-end tracking ---------------------------------------------

/** `session.idle` already handled since the last busy/start/prompt for this session. */
const idleHandled = new Set<string>();

/** Marks the session busy again so the next turn end is processed once. */
function markTurnActivity(sessionId: string | null | undefined): void {
  if (sessionId) idleHandled.delete(sessionId);
}

/**
 * Runs the turn-end hook once per turn. Triggered by `session.execution.succeeded`
 * (what OpenCode v2 actually pushes at turn end) and, for older hosts that still
 * send it, by `session.idle`; whichever arrives first wins and the other is ignored
 * until `session.execution.started` / a prompt we send clears the marker.
 * Failed and interrupted turns never call this.
 */
function triggerTurnEnd(sessionId: string): void {
  if (idleHandled.has(sessionId)) return;
  idleHandled.add(sessionId);
  void handleNodeTurnEnd(sessionId).catch((error: unknown) => {
    console.error(`[blueprint] turn-end handling failed for ${sessionId}: ${messageOf(error)}`);
  });
}

function availableAgentsText(agents: AgentInfo[]): string {
  if (!agents.length) return '当前没有可用 Agent，请用户在「Agent 选择」检查。仍可改名或删除已有节点。';
  return agents.map((agent) => `- ${agent.name}（type=${agent.id} · 沿用 Agent 默认模型）`).join('\n');
}

function tailChars(text: string, max: number): string {
  const chars = Array.from(text);
  return chars.length > max ? `${chars.slice(0, max).join('')}……` : text;
}

/** Paragraphs of a text (split on blank lines), trimmed, empty removed. */
function paragraphsOf(text: string): string[] {
  return String(text ?? '')
    .split(/\r?\n\s*\r?\n/)
    .map((part) => part.trim())
    .filter(Boolean);
}

/** Last assistant message text from `GET /api/session/{sid}/message`. */
async function fetchLastAssistantText(sessionId: string): Promise<string> {
  try {
    const response = await ocRequest('GET', sessionPath(sessionId, `/message?limit=${MESSAGE_LIMIT}&order=asc`));
    const messages = cleanMessages(response);
    for (let index = messages.length - 1; index >= 0; index -= 1) {
      const message = messages[index];
      if (message.role === 'assistant' && message.text.trim()) return message.text;
    }
  } catch (error) {
    console.warn(`[blueprint] 读不到 ${sessionId} 的消息: ${messageOf(error)}`);
  }
  // Fallback: the live run buffer from the event stream.
  const live = liveBySession.get(sessionId);
  if (live?.lastRun?.text?.trim()) return live.lastRun.text;
  if (live?.current?.text?.trim()) return live.current.text;
  return '';
}

/**
 * Turn end hook (once per turn, triggered by `session.execution.succeeded` —
 * the event OpenCode v2 actually emits at the end of a turn — or by
 * `session.idle` on older hosts):
 *  - receipt (答/定) for the node, replacing any previous pending one;
 *  - lastNote (first paragraph, <=80 chars) written back and into 分工表;
 *  - reply notes (纸条) marked replied and answered to their senders.
 */
async function handleNodeTurnEnd(sessionId: string): Promise<void> {
  const initial = loadStore();
  const initialNode = initial.nodes.find((item) => item.sessionId === sessionId);
  if (!initialNode) return;
  const text = (await fetchLastAssistantText(sessionId)).trim();
  // Reload after the async message read so a concurrent store change is not overwritten.
  const store = loadStore();
  const node = store.nodes.find((item) => item.id === initialNode.id);
  if (!node) return;
  const now = Date.now();
  const firstParagraph = paragraphsOf(text)[0] ?? '';
  const lastParagraph = paragraphsOf(text).pop() ?? '';
  const kind: ReceiptKind = lastParagraph ? (/[?？]/.test(lastParagraph) ? 'answer' : 'confirm') : 'answer';
  const receiptText = clip(lastParagraph || text, 500);
  // One pending receipt per node: the new turn replaces the old pending one.
  for (const old of pendingReceiptsFor(store, node.id)) {
    old.status = 'acked';
    old.answeredAt = now;
  }
  store.receipts.push({
    id: `receipt-${crypto.randomBytes(5).toString('hex')}`,
    nodeId: node.id,
    kind,
    text: receiptText,
    createdAt: now,
    status: 'pending',
  });
  // Keep receipts bounded: drop the oldest finished ones past 500 entries.
  if (store.receipts.length > 1000) {
    const finished = store.receipts.filter((item) => item.status !== 'pending');
    const drop = new Set(finished.slice(0, finished.length - 500).map((item) => item.id));
    if (drop.size) store.receipts = store.receipts.filter((item) => !drop.has(item.id));
  }
  const note = Array.from(oneLine(firstParagraph)).slice(0, 80).join('');
  if (note) node.lastNote = note;

  // Reply notes (纸条): delivered + reply=true + not yet replied.
  const replyText = tailChars(text, NOTE_MAX * 2);
  const notesToAnswer = store.notes.filter(
    (item) => item.toNodeId === node.id && item.status === 'delivered' && item.reply === true && item.repliedAt === undefined,
  );
  const answerJobs: Array<{ fromNodeId: string; fromLabel: string; noteLabel: string; replyText: string }> = [];
  for (const item of notesToAnswer) {
    item.status = 'replied';
    item.replyText = replyText;
    item.repliedAt = now;
    const fromNode = store.nodes.find((candidate) => candidate.id === item.fromNodeId);
    if (fromNode) {
      answerJobs.push({
        fromNodeId: item.fromNodeId,
        fromLabel: nodeLabel(node),
        noteLabel: `P${item.number}`,
        replyText: replyText.trim() || '（它没说话）',
      });
    }
  }
  saveStore(store);
  await refreshDivisionTable(nodeDirectory(node));
  for (const job of answerJobs) {
    const body = fillTemplate(NOTE_ANSWER_BODY, { 谁: job.fromLabel, 号: job.noteLabel, 话: job.replyText });
    const message = `【纸条回话】\n${body}`;
    try {
      const fresh = loadStore();
      const fromNode = fresh.nodes.find((candidate) => candidate.id === job.fromNodeId);
      if (fromNode) await sendToNode(fromNode, message);
    } catch (error) {
      console.warn(`[blueprint] 纸条回话没送到 ${job.fromNodeId}: ${messageOf(error)}`);
    }
  }
}

// --- proposals ---------------------------------------------------------------

function proposalLabel(proposal: { number: number }): string {
  return `F${proposal.number}`;
}

function publicProposalItem(store: StoreFile, item: ProposalItem): Record<string, unknown> {
  const target = item.nodeId ? store.nodes.find((node) => node.id === item.nodeId) : undefined;
  return {
    key: item.key,
    kind: item.kind,
    ...(item.nodeNumber !== undefined ? { nodeNumber: item.nodeNumber, numberLabel: `N${item.nodeNumber}` } : {}),
    ...(item.nodeId ? { nodeId: item.nodeId } : {}),
    ...(item.delete ? { delete: true } : {}),
    ...(item.name !== undefined ? { name: item.name } : {}),
    ...(item.type !== undefined ? { type: item.type } : {}),
    ...(item.description !== undefined ? { description: item.description } : {}),
    ...(item.after !== undefined ? { after: item.after } : {}),
    ...(target ? { targetTitle: target.title } : {}),
  };
}

function publicProposal(store: StoreFile, proposal: Proposal): Record<string, unknown> {
  const proposer = store.nodes.find((node) => node.id === proposal.proposerNodeId);
  return {
    id: proposal.id,
    number: proposal.number,
    label: proposalLabel(proposal),
    status: proposal.status,
    proposerNodeId: proposal.proposerNodeId,
    proposerSessionId: proposal.proposerSessionId,
    ...(proposer ? { proposerNumber: proposer.number, proposerTitle: proposer.title } : {}),
    directory: proposal.directory,
    createdAt: proposal.createdAt,
    ...(proposal.decidedAt !== undefined ? { decidedAt: proposal.decidedAt } : {}),
    items: proposal.items.map((item) => publicProposalItem(store, item)),
    ...(proposal.result ? { result: proposal.result } : {}),
  };
}

/** Validates + stores a new proposal from `propose_nodes`; returns the receipt text. */
async function handleToolProposeNodes(res: http.ServerResponse, req: http.IncomingMessage): Promise<void> {
  const body = await readJsonBody(req);
  const sessionId = (textField(body, 'sessionId') ?? '').trim();
  const rawNodes = body.nodes;
  const before = loadStore();
  const proposer = sessionId ? before.nodes.find((node) => node.sessionId === sessionId) : undefined;
  if (!proposer) {
    sendJson(res, 404, { ok: false, error: '这个会话不是 Blueprint 的节点' });
    return;
  }
  const directory = nodeDirectory(proposer);
  try {
    if (!Array.isArray(rawNodes) || rawNodes.length === 0) {
      throw new HttpError(400, 'invalid-nodes', '方案里至少要有一个节点');
    }
    const agents = await fetchAgents(directory);
    const agentIds = new Set(agents.map((agent) => agent.id));
    // Check description length first, like 分工工具.js 摆方案.
    const tooLong = rawNodes
      .filter((item) => Array.from(String((item as { description?: unknown } | null)?.description ?? '')).length > DESCRIPTION_MAX)
      .map((item) => {
        const record = item as { name?: unknown; key?: unknown };
        return String(record?.name || record?.key || '');
      });
    if (tooLong.length) {
      throw new HttpError(400, 'description-too-long', `简介不超过 ${DESCRIPTION_MAX} 个字：${tooLong.join('、')} 的太长了，改短再摆。`);
    }
    const seenKeys = new Set<string>();
    const seenEdit = new Set<string>();
    const seenDelete = new Set<string>();
    const items: ProposalItem[] = [];
    // First pass: resolve existing-node references and keys.
    for (let index = 0; index < rawNodes.length; index += 1) {
      const raw = rawNodes[index];
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
        throw new HttpError(400, 'invalid-nodes', 'nodes 每项要写节点信息');
      }
      const record = raw as Record<string, unknown>;
      const keyRaw = typeof record.key === 'string' ? record.key.trim() : '';
      if (!keyRaw) throw new HttpError(400, 'key-required', `第 ${index + 1} 个节点没写键`);
      if (seenKeys.has(keyRaw)) throw new HttpError(400, 'duplicate-key', `键「${keyRaw}」重复了`);
      seenKeys.add(keyRaw);
      const rawTarget = typeof record.node === 'string' ? record.node.trim() : record.node !== undefined && record.node !== null ? String(record.node).trim() : '';
      const rawAfter = typeof record.after === 'string' && record.after.trim() ? record.after.trim() : typeof record.after === 'number' ? String(record.after) : '';
      const rawName = typeof record.name === 'string' ? record.name.trim() : '';
      const rawType = typeof record.type === 'string' ? record.type.trim() : '';
      const rawDescription = record.description !== undefined && record.description !== null ? String(record.description) : '';
      if (rawTarget) {
        const target = resolveNodeRef(before, directory, rawTarget);
        if (!target) {
          if (record.delete === true) throw new HttpError(400, 'node-not-found', `要删的「${rawTarget}」不是图上的节点`);
          throw new HttpError(400, 'node-not-found', `要改的「${rawTarget}」不是图上的节点`);
        }
        if (record.delete === true) {
          if (seenDelete.has(target.id)) throw new HttpError(400, 'invalid-nodes', `${rawTarget} 在这份方案里删了两次`);
          seenDelete.add(target.id);
          if (target.id === proposer.id) {
            throw new HttpError(400, 'invalid-nodes', `${rawTarget} 是你自己或在你上面：删了你也跟着没了，不能放进你的方案`);
          }
          let ancestor: StoredNode | null = directParentOf(before, proposer);
          const guard = new Set<string>();
          while (ancestor && !guard.has(ancestor.id)) {
            guard.add(ancestor.id);
            if (ancestor.id === target.id) {
              throw new HttpError(400, 'invalid-nodes', `${rawTarget} 是你自己或在你上面：删了你也跟着没了，不能放进你的方案`);
            }
            ancestor = directParentOf(before, ancestor);
          }
          items.push({
            key: keyRaw,
            kind: 'delete',
            nodeNumber: target.number,
            nodeId: target.id,
            delete: true,
            name: target.title,
          });
          continue;
        }
        if (seenEdit.has(target.id)) throw new HttpError(400, 'invalid-nodes', `${rawTarget} 在这份方案里改了两次`);
        seenEdit.add(target.id);
        let type = target.agent || DEFAULT_AGENT;
        if (rawType) {
          if (!agentIds.has(rawType)) {
            throw new HttpError(400, 'invalid-agent', `${rawTarget} 的类型只能是当前可用 Agent：没有「${rawType}」\n${availableAgentsText(agents)}`);
          }
          type = rawType;
        }
        items.push({
          key: keyRaw,
          kind: 'edit',
          nodeNumber: target.number,
          nodeId: target.id,
          name: rawName || target.title,
          type,
          description: rawDescription === '' ? target.description ?? '' : rawDescription,
          ...(rawAfter ? { after: rawAfter } : {}),
        });
        continue;
      }
      // New node.
      const name = rawName;
      if (!name) throw new HttpError(400, 'name-required', `「${keyRaw}」没写名字`);
      if (!rawType) {
        throw new HttpError(400, 'type-required', `请为「${name || keyRaw}」选择 Agent，填写 type。\n${availableAgentsText(agents)}`);
      }
      if (isInternalAgent(rawType)) {
        throw new HttpError(400, 'invalid-agent', `内部 agent 不可用作节点类型: ${rawType}`);
      }
      if (!agentIds.has(rawType)) {
        throw new HttpError(400, 'invalid-agent', `${rawType} 现在开不了，请按「Agent 选择」的当前目录重新选择。\n${availableAgentsText(agents)}`);
      }
      items.push({
        key: keyRaw,
        kind: 'new',
        name,
        type: rawType,
        description: rawDescription,
        ...(rawAfter ? { after: rawAfter } : {}),
      });
    }

    // Second pass: `after` references (item keys first, then existing node numbers) + cycles + reserved numbers.
    for (const item of items) {
      if (!item.after) continue;
      if (seenKeys.has(item.after)) {
        // Cycle detection through item keys.
        const trail = new Set<string>([item.key]);
        let cursor: string | undefined = item.after;
        while (cursor && seenKeys.has(cursor)) {
          if (trail.has(cursor)) {
            throw new HttpError(400, 'invalid-nodes', `方案里的节点接成了环（${[...trail].join(' → ')} → ${cursor}）`);
          }
          trail.add(cursor);
          const nextItem = items.find((candidate) => candidate.key === cursor);
          cursor = nextItem?.after && seenKeys.has(nextItem.after) ? nextItem.after : undefined;
        }
        continue;
      }
      const ref = resolveNodeRef(before, directory, item.after);
      if (!ref) {
        throw new HttpError(400, 'invalid-nodes', `「${item.key}」接在的「${item.after}」不是这份方案里的键，也不是图上的节点`);
      }
      if (seenDelete.has(ref.id)) {
        throw new HttpError(400, 'invalid-nodes', `「${item.key}」接在的 ${item.after} 要删掉（删一个节点会连它后面的一起删）`);
      }
    }
    for (const item of items) {
      if (item.kind === 'edit' && item.after) {
        const ref = seenKeys.has(item.after) ? null : resolveNodeRef(before, directory, item.after);
        if (!ref) {
          if (seenKeys.has(item.after)) continue;
          throw new HttpError(400, 'invalid-nodes', `「${item.key}」接在的「${item.after}」不是这份方案里的键，也不是图上的节点`);
        }
        if (ref.id === item.nodeId) throw new HttpError(400, 'invalid-nodes', `「${item.key}」不能接在自己后面`);
        if (seenDelete.has(ref.id)) throw new HttpError(400, 'invalid-nodes', `「${item.key}」接在的 ${item.after} 要删掉（删一个节点会连它后面的一起删）`);
      }
    }
    // Fresh store snapshot after the awaits above, then allocate numbers + save.
    const store = loadStore();
    const proposerNow = store.nodes.find((node) => node.id === proposer.id);
    if (!proposerNow) throw new HttpError(404, 'node-not-found', '提案节点已不在图上');
    ensureNumbering(store);
    for (const item of items) {
      if (item.kind !== 'new') continue;
      store.numberSeq[directory] = (store.numberSeq[directory] ?? 0) + 1;
      item.nodeNumber = store.numberSeq[directory];
    }
    const now = Date.now();
    for (const old of store.proposals) {
      if (old.status === 'pending' && old.proposerNodeId === proposer.id) {
        old.status = 'replaced';
        old.decidedAt = now;
      }
    }
    store.proposalSeq = (store.proposalSeq ?? 0) + 1;
    const number = store.proposalSeq;
    const proposal: Proposal = {
      id: `proposal-${crypto.randomBytes(5).toString('hex')}`,
      number,
      proposerNodeId: proposer.id,
      proposerSessionId: sessionId,
      status: 'pending',
      createdAt: now,
      directory,
      items,
    };
    store.proposals.push(proposal);
    saveStore(store);

    const newItems = items.filter((item) => item.kind === 'new' && item.nodeNumber !== undefined);
    const label = proposalLabel(proposal);
    let text: string;
    if (newItems.length) {
      const lines = newItems
        .map((item) => `- ${item.key} → N${item.nodeNumber}「${item.name ?? ''}」：${nodeFileRel(item.nodeNumber as number).replace(/\\/g, '/')}`)
        .join('\n');
      text = `方案 ${label} 摆给用户了。新节点的编号已经定了，确认后就用这些号、以后也不会变：\n${lines}\n照这些编号把写给每个新节点的那份写进上面的文件，写完这一轮停下。他确认了节点就建出来，你这一件就完了。`;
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

function handleProposalsList(res: http.ServerResponse, url: URL): void {
  const store = loadStore();
  const all = truthyFlag(url.searchParams.get('all')) || url.searchParams.get('all') === '1';
  const list = store.proposals
    .filter((proposal) => all || proposal.status === 'pending')
    .sort((a, b) => a.number - b.number)
    .map((proposal) => publicProposal(store, proposal));
  sendJson(res, 200, { proposals: list });
}

/** Resolves `after` during confirm: item key → created node id; existing number → node id; else null. */
function resolveAfterParentId(store: StoreFile, proposal: Proposal, item: ProposalItem, createdByKey: Map<string, string>, keys: Set<string>): string | null {
  if (!item.after) return null;
  if (keys.has(item.after)) return createdByKey.get(item.after) ?? null;
  const ref = resolveNodeRef(store, proposal.directory, item.after);
  return ref ? ref.id : null;
}

async function handleProposalConfirm(res: http.ServerResponse, id: string): Promise<void> {
  const store = loadStore();
  const proposal = store.proposals.find((item) => item.id === id);
  if (!proposal) throw new HttpError(404, 'proposal-not-found', `没有方案 ${id}`);
  if (proposal.status !== 'pending') {
    const how = proposal.status === 'confirmed' ? '确认了' : proposal.status === 'rejected' ? '拒绝了' : '被替换了';
    throw new HttpError(400, 'proposal-not-pending', `方案 ${proposalLabel(proposal)} 已经${how}`);
  }
  const proposer = store.nodes.find((node) => node.id === proposal.proposerNodeId);
  if (!proposer) throw new HttpError(404, 'node-not-found', '提案节点已不在图上');
  const directory = proposal.directory;
  const keys = new Set(proposal.items.map((item) => item.key));
  const createdByKey = new Map<string, string>();
  const createdSummary: Array<{ key: string; nodeId: string; number: number; title: string }> = [];
  const newItems = proposal.items.filter((item) => item.kind === 'new');
  const editItems = proposal.items.filter((item) => item.kind === 'edit');
  const deleteItems = proposal.items.filter((item) => item.kind === 'delete');

  // 1) Create OpenCode sessions for new nodes (prompt '', not started). Dependencies: after key order.
  const pendingNew = [...newItems];
  let guard = 0;
  while (pendingNew.length) {
    guard += 1;
    if (guard > newItems.length * newItems.length + 10) throw new HttpError(400, 'invalid-nodes', '方案里的节点接成了环');
    const index = pendingNew.findIndex((item) => !item.after || !keys.has(item.after) || createdByKey.has(item.after));
    if (index < 0) throw new HttpError(400, 'invalid-nodes', '方案里的节点接成了环');
    const [item] = pendingNew.splice(index, 1);
    const sessionBody: Record<string, unknown> = {
      title: item.name ?? item.key,
      agent: item.type || DEFAULT_AGENT,
      location: { directory },
    };
    const created = await ocRequest('POST', '/api/session', sessionBody);
    const data = created as { data?: { id?: unknown }; id?: unknown } | null;
    const sessionId = data?.data?.id ?? data?.id;
    if (typeof sessionId !== 'string' || !sessionId) {
      throw new OcError('opencode-bad-response', 502, `创建会话的返回缺少 id: ${JSON.stringify(created).slice(0, 300)}`);
    }
    const afterKeyParent = item.after && keys.has(item.after) ? createdByKey.get(item.after) : undefined;
    const existingParent = item.after && !keys.has(item.after) ? resolveNodeRef(store, directory, item.after) : undefined;
    const parentId = afterKeyParent ?? existingParent?.id ?? proposer.id;
    const node: StoredNode = {
      id: newNodeId(),
      number: item.nodeNumber,
      title: item.name ?? item.key,
      prompt: '',
      parentId,
      sessionId,
      createdAt: Date.now(),
      directory,
      agent: item.type || DEFAULT_AGENT,
      ...(item.description ? { description: item.description } : {}),
    };
    store.nodes.push(node);
    createdByKey.set(item.key, node.id);
    item.nodeId = node.id;
    createdSummary.push({ key: item.key, nodeId: node.id, number: node.number ?? 0, title: node.title });
  }

  // 2) Edit existing nodes.
  const updatedSummary: Array<{ nodeId: string; number: number; title: string }> = [];
  for (const item of editItems) {
    const target = item.nodeId ? store.nodes.find((node) => node.id === item.nodeId) : undefined;
    if (!target) continue; // target vanished since propose: skip silently
    if (item.name !== undefined) target.title = item.name;
    if (item.description !== undefined) target.description = item.description;
    if (item.type && item.type !== (target.agent || DEFAULT_AGENT)) {
      if (target.sessionId) {
        await ocRequest('POST', sessionPath(target.sessionId, '/agent'), { agent: item.type });
      }
      target.agent = item.type;
    }
    if (item.after) {
      const parentId = resolveAfterParentId(store, proposal, item, createdByKey, keys);
      if (parentId && parentId !== target.id) target.parentId = parentId;
    }
    updatedSummary.push({ nodeId: target.id, number: target.number ?? 0, title: target.title });
  }

  // 3) Soft-delete nodes (new + edit already done, delete last like the original).
  const deletedSummary: Array<{ nodeId: string; number: number; title: string }> = [];
  for (const item of deleteItems) {
    const index = store.nodes.findIndex((node) => node.id === item.nodeId);
    if (index < 0) continue;
    const [removed] = store.nodes.splice(index, 1);
    const trashed: TrashedNode = { ...removed, deletedAt: Date.now() };
    store.trash = store.trash.filter((entry) => entry.id !== removed.id);
    store.trash.push(trashed);
    deletedSummary.push({ nodeId: removed.id, number: removed.number ?? 0, title: removed.title });
    // Pending proposals from the deleted node are dropped (replaced).
    for (const other of store.proposals) {
      if (other.status === 'pending' && other.proposerNodeId === removed.id) {
        other.status = 'replaced';
        other.decidedAt = Date.now();
      }
    }
    if (removed.sessionId && !store.nodes.some((node) => node.sessionId === removed.sessionId)) dropSessionState(removed.sessionId);
  }

  proposal.status = 'confirmed';
  proposal.decidedAt = Date.now();
  proposal.result = { created: createdSummary, updated: updatedSummary, deleted: deletedSummary };
  // 确认方案 = 用户开口：提案节点挂着的待回复都算回了.
  settleReceipts(store, proposer.id, 'answered', '');
  saveStore(store);

  const dirs = new Set<string>([directory]);
  for (const item of editItems) {
    const node = store.nodes.find((candidate) => candidate.id === item.nodeId);
    if (node) dirs.add(nodeDirectory(node));
  }
  for (const item of deleteItems) {
    const trashed = store.trash.find((candidate) => candidate.id === item.nodeId);
    if (trashed) dirs.add(nodeDirectory(trashed));
  }
  const decisionLines: string[] = [];
  const parentSuffix = (nodeId?: string): string => {
    const node = nodeId ? store.nodes.find((candidate) => candidate.id === nodeId) : undefined;
    const parent = node && node.parentId ? store.nodes.find((candidate) => candidate.id === node.parentId) : undefined;
    return parent ? `（接在 N${parent.number ?? 0}「${parent.title}」后面）` : '';
  };
  for (const item of createdSummary) decisionLines.push(`新建 N${item.number}「${item.title}」${parentSuffix(item.nodeId)}`);
  for (const item of updatedSummary) decisionLines.push(`修改 N${item.number}「${item.title}」${parentSuffix(item.nodeId)}`);
  for (const item of deletedSummary) decisionLines.push(`删除 N${item.number}「${item.title}」`);
  if (decisionLines.length === 0) decisionLines.push('（无节点变更）');
  await appendDecisionRecord(directory, [`方案 ${proposalLabel(proposal)} 已确认`, ...decisionLines]);

  for (const dir of dirs) await refreshDivisionTable(dir);

  sendJson(res, 200, {
    ok: true,
    proposal: publicProposal(store, proposal),
    created: createdSummary,
    updated: updatedSummary,
    deleted: deletedSummary,
  });
}

async function handleProposalReject(res: http.ServerResponse, id: string): Promise<void> {
  const store = loadStore();
  const proposal = store.proposals.find((item) => item.id === id);
  if (!proposal) throw new HttpError(404, 'proposal-not-found', `没有方案 ${id}`);
  if (proposal.status !== 'pending') {
    const how = proposal.status === 'confirmed' ? '确认了' : proposal.status === 'rejected' ? '拒绝了' : '被替换了';
    throw new HttpError(400, 'proposal-not-pending', `方案 ${proposalLabel(proposal)} 已经${how}`);
  }
  proposal.status = 'rejected';
  proposal.decidedAt = Date.now();
  saveStore(store);
  const kindText: Record<string, string> = { new: '新建', edit: '修改', delete: '删除' };
  const itemLines = (proposal.items ?? []).map((item) => {
    const num = item.nodeNumber !== undefined ? ` N${item.nodeNumber}` : '';
    const name = item.name ? `「${item.name}」` : '';
    return `${kindText[item.kind] ?? item.kind}${num}${name}（key=${item.key}）`;
  });
  await appendDecisionRecord(proposal.directory, [`方案 ${proposalLabel(proposal)} 已拒绝`, ...(itemLines.length ? itemLines : ['（无方案项）'])]);
  sendJson(res, 200, { ok: true, proposal: publicProposal(store, proposal) });
}

function handleProposalGet(res: http.ServerResponse, id: string): void {
  const store = loadStore();
  const proposal = store.proposals.find((item) => item.id === id || proposalLabel(item) === id || String(item.number) === id);
  if (!proposal) throw new HttpError(404, 'proposal-not-found', `没有方案 ${id}`);
  sendJson(res, 200, { proposal: publicProposal(store, proposal) });
}

/**
 * PATCH /proposals/:id  { items: [...] }
 *
 * 用户改/加/撤一份 pending 方案的方案项（原版语义）。校验规则与 propose_nodes 一致：
 * key 必填且唯一；new 项 name/type/description（≤25 字）校验；edit/delete 指向已有节点；
 * after 为同方案 key 或已有节点编号（成环、接在要删的节点后、edit 接自己后均报错）。
 * new 项沿用旧方案同 key 已占的编号；新 key 分配新编号（占号不复用，写回 numberSeq）；
 * 被撤掉的 key 原来占的编号也不回收。成功 200 { ok:true, proposal }。
 */
async function handleProposalPatch(req: http.IncomingMessage, res: http.ServerResponse, id: string): Promise<void> {
  const body = await readJsonBody(req);
  const store = loadStore();
  const proposal = store.proposals.find((item) => item.id === id || proposalLabel(item) === id || String(item.number) === id);
  if (!proposal) throw new HttpError(404, 'proposal-not-found', `没有方案 ${id}`);
  if (proposal.status !== 'pending') {
    const how = proposal.status === 'confirmed' ? '确认了' : proposal.status === 'rejected' ? '拒绝了' : '被替换了';
    throw new HttpError(400, 'proposal-not-pending', `方案 ${proposalLabel(proposal)} 已经${how}`);
  }
  const proposer = store.nodes.find((node) => node.id === proposal.proposerNodeId);
  if (!proposer) throw new HttpError(404, 'node-not-found', '提案节点已不在图上');
  const directory = proposal.directory;
  const rawItems = body.items;
  if (!Array.isArray(rawItems)) {
    throw new HttpError(400, 'invalid-items', 'items 要是方案项的数组');
  }
  if (rawItems.length === 0) {
    throw new HttpError(400, 'invalid-nodes', '方案里至少要有一个节点');
  }
  const agents = await fetchAgents(directory);
  const agentIds = new Set(agents.map((agent) => agent.id));
  const tooLong = rawItems
    .filter((item) => Array.from(String((item as { description?: unknown } | null)?.description ?? '')).length > DESCRIPTION_MAX)
    .map((item) => {
      const record = item as { name?: unknown; key?: unknown };
      return String(record?.name || record?.key || '');
    });
  if (tooLong.length) {
    throw new HttpError(400, 'description-too-long', `简介不超过 ${DESCRIPTION_MAX} 个字：${tooLong.join('、')} 的太长了，改短再摆。`);
  }
  const oldByKey = new Map<string, ProposalItem>();
  for (const item of proposal.items) oldByKey.set(item.key, item);
  const seenKeys = new Set<string>();
  const seenEdit = new Set<string>();
  const seenDelete = new Set<string>();
  const items: ProposalItem[] = [];

  // First pass: rebuild items from the submitted list (same rules as propose_nodes).
  for (let index = 0; index < rawItems.length; index += 1) {
    const raw = rawItems[index];
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new HttpError(400, 'invalid-nodes', 'items 每项要写方案项信息');
    }
    const record = raw as Record<string, unknown>;
    const keyRaw = typeof record.key === 'string' ? record.key.trim() : '';
    if (!keyRaw) throw new HttpError(400, 'key-required', `第 ${index + 1} 个方案项没写键`);
    if (seenKeys.has(keyRaw)) throw new HttpError(400, 'duplicate-key', `键「${keyRaw}」重复了`);
    seenKeys.add(keyRaw);
    const prev = oldByKey.get(keyRaw);
    const kindRaw = typeof record.kind === 'string' ? record.kind.trim() : '';
    const kind = kindRaw || prev?.kind || '';
    const rawAfter =
      typeof record.after === 'string' && record.after.trim()
        ? record.after.trim()
        : typeof record.after === 'number'
          ? String(record.after)
          : '';
    const rawName = typeof record.name === 'string' ? record.name.trim() : '';
    const rawType = typeof record.type === 'string' ? record.type.trim() : '';
    const rawDescription = record.description !== undefined && record.description !== null ? String(record.description) : '';

    if (kind === 'new') {
      const name = rawName;
      if (!name) throw new HttpError(400, 'name-required', `「${keyRaw}」没写名字`);
      if (!rawType) {
        throw new HttpError(400, 'type-required', `请为「${name || keyRaw}」选择 Agent，填写 type。\n${availableAgentsText(agents)}`);
      }
      if (isInternalAgent(rawType)) {
        throw new HttpError(400, 'invalid-agent', `内部 agent 不可用作节点类型: ${rawType}`);
      }
      if (!agentIds.has(rawType)) {
        throw new HttpError(400, 'invalid-agent', `${rawType} 现在开不了，请按「Agent 选择」的当前目录重新选择。\n${availableAgentsText(agents)}`);
      }
      const item: ProposalItem = {
        key: keyRaw,
        kind: 'new',
        name,
        type: rawType,
        description: rawDescription,
        ...(rawAfter ? { after: rawAfter } : {}),
      };
      // Keep the number already reserved for this key; a brand new key gets a fresh one later.
      if (prev && prev.kind === 'new' && typeof prev.nodeNumber === 'number') item.nodeNumber = prev.nodeNumber;
      items.push(item);
      continue;
    }

    if (kind === 'edit' || kind === 'delete') {
      let target: StoredNode | null = null;
      const incomingNodeId = typeof record.nodeId === 'string' ? record.nodeId.trim() : '';
      const incomingNode =
        typeof record.node === 'string'
          ? record.node.trim()
          : typeof record.node === 'number'
            ? String(record.node)
            : typeof record.nodeNumber === 'string' && record.nodeNumber.trim()
              ? record.nodeNumber.trim()
              : typeof record.nodeNumber === 'number' && Number.isFinite(record.nodeNumber)
                ? `N${record.nodeNumber}`
                : '';
      if (incomingNodeId) target = store.nodes.find((node) => node.id === incomingNodeId) ?? null;
      if (!target && incomingNode) target = resolveNodeRef(store, directory, incomingNode);
      if (!target && prev && prev.kind === kind && prev.nodeId) {
        target = store.nodes.find((node) => node.id === prev.nodeId) ?? null;
      }
      if (!target) {
        const ref = incomingNode || incomingNodeId || keyRaw;
        if (kind === 'delete') throw new HttpError(400, 'node-not-found', `要删的「${ref}」不是图上的节点`);
        throw new HttpError(400, 'node-not-found', `要改的「${ref}」不是图上的节点`);
      }
      if (kind === 'delete') {
        if (seenDelete.has(target.id)) throw new HttpError(400, 'invalid-nodes', `${target.title} 在这份方案里删了两次`);
        seenDelete.add(target.id);
        if (target.id === proposer.id) {
          throw new HttpError(400, 'invalid-nodes', `${target.title} 是你自己或在你上面：删了你也跟着没了，不能放进你的方案`);
        }
        let ancestor: StoredNode | null = directParentOf(store, proposer);
        const guard = new Set<string>();
        while (ancestor && !guard.has(ancestor.id)) {
          guard.add(ancestor.id);
          if (ancestor.id === target.id) {
            throw new HttpError(400, 'invalid-nodes', `${target.title} 是你自己或在你上面：删了你也跟着没了，不能放进你的方案`);
          }
          ancestor = directParentOf(store, ancestor);
        }
        items.push({
          key: keyRaw,
          kind: 'delete',
          nodeNumber: target.number,
          nodeId: target.id,
          delete: true,
          name: target.title,
        });
        continue;
      }
      if (seenEdit.has(target.id)) throw new HttpError(400, 'invalid-nodes', `${target.title} 在这份方案里改了两次`);
      seenEdit.add(target.id);
      let type = target.agent || DEFAULT_AGENT;
      if (rawType) {
        if (!agentIds.has(rawType)) {
          throw new HttpError(400, 'invalid-agent', `${target.title} 的类型只能是当前可用 Agent：没有「${rawType}」\n${availableAgentsText(agents)}`);
        }
        type = rawType;
      }
      items.push({
        key: keyRaw,
        kind: 'edit',
        nodeNumber: target.number,
        nodeId: target.id,
        name: rawName || target.title,
        type,
        description: rawDescription === '' ? target.description ?? '' : rawDescription,
        ...(rawAfter ? { after: rawAfter } : {}),
      });
      continue;
    }

    throw new HttpError(400, 'invalid-nodes', `「${keyRaw}」的方案项类型（kind）只能是 new、edit 或 delete`);
  }

  // Second pass: `after` references (item keys first, then existing node numbers) + cycles.
  for (const item of items) {
    if (!item.after) continue;
    if (seenKeys.has(item.after)) {
      const trail = new Set<string>([item.key]);
      let cursor: string | undefined = item.after;
      while (cursor && seenKeys.has(cursor)) {
        if (trail.has(cursor)) {
          throw new HttpError(400, 'invalid-nodes', `方案里的节点接成了环（${[...trail].join(' → ')} → ${cursor}）`);
        }
        trail.add(cursor);
        const nextItem = items.find((candidate) => candidate.key === cursor);
        cursor = nextItem?.after && seenKeys.has(nextItem.after) ? nextItem.after : undefined;
      }
      continue;
    }
    const ref = resolveNodeRef(store, directory, item.after);
    if (!ref) {
      throw new HttpError(400, 'invalid-nodes', `「${item.key}」接在的「${item.after}」不是这份方案里的键，也不是图上的节点`);
    }
    if (seenDelete.has(ref.id)) {
      throw new HttpError(400, 'invalid-nodes', `「${item.key}」接在的 ${item.after} 要删掉（删一个节点会连它后面的一起删）`);
    }
  }
  for (const item of items) {
    if (item.kind === 'edit' && item.after) {
      if (seenKeys.has(item.after)) continue;
      const ref = resolveNodeRef(store, directory, item.after);
      if (!ref) {
        throw new HttpError(400, 'invalid-nodes', `「${item.key}」接在的「${item.after}」不是这份方案里的键，也不是图上的节点`);
      }
      if (ref.id === item.nodeId) throw new HttpError(400, 'invalid-nodes', `「${item.key}」不能接在自己后面`);
      if (seenDelete.has(ref.id)) throw new HttpError(400, 'invalid-nodes', `「${item.key}」接在的 ${item.after} 要删掉（删一个节点会连它后面的一起删）`);
    }
  }

  // Third pass: allocate numbers for new items without a reserved one (never reuse a number).
  ensureNumbering(store);
  const usedNumbers = new Set<number>();
  for (const item of items) {
    if (item.kind === 'new' && typeof item.nodeNumber === 'number') usedNumbers.add(item.nodeNumber);
  }
  for (const item of items) {
    if (item.kind !== 'new' || typeof item.nodeNumber === 'number') continue;
    store.numberSeq[directory] = (store.numberSeq[directory] ?? 0) + 1;
    while (usedNumbers.has(store.numberSeq[directory])) store.numberSeq[directory] += 1;
    item.nodeNumber = store.numberSeq[directory];
    usedNumbers.add(item.nodeNumber);
  }
  proposal.items = items;
  saveStore(store);
  sendJson(res, 200, { ok: true, proposal: publicProposal(store, proposal) });
}

// --- notes (pass_note) --------------------------------------------------------

function publicNote(store: StoreFile, note: Note): Record<string, unknown> {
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
    ...(fromNode ? { fromTitle: fromNode.title } : {}),
    ...(toNode ? { toTitle: toNode.title } : {}),
    text: note.text,
    reply: note.reply === true,
    status: note.status,
    createdAt: note.createdAt,
    ...(note.deliveredAt !== undefined ? { deliveredAt: note.deliveredAt } : {}),
    ...(note.replyText !== undefined ? { replyText: note.replyText } : {}),
    ...(note.repliedAt !== undefined ? { repliedAt: note.repliedAt } : {}),
  };
}

function handleNotesList(res: http.ServerResponse): void {
  const store = loadStore();
  const notes = [...store.notes].sort((a, b) => a.number - b.number).map((note) => publicNote(store, note));
  sendJson(res, 200, { notes });
}

async function handleToolPassNote(res: http.ServerResponse, req: http.IncomingMessage): Promise<void> {
  const body = await readJsonBody(req);
  const sessionId = (textField(body, 'sessionId') ?? '').trim();
  const store = loadStore();
  const fromNode = sessionId ? store.nodes.find((node) => node.sessionId === sessionId) : undefined;
  if (!fromNode) {
    sendJson(res, 404, { ok: false, error: '这个会话不是 Blueprint 的节点' });
    return;
  }
  const directory = nodeDirectory(fromNode);
  const rawTo = body.to === undefined || body.to === null ? '' : String(body.to).trim();
  const target = resolveNodeRef(store, directory, rawTo);
  if (!target) {
    sendJson(res, 400, { ok: false, error: `图上没有节点 ${rawTo}：to 写分工表里的节点编号` });
    return;
  }
  if (target.id === fromNode.id) {
    sendJson(res, 400, { ok: false, error: '纸条不能递给自己' });
    return;
  }
  const text = typeof body.text === 'string' ? body.text.trim() : '';
  if (!text) {
    sendJson(res, 400, { ok: false, error: '纸条是空的：text 写要让它知道或请它做的事' });
    return;
  }
  if (Array.from(text).length > NOTE_MAX) {
    sendJson(res, 400, { ok: false, error: `纸条不超过 ${NOTE_MAX} 个字，改短再递` });
    return;
  }
  const wantReply = body.reply === true || body.reply === 'true';
  store.noteSeq = (store.noteSeq ?? 0) + 1;
  const note: Note = {
    id: `note-${crypto.randomBytes(5).toString('hex')}`,
    number: store.noteSeq,
    fromNodeId: fromNode.id,
    fromNumber: fromNode.number ?? 0,
    toNodeId: target.id,
    toNumber: target.number ?? 0,
    text,
    reply: wantReply,
    status: 'delivered',
    createdAt: Date.now(),
  };
  store.notes.push(note);
  saveStore(store);

  const bodyText = fillTemplate(NOTE_BODY, { 谁: nodeLabel(fromNode), 内容: text });
  const message = [`【纸条】\n${bodyText}`, wantReply ? `【纸条要回】\n${NOTE_REPLY_BODY}` : ''].filter(Boolean).join('\n\n');
  try {
    const targetNow = loadStore().nodes.find((node) => node.id === target.id);
    if (!targetNow) throw new Error('收纸条的节点已不在图上');
    await sendToNode(targetNow, message);
  } catch (error) {
    const fresh = loadStore();
    const saved = fresh.notes.find((item) => item.id === note.id);
    if (saved) {
      saved.status = 'void';
      saveStore(fresh);
    }
    sendJson(res, 502, { ok: false, error: `纸条没送到 ${rawTo}：${messageOf(error)}` });
    return;
  }
  const fresh = loadStore();
  const saved = fresh.notes.find((item) => item.id === note.id);
  if (saved) {
    saved.status = 'delivered';
    saved.deliveredAt = Date.now();
    saveStore(fresh);
  }
  const label = `P${note.number}`;
  const receipt = wantReply
    ? `纸条 ${label} 送到 ${rawTo} 了。它这一轮做完，最后说的话会送回给你。`
    : `纸条 ${label} 送到 ${rawTo} 了。不用等。`;
  sendJson(res, 200, { ok: true, text: receipt });
}

// --- receipts endpoints -------------------------------------------------------

function handleReceiptsList(res: http.ServerResponse): void {
  const store = loadStore();
  const items: Array<Record<string, unknown>> = [];
  for (const receipt of store.receipts) {
    if (!receipt || receipt.status !== 'pending') continue;
    const node = store.nodes.find((item) => item.id === receipt.nodeId);
    if (!node) continue; // trashed/deleted node receipts are not shown
    items.push({
      id: receipt.id,
      nodeId: node.id,
      nodeTitle: node.title,
      nodeNumber: node.number ?? 0,
      number: node.number ?? 0,
      numberLabel: `N${node.number ?? 0}`,
      kind: receipt.kind,
      text: receipt.text,
      createdAt: receipt.createdAt,
    });
  }
  items.sort((a, b) => Number(a.createdAt ?? 0) - Number(b.createdAt ?? 0));
  sendJson(res, 200, { receipts: items });
}

async function handleReceiptReply(req: http.IncomingMessage, res: http.ServerResponse, nodeId: string): Promise<void> {
  const body = await readJsonBody(req);
  const text = (textField(body, 'text') ?? '').trim();
  const store = loadStore();
  const node = findNode(store, nodeId);
  if (!node.sessionId) throw new HttpError(400, 'no-session', '节点没有关联的 OpenCode 会话');
  const pending = pendingReceiptsFor(store, node.id);
  if (pending.length === 0) throw new HttpError(404, 'receipt-not-found', '该节点没有待回复的收件');
  const question = pending[pending.length - 1].text ?? '';
  settleReceipts(store, node.id, 'answered', text);
  saveStore(store);
  await appendDecisionRecord(nodeDirectory(node), [
    `回复 N${node.number ?? 0}「${node.title}」的问题`,
    `问：${question || '（空）'}`,
    `回：${text}`,
  ]);
  const bodyText = fillTemplate(RECEIPT_REPLY_BODY, { 问: question, 回: text });
  const message = `【用户回了】\n${bodyText}`;
  const fresh = loadStore();
  const target = fresh.nodes.find((item) => item.id === node.id);
  if (!target) throw new HttpError(404, 'node-not-found', `节点不存在: ${nodeId}`);
  await sendToNode(target, message);
  sendJson(res, 200, { ok: true });
}

function handleReceiptAck(res: http.ServerResponse, nodeId: string): void {
  const store = loadStore();
  findNode(store, nodeId);
  const changed = settleReceipts(store, nodeId, 'acked');
  if (changed > 0) saveStore(store);
  sendJson(res, 200, { ok: true, acked: changed });
}

// ---------------------------------------------------------------------------
// Message cleaning
// ---------------------------------------------------------------------------

function normalizeTime(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (value && typeof value === 'object') {
    const created = (value as { created?: unknown }).created;
    if (typeof created === 'number' && Number.isFinite(created)) return created;
  }
  return undefined;
}

function collectText(content: unknown): string {
  if (!Array.isArray(content)) return '';
  const parts: string[] = [];
  for (const item of content) {
    if (item && typeof item === 'object') {
      const record = item as { type?: unknown; text?: unknown };
      if (record.type === 'text' && typeof record.text === 'string') parts.push(record.text);
    }
  }
  return parts.join('\n');
}

function collectTools(content: unknown): string[] {
  if (!Array.isArray(content)) return [];
  const tools: string[] = [];
  for (const item of content) {
    if (item && typeof item === 'object') {
      const record = item as { type?: unknown; name?: unknown; tool?: unknown };
      if (record.type === 'tool') {
        const name = typeof record.name === 'string' && record.name ? record.name : typeof record.tool === 'string' && record.tool ? record.tool : 'tool';
        tools.push(name);
      }
    }
  }
  return tools;
}

function cleanMessage(raw: unknown, index: number): CleanMessage | null {
  if (!raw || typeof raw !== 'object') return null;
  const record = raw as Record<string, unknown>;
  const id = typeof record.id === 'string' && record.id ? record.id : `msg-${index}`;
  const type = typeof record.type === 'string' ? record.type : '';
  const time = normalizeTime(record.time);

  if (type === 'user') {
    let text = typeof record.text === 'string' ? record.text : '';
    if (!text) text = collectText(record.content);
    return { id, role: 'user', text, tools: [], ...(time !== undefined ? { time } : {}) };
  }

  if (type === 'assistant') {
    const content = record.content;
    const text = collectText(content);
    const tools = collectTools(content);
    const message: CleanMessage = { id, role: 'assistant', text, tools, ...(time !== undefined ? { time } : {}) };
    if (typeof record.cost === 'number') message.cost = record.cost;
    if (record.tokens && typeof record.tokens === 'object') message.tokens = record.tokens;
    return message;
  }

  // Anything else (idle markers, unknown records): keep only if it carries content.
  const text = typeof record.text === 'string' && record.text ? record.text : collectText(record.content);
  const tools = collectTools(record.content);
  if (!text && tools.length === 0) return null;
  return { id, role: 'other', text, tools, ...(time !== undefined ? { time } : {}) };
}

function cleanMessages(response: unknown): CleanMessage[] {
  const data = Array.isArray(response) ? response : (response as { data?: unknown } | null)?.data;
  if (!Array.isArray(data)) return [];
  const cleaned: CleanMessage[] = [];
  data.forEach((raw, index) => {
    const message = cleanMessage(raw, index);
    if (message) cleaned.push(message);
  });
  return cleaned.slice(-MESSAGE_LIMIT);
}

// ---------------------------------------------------------------------------
// Event-stream state: pending permissions/forms + live output buffers
//
// Everything here is in memory and keyed by OpenCode sessionID (not node id):
// an event can arrive before the node that owns the session is saved to the
// store, and looking the pending list / live buffer up by node.sessionId when
// it is read makes that "event first, node later" case line up without any
// backfill bookkeeping.
// ---------------------------------------------------------------------------

const LIVE_TEXT_LIMIT = 50 * 1024;
const LIVE_REASONING_LIMIT = 50 * 1024;
const LIVE_TOOL_LIMIT = 30;
const PENDING_LIMIT_PER_SESSION = 50;
const TOOL_NAME_MEMORY = 200;
const SSE_MIN_BACKOFF_MS = 1000;
const SSE_MAX_BACKOFF_MS = 30_000;
const SSE_MAX_BUFFER_CHARS = 8 * 1024 * 1024;

/**
 * Event types requested from `GET /api/event` (repeated `types=` query params,
 * see OpenAPI event.subscribe; a comma separated single param is rejected).
 */
const EVENT_TYPES = [
  'permission.asked',
  'permission.replied',
  'form.created',
  'form.replied',
  'form.cancelled',
  'session.status',
  'session.idle',
  'session.execution.started',
  'session.execution.succeeded',
  'session.execution.failed',
  'session.execution.interrupted',
  'session.text.started',
  'session.text.delta',
  'session.text.ended',
  'session.reasoning.started',
  'session.reasoning.delta',
  'session.reasoning.ended',
  'session.tool.input.started',
  'session.tool.called',
  'session.tool.progress',
  'session.tool.success',
  'session.tool.failed',
] as const;

/** `permission.asked` data (OpenAPI schema `permission.asked`). */
type PendingPermission = {
  kind: 'permission';
  id: string;
  sessionID: string;
  action: string;
  resources: string[];
  save?: string[];
  metadata?: Record<string, unknown>;
  source?: unknown;
  message?: string;
};

/** `form.created` data.form (OpenAPI schema `Form.Info`), kept verbatim. */
type PendingForm = {
  kind: 'form';
  id: string;
  sessionID: string;
  title: string;
  form: Record<string, unknown>;
};

type PendingItem = PendingPermission | PendingForm;

type LiveTool = { name: string; state: string; detail?: string; time: number };
type LiveTextPart = { id: string; text: string };
type LiveSnapshot = { text: string; reasoning: string; tools: LiveTool[]; startedAt?: number };

type LiveRun = {
  startedAt?: number;
  textParts: LiveTextPart[];
  reasoningParts: LiveTextPart[];
  tools: LiveTool[];
  toolIndex: Map<string, LiveTool>;
  toolNames: Map<string, string>;
};

type LiveSession = {
  current: LiveRun;
  lastRun: LiveSnapshot | null;
};

const pendingBySession = new Map<string, PendingItem[]>();
const liveBySession = new Map<string, LiveSession>();
/** Last busy/idle seen on the event stream; undefined = unknown. */
const sseBusy = new Map<string, boolean>();
/** Last failure summary per OpenCode sessionID (in memory, like sseBusy). */
const errorBySession = new Map<string, { message: string; at: number }>();
const ERROR_TEXT_LIMIT = 300;

function asString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

// --- error state -------------------------------------------------------------

function setSessionError(sessionId: string | null | undefined, message: string): void {
  if (!sessionId) return;
  const text = clip(message.replace(/\s+/g, ' ').trim() || '执行失败', ERROR_TEXT_LIMIT);
  errorBySession.set(sessionId, { message: text, at: Date.now() });
}

function clearSessionError(sessionId: string | null | undefined): void {
  if (!sessionId) return;
  errorBySession.delete(sessionId);
}

function errorFor(sessionId: string | null | undefined): string | null {
  if (!sessionId) return null;
  return errorBySession.get(sessionId)?.message ?? null;
}

/**
 * Extracts a short human-readable message from `session.execution.failed`'s
 * `data.error` (OpenAPI `Session.StructuredError` = { type, message, status?,
 * response? }) or an idle message's `error` field. Tolerates plain strings and
 * nested shapes so an unexpected payload still yields something readable.
 */
function structuredErrorText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value === undefined || value === null) return '执行失败';
  if (typeof value !== 'object' || Array.isArray(value)) return String(value);
  const record = value as Record<string, unknown>;
  const message = asString(record.message) ?? asString(record.detail);
  if (message && message.trim()) return message;
  const nested = record.error ?? record.data ?? record.cause;
  if (nested !== undefined && nested !== value) {
    const inner = structuredErrorText(nested);
    if (inner && inner !== '执行失败') return inner;
  }
  const type = asString(record.type) ?? asString(record.name) ?? asString(record.code);
  if (type) return type;
  const response = record.response && typeof record.response === 'object' ? (record.response as Record<string, unknown>) : null;
  if (response && typeof response.body === 'string' && response.body.trim()) return response.body.trim();
  try {
    const json = JSON.stringify(record);
    return json && json !== '{}' ? json : '执行失败';
  } catch {
    return '执行失败';
  }
}

/** Non-user interruption reasons are shown as a failure carrying the reason. */
function interruptionText(reason: string): string {
  switch (reason) {
    case 'shutdown':
      return '执行被中断（shutdown）';
    case 'superseded':
      return '执行被中断（superseded）';
    case 'inactivity':
      return '执行被中断（inactivity）';
    default:
      return `执行被中断（${reason || 'unknown'}）`;
  }
}

/** Drops in-memory event/error state for a session no visible node references. */
function dropSessionState(sessionId: string | null | undefined): void {
  if (!sessionId) return;
  pendingBySession.delete(sessionId);
  liveBySession.delete(sessionId);
  sseBusy.delete(sessionId);
  errorBySession.delete(sessionId);
}

// --- pending -----------------------------------------------------------------

function pendingFor(sessionId: string | null | undefined): PendingItem[] {
  if (!sessionId) return [];
  return pendingBySession.get(sessionId) ?? [];
}

function addPending(sessionId: string, item: PendingItem): void {
  const list = pendingBySession.get(sessionId) ?? [];
  const existing = list.findIndex((it) => it.kind === item.kind && it.id === item.id);
  if (existing >= 0) list[existing] = item;
  else list.push(item);
  while (list.length > PENDING_LIMIT_PER_SESSION) list.shift();
  pendingBySession.set(sessionId, list);
}

function removePending(sessionId: string | undefined, kind: PendingItem['kind'], id: string): void {
  if (!id) return;
  if (sessionId) {
    const list = pendingBySession.get(sessionId);
    if (!list) return;
    const next = list.filter((it) => !(it.kind === kind && it.id === id));
    if (next.length === list.length) return;
    if (next.length) pendingBySession.set(sessionId, next);
    else pendingBySession.delete(sessionId);
    return;
  }
  // No sessionID on the event: drop the matching id wherever it lives.
  for (const [sid, list] of [...pendingBySession]) {
    const next = list.filter((it) => !(it.kind === kind && it.id === id));
    if (next.length === list.length) continue;
    if (next.length) pendingBySession.set(sid, next);
    else pendingBySession.delete(sid);
  }
}

function publicPending(item: PendingItem): Record<string, unknown> {
  if (item.kind === 'permission') {
    return {
      kind: 'permission',
      id: item.id,
      sessionID: item.sessionID,
      action: item.action,
      resources: item.resources,
      ...(item.save !== undefined ? { save: item.save } : {}),
      ...(item.metadata !== undefined ? { metadata: item.metadata } : {}),
      ...(item.source !== undefined ? { source: item.source } : {}),
      ...(item.message !== undefined ? { message: item.message } : {}),
    };
  }
  return { kind: 'form', id: item.id, sessionID: item.sessionID, title: item.title, form: item.form };
}

function waitingReasonFor(list: PendingItem[]): string | null {
  if (list.length === 0) return null;
  const first = list[0];
  if (first.kind === 'permission') return `permission: ${first.action}`;
  return `form: ${first.title || first.id}`;
}

// --- live output -------------------------------------------------------------

function newRun(startedAt?: number): LiveRun {
  return {
    ...(startedAt !== undefined ? { startedAt } : {}),
    textParts: [],
    reasoningParts: [],
    tools: [],
    toolIndex: new Map(),
    toolNames: new Map(),
  };
}

function liveFor(sessionId: string): LiveSession {
  let state = liveBySession.get(sessionId);
  if (!state) {
    state = { current: newRun(), lastRun: null };
    liveBySession.set(sessionId, state);
  }
  return state;
}

function runHasContent(run: LiveRun): boolean {
  return (
    run.tools.length > 0 ||
    run.textParts.some((part) => part.text.length > 0) ||
    run.reasoningParts.some((part) => part.text.length > 0)
  );
}

/** Appends a delta to the part identified by `id` (messageID#ordinal), in arrival order. */
function appendPart(parts: LiveTextPart[], id: string, delta: string, limit: number): void {
  if (!delta) return;
  const last = parts[parts.length - 1];
  let target: LiveTextPart | undefined;
  if (last && last.id === id) target = last;
  else {
    target = parts.find((part) => part.id === id);
    if (!target) {
      target = { id, text: '' };
      parts.push(target);
    }
  }
  target.text += delta;
  // Memory guard while streaming: keep at most twice the visible limit.
  let total = 0;
  for (const part of parts) total += part.text.length;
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

/** Full text of a part; used by `*.ended` events, which repeat the whole text. */
function setPartText(parts: LiveTextPart[], id: string, text: string, limit: number): void {
  if (!text && !parts.some((part) => part.id === id)) return;
  const existing = parts.find((part) => part.id === id);
  if (existing) existing.text = text;
  else parts.push({ id, text });
  let total = 0;
  for (const part of parts) total += part.text.length;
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

/** Joins parts in order and keeps only the latest `limit` characters. */
function partsText(parts: LiveTextPart[], limit: number): string {
  let text = parts.map((part) => part.text).join('');
  if (text.length > limit) text = text.slice(text.length - limit);
  return text;
}

function snapshotRun(run: LiveRun): LiveSnapshot {
  return {
    text: partsText(run.textParts, LIVE_TEXT_LIMIT),
    reasoning: partsText(run.reasoningParts, LIVE_REASONING_LIMIT),
    tools: run.tools.slice(-LIVE_TOOL_LIMIT).map((tool) => ({ ...tool })),
    ...(run.startedAt !== undefined ? { startedAt: run.startedAt } : {}),
  };
}

function summarizeToolInput(input: unknown): string | undefined {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return undefined;
  const record = input as Record<string, unknown>;
  for (const key of ['command', 'filePath', 'path', 'pattern', 'url', 'query', 'description', 'prompt']) {
    const value = record[key];
    if (typeof value === 'string' && value.trim()) return clip(value.replace(/\s+/g, ' ').trim(), 120);
  }
  for (const value of Object.values(record)) {
    if (typeof value === 'string' && value.trim()) return clip(value.replace(/\s+/g, ' ').trim(), 120);
  }
  try {
    const json = JSON.stringify(input);
    return json && json !== '{}' ? clip(json, 120) : undefined;
  } catch {
    return undefined;
  }
}

function upsertTool(
  run: LiveRun,
  id: string,
  name: string,
  state: string,
  detail: string | undefined,
  time: number,
): void {
  const existing = run.toolIndex.get(id);
  if (existing) {
    existing.name = name;
    existing.state = state;
    if (detail !== undefined) existing.detail = detail;
    existing.time = time;
    return;
  }
  const tool: LiveTool = { name, state, ...(detail !== undefined ? { detail } : {}), time };
  run.toolIndex.set(id, tool);
  run.tools.push(tool);
  while (run.tools.length > LIVE_TOOL_LIMIT) {
    const evicted = run.tools.shift();
    if (!evicted) break;
    for (const [key, value] of run.toolIndex) {
      if (value === evicted) {
        run.toolIndex.delete(key);
        break;
      }
    }
  }
}

function rememberToolName(run: LiveRun, id: string, name: string): void {
  run.toolNames.set(id, name);
  while (run.toolNames.size > TOOL_NAME_MEMORY) {
    const oldest = run.toolNames.keys().next().value;
    if (oldest === undefined) break;
    run.toolNames.delete(oldest);
  }
}

function startLiveRun(sessionId: string, now: number): void {
  const live = liveFor(sessionId);
  live.current = newRun(now);
}

/**
 * Moves the current run to `lastRun` (only when it has content, so a trailing
 * `session.idle` after `session.execution.succeeded` does not overwrite the
 * finished run with an empty one) and empties `current`.
 */
function finishLiveRun(sessionId: string): void {
  const live = liveBySession.get(sessionId);
  if (!live) return;
  if (runHasContent(live.current)) live.lastRun = snapshotRun(live.current);
  live.current = newRun();
}

function livePayload(sessionId: string | null): { current: LiveSnapshot; lastRun: LiveSnapshot | null } {
  const live = sessionId ? liveBySession.get(sessionId) : undefined;
  if (!live) return { current: { text: '', reasoning: '', tools: [] }, lastRun: null };
  return { current: snapshotRun(live.current), lastRun: live.lastRun };
}

/**
 * Status for /nodes/:id/live, computed from memory only (no OpenCode call):
 * pending wins, then an in-flight run buffer, then the last SSE busy/idle.
 */
function liveStatus(sessionId: string | null, pend: PendingItem[]): NodeStatus {
  if (pend.length > 0) return 'waiting';
  if (!sessionId) return 'idle';
  const live = liveBySession.get(sessionId);
  if (live && (runHasContent(live.current) || live.current.startedAt !== undefined)) return 'running';
  if (sseBusy.get(sessionId) === true) return 'running';
  if (errorFor(sessionId)) return 'error';
  return 'idle';
}

// --- event handling ----------------------------------------------------------

function handleStreamEvent(raw: unknown): void {
  if (!raw || typeof raw !== 'object') return;
  const record = raw as Record<string, unknown>;
  const type = asString(record.type) ?? '';
  const data =
    record.data && typeof record.data === 'object' && !Array.isArray(record.data)
      ? (record.data as Record<string, unknown>)
      : null;
  if (!type || !data) return;
  const now = typeof record.created === 'number' && Number.isFinite(record.created) ? record.created : Date.now();

  switch (type) {
    case 'permission.asked': {
      const sessionID = asString(data.sessionID);
      const id = asString(data.id);
      if (!sessionID || !id) return;
      addPending(sessionID, {
        kind: 'permission',
        id,
        sessionID,
        action: asString(data.action) ?? 'unknown',
        resources: asStringArray(data.resources),
        ...(Array.isArray(data.save) ? { save: asStringArray(data.save) } : {}),
        ...(data.metadata && typeof data.metadata === 'object' ? { metadata: data.metadata as Record<string, unknown> } : {}),
        ...(data.source !== undefined ? { source: data.source } : {}),
        ...(typeof data.message === 'string' ? { message: data.message } : {}),
      });
      return;
    }
    case 'permission.replied': {
      removePending(asString(data.sessionID), 'permission', asString(data.requestID) ?? '');
      return;
    }
    case 'form.created': {
      const form =
        data.form && typeof data.form === 'object' && !Array.isArray(data.form)
          ? (data.form as Record<string, unknown>)
          : null;
      const id = form ? asString(form.id) : undefined;
      const sessionID = form ? (asString(form.sessionID) ?? asString(data.sessionID)) : undefined;
      if (!form || !id || !sessionID) return;
      addPending(sessionID, { kind: 'form', id, sessionID, title: asString(form.title) ?? '', form });
      return;
    }
    case 'form.replied':
    case 'form.cancelled': {
      removePending(asString(data.sessionID), 'form', asString(data.id) ?? '');
      return;
    }
    case 'session.status': {
      const sessionID = asString(data.sessionID);
      const status = data.status && typeof data.status === 'object' ? (data.status as Record<string, unknown>) : null;
      const statusType = status ? asString(status.type) : undefined;
      if (!sessionID || !statusType) return;
      sseBusy.set(sessionID, statusType !== 'idle');
      if (statusType !== 'idle') markTurnActivity(sessionID);
      return;
    }
    case 'session.idle': {
      const sessionID = asString(data.sessionID);
      if (!sessionID) return;
      sseBusy.set(sessionID, false);
      finishLiveRun(sessionID);
      // Compatibility with hosts that still emit session.idle (deduped with execution.succeeded).
      triggerTurnEnd(sessionID);
      return;
    }
    case 'session.execution.started': {
      const sessionID = asString(data.sessionID);
      if (!sessionID) return;
      sseBusy.set(sessionID, true);
      markTurnActivity(sessionID);
      clearSessionError(sessionID);
      startLiveRun(sessionID, now);
      return;
    }
    case 'session.execution.succeeded': {
      const sessionID = asString(data.sessionID);
      if (!sessionID) return;
      sseBusy.set(sessionID, false);
      clearSessionError(sessionID);
      finishLiveRun(sessionID);
      // OpenCode v2 turn end (no session.idle is sent); deduped if idle follows.
      triggerTurnEnd(sessionID);
      return;
    }
    case 'session.execution.failed': {
      const sessionID = asString(data.sessionID);
      if (!sessionID) return;
      sseBusy.set(sessionID, false);
      setSessionError(sessionID, structuredErrorText(data.error));
      finishLiveRun(sessionID);
      return;
    }
    case 'session.execution.interrupted': {
      const sessionID = asString(data.sessionID);
      if (!sessionID) return;
      sseBusy.set(sessionID, false);
      const reason = asString(data.reason) ?? 'unknown';
      // A user stop is a normal end; every other reason is surfaced as an error.
      if (reason === 'user') clearSessionError(sessionID);
      else setSessionError(sessionID, interruptionText(reason));
      finishLiveRun(sessionID);
      return;
    }
    case 'session.text.delta':
    case 'session.text.ended':
    case 'session.reasoning.delta':
    case 'session.reasoning.ended': {
      const sessionID = asString(data.sessionID);
      if (!sessionID) return;
      const live = liveFor(sessionID);
      const parts = type.startsWith('session.text') ? live.current.textParts : live.current.reasoningParts;
      const limit = type.startsWith('session.text') ? LIVE_TEXT_LIMIT : LIVE_REASONING_LIMIT;
      const messageID = asString(data.assistantMessageID) ?? 'message';
      const ordinal = typeof data.ordinal === 'number' && Number.isFinite(data.ordinal) ? data.ordinal : 0;
      const partID = `${messageID}#${ordinal}`;
      if (type.endsWith('.delta')) {
        appendPart(parts, partID, asString(data.delta) ?? '', limit);
      } else {
        const full = asString(data.text);
        if (full !== undefined) setPartText(parts, partID, full, limit);
      }
      return;
    }
    case 'session.tool.input.started': {
      const sessionID = asString(data.sessionID);
      const id = asString(data.id);
      if (!sessionID || !id) return;
      const live = liveFor(sessionID);
      const name = asString(data.name) ?? 'tool';
      rememberToolName(live.current, id, name);
      upsertTool(live.current, id, name, 'input', undefined, now);
      return;
    }
    case 'session.tool.called': {
      const sessionID = asString(data.sessionID);
      const id = asString(data.id);
      if (!sessionID || !id) return;
      const live = liveFor(sessionID);
      const name = live.current.toolNames.get(id) ?? 'tool';
      upsertTool(live.current, id, name, 'called', summarizeToolInput(data.input), now);
      return;
    }
    case 'session.tool.progress': {
      const sessionID = asString(data.sessionID);
      const id = asString(data.id);
      if (!sessionID || !id) return;
      const live = liveFor(sessionID);
      const name = live.current.toolNames.get(id) ?? 'tool';
      upsertTool(live.current, id, name, 'progress', undefined, now);
      return;
    }
    case 'session.tool.success': {
      const sessionID = asString(data.sessionID);
      const id = asString(data.id);
      if (!sessionID || !id) return;
      const live = liveFor(sessionID);
      const name = live.current.toolNames.get(id) ?? 'tool';
      upsertTool(live.current, id, name, 'success', undefined, now);
      return;
    }
    case 'session.tool.failed': {
      const sessionID = asString(data.sessionID);
      const id = asString(data.id);
      if (!sessionID || !id) return;
      const live = liveFor(sessionID);
      const name = live.current.toolNames.get(id) ?? 'tool';
      const errorRecord = data.error && typeof data.error === 'object' ? (data.error as Record<string, unknown>) : null;
      const detail = errorRecord
        ? (asString(errorRecord.message) ?? asString(errorRecord.name) ?? clip(JSON.stringify(errorRecord), 120))
        : undefined;
      upsertTool(live.current, id, name, 'failed', detail, now);
      return;
    }
    default:
      return;
  }
}

// --- SSE subscriber ----------------------------------------------------------

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function eventStreamUrl(useTypeFilter: boolean): string {
  const port = readDesktopPort();
  if (!useTypeFilter) return `http://127.0.0.1:${port}/api/event`;
  const params = new URLSearchParams();
  for (const type of EVENT_TYPES) params.append('types', type);
  return `http://127.0.0.1:${port}/api/event?${params.toString()}`;
}

/**
 * Subscribes to OpenChamber's proxy `GET /api/event` (SSE, frames are
 * `data: {json}` where the event name is the JSON `type` field; `: ...` lines
 * are comments/heartbeats). Reconnects with exponential backoff capped at 30s.
 * Any failure stays inside this loop and never touches the HTTP server.
 */
async function runEventStream(): Promise<void> {
  let everConnected = false;
  let useTypeFilter = true;
  let backoff = SSE_MIN_BACKOFF_MS;
  let lastLoggedFailure = '';
  for (;;) {
    const controller = new AbortController();
    let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
    let connected = false;
    try {
      const response = await fetch(eventStreamUrl(useTypeFilter), {
        headers: { Accept: 'text/event-stream' },
        signal: controller.signal,
      });
      if (response.status === 400 && useTypeFilter) {
        // Server refused the types filter: fall back to the unfiltered stream.
        useTypeFilter = false;
        await response.text().catch(() => '');
        console.error('[blueprint] event stream rejected types filter (400), retrying without filter');
        continue;
      }
      if (!response.ok || !response.body) {
        const text = await response.text().catch(() => '');
        throw new Error(`HTTP ${response.status} ${text.slice(0, 200)}`);
      }
      if (everConnected) {
        // While disconnected events were missed; SSE-derived busy flags may be
        // stale, so drop them and let /api/session/active be the fallback.
        sseBusy.clear();
      }
      everConnected = true;
      connected = true;
      backoff = SSE_MIN_BACKOFF_MS;
      lastLoggedFailure = '';
      console.log('[blueprint] event stream connected');
      reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let dataLines: string[] = [];

      const feedLine = (rawLine: string): void => {
        const line = rawLine.endsWith('\r') ? rawLine.slice(0, -1) : rawLine;
        if (line === '') {
          if (dataLines.length === 0) return;
          const payload = dataLines.join('\n');
          dataLines = [];
          let parsed: unknown;
          try {
            parsed = JSON.parse(payload);
          } catch {
            return; // ignore non-JSON frames
          }
          try {
            handleStreamEvent(parsed);
          } catch (error) {
            console.error('[blueprint] event handler failed:', messageOf(error));
          }
          return;
        }
        if (line.startsWith(':')) return; // heartbeat / comment
        if (line.startsWith('data:')) {
          const value = line.slice(5);
          dataLines.push(value.startsWith(' ') ? value.slice(1) : value);
        }
        // event:, id:, retry: lines are ignored: the event name lives in JSON `type`.
      };

      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let newlineIndex: number;
        while ((newlineIndex = buffer.indexOf('\n')) >= 0) {
          feedLine(buffer.slice(0, newlineIndex));
          buffer = buffer.slice(newlineIndex + 1);
        }
        if (buffer.length > SSE_MAX_BUFFER_CHARS) {
          buffer = '';
          dataLines = [];
        }
      }
      throw new Error('stream ended');
    } catch (error) {
      if (!connected && !lastLoggedFailure) {
        // Log the first failure of a streak only, so an unreachable proxy does
        // not flood the service log while backing off.
        lastLoggedFailure = messageOf(error);
        console.error(`[blueprint] event stream unavailable: ${lastLoggedFailure}`);
      } else if (connected) {
        console.error(`[blueprint] event stream disconnected: ${messageOf(error)}`);
      }
    } finally {
      try {
        reader?.releaseLock();
      } catch {
        /* ignore */
      }
      try {
        controller.abort();
      } catch {
        /* ignore */
      }
    }
    const wait = backoff;
    backoff = Math.min(SSE_MAX_BACKOFF_MS, backoff * 2);
    await delay(wait);
  }
}

// ---------------------------------------------------------------------------
// HTTP helpers
// ---------------------------------------------------------------------------

function sendJson(res: http.ServerResponse, status: number, payload: unknown): void {
  const text = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(text),
    'Cache-Control': 'no-store',
  });
  res.end(text);
}

function sendError(res: http.ServerResponse, status: number, error: string, detail?: string, extra?: Record<string, unknown>): void {
  sendJson(res, status, { error, ...(detail !== undefined ? { detail } : {}), ...(extra ?? {}) });
}

function readBody(req: http.IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new HttpError(413, 'payload-too-large', `请求体超过 ${MAX_BODY_BYTES} 字节`));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', (error) => reject(error));
  });
}

async function readJsonBody(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  const raw = await readBody(req);
  if (!raw.trim()) return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new HttpError(400, 'invalid-json', '请求体不是合法的 JSON');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new HttpError(400, 'invalid-json', '请求体必须是 JSON 对象');
  }
  return parsed as Record<string, unknown>;
}

function textField(body: Record<string, unknown>, key: string): string | undefined {
  const value = body[key];
  return typeof value === 'string' ? value : undefined;
}

function truthyFlag(value: unknown): boolean {
  return value === true || value === 1 || value === 'true' || value === '1';
}

/** `deleteSession=true` may be passed as a query flag or a body field. */
function deleteSessionFlag(url: URL, body: Record<string, unknown>): boolean {
  return truthyFlag(url.searchParams.get('deleteSession')) || truthyFlag(body.deleteSession);
}

// ---------------------------------------------------------------------------
// Node operations
// ---------------------------------------------------------------------------

function findNode(store: StoreFile, id: string): StoredNode {
  const node = store.nodes.find((item) => item.id === id);
  if (!node) throw new HttpError(404, 'node-not-found', `节点不存在: ${id}`);
  return node;
}

/**
 * Starts a node: sends 【开工】 (hasRun=false) or 【继续】 (hasRun=true) through
 * the injection-aware prompt path. A non-empty `node.prompt` is appended after
 * the 开工/继续 block (keeps the pre-2.0 node prompt behaviour). The first
 * successful start also prepends the 【开场】 block and flips `hasRun` to true.
 */
async function startNode(node: StoredNode, active: Set<string>): Promise<{ ok: true; alreadyRunning?: true }> {
  if (!node.sessionId) throw new HttpError(400, 'no-session', '节点没有关联的 OpenCode 会话');
  if (active.has(node.sessionId)) return { ok: true, alreadyRunning: true };
  const store = loadStore();
  const fresh = store.nodes.find((item) => item.id === node.id) ?? node;
  const hasRun = fresh.hasRun === true;
  const heading = hasRun ? `【继续】\n${CONTINUE_BODY}` : `【开工】\n${START_BODY}`;
  const core = fresh.prompt.trim() ? `${heading}\n\n${fresh.prompt}` : heading;
  await sendPromptToNode(fresh.id, core);
  if (!hasRun) markNodeFields(fresh.id, { hasRun: true });
  return { ok: true };
}

async function stopNode(node: StoredNode): Promise<{ ok: true }> {
  if (!node.sessionId) throw new HttpError(400, 'no-session', '节点没有关联的 OpenCode 会话');
  await ocRequest('POST', sessionPath(node.sessionId, '/interrupt'));
  return { ok: true };
}

async function handleState(res: http.ServerResponse): Promise<void> {
  const store = loadStore();
  try {
    const active = await fetchActiveSessions();
    const nodes = store.nodes.map((node) => publicNode(node, statusFor(node, active), store.receipts));
    sendJson(res, 200, {
      nodes,
      liveCount: nodes.filter((node) => node.status === 'running').length,
      trashCount: store.trash.length,
      inboxCount: inboxCountOf(store),
      receiptCount: nodes.reduce((sum, node) => sum + node.receiptCount, 0),
    });
  } catch (error) {
    if (error instanceof OcError) {
      // Keep the nodes visible so the canvas does not empty out while OpenCode is away.
      const nodes = store.nodes.map((node) => publicNode(node, 'unknown', store.receipts));
      sendJson(res, error.httpStatus, {
        error: error.code,
        detail: error.message,
        nodes,
        liveCount: 0,
        trashCount: store.trash.length,
        inboxCount: inboxCountOf(store),
        receiptCount: nodes.reduce((sum, node) => sum + node.receiptCount, 0),
      });
      return;
    }
    throw error;
  }
}

async function handleCreateNode(req: http.IncomingMessage, res: http.ServerResponse): Promise<void> {
  const body = await readJsonBody(req);
  const title = (textField(body, 'title') ?? '').trim();
  const prompt = textField(body, 'prompt') ?? '';
  const descriptionRaw = (textField(body, 'description') ?? '').trim();
  const parentRaw = (textField(body, 'parentId') ?? '').trim();
  const parentId = parentRaw || null;
  const dirRaw = (textField(body, 'directory') ?? '').trim();
  const directory = dirRaw || DEFAULT_DIRECTORY;

  if (!title) throw new HttpError(400, 'title-required', '节点名称不能为空');

  const before = loadStore();
  if (parentId && !before.nodes.some((node) => node.id === parentId)) {
    throw new HttpError(400, 'parent-not-found', `父节点不存在: ${parentId}`);
  }

  // Optional model selection; absent/null = OpenCode default. Validated before
  // any session is created so a bad variant does not leave an orphan session.
  // When no model is passed, the configured default model (settings) applies;
  // if that default no longer validates (model gone / variant unavailable) the
  // node is still created and simply falls back to the OpenCode default rather
  // than being stuck behind a 400.
  let model: NodeModel | null;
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

  // Optional node type (OpenCode agent); absent/null/empty = the configured
  // default agent (settings, falling back to `orchestrator` when the configured
  // agent no longer validates). With the stock default (`orchestrator`) nothing
  // is looked up, exactly as before settings existed; a configured default is
  // validated against GET /api/agent before any session is created.
  let agent: string;
  const rawAgent = body.agent;
  const agentUnset =
    rawAgent === undefined || rawAgent === null || (typeof rawAgent === 'string' && !rawAgent.trim());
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

  // Create the OpenCode session. The session title mirrors the node name so the
  // user can recognise it in the session list. OpenCode takes the model as
  // `{ providerID, id, variant? }` (field is `id`, not `modelID`).
  const sessionBody: Record<string, unknown> = { title, agent, location: { directory } };
  if (model) sessionBody.model = model;
  const created = await ocRequest('POST', '/api/session', sessionBody);
  const data = created as { data?: { id?: unknown }; id?: unknown } | null;
  const sessionId = data?.data?.id ?? data?.id;
  if (typeof sessionId !== 'string' || !sessionId) {
    throw new OcError('opencode-bad-response', 502, `创建会话的返回缺少 id: ${JSON.stringify(created).slice(0, 300)}`);
  }

  // Reload after the await so a concurrent change is not overwritten.
  const store = loadStore();
  ensureNumbering(store);
  store.numberSeq[directory] = (store.numberSeq[directory] ?? 0) + 1;
  const effectiveParent = parentId && store.nodes.some((node) => node.id === parentId) ? parentId : null;
  const node: StoredNode = {
    id: newNodeId(),
    number: store.numberSeq[directory],
    title,
    prompt,
    parentId: effectiveParent,
    sessionId,
    createdAt: Date.now(),
    directory,
    ...(model ? { model } : {}),
    agent,
    ...(descriptionRaw ? { description: descriptionRaw } : {}),
  };
  store.nodes.push(node);
  saveStore(store);
  await writeDivisionTable(directory, store);
  sendJson(res, 201, { node: publicNode(node, 'idle', store.receipts) });
}

async function handleModels(res: http.ServerResponse, url: URL): Promise<void> {
  const dirRaw = (url.searchParams.get('directory') ?? '').trim();
  const directory = dirRaw || DEFAULT_DIRECTORY;
  const models = await fetchModels(directory);
  sendJson(res, 200, { models });
}

async function handleAgents(res: http.ServerResponse, url: URL): Promise<void> {
  const dirRaw = (url.searchParams.get('directory') ?? '').trim();
  const directory = dirRaw || DEFAULT_DIRECTORY;
  const agents = await fetchAgents(directory);
  sendJson(res, 200, { agents });
}

// ---------------------------------------------------------------------------
// Settings (GET/PATCH /settings)
//
// Persisted in blueprint.json next to the nodes. PATCH accepts any subset of
// { defaultAgent, defaultModel, templates }; everything is validated BEFORE the
// store is written, so a rejected patch leaves the saved settings untouched.
// An optional `directory` body field (not persisted) selects which OpenCode
// project the agent/model validation runs against; it defaults to the service
// home directory, the same fallback POST /nodes uses.
// ---------------------------------------------------------------------------

function handleGetSettings(res: http.ServerResponse): void {
  const store = loadStore();
  sendJson(res, 200, { settings: store.settings });
}

async function handlePatchSettings(req: http.IncomingMessage, res: http.ServerResponse): Promise<void> {
  const body = await readJsonBody(req);
  const store = loadStore();
  const next: BlueprintSettings = {
    defaultAgent: store.settings.defaultAgent,
    defaultModel: store.settings.defaultModel,
    templates: store.settings.templates.map((item) => ({ ...item })),
  };

  const dirRaw = (textField(body, 'directory') ?? '').trim();
  const directory = dirRaw || DEFAULT_DIRECTORY;

  if ('defaultAgent' in body) {
    next.defaultAgent = await validateAgent(body.defaultAgent, directory);
  }
  if ('defaultModel' in body) {
    next.defaultModel = body.defaultModel === null ? null : await validateModel(body.defaultModel, directory);
  }
  if ('templates' in body) {
    const raw = body.templates;
    if (!Array.isArray(raw)) {
      throw new HttpError(400, 'invalid-templates', 'templates 必须是数组');
    }
    if (raw.length > MAX_TEMPLATES) {
      throw new HttpError(400, 'invalid-templates', `templates 最多 ${MAX_TEMPLATES} 条，收到 ${raw.length} 条`);
    }
    const templates: Array<{ name: string; prompt: string }> = [];
    for (const item of raw) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        throw new HttpError(400, 'invalid-templates', '每条模板必须是 {name, prompt} 对象');
      }
      const entry = item as Record<string, unknown>;
      const name = typeof entry.name === 'string' ? entry.name.trim() : '';
      const prompt = typeof entry.prompt === 'string' ? entry.prompt.trim() : '';
      if (!name) throw new HttpError(400, 'invalid-templates', '模板名称不能为空');
      if (name.length > TEMPLATE_NAME_MAX) {
        throw new HttpError(400, 'invalid-templates', `模板名称不能超过 ${TEMPLATE_NAME_MAX} 字符`);
      }
      if (!prompt) throw new HttpError(400, 'invalid-templates', `模板「${name}」的内容不能为空`);
      templates.push({ name, prompt });
    }
    next.templates = templates;
  }

  // Reload after the awaits so a concurrent node change is not overwritten.
  const fresh = loadStore();
  fresh.settings = next;
  saveStore(fresh);
  sendJson(res, 200, { settings: next });
}

/**
 * POST /nodes/:id/model  body { model: { providerID, id, variant? } | null }
 *
 * - non-null: validated against /api/model, forwarded to OpenCode
 *   `POST /api/session/{sid}/model` body `{ model }` when the node has a
 *   session; the store is updated only when that call succeeds.
 * - null: "back to default". Only the local record is cleared; OpenCode has no
 *   endpoint to unset a session model, so the session keeps whatever model it
 *   last had and OpenCode stays the source of truth for what runs.
 *
 * PATCH /nodes/:id intentionally does not handle `model`; use this endpoint.
 */
async function handleNodeModel(req: http.IncomingMessage, res: http.ServerResponse, id: string): Promise<void> {
  const body = await readJsonBody(req);
  if (!('model' in body)) {
    throw new HttpError(400, 'invalid-model', '缺少 model 字段（恢复默认请传 null）');
  }
  const store = loadStore();
  const node = findNode(store, id);
  let next: NodeModel | null;
  if (body.model === null) {
    next = null;
  } else {
    next = await validateModel(body.model, node.directory || DEFAULT_DIRECTORY);
    if (node.sessionId) {
      await ocRequest('POST', sessionPath(node.sessionId, '/model'), { model: next });
    }
  }
  // Reload after the await so a concurrent change is not overwritten.
  const fresh = loadStore();
  const target = findNode(fresh, id);
  target.model = next;
  saveStore(fresh);
  sendJson(res, 200, {
    node: publicNode(target, liveStatus(target.sessionId, pendingFor(target.sessionId)), fresh.receipts),
  });
}

/**
 * POST /nodes/:id/agent  body { agent }
 *
 * Validates `agent` against GET /api/agent (internal agents refused), forwards
 * it to OpenCode `POST /api/session/{sid}/agent` body `{ agent }` when the node
 * has a session, and writes the store only when that call succeeds. Sessions
 * are optional on legacy nodes: those only update the local record.
 */
async function handleNodeAgent(req: http.IncomingMessage, res: http.ServerResponse, id: string): Promise<void> {
  const body = await readJsonBody(req);
  const store = loadStore();
  const node = findNode(store, id);
  const agent = await validateAgent(body.agent, node.directory || DEFAULT_DIRECTORY);
  if (node.sessionId) {
    await ocRequest('POST', sessionPath(node.sessionId, '/agent'), { agent });
  }
  // Reload after the await so a concurrent change is not overwritten.
  const fresh = loadStore();
  const target = findNode(fresh, id);
  target.agent = agent;
  saveStore(fresh);
  await writeDivisionTable(nodeDirectory(target), fresh);
  sendJson(res, 200, {
    node: publicNode(target, liveStatus(target.sessionId, pendingFor(target.sessionId)), fresh.receipts),
  });
}

async function handlePatchNode(req: http.IncomingMessage, res: http.ServerResponse, id: string): Promise<void> {
  const body = await readJsonBody(req);
  const store = loadStore();
  const node = findNode(store, id);
  // flag must be the number 0, 1 or 2 (strings such as "1" are rejected).
  let nextFlag: 0 | 1 | 2 | undefined;
  if ('flag' in body) {
    const raw = body.flag;
    if (raw !== 0 && raw !== 1 && raw !== 2) {
      throw new HttpError(400, 'invalid-flag', 'flag 只能是数字 0（无）、1（黄）或 2（红）');
    }
    nextFlag = raw;
  }
  // position first, so an invalid value changes nothing (not even title/prompt).
  // `null` clears the manual placement (back to auto layout); anything else that
  // is not a {x:number,y:number} object is a 400.
  if ('position' in body) {
    if (body.position === null) {
      node.position = null;
    } else {
      const position = sanitizePosition(body.position);
      if (!position) {
        throw new HttpError(400, 'invalid-position', 'position 必须是 {x:number, y:number} 对象或 null');
      }
      node.position = position;
    }
  }
  const title = textField(body, 'title');
  if (title !== undefined) {
    const trimmed = title.trim();
    if (!trimmed) throw new HttpError(400, 'title-required', '节点名称不能为空');
    node.title = trimmed;
  }
  const prompt = textField(body, 'prompt');
  if (prompt !== undefined) node.prompt = prompt;
  const description = textField(body, 'description');
  if (description !== undefined) node.description = description.trim();
  if (nextFlag !== undefined) node.flag = nextFlag;
  saveStore(store);
  if (title !== undefined || description !== undefined) await writeDivisionTable(nodeDirectory(node), store);
  sendJson(res, 200, { node: publicNode(node, liveStatus(node.sessionId, pendingFor(node.sessionId)), store.receipts) });
}

/**
 * DELETE /nodes/:id [?deleteSession=true | body { deleteSession: true }]
 *
 * Soft delete: the node moves from `nodes` into `trash` with `deletedAt` and
 * keeps all its fields. The OpenCode session is kept unless `deleteSession=true`.
 * If deleting that session fails, the node is still trashed and the response
 * carries `sessionDeleteError` (a missing 404 session counts as success).
 */
async function handleDeleteNode(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  id: string,
  url: URL,
): Promise<void> {
  const body = await readJsonBody(req);
  const deleteSession = deleteSessionFlag(url, body);
  const store = loadStore();
  const index = store.nodes.findIndex((node) => node.id === id);
  if (index < 0) throw new HttpError(404, 'node-not-found', `节点不存在: ${id}`);
  const [removed] = store.nodes.splice(index, 1);
  const trashed: TrashedNode = { ...removed, deletedAt: Date.now() };
  // A node id can only appear once in the trash.
  store.trash = store.trash.filter((item) => item.id !== removed.id);
  store.trash.push(trashed);
  saveStore(store);

  // In-memory event state for a session no visible node references any more
  // can be dropped (same rule as before soft delete was introduced).
  const sid = removed.sessionId;
  if (sid && !store.nodes.some((node) => node.sessionId === sid)) dropSessionState(sid);
  // A deleted node's pending proposals are dropped (same rule as confirm's delete).
  for (const proposal of store.proposals) {
    if (proposal.status === 'pending' && proposal.proposerNodeId === removed.id) {
      proposal.status = 'replaced';
      proposal.decidedAt = Date.now();
    }
  }
  saveStore(store);
  await writeDivisionTable(nodeDirectory(removed), store);

  const payload: Record<string, unknown> = { ok: true, trashed: true };
  if (deleteSession && sid) await applySessionDelete(payload, sid);
  sendJson(res, 200, payload);
}

// ---------------------------------------------------------------------------
// Recycle bin (soft-deleted nodes)
// ---------------------------------------------------------------------------

function handleTrashList(res: http.ServerResponse): void {
  const store = loadStore();
  const items = [...store.trash].sort((a, b) => b.deletedAt - a.deletedAt).map(publicTrashNode);
  sendJson(res, 200, { items });
}

function findTrashNode(store: StoreFile, id: string): TrashedNode {
  const item = store.trash.find((node) => node.id === id);
  if (!item) throw new HttpError(404, 'trash-not-found', `回收站里没有节点: ${id}`);
  return item;
}

/**
 * POST /trash/:id/restore
 * Moves the node back into `nodes`. When its parent is no longer on the canvas
 * (also trashed, purged or missing), `parentId` becomes null.
 */
async function handleTrashRestore(res: http.ServerResponse, id: string): Promise<void> {
  const store = loadStore();
  const item = findTrashNode(store, id);
  store.trash = store.trash.filter((node) => node.id !== id);
  const existing = store.nodes.find((node) => node.id === id);
  if (existing) {
    // Already back on the canvas: just drop the duplicate trash copy.
    saveStore(store);
    sendJson(res, 200, {
      node: publicNode(existing, liveStatus(existing.sessionId, pendingFor(existing.sessionId)), store.receipts),
    });
    return;
  }
  const parentAlive = item.parentId !== null && store.nodes.some((node) => node.id === item.parentId);
  const restored: StoredNode = {
    id: item.id,
    number: item.number,
    title: item.title,
    prompt: item.prompt,
    parentId: parentAlive ? item.parentId : null,
    sessionId: item.sessionId,
    createdAt: item.createdAt,
    ...(item.directory !== undefined ? { directory: item.directory } : {}),
    ...(item.model !== undefined ? { model: item.model } : {}),
    ...(item.position ? { position: item.position } : {}),
    agent: item.agent || DEFAULT_AGENT,
    ...(item.description !== undefined ? { description: item.description } : {}),
    ...(item.hasRun !== undefined ? { hasRun: item.hasRun } : {}),
    ...(item.seenRelationKey !== undefined ? { seenRelationKey: item.seenRelationKey } : {}),
    ...(item.lastNote !== undefined ? { lastNote: item.lastNote } : {}),
  };
  ensureNumbering(store);
  store.nodes.push(restored);
  saveStore(store);
  await writeDivisionTable(nodeDirectory(restored), store);
  sendJson(res, 200, {
    node: publicNode(restored, liveStatus(restored.sessionId, pendingFor(restored.sessionId)), store.receipts),
  });
}

/**
 * DELETE /trash/:id [?deleteSession=true | body { deleteSession: true }]
 * Permanently removes one trashed node; optionally deletes its OpenCode session.
 */
async function handleTrashPurge(
  req: http.IncomingMessage,
  res: http.ServerResponse,
  id: string,
  url: URL,
): Promise<void> {
  const body = await readJsonBody(req);
  const deleteSession = deleteSessionFlag(url, body);
  const store = loadStore();
  const item = findTrashNode(store, id);
  store.trash = store.trash.filter((node) => node.id !== id);
  saveStore(store);
  if (item.sessionId && !store.nodes.some((node) => node.sessionId === item.sessionId)) dropSessionState(item.sessionId);
  const payload: Record<string, unknown> = { ok: true };
  if (deleteSession && item.sessionId) await applySessionDelete(payload, item.sessionId);
  sendJson(res, 200, payload);
}

/** POST /trash/empty  body { deleteSession?: boolean } */
async function handleTrashEmpty(req: http.IncomingMessage, res: http.ServerResponse): Promise<void> {
  const body = await readJsonBody(req);
  const deleteSession = truthyFlag(body.deleteSession);
  const store = loadStore();
  const items = store.trash;
  store.trash = [];
  saveStore(store);
  for (const item of items) {
    if (item.sessionId && !store.nodes.some((node) => node.sessionId === item.sessionId)) dropSessionState(item.sessionId);
  }
  let sessionsDeleted = 0;
  let sessionsPending = 0;
  const errors: Array<{ id: string; sessionId: string; error: string }> = [];
  if (deleteSession) {
    const targets = items.filter((item): item is TrashedNode & { sessionId: string } => typeof item.sessionId === 'string' && item.sessionId.length > 0);
    // Start every session deletion up front, then wait for all of them at most
    // SESSION_DELETE_WAIT_MS; whatever is still running finishes in the background.
    let sessionsSettled = 0;
    const tasks = targets.map((item) =>
      deleteOcSession(item.sessionId).then((result) => {
        sessionsSettled += 1;
        return { item, result };
      }),
    );
    let timer: ReturnType<typeof setTimeout> | undefined;
    const outcome = await Promise.race([
      Promise.all(tasks).then((results) => ({ done: true as const, results })),
      new Promise<{ done: false }>((resolve) => {
        timer = setTimeout(() => resolve({ done: false }), SESSION_DELETE_WAIT_MS);
      }),
    ]);
    if (timer !== undefined) clearTimeout(timer);
    if (outcome.done) {
      for (const { item, result } of outcome.results) {
        if (result.ok) sessionsDeleted += 1;
        else errors.push({ id: item.id, sessionId: item.sessionId, error: result.error ?? '删除 OpenCode 会话失败' });
      }
    } else {
      sessionsPending = targets.length - sessionsSettled;
      for (const task of tasks) {
        void task.then(({ item, result }) => {
          if (!result.ok) console.warn(`[blueprint] background session delete failed for ${item.sessionId}: ${result.error ?? 'unknown'}`);
        });
      }
    }
  }
  sendJson(res, 200, {
    ok: true,
    removed: items.length,
    sessionsDeleted,
    ...(sessionsPending > 0 ? { sessionsPending } : {}),
    ...(errors.length > 0 ? { sessionDeleteErrors: errors } : {}),
  });
}

async function handleStartNode(res: http.ServerResponse, id: string): Promise<void> {
  const store = loadStore();
  const node = findNode(store, id);
  if (!node.sessionId) throw new HttpError(400, 'no-session', '节点没有关联的 OpenCode 会话');
  const active = await fetchActiveSessions();
  const result = await startNode(node, active);
  sendJson(res, 200, result);
}

async function handleStopNode(res: http.ServerResponse, id: string): Promise<void> {
  const store = loadStore();
  const node = findNode(store, id);
  if (!node.sessionId) throw new HttpError(400, 'no-session', '节点没有关联的 OpenCode 会话');
  const result = await stopNode(node);
  sendJson(res, 200, result);
}

async function handleSayNode(req: http.IncomingMessage, res: http.ServerResponse, id: string): Promise<void> {
  const body = await readJsonBody(req);
  const text = textField(body, 'text') ?? '';
  if (!text.trim()) throw new HttpError(400, 'text-required', '消息内容不能为空');
  const store = loadStore();
  const node = findNode(store, id);
  if (!node.sessionId) throw new HttpError(400, 'no-session', '节点没有关联的 OpenCode 会话');
  // 用户直接开口：这个节点挂着的待回复都算回了（原版 你开口）.
  if (settleReceipts(store, node.id, 'answered', '') > 0) saveStore(store);
  await sendPromptToNode(node.id, text);
  sendJson(res, 200, { ok: true });
}

/**
 * Fallback when SSE events were missed: OpenCode's idle messages carry
 * `outcome` (`succeeded|failed|interrupted`) and `error`. A succeeded outcome
 * clears any stale error; a failed outcome fills in an error only when none is
 * recorded yet (a recorded prompt/SSE error is more specific).
 */
function reconcileOutcomeFromMessages(sessionId: string, response: unknown): void {
  const data = Array.isArray(response) ? response : (response as { data?: unknown } | null)?.data;
  if (!Array.isArray(data)) return;
  for (let index = data.length - 1; index >= 0; index -= 1) {
    const item = data[index];
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    if (record.type !== 'idle') continue;
    const outcome = asString(record.outcome);
    if (outcome === 'succeeded') clearSessionError(sessionId);
    else if (outcome === 'failed' && !errorFor(sessionId)) setSessionError(sessionId, structuredErrorText(record.error));
    return;
  }
}

async function handleNodeMessages(res: http.ServerResponse, id: string): Promise<void> {
  const store = loadStore();
  const node = findNode(store, id);
  if (!node.sessionId) throw new HttpError(400, 'no-session', '节点没有关联的 OpenCode 会话');
  const response = await ocRequest('GET', sessionPath(node.sessionId, `/message?limit=${MESSAGE_LIMIT}&order=asc`));
  reconcileOutcomeFromMessages(node.sessionId, response);
  sendJson(res, 200, { messages: cleanMessages(response) });
}

function handleNodePending(res: http.ServerResponse, id: string): void {
  const store = loadStore();
  const node = findNode(store, id);
  sendJson(res, 200, { pending: pendingFor(node.sessionId).map(publicPending) });
}

/**
 * GET /inbox — every pending item (permission/form) across all sessions that a
 * visible node references, aggregated. Items are keyed by the node that owns
 * the session (`nodeId`/`nodeTitle`), so the panel can answer from one place.
 * Trashed nodes are not part of `store.nodes`, so their pendings never appear;
 * a reply still goes through POST /nodes/:id/reply.
 */
function handleInbox(res: http.ServerResponse): void {
  const store = loadStore();
  const items: Array<Record<string, unknown>> = [];
  for (const node of store.nodes) {
    for (const item of pendingFor(node.sessionId)) {
      const base = { nodeId: node.id, nodeTitle: node.title, sessionId: node.sessionId, kind: item.kind, id: item.id };
      if (item.kind === 'permission') {
        items.push({
          ...base,
          action: item.action,
          resources: item.resources,
          ...(item.save !== undefined ? { save: item.save } : {}),
          ...(item.metadata !== undefined ? { metadata: item.metadata } : {}),
          ...(item.source !== undefined ? { source: item.source } : {}),
          ...(item.message !== undefined ? { message: item.message } : {}),
        });
      } else {
        items.push({ ...base, title: item.title, form: item.form });
      }
    }
  }
  sendJson(res, 200, { items });
}

/** Total pendings across visible nodes = the panel's inbox badge count. */
function inboxCountOf(store: StoreFile): number {
  let count = 0;
  for (const node of store.nodes) count += pendingFor(node.sessionId).length;
  return count;
}

function handleNodeLive(res: http.ServerResponse, id: string): void {
  const store = loadStore();
  const node = findNode(store, id);
  const pend = pendingFor(node.sessionId);
  const { current, lastRun } = livePayload(node.sessionId);
  sendJson(res, 200, {
    status: liveStatus(node.sessionId, pend),
    error: errorFor(node.sessionId),
    current,
    lastRun,
    pending: pend.map(publicPending),
  });
}

/**
 * Forwards a reply for one of the node's pending items to OpenCode and removes
 * the item from the pending list right away (without waiting for the reply
 * event).
 *
 * OpenCode schemas (verified against the running server's /openapi.json):
 *  - POST /api/session/{sessionID}/permission/{requestID}/reply
 *      body: { decision: "once" | "always" | "reject", message?: string | null }
 *            (required: ["decision"], additionalProperties: false)
 *      response: 204 No Content
 *    Permission.Reply = { type: "string", enum: ["once", "always", "reject"] }
 *  - POST /api/session/{sessionID}/form/{formID}/reply
 *      body: Form.Reply = { answer: Form.Answer },
 *            Form.Answer = { [key: string]: string | number | boolean | string[] }
 *            (required: ["answer"], additionalProperties: false)
 *      response: 204 No Content
 *  - DELETE /api/session/{sessionID}/form/{formID}?message=...  (cancel, 204)
 *
 * Request body of this endpoint:
 *   { kind: "permission", id, decision, message? }
 *   { kind: "form", id, body: { answer: {...} } }  (a bare { key: value } map is also accepted)
 *   { kind: "form", id, cancel: true, message? }
 */
async function handleReplyNode(req: http.IncomingMessage, res: http.ServerResponse, id: string): Promise<void> {
  const body = await readJsonBody(req);
  const kind = textField(body, 'kind');
  const pendingId = textField(body, 'id');
  if (kind !== 'permission' && kind !== 'form') {
    throw new HttpError(400, 'kind-required', 'kind 必须是 permission 或 form');
  }
  if (!pendingId) throw new HttpError(400, 'id-required', '缺少待办 id');

  const store = loadStore();
  const node = findNode(store, id);
  if (!node.sessionId) throw new HttpError(400, 'no-session', '节点没有关联的 OpenCode 会话');
  const sessionId = node.sessionId;
  const item = pendingFor(sessionId).find((it) => it.kind === kind && it.id === pendingId);
  if (!item) throw new HttpError(404, 'pending-not-found', `该节点没有待处理的 ${kind}: ${pendingId}`);

  if (item.kind === 'permission') {
    const decision = textField(body, 'decision');
    if (decision !== 'once' && decision !== 'always' && decision !== 'reject') {
      throw new HttpError(400, 'invalid-decision', 'decision 必须是 once、always 或 reject');
    }
    const message = textField(body, 'message');
    const payload: Record<string, unknown> = { decision };
    if (message !== undefined) payload.message = message;
    const response = await ocRequest(
      'POST',
      sessionPath(sessionId, `/permission/${encodeURIComponent(pendingId)}/reply`),
      payload,
    );
    removePending(sessionId, 'permission', pendingId);
    sendJson(res, 200, { ok: true, kind: 'permission', id: pendingId, decision, opencode: response });
    return;
  }

  if (body.cancel === true) {
    const message = textField(body, 'message');
    const query = message ? `?message=${encodeURIComponent(message)}` : '';
    const response = await ocRequest('DELETE', sessionPath(sessionId, `/form/${encodeURIComponent(pendingId)}${query}`));
    removePending(sessionId, 'form', pendingId);
    sendJson(res, 200, { ok: true, kind: 'form', id: pendingId, cancelled: true, opencode: response });
    return;
  }

  const rawBody = body.body;
  if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
    throw new HttpError(400, 'body-required', 'form 回复缺少 body（应为 {"answer": {...}}）');
  }
  const bodyRecord = rawBody as Record<string, unknown>;
  const answer =
    bodyRecord.answer && typeof bodyRecord.answer === 'object' && !Array.isArray(bodyRecord.answer)
      ? bodyRecord.answer
      : bodyRecord;
  const response = await ocRequest(
    'POST',
    sessionPath(sessionId, `/form/${encodeURIComponent(pendingId)}/reply`),
    { answer },
  );
  removePending(sessionId, 'form', pendingId);
  sendJson(res, 200, { ok: true, kind: 'form', id: pendingId, opencode: response });
}

type ActionResults = Array<{
  id: string;
  title: string;
  ok: boolean;
  alreadyRunning?: boolean;
  error?: string;
  detail?: string;
}>;

/**
 * How many nodes start/stop at the same time in /start-all and /stop-all.
 * OpenCode tolerates a few concurrent prompts but slows down visibly beyond
 * that, so a small fixed pool (4) gives most of the speed-up without
 * stampeding it. Results are written back by index, so the response keeps the
 * node order even though the work runs concurrently.
 */
const BULK_CONCURRENCY = 4;

/** Runs `task` over `targets` with at most BULK_CONCURRENCY in flight; results keep `targets` order. */
async function runBulk(targets: StoredNode[], task: (node: StoredNode) => Promise<ActionResults[number]>): Promise<ActionResults> {
  const results: ActionResults = new Array(targets.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(BULK_CONCURRENCY, targets.length) }, async () => {
    for (;;) {
      const index = cursor;
      cursor += 1;
      if (index >= targets.length) return;
      results[index] = await task(targets[index]);
    }
  });
  await Promise.all(workers);
  return results;
}

async function handleStartAll(res: http.ServerResponse): Promise<void> {
  const store = loadStore();
  const targets = store.nodes.filter((node) => node.sessionId);
  // One active query up front; if it fails we do not send prompts blindly.
  const active = await fetchActiveSessions();
  const results = await runBulk(targets, async (node) => {
    try {
      const result = await startNode(node, active);
      return { id: node.id, title: node.title, ok: true, ...(result.alreadyRunning ? { alreadyRunning: true } : {}) };
    } catch (error) {
      return {
        id: node.id,
        title: node.title,
        ok: false,
        error: error instanceof HttpError || error instanceof OcError ? error.code : 'failed',
        detail: messageOf(error),
      };
    }
  });
  sendJson(res, 200, { ok: results.every((item) => item.ok), results });
}

async function handleStopAll(res: http.ServerResponse): Promise<void> {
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
        error: error instanceof HttpError || error instanceof OcError ? error.code : 'failed',
        detail: messageOf(error),
      };
    }
  });
  sendJson(res, 200, { ok: results.every((item) => item.ok), results });
}

// ---------------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------------

async function route(req: http.IncomingMessage, res: http.ServerResponse): Promise<void> {
  if (req.headers.authorization !== `Bearer ${TOKEN}`) {
    sendError(res, 401, 'unauthorized', '缺少或错误的 Authorization Bearer token');
    return;
  }
  const url = new URL(req.url ?? '/', 'http://127.0.0.1');
  const pathname = url.pathname;
  const method = (req.method ?? 'GET').toUpperCase();

  if (pathname === '/health') {
    if (method !== 'GET') return sendError(res, 405, 'method-not-allowed', `${method} /health`);
    sendJson(res, 200, {});
    return;
  }

  if (pathname === '/state') {
    if (method !== 'GET') return sendError(res, 405, 'method-not-allowed', `${method} /state`);
    await handleState(res);
    return;
  }

  if (pathname === '/models') {
    if (method !== 'GET') return sendError(res, 405, 'method-not-allowed', `${method} /models`);
    await handleModels(res, url);
    return;
  }

  if (pathname === '/agents') {
    if (method !== 'GET') return sendError(res, 405, 'method-not-allowed', `${method} /agents`);
    await handleAgents(res, url);
    return;
  }

  if (pathname === '/projects') {
    if (method !== 'GET') return sendError(res, 405, 'method-not-allowed', `${method} /projects`);
    handleProjects(res, url);
    return;
  }

  if (pathname === '/project-memory') {
    if (method === 'GET') {
      await handleGetProjectMemory(res, url);
      return;
    }
    if (method === 'PUT') {
      await handlePutProjectMemory(req, res);
      return;
    }
    return sendError(res, 405, 'method-not-allowed', `${method} /project-memory`);
  }

  if (pathname === '/settings') {
    if (method === 'GET') {
      handleGetSettings(res);
      return;
    }
    if (method === 'PATCH') {
      await handlePatchSettings(req, res);
      return;
    }
    return sendError(res, 405, 'method-not-allowed', `${method} /settings`);
  }

  if (pathname === '/trash') {
    if (method !== 'GET') return sendError(res, 405, 'method-not-allowed', `${method} /trash`);
    handleTrashList(res);
    return;
  }

  if (pathname === '/inbox') {
    if (method !== 'GET') return sendError(res, 405, 'method-not-allowed', `${method} /inbox`);
    handleInbox(res);
    return;
  }

  if (pathname === '/proposals') {
    if (method !== 'GET') return sendError(res, 405, 'method-not-allowed', `${method} /proposals`);
    handleProposalsList(res, url);
    return;
  }

  const proposalMatch = /^\/proposals\/([^/]+)(?:\/(confirm|reject))?$/.exec(pathname);
  if (proposalMatch) {
    const proposalId = decodeURIComponent(proposalMatch[1]);
    const action = proposalMatch[2] ?? '';
    if (!action) {
      if (method === 'GET') {
        handleProposalGet(res, proposalId);
        return;
      }
      if (method === 'PATCH') {
        await handleProposalPatch(req, res, proposalId);
        return;
      }
      return sendError(res, 405, 'method-not-allowed', `${method} ${pathname}`);
    }
    if (method !== 'POST') return sendError(res, 405, 'method-not-allowed', `${method} ${pathname}`);
    if (action === 'confirm') {
      await handleProposalConfirm(res, proposalId);
      return;
    }
    await handleProposalReject(res, proposalId);
    return;
  }

  if (pathname === '/receipts') {
    if (method !== 'GET') return sendError(res, 405, 'method-not-allowed', `${method} /receipts`);
    handleReceiptsList(res);
    return;
  }

  if (pathname === '/notes') {
    if (method !== 'GET') return sendError(res, 405, 'method-not-allowed', `${method} /notes`);
    handleNotesList(res);
    return;
  }

  if (pathname === '/tools/propose-nodes') {
    if (method !== 'POST') return sendError(res, 405, 'method-not-allowed', `${method} /tools/propose-nodes`);
    await handleToolProposeNodes(res, req);
    return;
  }

  if (pathname === '/tools/pass-note') {
    if (method !== 'POST') return sendError(res, 405, 'method-not-allowed', `${method} /tools/pass-note`);
    await handleToolPassNote(res, req);
    return;
  }

  const receiptsMatch = /^\/nodes\/([^/]+)\/receipts\/(reply|ack)$/.exec(pathname);
  if (receiptsMatch) {
    const nodeId = decodeURIComponent(receiptsMatch[1]);
    const action = receiptsMatch[2];
    if (method !== 'POST') return sendError(res, 405, 'method-not-allowed', `${method} ${pathname}`);
    if (action === 'reply') {
      await handleReceiptReply(req, res, nodeId);
      return;
    }
    handleReceiptAck(res, nodeId);
    return;
  }

  if (pathname === '/trash/empty') {
    if (method !== 'POST') return sendError(res, 405, 'method-not-allowed', `${method} /trash/empty`);
    await handleTrashEmpty(req, res);
    return;
  }

  const trashMatch = /^\/trash\/([^/]+)(?:\/(restore))?$/.exec(pathname);
  if (trashMatch) {
    const id = decodeURIComponent(trashMatch[1]);
    const action = trashMatch[2] ?? '';
    if (action === 'restore') {
      if (method !== 'POST') return sendError(res, 405, 'method-not-allowed', `${method} ${pathname}`);
      await handleTrashRestore(res, id);
      return;
    }
    if (method !== 'DELETE') return sendError(res, 405, 'method-not-allowed', `${method} ${pathname}`);
    await handleTrashPurge(req, res, id, url);
    return;
  }

  if (pathname === '/nodes') {
    if (method !== 'POST') return sendError(res, 405, 'method-not-allowed', `${method} /nodes`);
    await handleCreateNode(req, res);
    return;
  }

  if (pathname === '/start-all') {
    if (method !== 'POST') return sendError(res, 405, 'method-not-allowed', `${method} /start-all`);
    await handleStartAll(res);
    return;
  }

  if (pathname === '/stop-all') {
    if (method !== 'POST') return sendError(res, 405, 'method-not-allowed', `${method} /stop-all`);
    await handleStopAll(res);
    return;
  }

  const nodeMatch = /^\/nodes\/([^/]+)(?:\/(start|retry|stop|say|messages|pending|reply|live|model|agent))?$/.exec(pathname);
  if (nodeMatch) {
    const id = decodeURIComponent(nodeMatch[1]);
    const action = nodeMatch[2] ?? '';
    if (!action) {
      if (method === 'PATCH') return handlePatchNode(req, res, id);
      if (method === 'DELETE') return handleDeleteNode(req, res, id, url);
      return sendError(res, 405, 'method-not-allowed', `${method} ${pathname}`);
    }
    if (action === 'start' || action === 'retry') {
      if (method !== 'POST') return sendError(res, 405, 'method-not-allowed', `${method} ${pathname}`);
      // Retry is the start path: clears the recorded error and prompts again.
      await handleStartNode(res, id);
      return;
    }
    if (action === 'stop') {
      if (method !== 'POST') return sendError(res, 405, 'method-not-allowed', `${method} ${pathname}`);
      await handleStopNode(res, id);
      return;
    }
    if (action === 'say') {
      if (method !== 'POST') return sendError(res, 405, 'method-not-allowed', `${method} ${pathname}`);
      await handleSayNode(req, res, id);
      return;
    }
    if (action === 'messages') {
      if (method !== 'GET') return sendError(res, 405, 'method-not-allowed', `${method} ${pathname}`);
      await handleNodeMessages(res, id);
      return;
    }
    if (action === 'pending') {
      if (method !== 'GET') return sendError(res, 405, 'method-not-allowed', `${method} ${pathname}`);
      handleNodePending(res, id);
      return;
    }
    if (action === 'reply') {
      if (method !== 'POST') return sendError(res, 405, 'method-not-allowed', `${method} ${pathname}`);
      await handleReplyNode(req, res, id);
      return;
    }
    if (action === 'live') {
      if (method !== 'GET') return sendError(res, 405, 'method-not-allowed', `${method} ${pathname}`);
      handleNodeLive(res, id);
      return;
    }
    if (action === 'model') {
      if (method !== 'POST') return sendError(res, 405, 'method-not-allowed', `${method} ${pathname}`);
      await handleNodeModel(req, res, id);
      return;
    }
    if (action === 'agent') {
      if (method !== 'POST') return sendError(res, 405, 'method-not-allowed', `${method} ${pathname}`);
      await handleNodeAgent(req, res, id);
      return;
    }
  }

  sendError(res, 404, 'not-found', `${method} ${pathname}`);
}

const server = http.createServer((req, res) => {
  route(req, res).catch((error: unknown) => {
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
    sendError(res, 500, 'internal', messageOf(error));
  });
});

server.on('error', (error) => {
  console.error('[blueprint] service error:', messageOf(error));
  process.exit(1);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[blueprint] service listening on 127.0.0.1:${PORT}`);
  // Event stream runs for the lifetime of the service; it never throws out.
  void runEventStream().catch((error: unknown) => {
    console.error('[blueprint] event stream loop stopped:', messageOf(error));
  });
});
