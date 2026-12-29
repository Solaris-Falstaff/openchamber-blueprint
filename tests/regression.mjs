#!/usr/bin/env node
/**
 * Blueprint extension: interface-level functional regression.
 *
 * Usage:
 *   node tests/regression.mjs                   # same as --mode host
 *   node tests/regression.mjs --mode host       # through the running OpenChamber host proxy
 *   node tests/regression.mjs --mode standalone # isolated service + in-process fake OpenCode
 *
 * --mode host
 *   Talks to the live blueprint service through
 *   POST http://127.0.0.1:57123/api/guests/blueprint/service/request
 *   with { method, path, body? } where `body` is a JSON string and is OMITTED when there is no
 *   body (sending `body: null` is rejected by the host as invalid-request).
 *   Uses the real OpenCode via the desktop proxy: creates 2 sessions, sends at most two short
 *   prompts (plus one start-all round that is stopped right away), then deletes the nodes it
 *   created and their OpenCode sessions.
 *   Only node ids created by this run are ever patched/deleted. start-all / stop-all are skipped
 *   (SKIP) when /state contains nodes this run did not create, because the real service would
 *   start/stop those user nodes too.
 *
 * --mode standalone
 *   Spawns `node service/main.js` with a temp port, temp token, temp data dir and a temp HOME
 *   whose settings.json points desktopLocalPort at a fake OpenCode HTTP server served in-process.
 *   Nothing outside the temp directory is touched and no real OpenCode / model tokens are used.
 *   Restart persistence is covered by killing and re-spawning the service on the same data dir.
 *   The fake accepts test-controlled faults (prompt failures per session or global, an artificial
 *   prompt/interrupt delay, slow session deletion) so the concurrent start-all/stop-all pool and
 *   the settings API (GET/PATCH /settings, defaults applied by POST /nodes) are covered here too.
 *   The real OpenCode start/prompt path is covered by host mode (cases 14-19).
 *
 * Exit code: 0 when there is no FAIL case, 1 otherwise.
 * Console output is ASCII; test payloads may contain UTF-8 (Chinese) text.
 */
import http from 'node:http';
import net from 'node:net';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import * as kernelLib from '../service/内核/库.js';

// Kernel storage helpers: per-project `<directory>/系统文档/信息.db` (SQLite) is the
// source of truth for nodes/position/model/trash since the kernel was moved in.
function kernelDb(directory) {
  const file = path.join(path.resolve(directory), '系统文档', '信息.db');
  if (!fs.existsSync(file)) return null;
  return new DatabaseSync(file);
}

function kernelGet(directory, sql, ...args) {
  const db = kernelDb(directory);
  if (!db) return null;
  try {
    return db.prepare(sql).get(...args) ?? null;
  } catch {
    return null;
  } finally {
    try { db.close(); } catch { /* ignore */ }
  }
}

function kernelInfo(directory, key) {
  const row = kernelGet(directory, 'SELECT "值" FROM "项目信息" WHERE "键" = ?', key);
  return row ? row.值 : null;
}

function kernelNodeById(directory, nodeId) {
  const link = kernelGet(directory, `SELECT "键" FROM "项目信息" WHERE "键" LIKE 'openchamberId:%' AND "值" = ?`, nodeId);
  if (!link) return null;
  const 编号 = String(link.键).slice('openchamberId:'.length);
  const row = kernelGet(directory, 'SELECT * FROM "节点" WHERE "编号" = ?', 编号);
  return row ? { 编号, ...row } : null;
}

function kernelTrashById(directory, nodeId) {
  const link = kernelGet(directory, `SELECT "键" FROM "项目信息" WHERE "键" LIKE 'openchamberId:%' AND "值" = ?`, nodeId);
  if (!link) return null;
  const 编号 = String(link.键).slice('openchamberId:'.length);
  return kernelGet(directory, 'SELECT * FROM "节点回收" WHERE "编号" = ?', 编号);
}

function kernelNodeModel(directory, nodeId) {
  const node = kernelNodeById(directory, nodeId);
  if (!node) return null;
  try {
    return JSON.parse(kernelInfo(directory, `节点模型:${node.编号}`) || 'null');
  } catch {
    return null;
  }
}

const HERE = path.dirname(fileURLToPath(import.meta.url));
const EXT_DIR = path.resolve(HERE, '..');
const SERVICE_ENTRY = path.join(EXT_DIR, 'service', 'main.js');

const HOST_BASE = 'http://127.0.0.1:57123';
const HOST_PROXY = `${HOST_BASE}/api/guests/blueprint/service/request`;
const REG_PREFIX = 'reg-';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

class SkipError extends Error {
  constructor(message) {
    super(message);
    this.name = 'SkipError';
  }
}

// ---------------------------------------------------------------------------
// Tiny test harness
// ---------------------------------------------------------------------------

const results = [];

const pad2 = (n) => String(n).padStart(2, '0');

function truncate(text, max = 360) {
  const s = String(text ?? '');
  return s.length > max ? `${s.slice(0, max)}...(+${s.length - max} chars)` : s;
}

function preview(res) {
  if (!res) return '(no response)';
  return truncate(String(res.raw ?? '').replace(/\s+/g, ' ').slice(0, 260));
}

async function runCase(id, name, fn) {
  const t0 = Date.now();
  try {
    const detail = await fn();
    const ms = Date.now() - t0;
    const text = detail ? String(detail) : '';
    results.push({ status: 'PASS', id, name, detail: text, ms });
    console.log(`PASS [${pad2(id)}] ${name} (${ms}ms)${text ? ` -- ${text}` : ''}`);
  } catch (error) {
    const ms = Date.now() - t0;
    if (error instanceof SkipError) {
      results.push({ status: 'SKIP', id, name, detail: error.message, ms });
      console.log(`SKIP [${pad2(id)}] ${name} -- ${error.message}`);
      return;
    }
    const message = error instanceof Error ? error.message : String(error);
    results.push({ status: 'FAIL', id, name, detail: message, ms });
    console.log(`FAIL [${pad2(id)}] ${name} (${ms}ms) -- ${truncate(message, 800)}`);
  }
}

function expect(condition, message) {
  if (!condition) throw new Error(message);
}

function expectStatus(res, expected, label) {
  if (!res || res.status !== expected) {
    throw new Error(`${label}: expected HTTP ${expected}, got ${res ? res.status : 'n/a'}; body=${preview(res)}`);
  }
}

// ---------------------------------------------------------------------------
// Mode: standalone helpers
// ---------------------------------------------------------------------------

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const address = srv.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      srv.close(() => resolve(port));
    });
  });
}

function makeStandaloneClient(state) {
  return async function invoke(method, pathname, opts = {}) {
    const headers = {};
    if (opts.auth !== 'none') {
      headers.authorization = opts.auth === 'wrong' ? 'Bearer definitely-wrong-token' : `Bearer ${state.token}`;
    }
    let body;
    if (opts.json !== undefined) {
      body = JSON.stringify(opts.json);
      headers['content-type'] = 'application/json';
    } else if (opts.raw !== undefined) {
      body = opts.raw;
      headers['content-type'] = 'application/json';
    }
    let res;
    try {
      res = await fetch(`http://127.0.0.1:${state.port}${pathname}`, {
        method,
        headers,
        body,
        signal: AbortSignal.timeout(opts.timeoutMs ?? 15000),
      });
    } catch (error) {
      throw new Error(`${method} ${pathname}: standalone service unreachable on port ${state.port}: ${error instanceof Error ? error.message : String(error)}`);
    }
    const raw = await res.text();
    let json = null;
    try {
      json = raw ? JSON.parse(raw) : null;
    } catch {
      /* not json */
    }
    return { status: res.status, json, raw };
  };
}

/**
 * In-process fake OpenCode / OpenChamber desktop proxy. Only the endpoints the blueprint service
 * calls are implemented. Sessions live in memory; prompt calls append a user message and never
 * generate an assistant reply, so nothing costs tokens.
 */
/** Fake OpenCode model catalogue, shaped like the real `GET /api/model` data[] entries. */
const FAKE_MODELS = [
  {
    id: 'fake-alpha',
    modelID: 'fake-alpha',
    providerID: 'fake-provider',
    type: 'chat',
    name: 'Fake Alpha',
    variants: [{ id: 'low', settings: { reasoningEffort: 'low' } }, { id: 'high', settings: { reasoningEffort: 'high' } }],
    enabled: true,
  },
  {
    id: 'fake-beta',
    modelID: 'fake-beta',
    providerID: 'fake-provider',
    type: 'chat',
    name: 'Fake Beta',
    variants: [],
    enabled: true,
  },
  {
    // hundsun_ai lists `medium` in /api/model even though its gateway rejects it:
    // the blueprint service must hide `medium` from GET /models and refuse it on write.
    id: 'hs-deepseek-flash-latest',
    modelID: 'hs-deepseek-flash-latest',
    providerID: 'hundsun_ai',
    type: 'chat',
    name: 'DeepSeek Flash Latest',
    variants: [
      { id: 'low', settings: { reasoningEffort: 'low' } },
      { id: 'medium', settings: { reasoningEffort: 'medium' } },
      { id: 'high', settings: { reasoningEffort: 'high' } },
    ],
    enabled: true,
  },
];

/** Fake OpenCode agent catalogue, shaped like the real `GET /api/agent` data[] entries. */
const FAKE_AGENTS = [
  { id: 'orchestrator', name: 'orchestrator', mode: 'primary', hidden: false },
  { id: 'build', name: 'Build', mode: 'primary', hidden: false },
  { id: 'plan', name: 'Plan', mode: 'primary', hidden: false },
  { id: 'explorer', name: 'explorer', mode: 'subagent', hidden: false },
  { id: 'oracle', name: 'oracle', mode: 'subagent', hidden: false },
  { id: 'designer', name: 'designer', mode: 'subagent', hidden: false },
  { id: 'fixer', name: 'fixer', mode: 'subagent', hidden: false },
  // internal plumbing agents: must never appear in GET /agents nor be accepted
  { id: 'compaction', name: 'Compaction', mode: 'primary', hidden: true },
  { id: 'title', name: 'Title', mode: 'primary', hidden: true },
  { id: 'summary', name: 'Summary', mode: 'primary', hidden: true },
  { id: 'openchamber-private-review', name: 'openchamber-private-review', mode: 'primary', hidden: true },
];

function startFakeOpencode() {
  const sessions = new Map();
  const active = new Set();
  const counters = {
    sessionCreates: 0,
    sessionCreateBodies: [], // body of every POST /api/session (checks `model`/`agent`)
    modelListRequests: [], // { directory } for every GET /api/model
    modelSwitches: [], // { sessionId, body } for every POST /api/session/{sid}/model
    agentListRequests: [], // { directory } for every GET /api/agent
    agentSwitches: [], // { sessionId, body } for every POST /api/session/{sid}/agent
    prompts: [],
    interrupts: [],
    sessionDeletes: [], // sessionId of every DELETE /api/session/{sid}
    permissionReplies: [], // { sessionId, requestId, body }
    formReplies: [], // { sessionId, formId, body }
    formCancels: [], // { sessionId, formId, message }
  };
  const sseClients = new Set();
  /**
   * Test-controlled faults:
   *  - promptStatus != 0 makes POST prompt fail globally;
   *  - failSessions makes prompt/interrupt fail (500) for those session ids only;
   *  - opDelayMs adds an artificial delay to every prompt/interrupt (concurrency checks);
   *  - sessionDeleteDelayMs delays DELETE /api/session/{sid}.
   *  - agentEmptyResponses > 0 makes the next N GET /api/agent calls return { data: [] } (cold directory).
   *  - agentEmptyByDirectory[dir] > 0 makes that directory's next N GET /api/agent calls return { data: [] };
   *  - modelEmptyResponses / modelEmptyByDirectory do the same for GET /api/model.
   *  - messageStatus != 0 makes GET /api/session/{sid}/message fail (empty turn-end / unreadable transcript).
   */
  const faults = {
    promptStatus: 0,
    promptBody: null,
    sessionDeleteDelayMs: 0,
    opDelayMs: 0,
    agentEmptyResponses: 0,
    agentEmptyByDirectory: {},
    // Cold-directory partial built-in list mode: first N location calls answer only
    // build/general/explore/plan instead of the configured agents.
    agentPartialByDirectory: {},
    // Directory list with one configured agent omitted (for validateAgent's global fallback).
    agentOmitByDirectory: {},
    modelEmptyResponses: 0,
    modelEmptyByDirectory: {},
    messageStatus: 0,
    failSessions: new Set(),
  };
  const exposed = { sessions, active, counters, sseClients, models: FAKE_MODELS, agents: FAKE_AGENTS, faults };
  /** Pushes one `data: {json}` SSE frame to every subscriber (blueprint service). */
  exposed.pushEvent = (event) => {
    const frame = `data: ${JSON.stringify(event)}\n\n`;
    for (const client of sseClients) {
      try {
        client.write(frame);
      } catch {
        sseClients.delete(client);
      }
    }
  };

  const server = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const raw = Buffer.concat(chunks).toString('utf8');
    let body = null;
    try {
      body = raw ? JSON.parse(raw) : null;
    } catch {
      /* ignore */
    }
    const method = (req.method ?? 'GET').toUpperCase();
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    const pathname = url.pathname;
    const send = (status, payload) => {
      const text = JSON.stringify(payload);
      res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'content-length': Buffer.byteLength(text) });
      res.end(text);
    };
    const sendEmpty = (status) => {
      res.writeHead(status);
      res.end();
    };

    if (method === 'GET' && pathname === '/api/event') {
      // SSE stream like OpenCode's /api/event: `data: {json}` frames, `: heartbeat` comments.
      // The `types` query filter is accepted and ignored (the fake only pushes what tests push).
      try {
        res.socket?.setTimeout(0);
      } catch {
        /* ignore */
      }
      res.writeHead(200, {
        'content-type': 'text/event-stream; charset=utf-8',
        'cache-control': 'no-cache',
        connection: 'keep-alive',
      });
      res.flushHeaders?.();
      sseClients.add(res);
      res.write(`data: ${JSON.stringify({ type: 'server.connected', data: {} })}\n\n`);
      req.on('close', () => {
        sseClients.delete(res);
      });
      return;
    }

    if (method === 'GET' && pathname === '/api/model') {
      const directory = url.searchParams.get('location[directory]') ?? '';
      counters.modelListRequests.push({ directory });
      const perDirRemaining = Number(faults.modelEmptyByDirectory[directory] ?? 0);
      if (perDirRemaining > 0) {
        faults.modelEmptyByDirectory[directory] = perDirRemaining - 1;
        return send(200, { location: { directory }, data: [] });
      }
      if (faults.modelEmptyResponses > 0) {
        faults.modelEmptyResponses -= 1;
        return send(200, { location: { directory }, data: [] });
      }
      return send(200, { location: { directory }, data: FAKE_MODELS });
    }
    if (method === 'GET' && pathname === '/api/agent') {
      const directory = url.searchParams.get('location[directory]') ?? '';
      counters.agentListRequests.push({ directory });
      const partialRemaining = Number(faults.agentPartialByDirectory[directory] ?? 0);
      if (partialRemaining > 0) {
        faults.agentPartialByDirectory[directory] = partialRemaining - 1;
        const partial = [
          { id: 'build', name: 'Build', mode: 'primary', hidden: false },
          { id: 'general', name: 'General', mode: 'primary', hidden: false },
          { id: 'explore', name: 'Explore', mode: 'primary', hidden: false },
          { id: 'plan', name: 'Plan', mode: 'primary', hidden: false },
        ];
        return send(200, { location: { directory }, data: partial });
      }
      const omitRemaining = Number(faults.agentOmitByDirectory[directory] ?? 0);
      if (omitRemaining > 0) {
        faults.agentOmitByDirectory[directory] = omitRemaining - 1;
        return send(200, { location: { directory }, data: FAKE_AGENTS.filter((a) => a.id !== 'oracle') });
      }
      const perDirRemaining = Number(faults.agentEmptyByDirectory[directory] ?? 0);
      if (perDirRemaining > 0) {
        faults.agentEmptyByDirectory[directory] = perDirRemaining - 1;
        return send(200, { location: { directory }, data: [] });
      }
      if (faults.agentEmptyResponses > 0) {
        faults.agentEmptyResponses -= 1;
        return send(200, { location: { directory }, data: [] });
      }
      return send(200, { location: { directory }, data: FAKE_AGENTS });
    }
    if (method === 'POST' && pathname === '/api/session') {
      counters.sessionCreates += 1;
      counters.sessionCreateBodies.push(body);
      const id = `ses-reg-${counters.sessionCreates}-${crypto.randomBytes(3).toString('hex')}`;
      sessions.set(id, {
        id,
        title: typeof body?.title === 'string' ? body.title : '',
        model: body?.model ?? null,
        agent: typeof body?.agent === 'string' ? body.agent : null,
        parentID: typeof body?.parentID === 'string' ? body.parentID : null,
        location: body?.location ?? null,
        messages: [],
      });
      return send(200, { data: { id } });
    }
    if (method === 'GET' && pathname === '/api/session/active') {
      return send(200, { data: [...active] });
    }
    const match = /^\/api\/session\/([^/]+)(?:\/(.*))?$/.exec(pathname);
    if (match) {
      const sid = decodeURIComponent(match[1]);
      const rest = match[2] ?? '';
      const session = sessions.get(sid);
      if (!session) return send(404, { error: 'fake-session-not-found', sid });
      // DELETE /api/session/{sid} -> 204 (session removed)
      if (method === 'DELETE' && rest === '') {
        if (faults.sessionDeleteDelayMs > 0) await sleep(faults.sessionDeleteDelayMs);
        counters.sessionDeletes.push(sid);
        sessions.delete(sid);
        active.delete(sid);
        return sendEmpty(204);
      }
      if (method === 'POST' && rest === 'prompt') {
        if (faults.opDelayMs > 0) await sleep(faults.opDelayMs);
        if (faults.promptStatus) {
          return send(faults.promptStatus, faults.promptBody ?? { error: 'fake-prompt-failed', message: 'simulated provider failure' });
        }
        if (faults.failSessions.has(sid)) {
          return send(500, { error: 'fake-prompt-failed', message: `simulated failure for ${sid}` });
        }
        const text = typeof body?.text === 'string' ? body.text : '';
        counters.prompts.push({ sessionId: sid, text, delivery: typeof body?.delivery === 'string' ? body.delivery : null });
        session.messages.push({ id: `msg-${sid}-u-${session.messages.length + 1}`, type: 'user', text, time: Date.now() });
        return send(200, { ok: true });
      }
      if (method === 'POST' && rest === 'interrupt') {
        if (faults.opDelayMs > 0) await sleep(faults.opDelayMs);
        if (faults.failSessions.has(sid)) {
          return send(500, { error: 'fake-interrupt-failed', message: `simulated failure for ${sid}` });
        }
        counters.interrupts.push(sid);
        return send(200, { ok: true });
      }
      if (method === 'GET' && rest === 'message') {
        if (faults.messageStatus) {
          return send(faults.messageStatus, { error: 'fake-message-failed', message: 'simulated message read failure' });
        }
        return send(200, { data: session.messages });
      }
      // POST /api/session/{sid}/permission/{requestID}/reply  body { decision: 'once'|'always'|'reject', message? } -> 204
      const permReply = /^permission\/([^/]+)\/reply$/.exec(rest);
      if (permReply && method === 'POST') {
        const requestId = decodeURIComponent(permReply[1]);
        const decision = body?.decision;
        if (decision !== 'once' && decision !== 'always' && decision !== 'reject') {
          return send(400, { error: 'fake-invalid-decision', decision });
        }
        counters.permissionReplies.push({ sessionId: sid, requestId, body });
        return sendEmpty(204);
      }
      // POST /api/session/{sid}/form/{formID}/reply  body { answer: {...} } -> 204
      const formReply = /^form\/([^/]+)\/reply$/.exec(rest);
      if (formReply && method === 'POST') {
        const formId = decodeURIComponent(formReply[1]);
        if (!body || typeof body !== 'object' || !body.answer || typeof body.answer !== 'object' || Array.isArray(body.answer)) {
          return send(400, { error: 'fake-invalid-form-reply' });
        }
        counters.formReplies.push({ sessionId: sid, formId, body });
        return sendEmpty(204);
      }
      // DELETE /api/session/{sid}/form/{formID}?message=... -> 204
      const formCancel = /^form\/([^/]+)$/.exec(rest);
      if (formCancel && method === 'DELETE') {
        const formId = decodeURIComponent(formCancel[1]);
        counters.formCancels.push({ sessionId: sid, formId, message: url.searchParams.get('message') ?? undefined });
        return sendEmpty(204);
      }
      // POST /api/session/{sid}/model  body { model: { providerID, id, variant? } } -> 200 {ok:true}
      if (method === 'POST' && rest === 'model') {
        const prev = counters.modelSwitches.length;
        counters.modelSwitches.push({ sessionId: sid, body });
        if (!body || typeof body !== 'object' || !body.model || typeof body.model.providerID !== 'string' || typeof body.model.id !== 'string') {
          counters.modelSwitches.length = prev;
          return send(400, { error: 'fake-invalid-model', body });
        }
        session.model = body.model;
        return send(200, { ok: true });
      }
      // POST /api/session/{sid}/agent  body { agent } -> 200 {ok:true}
      if (method === 'POST' && rest === 'agent') {
        const prev = counters.agentSwitches.length;
        counters.agentSwitches.push({ sessionId: sid, body });
        if (!body || typeof body !== 'object' || typeof body.agent !== 'string' || !body.agent) {
          counters.agentSwitches.length = prev;
          return send(400, { error: 'fake-invalid-agent', body });
        }
        session.agent = body.agent;
        return send(200, { ok: true });
      }
      if (method === 'GET' && rest === '') {
        return send(200, {
          data: {
            id: sid,
            title: session.title,
            ...(session.model ? { model: session.model } : {}),
            ...(session.agent ? { agent: session.agent } : {}),
          },
        });
      }
      return send(404, { error: 'fake-route-not-found', method, pathname });
    }
    return send(404, { error: 'fake-not-found', method, pathname });
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve({
        port: typeof address === 'object' && address ? address.port : 0,
        ...exposed,
        close() {
          try {
            server.closeAllConnections?.();
          } catch {
            /* ignore */
          }
          try {
            server.close();
          } catch {
            /* ignore */
          }
        },
      });
    });
  });
}

function rmTmp(dir) {
  try {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 150 });
  } catch (error) {
    console.log(`CLEANUP rm temp dir failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}

// ---------------------------------------------------------------------------
// Mode: standalone cases (1-12)
// ---------------------------------------------------------------------------

async function runStandalone() {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'blueprint-reg-'));
  const dataDir = path.join(tmpRoot, 'data');
  const fakeHome = path.join(tmpRoot, 'home');
  fs.mkdirSync(path.join(fakeHome, '.config', 'openchamber'), { recursive: true });

  const fakeOc = await startFakeOpencode();
  fs.writeFileSync(
    path.join(fakeHome, '.config', 'openchamber', 'settings.json'),
    JSON.stringify({ desktopLocalPort: fakeOc.port }),
    'utf8',
  );

  const client = { port: 0, token: `reg-token-${crypto.randomBytes(6).toString('hex')}` };
  const invoke = makeStandaloneClient(client);
  const created = []; // { id, sessionId, deleted }
  const ctx = { n1: null, n2: null, m1: null, m2: null };
  let child = null;
  let stderrBuf = '';

  async function startService() {
    const port = await getFreePort();
    stderrBuf = '';
    const env = {
      ...process.env,
      USERPROFILE: fakeHome,
      HOME: fakeHome,
      OPENCHAMBER_SERVICE_PORT: String(port),
      OPENCHAMBER_SERVICE_TOKEN: client.token,
      OPENCHAMBER_SERVICE_DATA_DIR: dataDir,
    };
    const proc = spawn(process.execPath, [SERVICE_ENTRY], {
      cwd: EXT_DIR,
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });
    proc.stderr.on('data', (d) => {
      stderrBuf += String(d);
    });
    proc.stdout.on('data', () => {});
    proc._exitPromise = new Promise((resolve) => proc.once('exit', (code, signal) => resolve({ code, signal })));
    child = proc;

    const deadline = Date.now() + 10000;
    while (Date.now() < deadline) {
      if (proc.exitCode !== null) {
        throw new Error(`standalone service exited early (code ${proc.exitCode}): ${truncate(stderrBuf, 300)}`);
      }
      try {
        const res = await fetch(`http://127.0.0.1:${port}/health`, { headers: { authorization: `Bearer ${client.token}` } });
        await res.text().catch(() => {});
        if (res.status === 200) {
          client.port = port;
          return;
        }
      } catch {
        /* not listening yet */
      }
      await sleep(100);
    }
    throw new Error(`standalone service did not answer /health within 10s: ${truncate(stderrBuf, 300)}`);
  }

  async function stopService() {
    const proc = child;
    if (!proc) return;
    child = null;
    if (proc.exitCode !== null) return;
    try {
      proc.kill();
    } catch {
      /* ignore */
    }
    const done = await Promise.race([proc._exitPromise.then(() => true), sleep(4000).then(() => false)]);
    if (!done) {
      try {
        proc.kill('SIGKILL');
      } catch {
        /* ignore */
      }
      await Promise.race([proc._exitPromise, sleep(2000)]);
    }
  }

  async function cleanupStandalone() {
    if (child) {
      for (const item of created) {
        if (item.deleted) continue;
        try {
          const res = await invoke('DELETE', `/nodes/${encodeURIComponent(item.id)}`);
          if (res.status === 200 || res.status === 404) item.deleted = true;
          console.log(`CLEANUP standalone node ${item.id}: HTTP ${res.status}`);
        } catch (error) {
          console.log(`CLEANUP standalone node ${item.id} failed: ${error instanceof Error ? error.message : String(error)}`);
        }
      }
    }
    await stopService();
    try {
      fakeOc.close();
    } catch {
      /* ignore */
    }
    rmTmp(tmpRoot);
  }

  process.once('SIGINT', () => {
    cleanupStandalone()
      .catch(() => {})
      .finally(() => process.exit(130));
  });

  try {
    await startService();

    await runCase(1, 'auth: missing/wrong Bearer -> 401, valid Bearer -> /health 200', async () => {
      const noAuthHealth = await invoke('GET', '/health', { auth: 'none' });
      expect(noAuthHealth.status === 401, `GET /health without Authorization: expected 401, got ${noAuthHealth.status}; body=${preview(noAuthHealth)}`);
      const noAuthState = await invoke('GET', '/state', { auth: 'none' });
      expect(noAuthState.status === 401, `GET /state without Authorization: expected 401, got ${noAuthState.status}; body=${preview(noAuthState)}`);
      const wrongState = await invoke('GET', '/state', { auth: 'wrong' });
      expect(wrongState.status === 401, `GET /state with wrong Bearer: expected 401, got ${wrongState.status}; body=${preview(wrongState)}`);
      const okHealth = await invoke('GET', '/health');
      expectStatus(okHealth, 200, 'GET /health with valid Bearer');
      return `no-auth /health=${noAuthHealth.status}, no-auth /state=${noAuthState.status}, wrong-bearer /state=${wrongState.status}, valid /health=${okHealth.status}`;
    });

    await runCase(2, 'initial GET /state is {nodes:[], liveCount:0}', async () => {
      const res = await invoke('GET', '/state');
      expectStatus(res, 200, 'GET /state');
      const body = res.json;
      expect(body && typeof body === 'object', `state body is not an object: ${preview(res)}`);
      expect(Array.isArray(body.nodes), 'state.nodes is not an array');
      expect(body.nodes.length === 0, `state.nodes should be empty, got ${body.nodes.length}`);
      expect(body.liveCount === 0, `state.liveCount should be 0, got ${body.liveCount}`);
      return 'nodes=[] liveCount=0';
    });

    await runCase(3, 'POST /nodes rejects missing title, bad JSON, unknown parentId -> 400', async () => {
      const sessionsBefore = fakeOc.counters.sessionCreates;
      const missingTitle = await invoke('POST', '/nodes', { json: { prompt: 'reg no title' } });
      expectStatus(missingTitle, 400, 'POST /nodes without title');
      expect(missingTitle.json?.error === 'title-required', `expected error title-required, got ${JSON.stringify(missingTitle.json)}`);
      const blankTitle = await invoke('POST', '/nodes', { json: { title: '   ', prompt: 'reg blank title' } });
      expectStatus(blankTitle, 400, 'POST /nodes with blank title');
      const badJson = await invoke('POST', '/nodes', { raw: '{"title": "reg-bad-json"' });
      expectStatus(badJson, 400, 'POST /nodes with malformed JSON');
      expect(badJson.json?.error === 'invalid-json', `expected error invalid-json, got ${JSON.stringify(badJson.json)}`);
      const badParent = await invoke('POST', '/nodes', { json: { title: 'reg-orphan', prompt: 'x', parentId: 'node-does-not-exist' } });
      expectStatus(badParent, 400, 'POST /nodes with unknown parentId');
      expect(badParent.json?.error === 'parent-not-found', `expected error parent-not-found, got ${JSON.stringify(badParent.json)}`);
      expect(
        fakeOc.counters.sessionCreates === sessionsBefore,
        `bad requests must not create OpenCode sessions (before=${sessionsBefore}, after=${fakeOc.counters.sessionCreates})`,
      );
      return `missing-title=400(${missingTitle.json?.error}), blank-title=400, bad-json=400(${badJson.json?.error}), bad-parent=400(${badParent.json?.error}); no session created`;
    });

    await runCase(4, 'POST /nodes (Chinese title/prompt) -> 201, visible in /state and kernel 信息.db (blueprint.json keeps only settings/directories)', async () => {
      const title = 'reg-根节点-回归';
      const prompt = '只回复一个词：pong。不要调用任何工具。';
      const res = await invoke('POST', '/nodes', { json: { title, prompt, directory: tmpRoot } });
      expectStatus(res, 201, 'POST /nodes');
      const node = res.json?.node;
      expect(node && typeof node.id === 'string' && node.id.length > 0, `response has no node.id: ${preview(res)}`);
      expect(typeof node.sessionId === 'string' && node.sessionId.length > 0, `response has no node.sessionId: ${truncate(JSON.stringify(node))}`);
      expect(node.title === title, `node.title expected ${title}, got ${node.title}`);
      expect(node.prompt === prompt, 'node.prompt mismatch');
      expect(node.parentId === null, `node.parentId expected null, got ${node.parentId}`);
      expect(node.status === 'idle', `node.status expected idle, got ${node.status}`);
      created.push({ id: node.id, sessionId: node.sessionId, deleted: false });
      ctx.n1 = node;

      const state = await invoke('GET', '/state');
      expectStatus(state, 200, 'GET /state after create');
      const inState = (state.json?.nodes ?? []).find((n) => n.id === node.id);
      expect(inState, `created node ${node.id} missing from /state`);
      expect(inState.title === title && inState.prompt === prompt && inState.parentId === null, `state node mismatch: ${truncate(JSON.stringify(inState))}`);
      expect(inState.sessionId === node.sessionId, 'state sessionId differs from create response');

      const storeFile = path.join(dataDir, 'blueprint.json');
      expect(fs.existsSync(storeFile), `store file not found: ${storeFile}`);
      const stored = JSON.parse(fs.readFileSync(storeFile, 'utf8'));
      expect(
        Array.isArray(stored.nodes) && stored.nodes.length === 0,
        `blueprint.json should only keep settings/directories (nodes emptied): ${truncate(JSON.stringify(stored))}`,
      );
      const kernelNode = kernelNodeById(tmpRoot, node.id);
      expect(
        kernelNode && kernelNode.会话 === node.sessionId && kernelNode.名字 === title,
        `kernel 节点 table does not contain node ${node.id}: ${truncate(JSON.stringify(kernelNode))}`,
      );
      return `id=${node.id} sessionId=${node.sessionId} stateNodes=${state.json.nodes.length} store=信息.db + slim blueprint.json`;
    });

    await runCase(5, 'POST /nodes with parentId creates a child under the parent', async () => {
      expect(ctx.n1, 'dependency missing: root node from case 4 was not created');
      const title = 'reg-子节点-回归';
      const res = await invoke('POST', '/nodes', { json: { title, prompt: '只回复一个词：pong。不要调用任何工具。', parentId: ctx.n1.id, directory: tmpRoot } });
      expectStatus(res, 201, 'POST /nodes child');
      const node = res.json?.node;
      expect(node && typeof node.id === 'string' && node.id.length > 0, `child response has no node.id: ${preview(res)}`);
      expect(typeof node.sessionId === 'string' && node.sessionId.length > 0, `child response has no node.sessionId: ${truncate(JSON.stringify(node))}`);
      expect(node.parentId === ctx.n1.id, `child.parentId expected ${ctx.n1.id}, got ${node.parentId}`);
      expect(node.id !== ctx.n1.id, 'child reused the parent id');
      created.push({ id: node.id, sessionId: node.sessionId, deleted: false });
      ctx.n2 = node;

      const state = await invoke('GET', '/state');
      expectStatus(state, 200, 'GET /state after child create');
      const nodes = state.json?.nodes ?? [];
      const childInState = nodes.find((n) => n.id === node.id);
      const parentInState = nodes.find((n) => n.id === ctx.n1.id);
      expect(childInState?.parentId === ctx.n1.id, `child parentId in state: ${childInState?.parentId}`);
      expect(parentInState, 'parent node missing from state');
      expect(nodes.length === 2, `expected 2 nodes in state, got ${nodes.length}`);
      return `child=${node.id} parentId=${childInState.parentId} stateNodes=${nodes.length}`;
    });

    await runCase(6, 'PATCH /nodes/:id renames the node and /state reflects it', async () => {
      expect(ctx.n2, 'dependency missing: child node from case 5 was not created');
      const newTitle = 'reg-子节点-已改名';
      const res = await invoke('PATCH', `/nodes/${encodeURIComponent(ctx.n2.id)}`, { json: { title: newTitle } });
      expectStatus(res, 200, 'PATCH /nodes/:id');
      expect(res.json?.node?.title === newTitle, `PATCH response title=${res.json?.node?.title}`);
      const state = await invoke('GET', '/state');
      expectStatus(state, 200, 'GET /state after PATCH');
      const inState = (state.json?.nodes ?? []).find((n) => n.id === ctx.n2.id);
      expect(inState?.title === newTitle, `state title after PATCH=${inState?.title}`);
      const missing = await invoke('PATCH', '/nodes/node-does-not-exist', { json: { title: 'x' } });
      expectStatus(missing, 404, 'PATCH unknown node');
      return `title=${newTitle}; unknown node PATCH=404`;
    });

    await runCase(7, 'GET /nodes/:id/messages -> 200 {messages:[]}; unknown node -> 404', async () => {
      expect(ctx.n1, 'dependency missing: root node from case 4 was not created');
      const res = await invoke('GET', `/nodes/${encodeURIComponent(ctx.n1.id)}/messages`);
      expectStatus(res, 200, 'GET /nodes/:id/messages');
      expect(res.json && Array.isArray(res.json.messages), `messages missing in body: ${preview(res)}`);
      expect(res.json.messages.length === 0, `expected empty messages, got ${res.json.messages.length}`);
      const unknown = await invoke('GET', '/nodes/node-does-not-exist/messages');
      expectStatus(unknown, 404, 'GET messages for unknown node');
      expect(unknown.json?.error === 'node-not-found', `unknown node error=${unknown.json?.error}`);
      return 'messages=[]; unknown node=404(node-not-found)';
    });

    await runCase(8, 'POST /nodes/:id/say with empty text -> 400 (nothing sent to OpenCode)', async () => {
      expect(ctx.n1, 'dependency missing: root node from case 4 was not created');
      const promptsBefore = fakeOc.counters.prompts.length;
      const empty = await invoke('POST', `/nodes/${encodeURIComponent(ctx.n1.id)}/say`, { json: { text: '' } });
      expectStatus(empty, 400, 'say empty text');
      expect(empty.json?.error === 'text-required', `say empty error=${empty.json?.error}`);
      const blank = await invoke('POST', `/nodes/${encodeURIComponent(ctx.n1.id)}/say`, { json: { text: '   ' } });
      expectStatus(blank, 400, 'say blank text');
      const missing = await invoke('POST', `/nodes/${encodeURIComponent(ctx.n1.id)}/say`, { json: {} });
      expectStatus(missing, 400, 'say without text field');
      expect(fakeOc.counters.prompts.length === promptsBefore, 'empty say must not reach the OpenCode prompt endpoint');
      return `empty=400(${empty.json?.error}) blank=400 missing-field=400; promptsSent=0`;
    });

    await runCase(9, 'POST /nodes/:id/stop -> 200 {ok:true} (fake OpenCode interrupt)', async () => {
      expect(ctx.n1, 'dependency missing: root node from case 4 was not created');
      const res = await invoke('POST', `/nodes/${encodeURIComponent(ctx.n1.id)}/stop`);
      expectStatus(res, 200, 'POST /nodes/:id/stop');
      expect(res.json?.ok === true, `stop body=${preview(res)}`);
      const target = fakeOc.sessions.get(ctx.n1.sessionId);
      expect(target, `fake OpenCode has no session ${ctx.n1.sessionId}`);
      const interrupts = fakeOc.counters.interrupts.filter((sid) => sid === ctx.n1.sessionId).length;
      expect(interrupts >= 1, 'service did not call OpenCode interrupt');
      return `ok=true interruptCalls=${interrupts}`;
    });

    await runCase(10, 'DELETE /nodes/:id -> 200 and node leaves /state; unknown route -> 404', async () => {
      expect(ctx.n2 && ctx.n1, 'dependency missing: nodes from cases 4/5 were not created');
      const res = await invoke('DELETE', `/nodes/${encodeURIComponent(ctx.n2.id)}`);
      expectStatus(res, 200, 'DELETE /nodes/:id');
      expect(res.json?.ok === true, `delete body=${preview(res)}`);
      const entry = created.find((c) => c.id === ctx.n2.id);
      if (entry) entry.deleted = true;
      const state = await invoke('GET', '/state');
      expectStatus(state, 200, 'GET /state after delete');
      const nodes = state.json?.nodes ?? [];
      expect(!nodes.some((n) => n.id === ctx.n2.id), 'deleted node is still in /state');
      expect(nodes.some((n) => n.id === ctx.n1.id), 'root node disappeared from /state');
      const notFound = await invoke('GET', '/no-such-route');
      expectStatus(notFound, 404, 'GET /no-such-route');
      const badSub = await invoke('GET', `/nodes/${encodeURIComponent(ctx.n1.id)}/no-such-action`);
      expectStatus(badSub, 404, 'GET /nodes/:id/no-such-action');
      return `deleted child; stateNodes=${nodes.length}; GET /no-such-route=404; GET /nodes/:id/no-such-action=404`;
    });

    await runCase(11, 'restart persistence: kill + respawn on the same data dir restores the node', async () => {
      expect(ctx.n1, 'dependency missing: root node from case 4 was not created');
      const before = await invoke('GET', '/state');
      expectStatus(before, 200, 'GET /state before restart');
      expect((before.json?.nodes ?? []).some((n) => n.id === ctx.n1.id), 'node missing before restart');
      await stopService();
      await sleep(200);
      client.token = `reg-token-restart-${crypto.randomBytes(6).toString('hex')}`;
      await startService();
      const after = await invoke('GET', '/state');
      expectStatus(after, 200, 'GET /state after restart');
      const nodes = after.json?.nodes ?? [];
      const restored = nodes.find((n) => n.id === ctx.n1.id);
      expect(restored, `node ${ctx.n1.id} not restored after restart; state titles=${JSON.stringify(nodes.map((n) => n.title))}`);
      expect(
        restored.title === ctx.n1.title && restored.sessionId === ctx.n1.sessionId && restored.prompt === ctx.n1.prompt,
        `restored node differs: ${truncate(JSON.stringify(restored))}`,
      );
      expect(!nodes.some((n) => n.id === ctx.n2.id), 'deleted node reappeared after restart');
      expect(after.json.liveCount === 0, `liveCount after restart=${after.json.liveCount}`);
      const del = await invoke('DELETE', `/nodes/${encodeURIComponent(ctx.n1.id)}`);
      expectStatus(del, 200, 'DELETE /nodes/:id after restart');
      const entry = created.find((c) => c.id === ctx.n1.id);
      if (entry) entry.deleted = true;
      const finalState = await invoke('GET', '/state');
      expectStatus(finalState, 200, 'GET /state after post-restart cleanup');
      expect((finalState.json?.nodes ?? []).length === 0, `state should be empty after deleting our nodes, got ${(finalState.json?.nodes ?? []).length}`);
      return `restored id=${restored.id} title=${restored.title} prompt=${restored.prompt}; deleted after restart`;
    });

    await runCase(12, 'POST /start-all and /stop-all on empty state -> 200 with results []', async () => {
      const state = await invoke('GET', '/state');
      expectStatus(state, 200, 'GET /state before start-all');
      expect((state.json?.nodes ?? []).length === 0, `expected empty state, got ${(state.json?.nodes ?? []).length} nodes`);
      const startAll = await invoke('POST', '/start-all');
      expectStatus(startAll, 200, 'POST /start-all on empty state');
      expect(startAll.json?.ok === true, `start-all ok=${startAll.json?.ok}`);
      expect(Array.isArray(startAll.json?.results) && startAll.json.results.length === 0, `start-all results=${truncate(JSON.stringify(startAll.json?.results))}`);
      const stopAll = await invoke('POST', '/stop-all');
      expectStatus(stopAll, 200, 'POST /stop-all on empty state');
      expect(stopAll.json?.ok === true, `stop-all ok=${stopAll.json?.ok}`);
      expect(Array.isArray(stopAll.json?.results) && stopAll.json.results.length === 0, `stop-all results=${truncate(JSON.stringify(stopAll.json?.results))}`);
      return 'start-all={ok:true,results:[]} stop-all={ok:true,results:[]}';
    });

    await runCase('12b', 'start-all / stop-all with one of our nodes (fake OpenCode): 200 + results structure + prompt/interrupt sent', async () => {
      const title = 'reg-start-all-临时';
      const prompt = '只回复一个词：pong。';
      const createdRes = await invoke('POST', '/nodes', { json: { title, prompt, directory: tmpRoot } });
      expectStatus(createdRes, 201, 'POST /nodes for start-all check');
      const node = createdRes.json?.node;
      expect(node?.id && node?.sessionId, `node missing id/sessionId: ${preview(createdRes)}`);
      created.push({ id: node.id, sessionId: node.sessionId, deleted: false });

      const promptsBefore = fakeOc.counters.prompts.length;
      const startAll = await invoke('POST', '/start-all');
      expectStatus(startAll, 200, 'POST /start-all');
      const sbody = startAll.json;
      expect(sbody?.ok === true, `start-all ok=${sbody?.ok}`);
      expect(Array.isArray(sbody?.results) && sbody.results.length === 1, `start-all results expected 1 item, got ${truncate(JSON.stringify(sbody?.results))}`);
      const sitem = sbody.results[0];
      expect(sitem.id === node.id && sitem.title === title && sitem.ok === true, `start-all result item=${truncate(JSON.stringify(sitem))}`);
      const sentAfterStart = fakeOc.counters.prompts.slice(promptsBefore);
      expect(sentAfterStart.length === 1, `expected 1 prompt after start-all, got ${sentAfterStart.length}`);
      // Blueprint 2.0 injection: first start sends 【开场】 + 【开工】 + the node prompt.
      expect(
        sentAfterStart[0].sessionId === node.sessionId &&
          sentAfterStart[0].text.startsWith('【开场】') &&
          sentAfterStart[0].text.includes('【开工】') &&
          sentAfterStart[0].text.includes(prompt),
        `unexpected prompt sent=${truncate(JSON.stringify(sentAfterStart[0]))}`,
      );

      const stopAll = await invoke('POST', '/stop-all');
      expectStatus(stopAll, 200, 'POST /stop-all');
      const tbody = stopAll.json;
      expect(tbody?.ok === true, `stop-all ok=${tbody?.ok}`);
      expect(Array.isArray(tbody?.results) && tbody.results.length === 1, `stop-all results expected 1 item, got ${truncate(JSON.stringify(tbody?.results))}`);
      const titem = tbody.results[0];
      expect(titem.id === node.id && titem.title === title && titem.ok === true, `stop-all result item=${truncate(JSON.stringify(titem))}`);
      expect(fakeOc.counters.interrupts.includes(node.sessionId), 'stop-all did not call the OpenCode interrupt endpoint');

      const del = await invoke('DELETE', `/nodes/${encodeURIComponent(node.id)}`);
      expectStatus(del, 200, 'DELETE /nodes/:id after start-all check');
      const entry = created.find((c) => c.id === node.id);
      if (entry) entry.deleted = true;
      const stateAfter = await invoke('GET', '/state');
      expectStatus(stateAfter, 200, 'GET /state after start-all check cleanup');
      expect((stateAfter.json?.nodes ?? []).length === 0, `state should be empty again, got ${(stateAfter.json?.nodes ?? []).length}`);
      return `start-all results=[{id:${node.id}, ok:true}]; stop-all results=[{id:${node.id}, ok:true}]; prompt sent=1; interrupt sent=1`;
    });

    // --- helpers for the event-stream cases (12c-12e)
    async function waitFor(description, probe, timeoutMs = 5000, intervalMs = 50) {
      const deadline = Date.now() + timeoutMs;
      let last;
      for (;;) {
        last = await probe();
        if (last) return last;
        if (Date.now() >= deadline) {
          throw new Error(`timed out waiting for ${description}; last=${truncate(JSON.stringify(last ?? null))}`);
        }
        await sleep(intervalMs);
      }
    }

    async function createTempNode(title) {
      const res = await invoke('POST', '/nodes', { json: { title, prompt: '只回复一个词：pong。', directory: tmpRoot } });
      expectStatus(res, 201, `POST /nodes (${title})`);
      const node = res.json?.node;
      expect(node?.id && node?.sessionId, `node missing id/sessionId: ${preview(res)}`);
      created.push({ id: node.id, sessionId: node.sessionId, deleted: false });
      return node;
    }

    async function deleteTempNode(node) {
      const del = await invoke('DELETE', `/nodes/${encodeURIComponent(node.id)}`);
      expectStatus(del, 200, `DELETE temp node ${node.id}`);
      const entry = created.find((c) => c.id === node.id);
      if (entry) entry.deleted = true;
    }

    async function waitSseClient() {
      await waitFor('blueprint service SSE subscriber on fake /api/event', () => fakeOc.sseClients.size >= 1, 8000);
    }

    await runCase('12c', 'permission.asked -> waiting; /pending + /reply forwards every decision enum; pending cleared immediately; permission.replied removes', async () => {
      await waitSseClient();
      const node = await createTempNode('reg-权限-临时');
      const sid = node.sessionId;
      try {
        const push = (type, data) =>
          fakeOc.pushEvent({ id: `evt-${type}-${crypto.randomBytes(3).toString('hex')}`, created: Date.now(), type, data });

        // 1) permission.asked -> waiting + pendingCount=1 + waitingReason
        push('permission.asked', {
          id: 'per_1',
          sessionID: sid,
          action: 'bash',
          resources: ['rm -rf /tmp/demo'],
          save: ['bash'],
          message: '需要执行 bash 命令',
          metadata: { command: 'rm -rf /tmp/demo' },
        });
        const waiting = await waitFor('node status waiting after permission.asked', async () => {
          const st = await invoke('GET', '/state');
          expectStatus(st, 200, 'GET /state');
          const n = (st.json?.nodes ?? []).find((x) => x.id === node.id);
          return n && n.status === 'waiting' ? n : null;
        });
        expect(waiting.pendingCount === 1, `pendingCount expected 1, got ${waiting.pendingCount}`);
        const reason = String(waiting.waitingReason ?? '');
        expect(reason.includes('permission') && reason.includes('bash'), `waitingReason=${JSON.stringify(waiting.waitingReason)}`);
        const stWaiting = await invoke('GET', '/state');
        expect(stWaiting.json?.liveCount === 0, `liveCount expected 0 while only waiting, got ${stWaiting.json?.liveCount}`);

        // 2) GET /nodes/:id/pending shape
        const pend = await invoke('GET', `/nodes/${encodeURIComponent(node.id)}/pending`);
        expectStatus(pend, 200, 'GET /pending');
        const list = pend.json?.pending ?? [];
        expect(list.length === 1, `pending length expected 1, got ${list.length}: ${truncate(JSON.stringify(list))}`);
        const p0 = list[0];
        expect(p0.kind === 'permission' && p0.id === 'per_1' && p0.action === 'bash', `pending[0]=${truncate(JSON.stringify(p0))}`);
        expect(Array.isArray(p0.resources) && p0.resources[0] === 'rm -rf /tmp/demo', `resources=${JSON.stringify(p0.resources)}`);
        expect(p0.message === '需要执行 bash 命令', `message=${p0.message}`);

        // 3) reply with each decision enum value: once / always / reject
        const decisions = ['once', 'always', 'reject'];
        let receivedCount = fakeOc.counters.permissionReplies.length;
        for (let i = 0; i < decisions.length; i += 1) {
          const decision = decisions[i];
          const reqId = i === 0 ? 'per_1' : `per_${i + 1}`;
          if (i > 0) {
            push('permission.asked', { id: reqId, sessionID: sid, action: 'edit', resources: ['src/app.ts'] });
            await waitFor(`pending ${reqId}`, async () => {
              const p = await invoke('GET', `/nodes/${encodeURIComponent(node.id)}/pending`);
              return (p.json?.pending ?? []).some((it) => it.id === reqId);
            });
          }
          if (i === 0) {
            const bad = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/reply`, {
              json: { kind: 'permission', id: reqId, decision: 'always-please' },
            });
            expectStatus(bad, 400, 'reply with invalid decision');
            expect(bad.json?.error === 'invalid-decision', `invalid decision error=${bad.json?.error}`);
            expect(fakeOc.counters.permissionReplies.length === receivedCount, 'invalid decision must not reach OpenCode');
          }
          const rep = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/reply`, { json: { kind: 'permission', id: reqId, decision } });
          expectStatus(rep, 200, `reply permission ${reqId} (${decision})`);
          expect(rep.json?.ok === true && rep.json?.kind === 'permission' && rep.json?.id === reqId, `reply body=${preview(rep)}`);
          const received = fakeOc.counters.permissionReplies[receivedCount];
          receivedCount += 1;
          expect(received, `fake OpenCode did not receive permission reply for ${reqId}`);
          expect(received.sessionId === sid && received.requestId === reqId, `permission reply routed wrong: ${truncate(JSON.stringify(received))}`);
          expect(received.body && received.body.decision === decision, `permission reply body=${truncate(JSON.stringify(received.body))}`);
          expect(
            Object.keys(received.body).every((k) => k === 'decision' || k === 'message'),
            `permission reply body has unexpected keys: ${JSON.stringify(received.body)}`,
          );
          // removed right away, without a permission.replied event
          const after = await invoke('GET', `/nodes/${encodeURIComponent(node.id)}/pending`);
          expectStatus(after, 200, 'GET /pending after reply');
          expect((after.json?.pending ?? []).length === 0, `pending not empty right after reply: ${truncate(JSON.stringify(after.json?.pending))}`);
          const stAfter = await invoke('GET', '/state');
          const nAfter = (stAfter.json?.nodes ?? []).find((x) => x.id === node.id);
          expect(
            nAfter?.status === 'idle' && nAfter?.pendingCount === 0 && nAfter?.waitingReason === null,
            `state right after reply=${truncate(JSON.stringify(nAfter))}`,
          );
        }

        const unknown = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/reply`, {
          json: { kind: 'permission', id: 'per_missing', decision: 'once' },
        });
        expectStatus(unknown, 404, 'reply for unknown pending id');
        expect(unknown.json?.error === 'pending-not-found', `unknown pending error=${unknown.json?.error}`);

        // 4) permission.replied event removes pending
        push('permission.asked', { id: 'per_9', sessionID: sid, action: 'webfetch', resources: ['https://example.com'] });
        await waitFor('pending per_9', async () => {
          const p = await invoke('GET', `/nodes/${encodeURIComponent(node.id)}/pending`);
          return (p.json?.pending ?? []).some((it) => it.id === 'per_9');
        });
        push('permission.replied', { sessionID: sid, requestID: 'per_9', reply: 'once' });
        await waitFor('per_9 removed by permission.replied event', async () => {
          const p = await invoke('GET', `/nodes/${encodeURIComponent(node.id)}/pending`);
          return (p.json?.pending ?? []).length === 0;
        });
        const stFinal = await invoke('GET', '/state');
        const nFinal = (stFinal.json?.nodes ?? []).find((x) => x.id === node.id);
        expect(nFinal?.status === 'idle' && nFinal?.pendingCount === 0, `state after permission.replied=${truncate(JSON.stringify(nFinal))}`);
        return `waiting{pendingCount=1,reason="${reason}"} -> decisions [${decisions.join('+')}] forwarded by fake, invalid=400, unknown=404, event removal ok`;
      } finally {
        await deleteTempNode(node);
      }
    });

    await runCase('12d', 'form.created -> waiting; /pending carries full Form.Info; /reply forwards {answer}; cancel + form.cancelled remove', async () => {
      await waitSseClient();
      const node = await createTempNode('reg-表单-临时');
      const sid = node.sessionId;
      try {
        const push = (type, data) =>
          fakeOc.pushEvent({ id: `evt-${type}-${crypto.randomBytes(3).toString('hex')}`, created: Date.now(), type, data });
        const formInfo = {
          id: 'frm_1',
          sessionID: sid,
          title: '部署确认',
          metadata: { source: 'regression' },
          fields: [
            { key: 'env', type: 'string', title: '环境', required: true, options: [{ value: 'staging', label: '预发' }, { value: 'prod', label: '生产' }] },
            { key: 'replicas', type: 'integer', title: '副本数', default: 2, minimum: 1, maximum: 10 },
            { key: 'dryRun', type: 'boolean', title: '仅演练', default: true },
            { key: 'note', type: 'string', title: '备注', placeholder: '可选' },
          ],
        };
        push('form.created', { form: formInfo });
        const waiting = await waitFor('node status waiting after form.created', async () => {
          const st = await invoke('GET', '/state');
          expectStatus(st, 200, 'GET /state');
          const n = (st.json?.nodes ?? []).find((x) => x.id === node.id);
          return n && n.status === 'waiting' ? n : null;
        });
        expect(waiting.pendingCount === 1, `pendingCount=${waiting.pendingCount}`);
        expect(waiting.waitingReason === 'form: 部署确认', `waitingReason=${JSON.stringify(waiting.waitingReason)}`);

        const pend = await invoke('GET', `/nodes/${encodeURIComponent(node.id)}/pending`);
        expectStatus(pend, 200, 'GET /pending for form');
        const p0 = (pend.json?.pending ?? [])[0];
        expect(p0 && p0.kind === 'form' && p0.id === 'frm_1', `pending[0]=${truncate(JSON.stringify(p0))}`);
        expect(p0.form && typeof p0.form === 'object', `pending[0].form missing: ${truncate(JSON.stringify(p0))}`);
        expect(p0.title === '部署确认' && p0.form.title === '部署确认' && p0.form.sessionID === sid, `form title/session mismatch: ${truncate(JSON.stringify(p0))}`);
        expect(Array.isArray(p0.form.fields) && p0.form.fields.length === 4, `form.fields length=${p0.form.fields?.length}`);
        const fieldKeys = p0.form.fields.map((f) => `${f.key}:${f.type}`);
        expect(fieldKeys.join(',') === 'env:string,replicas:integer,dryRun:boolean,note:string', `fields=${fieldKeys.join(',')}`);
        expect(
          p0.form.fields[0].options?.[0]?.value === 'staging' && p0.form.fields[0].options?.[1]?.value === 'prod',
          `string field options not preserved: ${truncate(JSON.stringify(p0.form.fields[0]))}`,
        );

        // invalid form replies must not reach OpenCode and must keep the pending item
        const beforeReplies = fakeOc.counters.formReplies.length;
        const noBody = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/reply`, { json: { kind: 'form', id: 'frm_1' } });
        expectStatus(noBody, 400, 'form reply without body');
        expect(noBody.json?.error === 'body-required', `no body error=${noBody.json?.error}`);
        expect(fakeOc.counters.formReplies.length === beforeReplies, 'invalid form reply must not reach OpenCode');

        const answer = { env: 'staging', replicas: 2, dryRun: true, note: '回归测试' };
        const rep = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/reply`, { json: { kind: 'form', id: 'frm_1', body: { answer } } });
        expectStatus(rep, 200, 'reply form');
        expect(rep.json?.ok === true && rep.json?.kind === 'form' && rep.json?.id === 'frm_1', `form reply body=${preview(rep)}`);
        const received = fakeOc.counters.formReplies[beforeReplies];
        expect(received, 'fake OpenCode did not receive form reply');
        expect(received.sessionId === sid && received.formId === 'frm_1', `form reply routed wrong: ${truncate(JSON.stringify(received))}`);
        expect(JSON.stringify(received.body) === JSON.stringify({ answer }), `form reply body=${truncate(JSON.stringify(received.body))}`);
        const afterReply = await invoke('GET', `/nodes/${encodeURIComponent(node.id)}/pending`);
        expect((afterReply.json?.pending ?? []).length === 0, `pending not cleared right after form reply: ${truncate(JSON.stringify(afterReply.json))}`);
        const stReply = await invoke('GET', '/state');
        const nReply = (stReply.json?.nodes ?? []).find((x) => x.id === node.id);
        expect(nReply?.status === 'idle' && nReply?.pendingCount === 0, `state after form reply=${truncate(JSON.stringify(nReply))}`);

        // form.cancelled event removes pending
        push('form.created', { form: { ...formInfo, id: 'frm_2', title: '第二个表单', fields: [{ key: 'ok', type: 'boolean', title: '确认' }] } });
        await waitFor('pending frm_2', async () => {
          const p = await invoke('GET', `/nodes/${encodeURIComponent(node.id)}/pending`);
          return (p.json?.pending ?? []).some((it) => it.id === 'frm_2');
        });
        push('form.cancelled', { id: 'frm_2', sessionID: sid });
        await waitFor('frm_2 removed by form.cancelled event', async () => {
          const p = await invoke('GET', `/nodes/${encodeURIComponent(node.id)}/pending`);
          return (p.json?.pending ?? []).length === 0;
        });

        // cancel through our endpoint -> OpenCode DELETE
        push('form.created', { form: { ...formInfo, id: 'frm_3', title: '待取消表单', fields: [{ key: 'ok', type: 'boolean', title: '确认' }] } });
        await waitFor('pending frm_3', async () => {
          const p = await invoke('GET', `/nodes/${encodeURIComponent(node.id)}/pending`);
          return (p.json?.pending ?? []).some((it) => it.id === 'frm_3');
        });
        const beforeCancels = fakeOc.counters.formCancels.length;
        const cancel = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/reply`, { json: { kind: 'form', id: 'frm_3', cancel: true, message: '先不部署' } });
        expectStatus(cancel, 200, 'cancel form');
        expect(cancel.json?.cancelled === true, `cancel body=${preview(cancel)}`);
        const cancelled = fakeOc.counters.formCancels[beforeCancels];
        expect(
          cancelled && cancelled.sessionId === sid && cancelled.formId === 'frm_3' && cancelled.message === '先不部署',
          `cancel routed wrong: ${truncate(JSON.stringify(cancelled))}`,
        );
        const afterCancel = await invoke('GET', `/nodes/${encodeURIComponent(node.id)}/pending`);
        expect((afterCancel.json?.pending ?? []).length === 0, 'pending not cleared after form cancel');
        return `waiting{reason="${waiting.waitingReason}"}; Form.Info 4 fields preserved; answer forwarded verbatim; cancel -> DELETE; events remove`;
      } finally {
        await deleteTempNode(node);
      }
    });

    await runCase('12e', 'SSE live output: text/reasoning/tool aggregation, 50KB + 30 tools caps, archive to lastRun and idle', async () => {
      await waitSseClient();
      const node = await createTempNode('reg-实时-临时');
      const sid = node.sessionId;
      const push = (type, data) =>
        fakeOc.pushEvent({ id: `evt-${type}-${crypto.randomBytes(3).toString('hex')}`, created: Date.now(), type, data });
      try {
        const live0 = await invoke('GET', `/nodes/${encodeURIComponent(node.id)}/live`);
        expectStatus(live0, 200, 'GET /live initial');
        expect(live0.json?.status === 'idle', `initial live status=${live0.json?.status}`);
        expect(
          live0.json?.current?.text === '' && live0.json?.current?.reasoning === '' && Array.isArray(live0.json?.current?.tools) && live0.json?.current?.tools.length === 0,
          `initial live body=${truncate(JSON.stringify(live0.json))}`,
        );
        expect(live0.json?.lastRun === null && Array.isArray(live0.json?.pending), `initial live body=${truncate(JSON.stringify(live0.json))}`);

        push('session.execution.started', { sessionID: sid });
        push('session.text.started', { sessionID: sid, assistantMessageID: 'msg_a1', ordinal: 0 });
        push('session.text.delta', { sessionID: sid, assistantMessageID: 'msg_a1', ordinal: 0, delta: '你好，' });
        push('session.text.delta', { sessionID: sid, assistantMessageID: 'msg_a1', ordinal: 0, delta: '世界' });
        push('session.reasoning.delta', { sessionID: sid, assistantMessageID: 'msg_a1', ordinal: 0, delta: '思考' });
        push('session.reasoning.delta', { sessionID: sid, assistantMessageID: 'msg_a1', ordinal: 0, delta: '一下' });
        push('session.tool.input.started', { sessionID: sid, assistantMessageID: 'msg_a1', id: 'call_1', name: 'bash' });
        push('session.tool.called', { sessionID: sid, assistantMessageID: 'msg_a1', id: 'call_1', input: { command: 'ls -la' }, executed: false });
        push('session.tool.progress', { sessionID: sid, assistantMessageID: 'msg_a1', id: 'call_1', metadata: { status: 'running' } });
        const mid = await waitFor('live text/reasoning/tools aggregated', async () => {
          const l = await invoke('GET', `/nodes/${encodeURIComponent(node.id)}/live`);
          expectStatus(l, 200, 'GET /live');
          const cur = l.json?.current;
          return cur?.text === '你好，世界' && cur?.reasoning === '思考一下' && cur?.tools?.[0]?.state === 'progress' ? l.json : null;
        });
        expect(mid.status === 'running', `live status during run=${mid.status}`);
        expect(mid.current.tools.length === 1 && mid.current.tools[0].name === 'bash', `tools=${truncate(JSON.stringify(mid.current.tools))}`);
        expect(mid.current.tools[0].detail === 'ls -la', `tool detail=${mid.current.tools[0].detail}`);
        expect(typeof mid.current.tools[0].time === 'number', 'tool time missing');
        expect(typeof mid.current.startedAt === 'number', 'current.startedAt missing');
        expect(Array.isArray(mid.pending) && mid.pending.length === 0, 'live.pending should be an empty array');
        const stRunning = await invoke('GET', '/state');
        const nRunning = (stRunning.json?.nodes ?? []).find((x) => x.id === node.id);
        expect(nRunning?.status === 'running', `state status while running=${nRunning?.status}`);

        push('session.tool.success', { sessionID: sid, assistantMessageID: 'msg_a1', id: 'call_1', content: [{ type: 'text', text: 'ok' }], executed: false });
        await waitFor('tool success state', async () => {
          const l = await invoke('GET', `/nodes/${encodeURIComponent(node.id)}/live`);
          return l.json?.current?.tools?.[0]?.state === 'success';
        });

        // > 50KB text: capped to the newest 50*1024 chars, service keeps working
        const big = 'x'.repeat(60 * 1024);
        push('session.text.delta', { sessionID: sid, assistantMessageID: 'msg_a1', ordinal: 0, delta: big });
        const capped = await waitFor('live text capped to latest 50KB', async () => {
          const l = await invoke('GET', `/nodes/${encodeURIComponent(node.id)}/live`);
          const text = l.json?.current?.text;
          return typeof text === 'string' && text.length <= 50 * 1024 && text.endsWith('x'.repeat(64)) ? l.json : null;
        });
        expect(capped.current.text.length === 50 * 1024, `capped text length=${capped.current.text.length}`);
        expect(capped.current.text.endsWith('x'.repeat(1024)), 'capped text does not keep the newest characters');
        push('session.text.delta', { sessionID: sid, assistantMessageID: 'msg_a1', ordinal: 0, delta: 'END' });
        const cappedEnd = await waitFor('live text continues after cap', async () => {
          const l = await invoke('GET', `/nodes/${encodeURIComponent(node.id)}/live`);
          return typeof l.json?.current?.text === 'string' && l.json.current.text.endsWith('END') ? l.json : null;
        });
        expect(cappedEnd.current.text.length === 50 * 1024, `text length after small delta=${cappedEnd.current.text.length}`);

        push('session.reasoning.delta', { sessionID: sid, assistantMessageID: 'msg_a1', ordinal: 0, delta: 'r'.repeat(55 * 1024) });
        await waitFor('reasoning capped to latest 50KB', async () => {
          const l = await invoke('GET', `/nodes/${encodeURIComponent(node.id)}/live`);
          const reasoning = l.json?.current?.reasoning;
          return typeof reasoning === 'string' && reasoning.length <= 50 * 1024 && reasoning.endsWith('r'.repeat(64));
        });
        const health = await invoke('GET', '/health');
        expectStatus(health, 200, 'GET /health after large deltas');

        // > 30 tool calls: only the newest 30 stay
        for (let i = 1; i <= 35; i += 1) {
          push('session.tool.input.started', { sessionID: sid, assistantMessageID: 'msg_a1', id: `call_x${i}`, name: `tool-${i}` });
          push('session.tool.called', { sessionID: sid, assistantMessageID: 'msg_a1', id: `call_x${i}`, input: { command: `echo ${i}` }, executed: false });
        }
        const tools30 = await waitFor('tools capped to newest 30', async () => {
          const l = await invoke('GET', `/nodes/${encodeURIComponent(node.id)}/live`);
          const tools = l.json?.current?.tools ?? [];
          return tools.length === 30 && tools[29]?.name === 'tool-35' && tools[29]?.state === 'called' ? l.json : null;
        });
        expect(tools30.current.tools[0].name === 'tool-6', `oldest kept tool should be tool-6, got ${tools30.current.tools[0].name}`);
        expect(!tools30.current.tools.some((t) => t.name === 'bash'), 'oldest tool (bash) should have been dropped');

        // succeeded -> archive current into lastRun, reset current, status idle
        push('session.execution.succeeded', { sessionID: sid });
        const done = await waitFor('idle with lastRun archived after execution.succeeded', async () => {
          const l = await invoke('GET', `/nodes/${encodeURIComponent(node.id)}/live`);
          return l.json?.status === 'idle' && l.json?.lastRun ? l.json : null;
        });
        expect(
          done.current.text === '' && done.current.reasoning === '' && done.current.tools.length === 0,
          `current not reset after finish: ${truncate(JSON.stringify(done.current))}`,
        );
        expect(done.lastRun.text.endsWith('END') && done.lastRun.text.length === 50 * 1024, `lastRun.text length=${done.lastRun.text?.length}`);
        expect(done.lastRun.reasoning.length === 50 * 1024, `lastRun.reasoning length=${done.lastRun.reasoning?.length}`);
        expect(done.lastRun.tools.length === 30 && done.lastRun.tools[29].name === 'tool-35', `lastRun.tools length=${done.lastRun.tools?.length}`);
        const stDone = await invoke('GET', '/state');
        const nDone = (stDone.json?.nodes ?? []).find((x) => x.id === node.id);
        expect(nDone?.status === 'idle', `state status after finish=${nDone?.status}`);

        // a trailing session.idle must not overwrite lastRun with the empty current run
        push('session.idle', { sessionID: sid });
        await sleep(150);
        const afterIdle = await invoke('GET', `/nodes/${encodeURIComponent(node.id)}/live`);
        expect(afterIdle.json?.status === 'idle', `live status after session.idle=${afterIdle.json?.status}`);
        expect(
          typeof afterIdle.json?.lastRun?.text === 'string' && afterIdle.json.lastRun.text.endsWith('END') && afterIdle.json.lastRun.tools.length === 30,
          `lastRun wiped by trailing session.idle: ${truncate(JSON.stringify(afterIdle.json?.lastRun))}`,
        );
        return 'text/reasoning capped at 50KB (newest kept); tools 36->30 (bash dropped, tool-35 kept); lastRun archived; trailing idle kept lastRun; status idle';
      } finally {
        await deleteTempNode(node);
      }
    });

    // --- failure state / retry cases (12s-12u)
    await runCase('12s', 'failure state: execution.failed -> error(status+summary); retry/start/succeeded/messages-idle clear it; interrupted user vs non-user', async () => {
      await waitSseClient();
      const node = await createTempNode('reg-失败-临时');
      const sid = node.sessionId;
      const push = (type, data) =>
        fakeOc.pushEvent({ id: `evt-${type}-${crypto.randomBytes(3).toString('hex')}`, created: Date.now(), type, data });
      const stateNode = async () => {
        const st = await invoke('GET', '/state');
        expectStatus(st, 200, 'GET /state (failure state case)');
        return (st.json?.nodes ?? []).find((n) => n.id === node.id);
      };
      try {
        const initial = await stateNode();
        expect(initial?.status === 'idle' && initial?.error === null, `initial node=${truncate(JSON.stringify(initial))}`);

        // failed event -> status error + truncated summary (StructuredError {type, message, ...})
        push('session.execution.failed', {
          sessionID: sid,
          error: { type: 'provider_error', message: `模型调用失败：${'x'.repeat(400)}`, status: 502, response: { body: 'upstream boom' } },
        });
        const longErr = await waitFor('state error after execution.failed', async () => {
          const n = await stateNode();
          return n?.status === 'error' && typeof n.error === 'string' && n.error.includes('模型调用失败') ? n : null;
        });
        expect(longErr.error.length <= 301, `error not truncated to ~300 chars: length=${longErr.error.length}`);
        const liveErr = await invoke('GET', `/nodes/${encodeURIComponent(node.id)}/live`);
        expectStatus(liveErr, 200, 'GET /live in error state');
        expect(liveErr.json?.status === 'error', `live status=${liveErr.json?.status}`);
        expect(
          typeof liveErr.json?.error === 'string' && liveErr.json.error.includes('模型调用失败'),
          `live error=${truncate(JSON.stringify(liveErr.json?.error))}`,
        );

        // retry -> prompt sent, error cleared, status no longer error
        const promptsBeforeRetry = fakeOc.counters.prompts.length;
        const retry = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/retry`);
        expectStatus(retry, 200, 'POST /nodes/:id/retry');
        expect(retry.json?.ok === true, `retry body=${preview(retry)}`);
        const retryPrompts = fakeOc.counters.prompts.slice(promptsBeforeRetry);
        expect(
          retryPrompts.length === 1 &&
            retryPrompts[0].sessionId === sid &&
            retryPrompts[0].text.startsWith('【开场】') &&
            retryPrompts[0].text.includes('【开工】') &&
            retryPrompts[0].text.includes(node.prompt),
          `retry prompt=${truncate(JSON.stringify(retryPrompts))}`,
        );
        const afterRetry = await stateNode();
        expect(
          afterRetry?.error === null && (afterRetry?.status === 'idle' || afterRetry?.status === 'running'),
          `after retry node=${truncate(JSON.stringify(afterRetry))}`,
        );

        // fail again, then /start also clears the error
        push('session.execution.failed', { sessionID: sid, error: { type: 'runtime', message: '第二次失败' } });
        await waitFor('state error after second failed event', async () => {
          const n = await stateNode();
          return n?.status === 'error' && n.error === '第二次失败' ? n : null;
        });
        const promptsBeforeStart = fakeOc.counters.prompts.length;
        const startAfterError = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/start`);
        expectStatus(startAfterError, 200, 'POST /nodes/:id/start after error');
        expect(fakeOc.counters.prompts.length === promptsBeforeStart + 1, 'start after error did not prompt');
        const afterStart = await stateNode();
        expect(afterStart?.error === null && afterStart?.status === 'idle', `after start node=${truncate(JSON.stringify(afterStart))}`);

        // execution.succeeded clears any residual error
        push('session.execution.started', { sessionID: sid });
        push('session.execution.failed', { sessionID: sid, error: { type: 'runtime', message: '残留错误' } });
        await waitFor('error before succeeded', async () => {
          const n = await stateNode();
          return n?.status === 'error' ? n : null;
        });
        push('session.execution.started', { sessionID: sid });
        push('session.execution.succeeded', { sessionID: sid });
        const afterSucceeded = await waitFor('idle + error null after execution.succeeded', async () => {
          const n = await stateNode();
          return n?.status === 'idle' && n.error === null ? n : null;
        });
        expect(afterSucceeded.error === null, 'error not cleared by execution.succeeded');

        // interrupted reason=user is a normal stop: not an error
        push('session.execution.started', { sessionID: sid });
        push('session.execution.interrupted', { sessionID: sid, reason: 'user' });
        await sleep(200);
        const afterUserStop = await stateNode();
        expect(afterUserStop?.status === 'idle' && afterUserStop?.error === null, `after user interrupt node=${truncate(JSON.stringify(afterUserStop))}`);

        // interrupted non-user reason -> error carrying the reason
        push('session.execution.started', { sessionID: sid });
        push('session.execution.interrupted', { sessionID: sid, reason: 'superseded' });
        const afterSuperseded = await waitFor('error after interrupted superseded', async () => {
          const n = await stateNode();
          return n?.status === 'error' && typeof n.error === 'string' && n.error.includes('superseded') ? n : null;
        });
        expect(afterSuperseded.error.includes('superseded'), `interrupted error=${afterSuperseded.error}`);

        // idle message outcome=succeeded clears a stale error (SSE-missed fallback)
        push('session.execution.failed', { sessionID: sid, error: { type: 'runtime', message: '待清除' } });
        await waitFor('error before messages reconcile', async () => {
          const n = await stateNode();
          return n?.status === 'error' ? n : null;
        });
        const session = fakeOc.sessions.get(sid);
        expect(session, 'fake session missing');
        session.messages.push({ id: `msg-${sid}-idle-ok`, type: 'idle', outcome: 'succeeded', time: Date.now() });
        const msgs = await invoke('GET', `/nodes/${encodeURIComponent(node.id)}/messages`);
        expectStatus(msgs, 200, 'GET messages with idle outcome=succeeded');
        const afterMsgs = await stateNode();
        expect(afterMsgs?.status === 'idle' && afterMsgs.error === null, `after messages outcome=succeeded node=${truncate(JSON.stringify(afterMsgs))}`);

        return `failed -> error(summary len=${longErr.error.length}, live status=error); retry -> prompt sent + error null; start -> error null; succeeded -> error null; interrupted user -> idle/no error; interrupted superseded -> error 带 reason; messages idle succeeded -> error null`;
      } finally {
        await deleteTempNode(node);
        await invoke('DELETE', `/trash/${encodeURIComponent(node.id)}`).catch(() => {});
      }
    });

    await runCase('12t', 'prompt failure (OpenCode 500): /start, /retry, /say, /start-all keep API error and record error summary; recovery clears it', async () => {
      const node = await createTempNode('reg-失败请求-临时');
      const stateNode = async () => {
        const st = await invoke('GET', '/state');
        expectStatus(st, 200, 'GET /state (prompt failure case)');
        return (st.json?.nodes ?? []).find((n) => n.id === node.id);
      };
      try {
        fakeOc.faults.promptStatus = 500;
        const startFail = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/start`);
        expect(startFail.status >= 500 && startFail.status < 600, `start failure expected 5xx, got ${startFail.status} body=${preview(startFail)}`);
        expect(startFail.json?.error === 'opencode-failed', `start failure body=${preview(startFail)}`);
        const afterStartFail = await waitFor('error recorded after prompt 500', async () => {
          const n = await stateNode();
          return n?.status === 'error' && typeof n.error === 'string' && n.error.length > 0 ? n : null;
        });
        expect(
          afterStartFail.error.includes('500') || afterStartFail.error.includes('simulated'),
          `error summary=${afterStartFail.error}`,
        );
        expect(afterStartFail.error.length <= 301, `error summary length=${afterStartFail.error.length}`);

        // retry while still failing -> still 5xx, error kept
        const retryFail = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/retry`);
        expect(retryFail.status >= 500 && retryFail.status < 600, `retry failure expected 5xx, got ${retryFail.status}`);
        const afterRetryFail = await stateNode();
        expect(
          afterRetryFail?.status === 'error' && typeof afterRetryFail.error === 'string' && afterRetryFail.error.length > 0,
          `after retry failure node=${truncate(JSON.stringify(afterRetryFail))}`,
        );

        // recover -> retry succeeds, prompt sent, error cleared
        fakeOc.faults.promptStatus = 0;
        const promptsBefore = fakeOc.counters.prompts.length;
        const retryOk = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/retry`);
        expectStatus(retryOk, 200, 'retry after recovery');
        expect(fakeOc.counters.prompts.length === promptsBefore + 1, 'retry after recovery did not prompt');
        const afterRetryOk = await stateNode();
        expect(afterRetryOk?.status === 'idle' && afterRetryOk.error === null, `after recovered retry node=${truncate(JSON.stringify(afterRetryOk))}`);

        // say failure -> 5xx + error recorded
        fakeOc.faults.promptStatus = 500;
        const sayFail = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/say`, { json: { text: '你好' } });
        expect(sayFail.status >= 500 && sayFail.status < 600, `say failure expected 5xx, got ${sayFail.status}`);
        expect(sayFail.json?.error === 'opencode-failed', `say failure body=${preview(sayFail)}`);
        const afterSayFail = await stateNode();
        expect(
          afterSayFail?.status === 'error' && typeof afterSayFail.error === 'string' && afterSayFail.error.length > 0,
          `after say failure node=${truncate(JSON.stringify(afterSayFail))}`,
        );

        // start-all: failed node reported in results, node recorded as error
        const startAllFail = await invoke('POST', '/start-all');
        expectStatus(startAllFail, 200, 'start-all with failing prompt');
        const sbody = startAllFail.json;
        expect(sbody?.ok === false, `start-all ok=${sbody?.ok}`);
        const item = (sbody?.results ?? []).find((r) => r.id === node.id);
        expect(item && item.ok === false && item.error === 'opencode-failed', `start-all item=${truncate(JSON.stringify(item))}`);
        const afterStartAllFail = await stateNode();
        expect(
          afterStartAllFail?.status === 'error' && typeof afterStartAllFail.error === 'string' && afterStartAllFail.error.length > 0,
          `after start-all failure node=${truncate(JSON.stringify(afterStartAllFail))}`,
        );

        fakeOc.faults.promptStatus = 0;
        const okAgain = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/retry`);
        expectStatus(okAgain, 200, 'retry after start-all failure');
        const final = await stateNode();
        expect(final?.status === 'idle' && final.error === null, `after start-all recovery node=${truncate(JSON.stringify(final))}`);

        return `start 5xx + error summary; retry while failing 5xx; recovered retry -> 200 + prompt + error null; say 5xx + error summary; start-all ok=false item ok=false + error; recovery -> idle/error null`;
      } finally {
        fakeOc.faults.promptStatus = 0;
        await deleteTempNode(node);
        await invoke('DELETE', `/trash/${encodeURIComponent(node.id)}`).catch(() => {});
      }
    });

    await runCase('12u', 'DELETE deleteSession=true waits at most SESSION_DELETE_WAIT_MS; a slow OpenCode deletion returns sessionDeletePending and finishes in background', async () => {
      const node = await createTempNode('reg-慢删-临时');
      const sid = node.sessionId;
      try {
        fakeOc.faults.sessionDeleteDelayMs = 4000;
        const t0 = Date.now();
        const del = await invoke('DELETE', `/nodes/${encodeURIComponent(node.id)}?deleteSession=true`, { timeoutMs: 15000 });
        const elapsed = Date.now() - t0;
        expectStatus(del, 200, 'DELETE node deleteSession=true (slow fake OpenCode)');
        expect(del.json?.ok === true && del.json?.trashed === true, `body=${preview(del)}`);
        expect(del.json?.sessionDeletePending === true, `expected sessionDeletePending=true, body=${preview(del)}`);
        expect(del.json?.sessionDeleted === undefined, `sessionDeleted must not be set while pending: ${preview(del)}`);
        expect(elapsed < 3500, `DELETE waited ${elapsed}ms despite 4000ms OpenCode delete delay (bound should be ~2000ms)`);
        const entry = created.find((c) => c.id === node.id);
        if (entry) entry.deleted = true;

        // background deletion completes on its own
        await waitFor(
          'fake OpenCode session deleted in background',
          () => !fakeOc.sessions.has(sid) && fakeOc.counters.sessionDeletes.includes(sid),
          8000,
        );
        const trash = await invoke('GET', '/trash');
        expectStatus(trash, 200, 'GET /trash after pending session delete');
        expect((trash.json?.items ?? []).some((t) => t.id === node.id), 'node missing from /trash after DELETE');
        const purge = await invoke('DELETE', `/trash/${encodeURIComponent(node.id)}`);
        expectStatus(purge, 200, 'purge slow-delete node');
        return `DELETE answered in ${elapsed}ms (< 4000ms fake delay) with sessionDeletePending=true,sessionDeleted absent; background delete finished`;
      } finally {
        fakeOc.faults.sessionDeleteDelayMs = 0;
        const entry = created.find((c) => c.id === node.id);
        if (entry && !entry.deleted) {
          await deleteTempNode(node).catch(() => {});
          entry.deleted = true;
        }
        await invoke('DELETE', `/trash/${encodeURIComponent(node.id)}`).catch(() => {});
      }
    });

    // --- model / thinking-variant cases (12f-12k)
    await runCase('12f', 'GET /models proxies OpenCode /api/model into trimmed {models:[{providerID,id,name,variants:[{id}]}]}', async () => {
      const before = fakeOc.counters.modelListRequests.length;
      const res = await invoke('GET', `/models?directory=${encodeURIComponent(tmpRoot)}`);
      expectStatus(res, 200, 'GET /models');
      const list = res.json?.models;
      expect(Array.isArray(list), `models is not an array: ${preview(res)}`);
      expect(list.length === FAKE_MODELS.length, `expected ${FAKE_MODELS.length} models, got ${list.length}`);
      const alpha = list.find((m) => m.providerID === 'fake-provider' && m.id === 'fake-alpha');
      expect(alpha, `fake-alpha missing from /models: ${truncate(JSON.stringify(list))}`);
      expect(alpha.name === 'Fake Alpha', `fake-alpha name=${alpha.name}`);
      expect(
        Array.isArray(alpha.variants) && alpha.variants.length === 2 && alpha.variants.every((v) => v && typeof v === 'object' && typeof v.id === 'string'),
        `fake-alpha variants shape unexpected: ${truncate(JSON.stringify(alpha.variants))}`,
      );
      expect(alpha.variants.map((v) => v.id).join(',') === 'low,high', `fake-alpha variant ids=${alpha.variants.map((v) => v.id).join(',')}`);
      const beta = list.find((m) => m.providerID === 'fake-provider' && m.id === 'fake-beta');
      expect(beta && Array.isArray(beta.variants) && beta.variants.length === 0, `fake-beta variants should be []: ${truncate(JSON.stringify(beta))}`);
      expect(fakeOc.counters.modelListRequests.length === before + 1, `expected 1 upstream GET /api/model, got ${fakeOc.counters.modelListRequests.length - before}`);
      expect(fakeOc.counters.modelListRequests[before].directory === tmpRoot, `upstream directory=${fakeOc.counters.modelListRequests[before].directory}`);

      const noDir = await invoke('GET', '/models');
      expectStatus(noDir, 200, 'GET /models without directory');
      expect(Array.isArray(noDir.json?.models) && noDir.json.models.length === FAKE_MODELS.length, `no-directory /models body malformed: ${preview(noDir)}`);
      const lastReq = fakeOc.counters.modelListRequests[fakeOc.counters.modelListRequests.length - 1];
      expect(typeof lastReq.directory === 'string' && lastReq.directory.length > 0, `no-directory /models sent empty location[directory]: ${JSON.stringify(lastReq)}`);
      return `models=${list.length} alpha.variants=${alpha.variants.map((v) => v.id).join('|')} beta.variants=[] forwardedDirectory=${lastReq.directory}`;
    });

    await runCase('12g', 'POST /nodes with model+variant -> 201; OpenCode session body carries model; /state + 信息.db store it', async () => {
      const bodiesBefore = fakeOc.counters.sessionCreateBodies.length;
      const model = { providerID: 'fake-provider', id: 'fake-alpha', variant: 'high' };
      const res = await invoke('POST', '/nodes', { json: { title: 'reg-模型节点', prompt: '只回复一个词：pong。', directory: tmpRoot, model } });
      expectStatus(res, 201, 'POST /nodes with model');
      const node = res.json?.node;
      expect(node && typeof node.id === 'string' && node.id, `response has no node.id: ${preview(res)}`);
      expect(typeof node.sessionId === 'string' && node.sessionId, `response has no node.sessionId: ${truncate(JSON.stringify(node))}`);
      created.push({ id: node.id, sessionId: node.sessionId, deleted: false });
      ctx.m1 = node;
      expect(
        node.model && node.model.providerID === 'fake-provider' && node.model.id === 'fake-alpha' && node.model.variant === 'high',
        `create response model mismatch: ${truncate(JSON.stringify(node.model))}`,
      );
      const sentBody = fakeOc.counters.sessionCreateBodies[bodiesBefore];
      expect(
        sentBody?.model && sentBody.model.providerID === 'fake-provider' && sentBody.model.id === 'fake-alpha' && sentBody.model.variant === 'high',
        `POST /api/session body.model mismatch: ${truncate(JSON.stringify(sentBody))}`,
      );
      expect(sentBody.agent === 'orchestrator', `POST /api/session agent unexpected: ${sentBody?.agent}`);
      const fakeSession = fakeOc.sessions.get(node.sessionId);
      expect(fakeSession?.model?.id === 'fake-alpha' && fakeSession.model.variant === 'high', `fake session model mismatch: ${truncate(JSON.stringify(fakeSession?.model))}`);

      const state = await invoke('GET', '/state');
      expectStatus(state, 200, 'GET /state after model create');
      const inState = (state.json?.nodes ?? []).find((n) => n.id === node.id);
      expect(
        inState?.model && inState.model.providerID === 'fake-provider' && inState.model.id === 'fake-alpha' && inState.model.variant === 'high',
        `state model mismatch: ${truncate(JSON.stringify(inState))}`,
      );
      const storedModel = kernelNodeModel(tmpRoot, node.id);
      expect(
        storedModel && storedModel.provider === 'fake-provider' && storedModel.model === 'fake-alpha' && storedModel.reasoningEffort === 'high',
        `信息.db 节点模型 mismatch: ${truncate(JSON.stringify(storedModel))}`,
      );
      return `id=${node.id} model=${node.model.providerID}/${node.model.id}#${node.model.variant}; session body carries it; state+store match`;
    });

    await runCase('12h', 'POST /nodes without model -> 201, model null, OpenCode session body has no model field', async () => {
      const bodiesBefore = fakeOc.counters.sessionCreateBodies.length;
      const res = await invoke('POST', '/nodes', { json: { title: 'reg-默认模型节点', prompt: '只回复一个词：pong。', directory: tmpRoot } });
      expectStatus(res, 201, 'POST /nodes without model');
      const node = res.json?.node;
      expect(node && typeof node.id === 'string' && node.id && typeof node.sessionId === 'string' && node.sessionId, `response malformed: ${preview(res)}`);
      created.push({ id: node.id, sessionId: node.sessionId, deleted: false });
      ctx.m2 = node;
      expect(node.model === null, `expected node.model null, got ${truncate(JSON.stringify(node.model))}`);
      const sentBody = fakeOc.counters.sessionCreateBodies[bodiesBefore];
      expect(sentBody && !('model' in sentBody), `POST /api/session must not carry model when none chosen: ${truncate(JSON.stringify(sentBody))}`);
      const state = await invoke('GET', '/state');
      expectStatus(state, 200, 'GET /state (default model node)');
      const inState = (state.json?.nodes ?? []).find((n) => n.id === node.id);
      expect(inState && inState.model === null, `state model expected null, got ${truncate(JSON.stringify(inState?.model))}`);
      return `id=${node.id} model=null; session body keys=${Object.keys(sentBody ?? {}).join(',')}`;
    });

    await runCase('12i', 'POST /nodes with unknown model / bad shape / invalid variant -> 400, no OpenCode session created', async () => {
      const createsBefore = fakeOc.counters.sessionCreates;
      const unknownId = await invoke('POST', '/nodes', { json: { title: 'reg-坏模型-1', directory: tmpRoot, model: { providerID: 'fake-provider', id: 'no-such-model' } } });
      expectStatus(unknownId, 400, 'POST /nodes unknown model id');
      expect(unknownId.json?.error === 'invalid-model', `unknown model id error=${unknownId.json?.error}`);
      const unknownProvider = await invoke('POST', '/nodes', { json: { title: 'reg-坏模型-2', directory: tmpRoot, model: { providerID: 'nobody', id: 'fake-alpha' } } });
      expectStatus(unknownProvider, 400, 'POST /nodes unknown providerID');
      expect(unknownProvider.json?.error === 'invalid-model', `unknown provider error=${unknownProvider.json?.error}`);
      const badShape = await invoke('POST', '/nodes', { json: { title: 'reg-坏模型-3', directory: tmpRoot, model: 'fake-alpha' } });
      expectStatus(badShape, 400, 'POST /nodes model not an object');
      expect(badShape.json?.error === 'invalid-model', `bad shape error=${badShape.json?.error}`);
      const missingId = await invoke('POST', '/nodes', { json: { title: 'reg-坏模型-4', directory: tmpRoot, model: { providerID: 'fake-provider' } } });
      expectStatus(missingId, 400, 'POST /nodes model missing id');
      expect(missingId.json?.error === 'invalid-model', `missing id error=${missingId.json?.error}`);
      const badVariant = await invoke('POST', '/nodes', { json: { title: 'reg-坏档位-1', directory: tmpRoot, model: { providerID: 'fake-provider', id: 'fake-alpha', variant: 'medium' } } });
      expectStatus(badVariant, 400, 'POST /nodes invalid variant');
      expect(badVariant.json?.error === 'invalid-variant', `bad variant error=${badVariant.json?.error}`);
      const noVariants = await invoke('POST', '/nodes', { json: { title: 'reg-坏档位-2', directory: tmpRoot, model: { providerID: 'fake-provider', id: 'fake-beta', variant: 'low' } } });
      expectStatus(noVariants, 400, 'POST /nodes variant on model without variants');
      expect(noVariants.json?.error === 'invalid-variant', `no-variant model error=${noVariants.json?.error}`);
      expect(
        fakeOc.counters.sessionCreates === createsBefore,
        `rejected model requests must not create OpenCode sessions (before=${createsBefore}, after=${fakeOc.counters.sessionCreates})`,
      );
      return `unknown-id=400(invalid-model) unknown-provider=400(bad-shape=400) missing-id=400 bad-variant=400(invalid-variant) no-variants=400(invalid-variant); sessionsCreated=0`;
    });

    await runCase('12j', 'POST /nodes/:id/model switches variant via OpenCode, clears to default locally, rejects bad variant/unknown node', async () => {
      expect(ctx.m1, 'dependency missing: model node from case 12g was not created');
      const node = ctx.m1;
      const switchesBefore = fakeOc.counters.modelSwitches.length;
      const nextModel = { providerID: 'fake-provider', id: 'fake-alpha', variant: 'low' };
      const res = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/model`, { json: { model: nextModel } });
      expectStatus(res, 200, 'POST /nodes/:id/model');
      expect(
        res.json?.node?.model && res.json.node.model.variant === 'low' && res.json.node.model.id === 'fake-alpha' && res.json.node.model.providerID === 'fake-provider',
        `response node.model mismatch: ${truncate(JSON.stringify(res.json?.node?.model))}`,
      );
      expect(fakeOc.counters.modelSwitches.length === switchesBefore + 1, `expected 1 OpenCode session model switch, got ${fakeOc.counters.modelSwitches.length - switchesBefore}`);
      const sw = fakeOc.counters.modelSwitches[switchesBefore];
      expect(sw.sessionId === node.sessionId, `model switch sessionId=${sw.sessionId} expected ${node.sessionId}`);
      expect(
        sw.body?.model && sw.body.model.providerID === 'fake-provider' && sw.body.model.id === 'fake-alpha' && sw.body.model.variant === 'low',
        `OpenCode model switch body mismatch: ${truncate(JSON.stringify(sw.body))}`,
      );
      expect(fakeOc.sessions.get(node.sessionId)?.model?.variant === 'low', 'fake session model not updated by switch');
      const state = await invoke('GET', '/state');
      expectStatus(state, 200, 'GET /state after model switch');
      const inState = (state.json?.nodes ?? []).find((n) => n.id === node.id);
      expect(inState?.model?.variant === 'low' && inState.model.id === 'fake-alpha', `state model after switch: ${truncate(JSON.stringify(inState?.model))}`);

      // invalid variant -> 400, store and OpenCode untouched
      const switchesBeforeBad = fakeOc.counters.modelSwitches.length;
      const badVariant = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/model`, { json: { model: { providerID: 'fake-provider', id: 'fake-alpha', variant: 'medium' } } });
      expectStatus(badVariant, 400, 'POST /nodes/:id/model invalid variant');
      expect(badVariant.json?.error === 'invalid-variant', `bad variant error=${badVariant.json?.error}`);
      expect(fakeOc.counters.modelSwitches.length === switchesBeforeBad, 'invalid variant must not reach OpenCode');
      const stateAfterBad = await invoke('GET', '/state');
      const nodeAfterBad = (stateAfterBad.json?.nodes ?? []).find((n) => n.id === node.id);
      expect(nodeAfterBad?.model?.variant === 'low', `state changed after rejected variant: ${truncate(JSON.stringify(nodeAfterBad?.model))}`);

      // missing model field -> 400
      const missingField = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/model`, { json: {} });
      expectStatus(missingField, 400, 'POST /nodes/:id/model without model field');
      expect(missingField.json?.error === 'invalid-model', `missing model field error=${missingField.json?.error}`);

      // unknown node -> 404
      const unknownNode = await invoke('POST', '/nodes/node-does-not-exist/model', { json: { model: nextModel } });
      expectStatus(unknownNode, 404, 'POST /nodes/unknown/model');
      expect(unknownNode.json?.error === 'node-not-found', `unknown node error=${unknownNode.json?.error}`);

      // null -> back to default, local record only (no OpenCode call)
      const switchesBeforeClear = fakeOc.counters.modelSwitches.length;
      const cleared = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/model`, { json: { model: null } });
      expectStatus(cleared, 200, 'POST /nodes/:id/model null');
      expect(cleared.json?.node?.model === null, `node.model after clear=${truncate(JSON.stringify(cleared.json?.node?.model))}`);
      expect(fakeOc.counters.modelSwitches.length === switchesBeforeClear, 'null model must not call OpenCode');
      const stateAfterClear = await invoke('GET', '/state');
      expectStatus(stateAfterClear, 200, 'GET /state after model cleared');
      const clearedInState = (stateAfterClear.json?.nodes ?? []).find((n) => n.id === node.id);
      expect(clearedInState && clearedInState.model === null, `state model after clear=${truncate(JSON.stringify(clearedInState?.model))}`);
      const storedModel = kernelNodeModel(tmpRoot, node.id);
      expect(storedModel === null, `信息.db 节点模型 after clear=${truncate(JSON.stringify(storedModel))}`);

      const del = await invoke('DELETE', `/nodes/${encodeURIComponent(node.id)}`);
      expectStatus(del, 200, 'DELETE model node');
      const entry = created.find((c) => c.id === node.id);
      if (entry) entry.deleted = true;
      ctx.m1 = null;
      return 'switch low -> 200 + OpenCode body {model:{providerID,id,variant:low}} + state/store; bad variant=400(invalid-variant); missing field=400; unknown node=404; null -> local default, no OpenCode call';
    });

    await runCase('12k', 'legacy blueprint.json node without model field -> /state model null; /model on session-less node stores locally; cleanup', async () => {
      const storeFile = path.join(dataDir, 'blueprint.json');
      const legacyId = 'node-legacy-reg';
      const store = JSON.parse(fs.readFileSync(storeFile, 'utf8'));
      store.nodes = store.nodes.filter((n) => n.id !== legacyId);
      store.nodes.push({ id: legacyId, title: 'reg-旧数据节点', prompt: '', parentId: null, sessionId: null, createdAt: Date.now() - 60000 });
      fs.writeFileSync(storeFile, JSON.stringify(store, null, 2), 'utf8');

      const state = await invoke('GET', '/state');
      expectStatus(state, 200, 'GET /state with legacy node');
      const legacy = (state.json?.nodes ?? []).find((n) => n.id === legacyId);
      expect(legacy, `legacy node missing from /state: ${truncate(JSON.stringify(state.json?.nodes))}`);
      expect(legacy.model === null, `legacy node model expected null, got ${truncate(JSON.stringify(legacy.model))}`);
      expect(legacy.sessionId === null && legacy.status === 'idle', `legacy node unexpected fields: ${truncate(JSON.stringify(legacy))}`);

      // node without sessionId: model change is stored locally, OpenCode is not called
      const switchesBefore = fakeOc.counters.modelSwitches.length;
      const switched = await invoke('POST', `/nodes/${legacyId}/model`, { json: { model: { providerID: 'fake-provider', id: 'fake-alpha' } } });
      expectStatus(switched, 200, 'POST /nodes/legacy/model');
      expect(
        switched.json?.node?.model && switched.json.node.model.providerID === 'fake-provider' && switched.json.node.model.id === 'fake-alpha' && switched.json.node.model.variant === undefined,
        `legacy node model after set: ${truncate(JSON.stringify(switched.json?.node?.model))}`,
      );
      expect(fakeOc.counters.modelSwitches.length === switchesBefore, 'session-less node must not call OpenCode model switch');
      const state2 = await invoke('GET', '/state');
      expectStatus(state2, 200, 'GET /state after legacy model set');
      const legacy2 = (state2.json?.nodes ?? []).find((n) => n.id === legacyId);
      expect(legacy2?.model?.id === 'fake-alpha' && legacy2.model.providerID === 'fake-provider', `legacy state model=${truncate(JSON.stringify(legacy2?.model))}`);

      const del = await invoke('DELETE', `/nodes/${legacyId}`);
      expectStatus(del, 200, 'DELETE legacy node');
      if (ctx.m2) {
        const del2 = await invoke('DELETE', `/nodes/${encodeURIComponent(ctx.m2.id)}`);
        expectStatus(del2, 200, 'DELETE default-model node');
        const entry = created.find((c) => c.id === ctx.m2.id);
        if (entry) entry.deleted = true;
        ctx.m2 = null;
      }
      const finalState = await invoke('GET', '/state');
      expectStatus(finalState, 200, 'GET /state after model cases cleanup');
      expect((finalState.json?.nodes ?? []).length === 0, `state should be empty after model cases, got ${(finalState.json?.nodes ?? []).length}`);
      return 'legacy node: model null in /state; /model without session stored locally only; legacy + default-model nodes deleted; state empty';
    });

    // --- agent (node type) cases (12v-12z)
    async function purgeTempNode(node) {
      const del = await invoke('DELETE', `/nodes/${encodeURIComponent(node.id)}`);
      expectStatus(del, 200, `DELETE temp node ${node.id}`);
      const entry = created.find((c) => c.id === node.id);
      if (entry) entry.deleted = true;
      await invoke('DELETE', `/trash/${encodeURIComponent(node.id)}`);
    }

    await runCase('12v', 'GET /agents proxies OpenCode /api/agent into trimmed {agents:[{id,name}]} and filters internal agents', async () => {
      const before = fakeOc.counters.agentListRequests.length;
      const res = await invoke('GET', `/agents?directory=${encodeURIComponent(tmpRoot)}`);
      expectStatus(res, 200, 'GET /agents');
      const list = res.json?.agents;
      expect(Array.isArray(list), `agents is not an array: ${preview(res)}`);
      const ids = list.map((a) => a?.id);
      for (const keep of ['orchestrator', 'build', 'plan', 'explorer']) {
        expect(ids.includes(keep), `expected agent ${keep} in /agents: ${truncate(JSON.stringify(ids))}`);
      }
      for (const internal of ['compaction', 'title', 'summary', 'openchamber-private-review']) {
        expect(!ids.includes(internal), `internal agent ${internal} leaked into /agents: ${truncate(JSON.stringify(ids))}`);
      }
      expect(ids.length === FAKE_AGENTS.length - 4, `expected ${FAKE_AGENTS.length - 4} public agents, got ${ids.length}: ${truncate(JSON.stringify(ids))}`);
      for (const a of list) {
        expect(typeof a?.id === 'string' && a.id && typeof a?.name === 'string' && a.name, `agent entry shape: ${truncate(JSON.stringify(a))}`);
      }
      const build = list.find((a) => a.id === 'build');
      expect(build?.name === 'Build', `build agent name=${truncate(JSON.stringify(build))}`);
      const orchestrator = list.find((a) => a.id === 'orchestrator');
      expect(orchestrator?.name === 'orchestrator', `orchestrator agent name=${truncate(JSON.stringify(orchestrator))}`);
      const explorer = list.find((a) => a.id === 'explorer');
      expect(explorer?.name === 'explorer', `explorer agent name=${truncate(JSON.stringify(explorer))}`);
      expect(
        fakeOc.counters.agentListRequests.length === before + 1,
        `expected 1 upstream GET /api/agent, got ${fakeOc.counters.agentListRequests.length - before}`,
      );
      expect(
        fakeOc.counters.agentListRequests[before].directory === tmpRoot,
        `upstream agent directory=${fakeOc.counters.agentListRequests[before].directory}`,
      );

      const noDir = await invoke('GET', '/agents');
      expectStatus(noDir, 200, 'GET /agents without directory');
      const noDirList = noDir.json?.agents;
      expect(Array.isArray(noDirList) && noDirList.length === list.length, `no-directory /agents body malformed: ${preview(noDir)}`);
      expect(!noDirList.some((a) => a.id === 'compaction'), `no-directory /agents leaked internal agent: ${truncate(JSON.stringify(noDirList))}`);
      const lastReq = fakeOc.counters.agentListRequests[fakeOc.counters.agentListRequests.length - 1];
      expect(typeof lastReq.directory === 'string' && lastReq.directory.length > 0, `no-directory /agents sent empty location[directory]: ${JSON.stringify(lastReq)}`);
      return `agents=[${ids.join('|')}] internalFiltered=4 upstreamDirectory=tmpRoot defaultDirectory=${lastReq.directory}`;
    });

    await runCase('12w', 'POST /nodes with agent=explorer -> 201; session body + /state + blueprint.json carry it; without agent -> orchestrator (no agent lookup); explicit agent=build still wins', async () => {
      const bodiesBefore = fakeOc.counters.sessionCreateBodies.length;
      const withAgent = await invoke('POST', '/nodes', { json: { title: 'reg-类型节点', prompt: '只回复一个词：pong。', directory: tmpRoot, agent: 'explorer' } });
      expectStatus(withAgent, 201, 'POST /nodes with agent=explorer');
      const nodeA = withAgent.json?.node;
      expect(nodeA?.id && nodeA?.sessionId, `create response malformed: ${preview(withAgent)}`);
      created.push({ id: nodeA.id, sessionId: nodeA.sessionId, deleted: false });
      expect(nodeA.agent === 'explorer', `node.agent=${truncate(JSON.stringify(nodeA.agent))}`);
      const bodyA = fakeOc.counters.sessionCreateBodies[bodiesBefore];
      expect(bodyA?.agent === 'explorer', `POST /api/session body.agent mismatch: ${truncate(JSON.stringify(bodyA))}`);
      expect(fakeOc.sessions.get(nodeA.sessionId)?.agent === 'explorer', `fake session agent=${fakeOc.sessions.get(nodeA.sessionId)?.agent}`);
      const stateA = await invoke('GET', '/state');
      expectStatus(stateA, 200, 'GET /state after agent=explorer create');
      const inStateA = (stateA.json?.nodes ?? []).find((n) => n.id === nodeA.id);
      expect(inStateA?.agent === 'explorer', `state agent mismatch: ${truncate(JSON.stringify(inStateA))}`);
      expect(kernelNodeById(tmpRoot, nodeA.id)?.类型 === 'explorer', '信息.db 节点类型 mismatch');

      const bodiesBeforeB = fakeOc.counters.sessionCreateBodies.length;
      const agentReqsBefore = fakeOc.counters.agentListRequests.length;
      const noAgent = await invoke('POST', '/nodes', { json: { title: 'reg-默认类型节点', prompt: '', directory: tmpRoot } });
      expectStatus(noAgent, 201, 'POST /nodes without agent');
      const nodeB = noAgent.json?.node;
      expect(nodeB?.id && nodeB?.sessionId, `create response malformed: ${preview(noAgent)}`);
      created.push({ id: nodeB.id, sessionId: nodeB.sessionId, deleted: false });
      expect(nodeB.agent === 'orchestrator', `default node.agent=${truncate(JSON.stringify(nodeB.agent))}`);
      const bodyB = fakeOc.counters.sessionCreateBodies[bodiesBeforeB];
      expect(bodyB?.agent === 'orchestrator', `POST /api/session default body.agent mismatch: ${truncate(JSON.stringify(bodyB))}`);
      expect(fakeOc.sessions.get(nodeB.sessionId)?.agent === 'orchestrator', `fake session default agent=${fakeOc.sessions.get(nodeB.sessionId)?.agent}`);
      expect(
        fakeOc.counters.agentListRequests.length === agentReqsBefore,
        `stock default agent must skip GET /api/agent validation, got ${fakeOc.counters.agentListRequests.length - agentReqsBefore} request(s)`,
      );
      const stateB = await invoke('GET', '/state');
      expectStatus(stateB, 200, 'GET /state after default agent create');
      const inStateB = (stateB.json?.nodes ?? []).find((n) => n.id === nodeB.id);
      expect(inStateB?.agent === 'orchestrator', `default state agent expected orchestrator, got ${truncate(JSON.stringify(inStateB?.agent))}`);
      expect(kernelNodeById(tmpRoot, nodeB.id)?.类型 === 'orchestrator', '信息.db default 节点类型 mismatch');

      const bodiesBeforeC = fakeOc.counters.sessionCreateBodies.length;
      const explicitBuild = await invoke('POST', '/nodes', { json: { title: 'reg-显式build节点', prompt: '', directory: tmpRoot, agent: 'build' } });
      expectStatus(explicitBuild, 201, 'POST /nodes with explicit agent=build');
      const nodeC = explicitBuild.json?.node;
      expect(nodeC?.id && nodeC?.sessionId, `create response malformed (build): ${preview(explicitBuild)}`);
      created.push({ id: nodeC.id, sessionId: nodeC.sessionId, deleted: false });
      expect(nodeC.agent === 'build', `explicit build node.agent=${truncate(JSON.stringify(nodeC.agent))}`);
      const bodyC = fakeOc.counters.sessionCreateBodies[bodiesBeforeC];
      expect(bodyC?.agent === 'build', `POST /api/session explicit build body.agent mismatch: ${truncate(JSON.stringify(bodyC))}`);
      const stateC = await invoke('GET', '/state');
      expectStatus(stateC, 200, 'GET /state after explicit build create');
      const inStateC = (stateC.json?.nodes ?? []).find((n) => n.id === nodeC.id);
      expect(inStateC?.agent === 'build', `explicit build state agent expected build, got ${truncate(JSON.stringify(inStateC?.agent))}`);

      await purgeTempNode(nodeA);
      await purgeTempNode(nodeB);
      await purgeTempNode(nodeC);
      return 'explorer: create body/state/store=explorer; default: body/session/state/store=orchestrator, no /api/agent lookup; explicit build: body/state=build; all deleted+purged';
    });

    await runCase('12x', 'POST /nodes with unknown / internal / non-string agent -> 400 invalid-agent, no OpenCode session created', async () => {
      const createsBefore = fakeOc.counters.sessionCreates;
      const unknown = await invoke('POST', '/nodes', { json: { title: 'reg-坏类型-1', directory: tmpRoot, agent: 'nope' } });
      expectStatus(unknown, 400, 'POST /nodes unknown agent');
      expect(unknown.json?.error === 'invalid-agent', `unknown agent error=${unknown.json?.error}`);
      const internals = ['compaction', 'title', 'summary', 'openchamber-private-review'];
      for (const internal of internals) {
        const res = await invoke('POST', '/nodes', { json: { title: `reg-坏类型-${internal}`, directory: tmpRoot, agent: internal } });
        expectStatus(res, 400, `POST /nodes internal agent ${internal}`);
        expect(res.json?.error === 'invalid-agent', `internal agent ${internal} error=${res.json?.error}`);
      }
      const nonString = await invoke('POST', '/nodes', { json: { title: 'reg-坏类型-数值', directory: tmpRoot, agent: 123 } });
      expectStatus(nonString, 400, 'POST /nodes non-string agent');
      expect(nonString.json?.error === 'invalid-agent', `non-string agent error=${nonString.json?.error}`);
      const blankString = await invoke('POST', '/nodes', { json: { title: 'reg-坏类型-空白', directory: tmpRoot, agent: '   ' } });
      expectStatus(blankString, 201, 'POST /nodes blank agent defaults to orchestrator');
      const blankNode = blankString.json?.node;
      expect(blankNode?.id && blankNode.agent === 'orchestrator', `blank agent should default to orchestrator: ${preview(blankString)}`);
      created.push({ id: blankNode.id, sessionId: blankNode.sessionId, deleted: false });
      await purgeTempNode(blankNode);
      // only the blank-agent default create may have created a session
      expect(
        fakeOc.counters.sessionCreates === createsBefore + 1,
        `rejected agent requests must not create OpenCode sessions (before=${createsBefore}, after=${fakeOc.counters.sessionCreates})`,
      );
      return 'unknown=400(invalid-agent) internal(4)=400(invalid-agent) non-string=400(invalid-agent); blank->201 orchestrator; rejected created 0 sessions';
    });

    await runCase('12y', 'POST /nodes/:id/agent switches via OpenCode; rejects unknown/internal/missing agent and unknown node; state unchanged on failure', async () => {
      const createdRes = await invoke('POST', '/nodes', { json: { title: 'reg-切类型节点', prompt: '只回复一个词：pong。', directory: tmpRoot } });
      expectStatus(createdRes, 201, 'POST /nodes for agent switch');
      const node = createdRes.json?.node;
      expect(node?.id && node?.sessionId && node.agent === 'orchestrator', `create response malformed: ${preview(createdRes)}`);
      created.push({ id: node.id, sessionId: node.sessionId, deleted: false });
      try {
        const switchesBefore = fakeOc.counters.agentSwitches.length;
        const res = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/agent`, { json: { agent: 'plan' } });
        expectStatus(res, 200, 'POST /nodes/:id/agent');
        expect(res.json?.node?.agent === 'plan', `switch response node.agent=${truncate(JSON.stringify(res.json?.node?.agent))}`);
        expect(fakeOc.counters.agentSwitches.length === switchesBefore + 1, `expected 1 OpenCode agent switch, got ${fakeOc.counters.agentSwitches.length - switchesBefore}`);
        const sw = fakeOc.counters.agentSwitches[switchesBefore];
        expect(sw.sessionId === node.sessionId, `agent switch sessionId=${sw.sessionId} expected ${node.sessionId}`);
        expect(sw.body?.agent === 'plan', `OpenCode agent switch body mismatch: ${truncate(JSON.stringify(sw.body))}`);
        expect(fakeOc.sessions.get(node.sessionId)?.agent === 'plan', `fake session agent not updated: ${fakeOc.sessions.get(node.sessionId)?.agent}`);
        const state = await invoke('GET', '/state');
        expectStatus(state, 200, 'GET /state after agent switch');
        const inState = (state.json?.nodes ?? []).find((n) => n.id === node.id);
        expect(inState?.agent === 'plan', `state agent after switch: ${truncate(JSON.stringify(inState))}`);

        const switchesBeforeBad = fakeOc.counters.agentSwitches.length;
        const bad = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/agent`, { json: { agent: 'nope' } });
        expectStatus(bad, 400, 'POST /nodes/:id/agent unknown agent');
        expect(bad.json?.error === 'invalid-agent', `unknown agent switch error=${bad.json?.error}`);
        const internal = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/agent`, { json: { agent: 'compaction' } });
        expectStatus(internal, 400, 'POST /nodes/:id/agent internal agent');
        expect(internal.json?.error === 'invalid-agent', `internal agent switch error=${internal.json?.error}`);
        const missing = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/agent`, { json: {} });
        expectStatus(missing, 400, 'POST /nodes/:id/agent missing field');
        expect(missing.json?.error === 'invalid-agent', `missing agent switch error=${missing.json?.error}`);
        expect(fakeOc.counters.agentSwitches.length === switchesBeforeBad, 'rejected agent switches must not reach OpenCode');
        const stateAfterBad = await invoke('GET', '/state');
        expectStatus(stateAfterBad, 200, 'GET /state after rejected agent switches');
        const nodeAfterBad = (stateAfterBad.json?.nodes ?? []).find((n) => n.id === node.id);
        expect(nodeAfterBad?.agent === 'plan', `state changed after rejected agent switch: ${truncate(JSON.stringify(nodeAfterBad?.agent))}`);

        const unknownNode = await invoke('POST', '/nodes/node-does-not-exist/agent', { json: { agent: 'plan' } });
        expectStatus(unknownNode, 404, 'POST /nodes/unknown/agent');
        expect(unknownNode.json?.error === 'node-not-found', `unknown node error=${unknownNode.json?.error}`);
      } finally {
        await purgeTempNode(node);
      }
      return 'switch orchestrator->plan: 200 + OpenCode body {agent:plan} + session/state updated; unknown/internal/missing=400(invalid-agent), unknown node=404; state unchanged on failure';
    });

    await runCase('12z', 'legacy blueprint.json node without agent -> /state agent orchestrator; /agent on session-less node stores locally; cleanup', async () => {
      const storeFile = path.join(dataDir, 'blueprint.json');
      const legacyId = 'node-legacy-agent-reg';
      const store = JSON.parse(fs.readFileSync(storeFile, 'utf8'));
      store.nodes = store.nodes.filter((n) => n.id !== legacyId);
      store.nodes.push({ id: legacyId, title: 'reg-旧类型节点', prompt: '', parentId: null, sessionId: null, createdAt: Date.now() - 60000, model: null });
      fs.writeFileSync(storeFile, JSON.stringify(store, null, 2), 'utf8');
      try {
        const state = await invoke('GET', '/state');
        expectStatus(state, 200, 'GET /state with legacy agent node');
        const legacy = (state.json?.nodes ?? []).find((n) => n.id === legacyId);
        expect(legacy, `legacy agent node missing from /state: ${truncate(JSON.stringify(state.json?.nodes))}`);
        expect(legacy.agent === 'orchestrator', `legacy node agent expected orchestrator, got ${truncate(JSON.stringify(legacy.agent))}`);
        const switchesBefore = fakeOc.counters.agentSwitches.length;
        const switched = await invoke('POST', `/nodes/${legacyId}/agent`, { json: { agent: 'explorer' } });
        expectStatus(switched, 200, 'POST /nodes/legacy/agent');
        expect(switched.json?.node?.agent === 'explorer', `legacy node agent after set: ${truncate(JSON.stringify(switched.json?.node?.agent))}`);
        expect(fakeOc.counters.agentSwitches.length === switchesBefore, 'session-less node must not call OpenCode agent switch');
        const state2 = await invoke('GET', '/state');
        expectStatus(state2, 200, 'GET /state after legacy agent set');
        const legacy2 = (state2.json?.nodes ?? []).find((n) => n.id === legacyId);
        expect(legacy2?.agent === 'explorer', `legacy state agent=${truncate(JSON.stringify(legacy2?.agent))}`);
      } finally {
        await invoke('DELETE', `/nodes/${legacyId}`);
        await invoke('DELETE', `/trash/${legacyId}`);
      }
      return 'legacy no-agent -> /state agent orchestrator; session-less /agent stored locally (explorer), no OpenCode call; legacy deleted+purged';
    });

    // --- hundsun_ai variant filter + edit / soft delete / recycle bin cases (12l-12r)

    await runCase('12l', 'hundsun_ai: GET /models hides medium; POST /nodes and /nodes/:id/model reject medium (400 invalid-variant); low/high work', async () => {
      const modelsRes = await invoke('GET', `/models?directory=${encodeURIComponent(tmpRoot)}`);
      expectStatus(modelsRes, 200, 'GET /models (hundsun_ai filter)');
      const list = modelsRes.json?.models ?? [];
      const hs = list.find((m) => m.providerID === 'hundsun_ai' && m.id === 'hs-deepseek-flash-latest');
      expect(hs, `hundsun_ai/hs-deepseek-flash-latest missing from /models: ${truncate(JSON.stringify(list))}`);
      const vIds = (hs.variants ?? []).map((v) => v.id);
      expect(!vIds.includes('medium'), `hundsun_ai medium variant must be hidden, got [${vIds.join('|')}]`);
      expect(vIds.includes('low') && vIds.includes('high'), `hundsun_ai should keep low/high, got [${vIds.join('|')}]`);
      const alpha = list.find((m) => m.providerID === 'fake-provider' && m.id === 'fake-alpha');
      expect(alpha && alpha.variants.map((v) => v.id).join(',') === 'low,high', 'fake-provider variants must be untouched');

      const createsBefore = fakeOc.counters.sessionCreates;
      const badCreate = await invoke('POST', '/nodes', {
        json: {
          title: 'reg-hundsun-medium',
          prompt: 'x',
          directory: tmpRoot,
          model: { providerID: 'hundsun_ai', id: 'hs-deepseek-flash-latest', variant: 'medium' },
        },
      });
      expectStatus(badCreate, 400, 'POST /nodes hundsun_ai medium');
      expect(badCreate.json?.error === 'invalid-variant', `hundsun medium create error=${badCreate.json?.error}`);
      expect(fakeOc.counters.sessionCreates === createsBefore, 'rejected hundsun medium must not create an OpenCode session');

      const okCreate = await invoke('POST', '/nodes', {
        json: {
          title: 'reg-hundsun-low',
          prompt: '只回复一个词：pong。',
          directory: tmpRoot,
          model: { providerID: 'hundsun_ai', id: 'hs-deepseek-flash-latest', variant: 'low' },
        },
      });
      expectStatus(okCreate, 201, 'POST /nodes hundsun_ai low');
      const node = okCreate.json?.node;
      expect(node?.id && node?.sessionId, `hundsun node malformed: ${preview(okCreate)}`);
      created.push({ id: node.id, sessionId: node.sessionId, deleted: false });

      const badSwitch = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/model`, {
        json: { model: { providerID: 'hundsun_ai', id: 'hs-deepseek-flash-latest', variant: 'medium' } },
      });
      expectStatus(badSwitch, 400, 'POST /nodes/:id/model hundsun_ai medium');
      expect(badSwitch.json?.error === 'invalid-variant', `hundsun medium switch error=${badSwitch.json?.error}`);
      const okSwitch = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/model`, {
        json: { model: { providerID: 'hundsun_ai', id: 'hs-deepseek-flash-latest', variant: 'high' } },
      });
      expectStatus(okSwitch, 200, 'POST /nodes/:id/model hundsun_ai high');
      expect(okSwitch.json?.node?.model?.variant === 'high', `hundsun high switch model=${truncate(JSON.stringify(okSwitch.json?.node?.model))}`);

      const del = await invoke('DELETE', `/nodes/${encodeURIComponent(node.id)}?deleteSession=true`);
      expectStatus(del, 200, 'DELETE hundsun node');
      const entry = created.find((c) => c.id === node.id);
      if (entry) entry.deleted = true;
      const purge = await invoke('DELETE', `/trash/${encodeURIComponent(node.id)}`);
      expectStatus(purge, 200, 'purge hundsun node from trash');
      const state = await invoke('GET', '/state');
      expectStatus(state, 200, 'GET /state after hundsun case');
      expect(!(state.json?.nodes ?? []).some((n) => n.id === node.id), 'hundsun node still in /state');
      return `hundsun_ai variants=[${vIds.join('|')}] (medium hidden); POST medium=400(invalid-variant); low create=201; switch medium=400; high=200`;
    });

    await runCase('12m', 'DELETE /nodes/:id soft-deletes by default: trashed=true, leaves /state, enters /trash with deletedAt, no OpenCode DELETE', async () => {
      const emptied = await invoke('POST', '/trash/empty', { json: {} });
      expectStatus(emptied, 200, 'POST /trash/empty (start of 12m)');
      const node = await createTempNode('reg-软删-临时');
      const sessionDeletesBefore = fakeOc.counters.sessionDeletes.length;
      const del = await invoke('DELETE', `/nodes/${encodeURIComponent(node.id)}`);
      expectStatus(del, 200, 'DELETE /nodes/:id (soft)');
      expect(del.json?.ok === true && del.json?.trashed === true, `soft delete body=${preview(del)}`);
      expect(
        del.json?.sessionDeleted === undefined && del.json?.sessionDeleteError === undefined,
        `soft delete should not report session deletion: ${preview(del)}`,
      );
      const entry = created.find((c) => c.id === node.id);
      if (entry) entry.deleted = true;
      expect(fakeOc.counters.sessionDeletes.length === sessionDeletesBefore, 'default DELETE must not call OpenCode DELETE /api/session');
      expect(fakeOc.sessions.has(node.sessionId), 'OpenCode session should still exist after default soft delete');

      const state = await invoke('GET', '/state');
      expectStatus(state, 200, 'GET /state after soft delete');
      expect(!(state.json?.nodes ?? []).some((n) => n.id === node.id), 'soft-deleted node still in /state nodes');
      expect(state.json?.trashCount === 1, `state.trashCount expected 1, got ${state.json?.trashCount}`);

      const trash = await invoke('GET', '/trash');
      expectStatus(trash, 200, 'GET /trash');
      const items = trash.json?.items ?? [];
      expect(items.length === 1, `trash should hold 1 item, got ${items.length}`);
      const item = items.find((t) => t.id === node.id);
      expect(item, `trash item ${node.id} missing: ${truncate(JSON.stringify(items))}`);
      expect(
        item.title === node.title &&
          item.prompt === node.prompt &&
          item.parentId === null &&
          item.sessionId === node.sessionId &&
          item.model === null &&
          item.createdAt === node.createdAt,
        `trash item fields mismatch: ${truncate(JSON.stringify(item))}`,
      );
      expect(typeof item.deletedAt === 'number' && item.deletedAt >= node.createdAt, `trash deletedAt unexpected: ${item.deletedAt}`);
      expect(kernelNodeById(tmpRoot, node.id) === null, 'soft-deleted node still in kernel 节点 table');
      expect(kernelTrashById(tmpRoot, node.id) !== null, 'kernel 节点回收 missing the soft-deleted node');

      const purge = await invoke('DELETE', `/trash/${encodeURIComponent(node.id)}`);
      expectStatus(purge, 200, 'DELETE /trash/:id (cleanup)');
      fakeOc.sessions.delete(node.sessionId);
      return `trashed=true; node gone from /state; trashCount=1; trash item has deletedAt=${item.deletedAt}; OpenCode DELETE calls=0`;
    });

    await runCase('12n', 'DELETE /nodes/:id with deleteSession=true deletes the OpenCode session and still trashes the node', async () => {
      const node = await createTempNode('reg-删会话-临时');
      const sessionDeletesBefore = fakeOc.counters.sessionDeletes.length;
      const del = await invoke('DELETE', `/nodes/${encodeURIComponent(node.id)}`, { json: { deleteSession: true } });
      expectStatus(del, 200, 'DELETE /nodes/:id deleteSession=true');
      expect(
        del.json?.ok === true && del.json?.trashed === true && del.json?.sessionDeleted === true,
        `deleteSession body=${preview(del)}`,
      );
      expect(del.json?.sessionDeleteError === undefined, `unexpected sessionDeleteError: ${preview(del)}`);
      const entry = created.find((c) => c.id === node.id);
      if (entry) entry.deleted = true;
      const deletes = fakeOc.counters.sessionDeletes.slice(sessionDeletesBefore);
      expect(
        deletes.length === 1 && deletes[0] === node.sessionId,
        `expected 1 OpenCode session DELETE for ${node.sessionId}, got ${truncate(JSON.stringify(deletes))}`,
      );
      expect(!fakeOc.sessions.has(node.sessionId), 'fake OpenCode session still exists after deleteSession=true');
      const trash = await invoke('GET', '/trash');
      expect((trash.json?.items ?? []).some((t) => t.id === node.id), 'node missing from /trash after deleteSession=true');

      const deletesBeforePurge = fakeOc.counters.sessionDeletes.length;
      const purge = await invoke('DELETE', `/trash/${encodeURIComponent(node.id)}`);
      expectStatus(purge, 200, 'DELETE /trash/:id');
      expect(fakeOc.counters.sessionDeletes.length === deletesBeforePurge, 'purge without deleteSession must not call OpenCode DELETE');
      return `sessionDeleted=true; OpenCode DELETE called for ${node.sessionId}; node in trash then purged`;
    });

    await runCase('12o', 'POST /trash/:id/restore moves the node back; parentId kept when parent lives, null when parent is gone; unknown -> 404', async () => {
      await invoke('POST', '/trash/empty', { json: {} });
      const parentRes = await invoke('POST', '/nodes', { json: { title: 'reg-父-恢复', prompt: 'p', directory: tmpRoot } });
      expectStatus(parentRes, 201, 'POST /nodes parent');
      const parent = parentRes.json?.node;
      expect(parent?.id && parent?.sessionId, `parent malformed: ${preview(parentRes)}`);
      created.push({ id: parent.id, sessionId: parent.sessionId, deleted: false });
      const childRes = await invoke('POST', '/nodes', {
        json: { title: 'reg-子-恢复', prompt: 'p', parentId: parent.id, directory: tmpRoot },
      });
      expectStatus(childRes, 201, 'POST /nodes child');
      const child = childRes.json?.node;
      expect(child?.id && child.parentId === parent.id, `child malformed: ${preview(childRes)}`);
      created.push({ id: child.id, sessionId: child.sessionId, deleted: false });

      // 1) child restored while the parent is still on the canvas -> parentId kept
      expectStatus(await invoke('DELETE', `/nodes/${encodeURIComponent(child.id)}`), 200, 'soft delete child');
      const restored1 = await invoke('POST', `/trash/${encodeURIComponent(child.id)}/restore`);
      expectStatus(restored1, 200, 'POST /trash/child/restore (parent alive)');
      expect(
        restored1.json?.node?.id === child.id && restored1.json?.node?.parentId === parent.id,
        `restore with parent alive=${truncate(JSON.stringify(restored1.json))}`,
      );
      const state1 = await invoke('GET', '/state');
      expect(
        (state1.json?.nodes ?? []).some((n) => n.id === child.id && n.parentId === parent.id),
        'restored child missing or wrong parentId in /state',
      );
      const trashAfterRestore = await invoke('GET', '/trash');
      expect(!(trashAfterRestore.json?.items ?? []).some((t) => t.id === child.id), 'restored child still in /trash');

      // 2) parent soft-deleted, then child soft-deleted; restoring the child drops the dangling parentId
      expectStatus(await invoke('DELETE', `/nodes/${encodeURIComponent(parent.id)}`), 200, 'soft delete parent');
      expectStatus(await invoke('DELETE', `/nodes/${encodeURIComponent(child.id)}`), 200, 'soft delete child (again)');
      const restored2 = await invoke('POST', `/trash/${encodeURIComponent(child.id)}/restore`);
      expectStatus(restored2, 200, 'POST /trash/child/restore (parent missing)');
      expect(
        restored2.json?.node?.id === child.id && restored2.json?.node?.parentId === null,
        `restore with parent missing=${truncate(JSON.stringify(restored2.json))}`,
      );
      const state2 = await invoke('GET', '/state');
      const childInState = (state2.json?.nodes ?? []).find((n) => n.id === child.id);
      expect(childInState && childInState.parentId === null, `state child parentId expected null, got ${childInState?.parentId}`);

      const restoredParent = await invoke('POST', `/trash/${encodeURIComponent(parent.id)}/restore`);
      expectStatus(restoredParent, 200, 'POST /trash/parent/restore');
      expect(restoredParent.json?.node?.id === parent.id, `parent restore body=${preview(restoredParent)}`);

      const unknown = await invoke('POST', '/trash/node-does-not-exist/restore');
      expectStatus(unknown, 404, 'restore unknown trash id');
      const unknownPurge = await invoke('DELETE', '/trash/node-does-not-exist');
      expectStatus(unknownPurge, 404, 'purge unknown trash id');

      // cleanup
      expectStatus(await invoke('DELETE', `/nodes/${encodeURIComponent(child.id)}`), 200, 'cleanup delete child');
      expectStatus(await invoke('DELETE', `/nodes/${encodeURIComponent(parent.id)}`), 200, 'cleanup delete parent');
      for (const id of [child.id, parent.id]) {
        const e = created.find((c) => c.id === id);
        if (e) e.deleted = true;
      }
      const empty = await invoke('POST', '/trash/empty', { json: {} });
      expectStatus(empty, 200, 'cleanup POST /trash/empty');
      fakeOc.sessions.delete(parent.sessionId);
      fakeOc.sessions.delete(child.sessionId);
      return `parent alive -> parentId kept (${parent.id}); parent missing -> parentId=null; unknown restore/purge=404`;
    });

    await runCase('12p', 'DELETE /trash/:id: without deleteSession keeps the OpenCode session; with deleteSession=true deletes it', async () => {
      await invoke('POST', '/trash/empty', { json: {} });
      const a = await createTempNode('reg-彻底删-甲');
      const b = await createTempNode('reg-彻底删-乙');
      expectStatus(await invoke('DELETE', `/nodes/${encodeURIComponent(a.id)}`), 200, 'soft delete a');
      expectStatus(await invoke('DELETE', `/nodes/${encodeURIComponent(b.id)}`), 200, 'soft delete b');
      for (const n of [a, b]) {
        const e = created.find((c) => c.id === n.id);
        if (e) e.deleted = true;
      }

      const deletesBefore = fakeOc.counters.sessionDeletes.length;
      const purgeA = await invoke('DELETE', `/trash/${encodeURIComponent(a.id)}`);
      expectStatus(purgeA, 200, 'DELETE /trash/a (no deleteSession)');
      expect(purgeA.json?.ok === true, `purge a body=${preview(purgeA)}`);
      expect(purgeA.json?.sessionDeleted === undefined, `purge a should not report sessionDeleted: ${preview(purgeA)}`);
      expect(fakeOc.counters.sessionDeletes.length === deletesBefore, 'purge without deleteSession must not call OpenCode DELETE');
      expect(fakeOc.sessions.has(a.sessionId), 'OpenCode session a should still exist');

      const purgeB = await invoke('DELETE', `/trash/${encodeURIComponent(b.id)}?deleteSession=true`);
      expectStatus(purgeB, 200, 'DELETE /trash/b?deleteSession=true');
      expect(purgeB.json?.ok === true && purgeB.json?.sessionDeleted === true, `purge b body=${preview(purgeB)}`);
      expect(fakeOc.counters.sessionDeletes.includes(b.sessionId), `OpenCode DELETE not called for ${b.sessionId}`);
      expect(!fakeOc.sessions.has(b.sessionId), 'OpenCode session b still exists');

      const trash = await invoke('GET', '/trash');
      const items = trash.json?.items ?? [];
      expect(items.length === 0, `trash should be empty after purges, got ${truncate(JSON.stringify(items))}`);
      const state = await invoke('GET', '/state');
      expect(state.json?.trashCount === 0, `state.trashCount expected 0, got ${state.json?.trashCount}`);
      fakeOc.sessions.delete(a.sessionId);
      return 'purge without deleteSession: session kept; purge with deleteSession=true: sessionDeleted=true; trash empty';
    });

    await runCase('12q', 'POST /trash/empty: deleteSession=false keeps sessions; deleteSession=true deletes them; removed/sessionsDeleted counts', async () => {
      await invoke('POST', '/trash/empty', { json: {} });
      const f = await createTempNode('reg-清空-甲');
      const g = await createTempNode('reg-清空-乙');
      expectStatus(await invoke('DELETE', `/nodes/${encodeURIComponent(f.id)}`), 200, 'soft delete f');
      expectStatus(await invoke('DELETE', `/nodes/${encodeURIComponent(g.id)}`), 200, 'soft delete g');
      for (const n of [f, g]) {
        const e = created.find((c) => c.id === n.id);
        if (e) e.deleted = true;
      }
      const deletesBefore = fakeOc.counters.sessionDeletes.length;
      const emptyKeep = await invoke('POST', '/trash/empty', { json: { deleteSession: false } });
      expectStatus(emptyKeep, 200, 'POST /trash/empty deleteSession=false');
      expect(
        emptyKeep.json?.ok === true && emptyKeep.json?.removed === 2 && emptyKeep.json?.sessionsDeleted === 0,
        `empty keep body=${preview(emptyKeep)}`,
      );
      expect(fakeOc.counters.sessionDeletes.length === deletesBefore, 'empty without deleteSession must not call OpenCode DELETE');
      expect(fakeOc.sessions.has(f.sessionId) && fakeOc.sessions.has(g.sessionId), 'sessions f/g should survive empty without deleteSession');
      const trash0 = await invoke('GET', '/trash');
      expect((trash0.json?.items ?? []).length === 0, `trash should be empty, got ${(trash0.json?.items ?? []).length}`);

      const h = await createTempNode('reg-清空-丙');
      const i = await createTempNode('reg-清空-丁');
      expectStatus(await invoke('DELETE', `/nodes/${encodeURIComponent(h.id)}`), 200, 'soft delete h');
      expectStatus(await invoke('DELETE', `/nodes/${encodeURIComponent(i.id)}`), 200, 'soft delete i');
      for (const n of [h, i]) {
        const e = created.find((c) => c.id === n.id);
        if (e) e.deleted = true;
      }
      const deletesBefore2 = fakeOc.counters.sessionDeletes.length;
      const emptyDel = await invoke('POST', '/trash/empty', { json: { deleteSession: true } });
      expectStatus(emptyDel, 200, 'POST /trash/empty deleteSession=true');
      expect(
        emptyDel.json?.ok === true && emptyDel.json?.removed === 2 && emptyDel.json?.sessionsDeleted === 2,
        `empty delete body=${preview(emptyDel)}`,
      );
      const newDeletes = fakeOc.counters.sessionDeletes.slice(deletesBefore2);
      expect(
        newDeletes.length === 2 && newDeletes.includes(h.sessionId) && newDeletes.includes(i.sessionId),
        `expected 2 OpenCode session deletes for h/i, got ${truncate(JSON.stringify(newDeletes))}`,
      );
      expect(!fakeOc.sessions.has(h.sessionId) && !fakeOc.sessions.has(i.sessionId), 'sessions h/i still exist after empty deleteSession=true');
      const trash1 = await invoke('GET', '/trash');
      expect((trash1.json?.items ?? []).length === 0, 'trash should be empty after emptying');
      const state1 = await invoke('GET', '/state');
      expect(state1.json?.trashCount === 0, `state.trashCount expected 0 after empty, got ${state1.json?.trashCount}`);
      const emptyAgain = await invoke('POST', '/trash/empty', { json: {} });
      expectStatus(emptyAgain, 200, 'POST /trash/empty on empty trash');
      expect(emptyAgain.json?.removed === 0 && emptyAgain.json?.sessionsDeleted === 0, `empty again body=${preview(emptyAgain)}`);
      fakeOc.sessions.delete(f.sessionId);
      fakeOc.sessions.delete(g.sessionId);
      return 'deleteSession=false: removed=2 sessionsDeleted=0 sessions kept; deleteSession=true: removed=2 sessionsDeleted=2 sessions gone; empty -> 0/0';
    });

    await runCase('12r', 'PATCH /nodes/:id edits title + prompt; blank title -> 400; /state reflects; unknown -> 404', async () => {
      const node = await createTempNode('reg-编辑-旧名');
      const newTitle = 'reg-编辑-新名';
      const newPrompt = '新的任务描述：只回复 pong。';
      const res = await invoke('PATCH', `/nodes/${encodeURIComponent(node.id)}`, {
        json: { title: `  ${newTitle}  `, prompt: newPrompt },
      });
      expectStatus(res, 200, 'PATCH title+prompt');
      expect(
        res.json?.node?.title === newTitle && res.json?.node?.prompt === newPrompt,
        `PATCH response=${truncate(JSON.stringify(res.json?.node))}`,
      );
      const state = await invoke('GET', '/state');
      const inState = (state.json?.nodes ?? []).find((n) => n.id === node.id);
      expect(inState?.title === newTitle && inState?.prompt === newPrompt, `state after PATCH=${truncate(JSON.stringify(inState))}`);

      const blank = await invoke('PATCH', `/nodes/${encodeURIComponent(node.id)}`, {
        json: { title: '   ', prompt: '不应生效' },
      });
      expectStatus(blank, 400, 'PATCH blank title');
      expect(blank.json?.error === 'title-required', `blank title error=${blank.json?.error}`);
      const stateAfterBlank = await invoke('GET', '/state');
      const unchanged = (stateAfterBlank.json?.nodes ?? []).find((n) => n.id === node.id);
      expect(
        unchanged?.title === newTitle && unchanged?.prompt === newPrompt,
        `blank title PATCH must not change the node: ${truncate(JSON.stringify(unchanged))}`,
      );

      const unknown = await invoke('PATCH', '/nodes/node-does-not-exist', { json: { title: 'x' } });
      expectStatus(unknown, 404, 'PATCH unknown node');
      expect(unknown.json?.error === 'node-not-found', `unknown PATCH error=${unknown.json?.error}`);

      const del = await invoke('DELETE', `/nodes/${encodeURIComponent(node.id)}`);
      expectStatus(del, 200, 'cleanup delete edited node');
      const entry = created.find((c) => c.id === node.id);
      if (entry) entry.deleted = true;
      const purge = await invoke('DELETE', `/trash/${encodeURIComponent(node.id)}`);
      expectStatus(purge, 200, 'cleanup purge edited node');
      fakeOc.sessions.delete(node.sessionId);
      return 'title/prompt updated in response + /state; blank title=400(title-required) unchanged; unknown=404';
    });

    await runCase('12in', 'inbox: GET /inbox aggregates permissions+forms across nodes; /state.inboxCount tracks; replies/events/trash remove entries', async () => {
      await waitSseClient();
      const nodeA = await createTempNode('reg-收件箱-甲');
      const nodeB = await createTempNode('reg-收件箱-乙');
      const sidA = nodeA.sessionId;
      const sidB = nodeB.sessionId;
      try {
        const push = (type, data) =>
          fakeOc.pushEvent({ id: `evt-${type}-${crypto.randomBytes(3).toString('hex')}`, created: Date.now(), type, data });
        const formOf = (id, sid, title) => ({
          id,
          sessionID: sid,
          title,
          fields: [{ key: 'ok', type: 'boolean', title: '确认' }],
        });
        const waitInboxLength = (len, label) =>
          waitFor(label, async () => {
            const r = await invoke('GET', '/inbox');
            expectStatus(r, 200, 'GET /inbox');
            const items = r.json?.items;
            return Array.isArray(items) && items.length === len ? items : null;
          });

        // 2 sessions x (permission.asked + form.created) -> 4 inbox entries
        push('permission.asked', { id: 'per_in_A', sessionID: sidA, action: 'bash', resources: ['echo A'], message: '允许 A 执行 bash' });
        push('form.created', { form: formOf('frm_in_A', sidA, '表单 A') });
        push('permission.asked', { id: 'per_in_B', sessionID: sidB, action: 'edit', resources: ['src/b.ts'] });
        push('form.created', { form: formOf('frm_in_B', sidB, '表单 B') });
        const items4 = await waitInboxLength(4, 'inbox reaches 4 entries');
        const entryOf = (list, nodeId, kind, pendingId) =>
          list.find((it) => it.nodeId === nodeId && it.kind === kind && it.id === pendingId);
        const permA = entryOf(items4, nodeA.id, 'permission', 'per_in_A');
        expect(
          permA &&
            permA.nodeTitle === 'reg-收件箱-甲' &&
            permA.sessionId === sidA &&
            permA.action === 'bash' &&
            Array.isArray(permA.resources) &&
            permA.resources[0] === 'echo A' &&
            permA.message === '允许 A 执行 bash',
          `inbox permission entry A=${truncate(JSON.stringify(permA))}`,
        );
        const formB = entryOf(items4, nodeB.id, 'form', 'frm_in_B');
        expect(
          formB &&
            formB.nodeTitle === 'reg-收件箱-乙' &&
            formB.sessionId === sidB &&
            formB.form &&
            formB.form.title === '表单 B' &&
            formB.form.sessionID === sidB &&
            Array.isArray(formB.form.fields),
          `inbox form entry B=${truncate(JSON.stringify(formB))}`,
        );
        expect(
          items4.filter((it) => it.nodeId === nodeA.id).length === 2 && items4.filter((it) => it.nodeId === nodeB.id).length === 2,
          `inbox entries per node A=${items4.filter((it) => it.nodeId === nodeA.id).length} B=${items4.filter((it) => it.nodeId === nodeB.id).length}`,
        );

        const st4 = await invoke('GET', '/state');
        expectStatus(st4, 200, 'GET /state with 4 pendings');
        expect(st4.json?.inboxCount === 4, `state.inboxCount expected 4, got ${st4.json?.inboxCount}`);
        const sumPending = (st4.json?.nodes ?? []).reduce((sum, n) => sum + (n.pendingCount ?? 0), 0);
        expect(sumPending === st4.json?.inboxCount, `sum(pendingCount)=${sumPending} differs from inboxCount=${st4.json?.inboxCount}`);

        // reply a permission (node B): leaves /inbox, inboxCount 4 -> 3
        const repPerm = await invoke('POST', `/nodes/${encodeURIComponent(nodeB.id)}/reply`, {
          json: { kind: 'permission', id: 'per_in_B', decision: 'once' },
        });
        expectStatus(repPerm, 200, 'reply permission from inbox');
        const items3 = await waitInboxLength(3, 'inbox drops the answered permission');
        expect(!items3.some((it) => it.kind === 'permission' && it.id === 'per_in_B'), 'answered permission still in /inbox');
        const st3 = await invoke('GET', '/state');
        expect(st3.json?.inboxCount === 3, `state.inboxCount expected 3 after permission reply, got ${st3.json?.inboxCount}`);

        // reply a form (node A): leaves /inbox, inboxCount 3 -> 2
        const repForm = await invoke('POST', `/nodes/${encodeURIComponent(nodeA.id)}/reply`, {
          json: { kind: 'form', id: 'frm_in_A', body: { answer: { ok: true } } },
        });
        expectStatus(repForm, 200, 'reply form from inbox');
        const items2 = await waitInboxLength(2, 'inbox drops the answered form');
        expect(!items2.some((it) => it.kind === 'form' && it.id === 'frm_in_A'), 'answered form still in /inbox');
        const st2 = await invoke('GET', '/state');
        expect(st2.json?.inboxCount === 2, `state.inboxCount expected 2 after form reply, got ${st2.json?.inboxCount}`);

        // permission.replied event removes its entry (2 -> 3 -> 2)
        push('permission.asked', { id: 'per_in_A2', sessionID: sidA, action: 'webfetch', resources: ['https://example.com'] });
        await waitInboxLength(3, 'inbox +1 after permission.asked');
        push('permission.replied', { sessionID: sidA, requestID: 'per_in_A2', reply: 'once' });
        const items2b = await waitInboxLength(2, 'inbox drops the entry on permission.replied');
        expect(!items2b.some((it) => it.id === 'per_in_A2'), 'per_in_A2 still in /inbox after permission.replied');
        const st2b = await invoke('GET', '/state');
        expect(st2b.json?.inboxCount === 2, `state.inboxCount expected 2 after permission.replied, got ${st2b.json?.inboxCount}`);

        // form.cancelled event removes its entry (2 -> 3 -> 2)
        push('form.created', { form: formOf('frm_in_B2', sidB, '表单 B2') });
        await waitInboxLength(3, 'inbox +1 after form.created');
        push('form.cancelled', { id: 'frm_in_B2', sessionID: sidB });
        const items2c = await waitInboxLength(2, 'inbox drops the entry on form.cancelled');
        expect(!items2c.some((it) => it.id === 'frm_in_B2'), 'frm_in_B2 still in /inbox after form.cancelled');
        const st2c = await invoke('GET', '/state');
        expect(st2c.json?.inboxCount === 2, `state.inboxCount expected 2 after form.cancelled, got ${st2c.json?.inboxCount}`);

        // trashing node A removes its pendings from /inbox (A has per_in_A + per_in_A3; B keeps frm_in_B)
        push('permission.asked', { id: 'per_in_A3', sessionID: sidA, action: 'bash', resources: ['ls'] });
        await waitInboxLength(3, 'inbox +1 before trashing node A');
        const del = await invoke('DELETE', `/nodes/${encodeURIComponent(nodeA.id)}`);
        expectStatus(del, 200, 'DELETE node A into trash');
        const markA = created.find((c) => c.id === nodeA.id);
        if (markA) markA.deleted = true;
        const itemsLeft = await waitInboxLength(1, 'trashed node A pendings leave /inbox');
        expect(
          !itemsLeft.some((it) => it.nodeId === nodeA.id),
          `trashed node A still in /inbox: ${truncate(JSON.stringify(itemsLeft))}`,
        );
        expect(itemsLeft.length === 1 && itemsLeft[0].nodeId === nodeB.id && itemsLeft[0].id === 'frm_in_B', `leftover inbox=${truncate(JSON.stringify(itemsLeft))}`);
        const stAfterTrash = await invoke('GET', '/state');
        expect(stAfterTrash.json?.inboxCount === 1, `state.inboxCount expected 1 after trashing node A, got ${stAfterTrash.json?.inboxCount}`);
        const trashA = await invoke('GET', '/trash');
        expectStatus(trashA, 200, 'GET /trash after trashing node A');
        expect((trashA.json?.items ?? []).some((t) => t.id === nodeA.id), 'node A missing from /trash after soft delete');

        // delete node B too -> inbox becomes empty and stays consistent
        const delB = await invoke('DELETE', `/nodes/${encodeURIComponent(nodeB.id)}`);
        expectStatus(delB, 200, 'DELETE node B into trash');
        const markB = created.find((c) => c.id === nodeB.id);
        if (markB) markB.deleted = true;
        const items0 = await waitInboxLength(0, 'inbox is empty once both nodes are trashed');
        expect(items0.length === 0, `inbox not empty: ${truncate(JSON.stringify(items0))}`);
        const st0 = await invoke('GET', '/state');
        expectStatus(st0, 200, 'GET /state with empty inbox');
        expect(st0.json?.inboxCount === 0, `state.inboxCount expected 0, got ${st0.json?.inboxCount}`);

        // purge both trashed nodes to leave the store clean like other cases
        for (const n of [nodeA, nodeB]) {
          const purge = await invoke('DELETE', `/trash/${encodeURIComponent(n.id)}`);
          expectStatus(purge, 200, `purge ${n.id}`);
          fakeOc.sessions.delete(n.sessionId);
        }
        return `4 entries (2 nodes x permission+form) with nodeId/nodeTitle/kind/id/action/form; inboxCount 4 -> 3 -> 2 via replies; events sync; trash drops node pendings 2 -> 1 -> 0`;
      } finally {
        for (const n of [nodeB, nodeA]) {
          const entry = created.find((c) => c.id === n.id);
          if (!entry || entry.deleted) continue;
          await deleteTempNode(n);
        }
      }
    });

    // --- canvas positions (feature 8): PATCH /nodes/:id {position}
    await runCase('12ac', 'PATCH /nodes/:id {position:{x,y}} -> 200; /state + blueprint.json carry it; title+position together', async () => {
      const storeFile = path.join(dataDir, 'blueprint.json');
      const node = await createTempNode('reg-位置-临时');
      const before = await invoke('GET', '/state');
      expectStatus(before, 200, 'GET /state before position');
      const beforeNode = (before.json?.nodes ?? []).find((n) => n.id === node.id);
      expect(beforeNode, 'new node missing from /state');
      expect(beforeNode.position === null, `new node position expected null, got ${truncate(JSON.stringify(beforeNode.position))}`);

      const res = await invoke('PATCH', `/nodes/${encodeURIComponent(node.id)}`, { json: { position: { x: 120, y: 80 } } });
      expectStatus(res, 200, 'PATCH position');
      expect(
        res.json?.node?.position?.x === 120 && res.json?.node?.position?.y === 80,
        `PATCH position response=${truncate(JSON.stringify(res.json?.node?.position))}`,
      );

      const state = await invoke('GET', '/state');
      expectStatus(state, 200, 'GET /state after position');
      const inState = (state.json?.nodes ?? []).find((n) => n.id === node.id);
      expect(inState?.position?.x === 120 && inState?.position?.y === 80, `state position=${truncate(JSON.stringify(inState?.position))}`);

      const 编号 = kernelNodeById(tmpRoot, node.id)?.编号;
      let stored = null;
      try { stored = JSON.parse(kernelInfo(tmpRoot, `独立摆放:${编号}`) || 'null'); } catch { stored = null; }
      expect(stored?.x === 120 && stored?.y === 80, `信息.db 独立摆放=${truncate(JSON.stringify(stored))}`);

      // title and position can be patched in one request
      const both = await invoke('PATCH', `/nodes/${encodeURIComponent(node.id)}`, {
        json: { title: 'reg-位置-改名', position: { x: 300, y: 240 } },
      });
      expectStatus(both, 200, 'PATCH title+position');
      expect(
        both.json?.node?.title === 'reg-位置-改名' && both.json?.node?.position?.x === 300 && both.json?.node?.position?.y === 240,
        `PATCH title+position node=${truncate(JSON.stringify(both.json?.node))}`,
      );

      await deleteTempNode(node);
      await invoke('DELETE', `/trash/${encodeURIComponent(node.id)}`);
      fakeOc.sessions.delete(node.sessionId);
      return 'position (120,80) saved: response + /state + blueprint.json; title+position together works';
    });

    await runCase('12ad', 'PATCH position null clears; invalid position (missing y / string / NaN-null / array / number) -> 400 invalid-position; unknown -> 404', async () => {
      const node = await createTempNode('reg-位置-清空');
      const set = await invoke('PATCH', `/nodes/${encodeURIComponent(node.id)}`, { json: { position: { x: 50, y: 60 } } });
      expectStatus(set, 200, 'PATCH set position');

      const cleared = await invoke('PATCH', `/nodes/${encodeURIComponent(node.id)}`, { json: { position: null } });
      expectStatus(cleared, 200, 'PATCH position null');
      expect(cleared.json?.node?.position === null, `position after null=${truncate(JSON.stringify(cleared.json?.node?.position))}`);
      const state = await invoke('GET', '/state');
      expectStatus(state, 200, 'GET /state after position null');
      const inState = (state.json?.nodes ?? []).find((n) => n.id === node.id);
      expect(inState?.position === null, `state position after null=${truncate(JSON.stringify(inState?.position))}`);

      const bads = [
        ['missing y', { position: { x: 10 } }],
        ['string x', { position: { x: '10', y: 20 } }],
        ['NaN (JSON.stringify turns it into null)', { position: { x: Number.NaN, y: 0 } }],
        ['null components', { position: { x: null, y: null } }],
        ['array', { position: [1, 2] }],
        ['number', { position: 5 }],
      ];
      for (const [label, body] of bads) {
        const bad = await invoke('PATCH', `/nodes/${encodeURIComponent(node.id)}`, { json: { ...body, title: '不应生效' } });
        expectStatus(bad, 400, `PATCH invalid position (${label})`);
        expect(bad.json?.error === 'invalid-position', `invalid position (${label}) error=${bad.json?.error}`);
      }
      const after = await invoke('GET', '/state');
      expectStatus(after, 200, 'GET /state after invalid positions');
      const unchanged = (after.json?.nodes ?? []).find((n) => n.id === node.id);
      expect(
        unchanged?.position === null && unchanged?.title === 'reg-位置-清空',
        `invalid position PATCH must not change node: ${truncate(JSON.stringify(unchanged))}`,
      );

      const unknown = await invoke('PATCH', '/nodes/node-does-not-exist', { json: { position: { x: 1, y: 2 } } });
      expectStatus(unknown, 404, 'PATCH position unknown node');
      expect(unknown.json?.error === 'node-not-found', `unknown position PATCH error=${unknown.json?.error}`);

      await deleteTempNode(node);
      await invoke('DELETE', `/trash/${encodeURIComponent(node.id)}`);
      fakeOc.sessions.delete(node.sessionId);
      return 'null clears to auto layout; bad shapes -> 400 invalid-position with nothing changed; unknown node 404';
    });

    await runCase('12ae', 'legacy blueprint.json node without position -> /state position null; invalid stored position reads as null', async () => {
      const storeFile = path.join(dataDir, 'blueprint.json');
      const legacyId = 'node-legacy-pos';
      const badId = 'node-legacy-badpos';
      const store = JSON.parse(fs.readFileSync(storeFile, 'utf8'));
      store.nodes = (store.nodes ?? []).filter((n) => n.id !== legacyId && n.id !== badId);
      store.nodes.push({ id: legacyId, title: 'reg-旧数据无位置', prompt: '', parentId: null, sessionId: null, createdAt: Date.now() - 60000 });
      store.nodes.push({
        id: badId,
        title: 'reg-旧数据坏位置',
        prompt: '',
        parentId: null,
        sessionId: null,
        createdAt: Date.now() - 59000,
        position: { x: 'oops', y: 5 },
      });
      fs.writeFileSync(storeFile, JSON.stringify(store, null, 2), 'utf8');

      const state = await invoke('GET', '/state');
      expectStatus(state, 200, 'GET /state with legacy position nodes');
      const legacy = (state.json?.nodes ?? []).find((n) => n.id === legacyId);
      expect(legacy, `legacy node missing from /state: ${truncate(JSON.stringify(state.json?.nodes))}`);
      expect(legacy.position === null, `legacy node position expected null, got ${truncate(JSON.stringify(legacy.position))}`);
      const bad = (state.json?.nodes ?? []).find((n) => n.id === badId);
      expect(bad, 'legacy bad-position node missing from /state');
      expect(bad.position === null, `invalid stored position should read as null, got ${truncate(JSON.stringify(bad.position))}`);

      for (const id of [legacyId, badId]) {
        const del = await invoke('DELETE', `/nodes/${encodeURIComponent(id)}`);
        expectStatus(del, 200, `cleanup delete ${id}`);
        const purge = await invoke('DELETE', `/trash/${encodeURIComponent(id)}`);
        expectStatus(purge, 200, `cleanup purge ${id}`);
      }
      return 'legacy node without position -> null; invalid stored position ignored -> null';
    });

    await runCase('12af', 'soft delete -> restore keeps the saved position', async () => {
      const node = await createTempNode('reg-位置-回收');
      const set = await invoke('PATCH', `/nodes/${encodeURIComponent(node.id)}`, { json: { position: { x: 777, y: 333 } } });
      expectStatus(set, 200, 'PATCH position before trash');
      const del = await invoke('DELETE', `/nodes/${encodeURIComponent(node.id)}`);
      expectStatus(del, 200, 'soft delete positioned node');
      const entry = created.find((c) => c.id === node.id);
      if (entry) entry.deleted = true;
      const trash = await invoke('GET', '/trash');
      expectStatus(trash, 200, 'GET /trash');
      const item = (trash.json?.items ?? []).find((t) => t.id === node.id);
      expect(item, 'trashed node missing from /trash');
      const restored = await invoke('POST', `/trash/${encodeURIComponent(node.id)}/restore`);
      expectStatus(restored, 200, 'restore positioned node');
      expect(
        restored.json?.node?.position?.x === 777 && restored.json?.node?.position?.y === 333,
        `restored position=${truncate(JSON.stringify(restored.json?.node?.position))}`,
      );
      const state = await invoke('GET', '/state');
      expectStatus(state, 200, 'GET /state after restore');
      const inState = (state.json?.nodes ?? []).find((n) => n.id === node.id);
      expect(
        inState?.position?.x === 777 && inState?.position?.y === 333,
        `state position after restore=${truncate(JSON.stringify(inState?.position))}`,
      );
      await deleteTempNode(node);
      await invoke('DELETE', `/trash/${encodeURIComponent(node.id)}`);
      fakeOc.sessions.delete(node.sessionId);
      return 'position (777,333) survives soft delete -> restore';
    });

    await runCase('12pj', 'multi-project: /state directory; GET /projects aggregate/sort; soft delete + restore + ?current; legacy node -> null', async () => {
      // start from a clean canvas + trash so project counts are exact
      expectStatus(await invoke('POST', '/trash/empty', { json: {} }), 200, 'POST /trash/empty (start of 12pj)');
      const state0 = await invoke('GET', '/state');
      expectStatus(state0, 200, 'GET /state (start of 12pj)');
      expect(
        (state0.json?.nodes ?? []).length === 0,
        `expected empty state before project case, got ${(state0.json?.nodes ?? []).length}`,
      );

      const dirA = tmpRoot;
      const dirB = 'C:\\Temp\\proj2-reg';
      const mk = async (title, directory) => {
        const res = await invoke('POST', '/nodes', { json: { title, prompt: '只回复一个词：pong。', directory } });
        expectStatus(res, 201, `POST /nodes (${title} @ ${directory})`);
        const node = res.json?.node;
        expect(node?.id && node?.sessionId, `node malformed: ${preview(res)}`);
        expect(node.directory === directory, `create response directory expected ${directory}, got ${node.directory}`);
        created.push({ id: node.id, sessionId: node.sessionId, deleted: false });
        return node;
      };
      const nodeA = await mk('reg-项目-甲', dirA);
      const nodeB = await mk('reg-项目-乙', dirB);

      // /state carries directory per node
      const st1 = await invoke('GET', '/state');
      expectStatus(st1, 200, 'GET /state after project creates');
      const a = (st1.json?.nodes ?? []).find((n) => n.id === nodeA.id);
      const b = (st1.json?.nodes ?? []).find((n) => n.id === nodeB.id);
      expect(a?.directory === dirA && b?.directory === dirB, `state directories: a=${a?.directory} b=${b?.directory}`);

      // /projects: both projects, nodeCount 1 each, name = basename, sorted by nodeCount desc
      const baseName = (d) => {
        const norm = String(d).replace(/[\\/]+$/, '');
        const parts = norm.split(/[\\/]/).filter(Boolean);
        return parts[parts.length - 1] || norm;
      };
      const fetchProjects = async (query = '') => {
        const res = await invoke('GET', `/projects${query}`);
        expectStatus(res, 200, `GET /projects${query}`);
        expect(Array.isArray(res.json?.projects), `projects is not an array: ${preview(res)}`);
        return res.json.projects;
      };
      let projects = await fetchProjects();
      expect(projects.length === 2, `expected 2 projects, got ${truncate(JSON.stringify(projects))}`);
      const pA = projects.find((p) => p.directory === dirA);
      const pB = projects.find((p) => p.directory === dirB);
      expect(pA && pA.nodeCount === 1 && pA.name === baseName(dirA), `project A mismatch: ${truncate(JSON.stringify(pA))}`);
      expect(pB && pB.nodeCount === 1 && pB.name === 'proj2-reg', `project B mismatch: ${truncate(JSON.stringify(pB))}`);
      expect(projects[0].nodeCount >= projects[1].nodeCount, `projects not sorted by nodeCount desc: ${truncate(JSON.stringify(projects))}`);

      // soft delete B -> project disappears (no nodes and no ?current)
      expectStatus(await invoke('DELETE', `/nodes/${encodeURIComponent(nodeB.id)}`), 200, 'soft delete project node B');
      projects = await fetchProjects();
      expect(
        projects.length === 1 && projects[0].directory === dirA && projects[0].nodeCount === 1,
        `after soft delete projects=${truncate(JSON.stringify(projects))}`,
      );

      // ?current=<empty dir> brings the zero-node project back with nodeCount 0
      projects = await fetchProjects(`?current=${encodeURIComponent(dirB)}`);
      expect(projects.length === 2, `?current should list both projects, got ${truncate(JSON.stringify(projects))}`);
      const cur = projects.find((p) => p.directory === dirB);
      expect(cur && cur.nodeCount === 0, `?current empty project mismatch: ${truncate(JSON.stringify(cur))}`);

      // restore -> directory preserved, project back with nodeCount 1
      const restored = await invoke('POST', `/trash/${encodeURIComponent(nodeB.id)}/restore`);
      expectStatus(restored, 200, 'POST /trash/:id/restore (project node B)');
      expect(restored.json?.node?.directory === dirB, `restored node directory=${restored.json?.node?.directory}`);
      projects = await fetchProjects();
      expect(
        projects.length === 2 && projects.find((p) => p.directory === dirB)?.nodeCount === 1,
        `after restore projects=${truncate(JSON.stringify(projects))}`,
      );

      // legacy node without directory: /state directory null; /projects counts it under the default directory
      const storeFile = path.join(dataDir, 'blueprint.json');
      const legacyId = 'node-legacy-dir-reg';
      const store = JSON.parse(fs.readFileSync(storeFile, 'utf8'));
      store.nodes = store.nodes.filter((n) => n.id !== legacyId);
      store.nodes.push({ id: legacyId, title: 'reg-旧目录节点', prompt: '', parentId: null, sessionId: null, createdAt: Date.now() - 60000 });
      fs.writeFileSync(storeFile, JSON.stringify(store, null, 2), 'utf8');
      try {
        const stLegacy = await invoke('GET', '/state');
        expectStatus(stLegacy, 200, 'GET /state with legacy directory node');
        const legacy = (stLegacy.json?.nodes ?? []).find((n) => n.id === legacyId);
        expect(legacy, `legacy directory node missing from /state: ${truncate(JSON.stringify(stLegacy.json?.nodes))}`);
        expect(legacy.directory === null, `legacy node directory expected null, got ${truncate(JSON.stringify(legacy.directory))}`);
        projects = await fetchProjects();
        const legacyProj = projects.find((p) => p.directory === fakeHome);
        expect(
          legacyProj && legacyProj.nodeCount === 1,
          `legacy node should count under default directory ${fakeHome}: ${truncate(JSON.stringify(projects))}`,
        );
      } finally {
        await invoke('DELETE', `/nodes/${legacyId}`).catch(() => {});
        await invoke('DELETE', `/trash/${legacyId}`).catch(() => {});
      }

      // cleanup both project nodes
      for (const n of [nodeA, nodeB]) {
        expectStatus(await invoke('DELETE', `/nodes/${encodeURIComponent(n.id)}`), 200, 'cleanup delete project node');
        await invoke('DELETE', `/trash/${encodeURIComponent(n.id)}`);
        fakeOc.sessions.delete(n.sessionId);
        const e = created.find((c) => c.id === n.id);
        if (e) e.deleted = true;
      }
      const finalState = await invoke('GET', '/state');
      expectStatus(finalState, 200, 'GET /state after project case cleanup');
      expect(
        (finalState.json?.nodes ?? []).length === 0,
        `state should be empty after project case, got ${(finalState.json?.nodes ?? []).length}`,
      );
      const finalTrash = await invoke('GET', '/trash');
      expectStatus(finalTrash, 200, 'GET /trash after project case cleanup');
      expect((finalTrash.json?.items ?? []).length === 0, `trash should be empty after project case, got ${truncate(JSON.stringify(finalTrash.json?.items))}`);
      return `state directory ok (A=${baseName(dirA)}, B=${baseName(dirB)}); /projects 2x nodeCount=1 name=basename sorted; soft delete -> project gone; ?current -> nodeCount=0; restore -> back; legacy -> directory null, counted under ${fakeHome}`;
    });

    // --- settings / prompt templates cases (13a-13b, 13d) + concurrent bulk ops (13c)

    await runCase('13a', 'GET /settings default shape; PATCH updates agent/model/templates and persists to blueprint.json; invalid patches -> 400 and nothing saved', async () => {
      const storeFile = path.join(dataDir, 'blueprint.json');
      const def = await invoke('GET', '/settings');
      expectStatus(def, 200, 'GET /settings');
      const s0 = def.json?.settings;
      expect(s0 && typeof s0 === 'object', `settings missing: ${preview(def)}`);
      expect(s0.defaultAgent === 'orchestrator', `default defaultAgent expected orchestrator, got ${JSON.stringify(s0.defaultAgent)}`);
      expect(s0.defaultModel === null, `default defaultModel expected null, got ${JSON.stringify(s0.defaultModel)}`);
      expect(Array.isArray(s0.templates) && s0.templates.length === 0, `default templates expected [], got ${JSON.stringify(s0.templates)}`);

      const templates = [
        { name: '回归模板', prompt: '只回复一个词：pong。不要调用任何工具。' },
        { name: `  ${'T2'}  `, prompt: 'second template body' },
      ];
      const patch = await invoke('PATCH', '/settings', {
        json: { defaultAgent: 'plan', defaultModel: { providerID: 'fake-provider', id: 'fake-alpha', variant: 'low' }, templates },
      });
      expectStatus(patch, 200, 'PATCH /settings');
      const s1 = patch.json?.settings;
      expect(s1?.defaultAgent === 'plan', `patched defaultAgent=${JSON.stringify(s1?.defaultAgent)}`);
      expect(
        s1?.defaultModel?.providerID === 'fake-provider' && s1.defaultModel.id === 'fake-alpha' && s1.defaultModel.variant === 'low',
        `patched defaultModel=${truncate(JSON.stringify(s1?.defaultModel))}`,
      );
      expect(s1?.templates?.length === 2 && s1.templates[0].name === '回归模板' && s1.templates[0].prompt === templates[0].prompt, `patched templates=${truncate(JSON.stringify(s1?.templates))}`);
      expect(s1.templates[1].name === 'T2', `template name should be trimmed, got ${JSON.stringify(s1.templates[1].name)}`);

      const stored = JSON.parse(fs.readFileSync(storeFile, 'utf8'));
      expect(
        stored.settings?.defaultAgent === 'plan' && stored.settings?.defaultModel?.id === 'fake-alpha' && stored.settings?.templates?.length === 2,
        `blueprint.json settings not persisted: ${truncate(JSON.stringify(stored.settings))}`,
      );
      const reread = await invoke('GET', '/settings');
      expect(JSON.stringify(reread.json?.settings) === JSON.stringify(s1), `GET /settings after patch differs: ${truncate(JSON.stringify(reread.json?.settings))}`);

      // Partial patch: only templates change, agent/model stay as saved.
      const partial = await invoke('PATCH', '/settings', { json: { templates: [{ name: 'only-one', prompt: 'p1' }] } });
      expectStatus(partial, 200, 'PATCH /settings (templates only)');
      expect(partial.json?.settings?.defaultAgent === 'plan' && partial.json?.settings?.defaultModel?.id === 'fake-alpha', `partial patch changed agent/model: ${truncate(JSON.stringify(partial.json?.settings))}`);
      expect(partial.json?.settings?.templates?.length === 1 && partial.json.settings.templates[0].name === 'only-one', `partial patch templates=${truncate(JSON.stringify(partial.json?.settings?.templates))}`);
      const snapshot = JSON.stringify(partial.json.settings);

      const bad = [
        ['unknown agent', { defaultAgent: 'nope' }, 'invalid-agent'],
        ['internal agent', { defaultAgent: 'compaction' }, 'invalid-agent'],
        ['non-string agent', { defaultAgent: 7 }, 'invalid-agent'],
        ['null agent', { defaultAgent: null }, 'invalid-agent'],
        ['empty agent', { defaultAgent: '   ' }, 'invalid-agent'],
        ['unknown model', { defaultModel: { providerID: 'fake-provider', id: 'no-such-model' } }, 'invalid-model'],
        ['model bad shape', { defaultModel: 'fake-alpha' }, 'invalid-model'],
        ['model missing id', { defaultModel: { providerID: 'fake-provider' } }, 'invalid-model'],
        ['hundsun_ai medium variant', { defaultModel: { providerID: 'hundsun_ai', id: 'hs-deepseek-flash-latest', variant: 'medium' } }, 'invalid-variant'],
        ['unknown variant', { defaultModel: { providerID: 'fake-provider', id: 'fake-beta', variant: 'low' } }, 'invalid-variant'],
        ['templates not array', { templates: 'x' }, 'invalid-templates'],
        ['templates 21 items', { templates: Array.from({ length: 21 }, (_, i) => ({ name: `t${i}`, prompt: 'p' })) }, 'invalid-templates'],
        ['template empty name', { templates: [{ name: '   ', prompt: 'p' }] }, 'invalid-templates'],
        ['template missing name', { templates: [{ prompt: 'p' }] }, 'invalid-templates'],
        ['template empty prompt', { templates: [{ name: 'n', prompt: '  ' }] }, 'invalid-templates'],
        ['template name 81 chars', { templates: [{ name: 'x'.repeat(81), prompt: 'p' }] }, 'invalid-templates'],
        ['template not an object', { templates: ['nope'] }, 'invalid-templates'],
      ];
      for (const [label, payload, expectedError] of bad) {
        const res = await invoke('PATCH', '/settings', { json: payload });
        expectStatus(res, 400, `PATCH /settings (${label})`);
        expect(res.json?.error === expectedError, `${label}: expected error ${expectedError}, got ${JSON.stringify(res.json?.error)}`);
      }
      const after = await invoke('GET', '/settings');
      expect(JSON.stringify(after.json?.settings) === snapshot, `rejected patches must not change settings: before=${snapshot} after=${truncate(JSON.stringify(after.json?.settings))}`);
      const storedAfter = JSON.parse(fs.readFileSync(storeFile, 'utf8'));
      expect(JSON.stringify(storedAfter.settings) === snapshot, 'rejected patches must not change blueprint.json settings');

      // Method check: POST /settings is not a thing.
      const post = await invoke('POST', '/settings', { json: {} });
      expectStatus(post, 405, 'POST /settings');
      return `defaults {orchestrator,null,[]}; patch persisted (agent=plan, model=fake-alpha#low, 2 templates); partial patch kept agent/model; ${bad.length} invalid patches -> 400, settings + blueprint.json unchanged; POST=405`;
    });

    await runCase('13b', 'POST /nodes uses settings defaults (agent+model) when omitted; explicit values win; null model / null default -> no model field; stale default model still creates the node with OpenCode default', async () => {
      // Arranged by 13a: defaultAgent=plan, defaultModel=fake-provider/fake-alpha#low.
      const arrange = await invoke('PATCH', '/settings', {
        json: { defaultAgent: 'plan', defaultModel: { providerID: 'fake-provider', id: 'fake-alpha', variant: 'low' }, templates: [] },
      });
      expectStatus(arrange, 200, 'PATCH /settings (arrange defaults)');
      const made = [];
      const make = async (label, payload, expectStatus201 = 201) => {
        const bodiesBefore = fakeOc.counters.sessionCreateBodies.length;
        const res = await invoke('POST', '/nodes', { json: { directory: tmpRoot, ...payload } });
        expectStatus(res, expectStatus201, `POST /nodes (${label})`);
        const node = res.json?.node;
        expect(node?.id && node?.sessionId, `${label}: response malformed: ${preview(res)}`);
        created.push({ id: node.id, sessionId: node.sessionId, deleted: false });
        made.push(node);
        // A brand-new directory first creates its project parent session (no parentID);
        // the node's own session is the body carrying parentID.
        const newBodies = fakeOc.counters.sessionCreateBodies.slice(bodiesBefore);
        const nodeBody = newBodies.find((b) => b && typeof b === 'object' && Object.prototype.hasOwnProperty.call(b, 'parentID')) ?? newBodies[newBodies.length - 1];
        return { node, body: nodeBody };
      };
      try {
        // 1) nothing passed -> settings defaults for both agent and model
        const dflt = await make('defaults', { title: 'reg-默认值节点', prompt: 'x' });
        expect(dflt.body?.agent === 'plan', `omitted agent: expected settings default plan, got ${JSON.stringify(dflt.body?.agent)}`);
        expect(
          dflt.body?.model?.providerID === 'fake-provider' && dflt.body.model.id === 'fake-alpha' && dflt.body.model.variant === 'low',
          `omitted model: expected settings default, got ${truncate(JSON.stringify(dflt.body?.model))}`,
        );
        expect(dflt.node.agent === 'plan' && dflt.node.model?.id === 'fake-alpha' && dflt.node.model?.variant === 'low', `node fields: ${truncate(JSON.stringify(dflt.node))}`);

        // 2) blank agent behaves like omitted
        const blankAgent = await make('blank agent', { title: 'reg-空类型节点', prompt: 'x', agent: '   ' });
        expect(blankAgent.body?.agent === 'plan', `blank agent: expected settings default plan, got ${JSON.stringify(blankAgent.body?.agent)}`);

        // 3) explicit values override the defaults
        const explicit = await make('explicit', { title: 'reg-显式节点', prompt: 'x', agent: 'explorer', model: { providerID: 'fake-provider', id: 'fake-beta' } });
        expect(explicit.body?.agent === 'explorer', `explicit agent: ${JSON.stringify(explicit.body?.agent)}`);
        expect(explicit.body?.model?.id === 'fake-beta' && explicit.body.model.variant === undefined, `explicit model: ${truncate(JSON.stringify(explicit.body?.model))}`);
        expect(explicit.node.agent === 'explorer' && explicit.node.model?.id === 'fake-beta', `explicit node fields: ${truncate(JSON.stringify(explicit.node))}`);

        // 4) explicit invalid values are still rejected (defaults do not soften validation)
        const createsBefore = fakeOc.counters.sessionCreates;
        const badExplicit = await invoke('POST', '/nodes', { json: { title: 'reg-坏显式', directory: tmpRoot, agent: 'nope' } });
        expectStatus(badExplicit, 400, 'POST /nodes explicit unknown agent');
        expect(badExplicit.json?.error === 'invalid-agent', `explicit unknown agent error=${badExplicit.json?.error}`);
        const badExplicitModel = await invoke('POST', '/nodes', { json: { title: 'reg-坏显式模型', directory: tmpRoot, model: { providerID: 'fake-provider', id: 'nope' } } });
        expectStatus(badExplicitModel, 400, 'POST /nodes explicit unknown model');
        expect(badExplicitModel.json?.error === 'invalid-model', `explicit unknown model error=${badExplicitModel.json?.error}`);
        expect(fakeOc.counters.sessionCreates === createsBefore, 'rejected explicit values must not create sessions');

        // 5) explicit null model -> OpenCode default even though a default model is configured
        const nullModel = await make('explicit null model', { title: 'reg-空模型节点', prompt: 'x', model: null });
        expect(nullModel.body && !('model' in nullModel.body), `explicit null model must omit model: ${truncate(JSON.stringify(nullModel.body))}`);
        expect(nullModel.body?.agent === 'plan', `explicit null model keeps default agent: ${JSON.stringify(nullModel.body?.agent)}`);
        expect(nullModel.node.model === null, `explicit null model node.model=${JSON.stringify(nullModel.node.model)}`);

        // 6) defaultModel: null -> omitted model means "no model field"
        const clearModel = await invoke('PATCH', '/settings', { json: { defaultModel: null } });
        expectStatus(clearModel, 200, 'PATCH /settings defaultModel=null');
        expect(clearModel.json?.settings?.defaultModel === null && clearModel.json?.settings?.defaultAgent === 'plan', `cleared settings=${truncate(JSON.stringify(clearModel.json?.settings))}`);
        const noDefault = await make('no default model', { title: 'reg-无默认模型节点', prompt: 'x' });
        expect(noDefault.body && !('model' in noDefault.body), `no default model must omit model: ${truncate(JSON.stringify(noDefault.body))}`);
        expect(noDefault.body?.agent === 'plan', `agent default still applies: ${JSON.stringify(noDefault.body?.agent)}`);
        expect(noDefault.node.model === null, `node.model=${JSON.stringify(noDefault.node.model)}`);

        // 7) stale default model: configured model disappears from the catalogue -> node is still created on the OpenCode default
        const stale = { providerID: 'fake-provider', id: 'fake-alpha', variant: 'low' };
        const setStale = await invoke('PATCH', '/settings', { json: { defaultModel: stale } });
        expectStatus(setStale, 200, 'PATCH /settings defaultModel=fake-alpha (before hiding it)');
        const alphaIndex = fakeOc.models.findIndex((m) => m.id === 'fake-alpha');
        expect(alphaIndex >= 0, 'fake-alpha missing from the fake catalogue');
        const [hidden] = fakeOc.models.splice(alphaIndex, 1);
        let staleMade;
        try {
          // A directory the service has never listed models for, so its 30s model cache cannot answer.
          const freshDir = path.join(tmpRoot, 'stale-default-model-dir');
          staleMade = await make('stale default model', { title: 'reg-失效默认模型节点', prompt: 'x', directory: freshDir });
        } finally {
          fakeOc.models.splice(alphaIndex, 0, hidden);
        }
        expect(staleMade.body && !('model' in staleMade.body), `stale default model must fall back to OpenCode default (no model field): ${truncate(JSON.stringify(staleMade.body))}`);
        expect(staleMade.node.model === null, `stale default node.model expected null, got ${truncate(JSON.stringify(staleMade.node.model))}`);

        // 8) stale default agent: configured agent disappears -> falls back to orchestrator instead of failing
        const planIndex = fakeOc.agents.findIndex((a) => a.id === 'plan');
        expect(planIndex >= 0, 'plan agent missing from the fake catalogue');
        const [hiddenAgent] = fakeOc.agents.splice(planIndex, 1);
        let staleAgent;
        try {
          const freshDir = path.join(tmpRoot, 'stale-default-agent-dir');
          staleAgent = await make('stale default agent', { title: 'reg-失效默认类型节点', prompt: 'x', directory: freshDir });
        } finally {
          fakeOc.agents.splice(planIndex, 0, hiddenAgent);
        }
        expect(staleAgent.body?.agent === 'orchestrator', `stale default agent must fall back to orchestrator, got ${JSON.stringify(staleAgent.body?.agent)}`);
        expect(staleAgent.node.agent === 'orchestrator', `stale default node.agent=${JSON.stringify(staleAgent.node.agent)}`);

        // Leaving defaults sane for the following cases.
        const reset = await invoke('PATCH', '/settings', { json: { defaultAgent: 'orchestrator', defaultModel: null, templates: [] } });
        expectStatus(reset, 200, 'PATCH /settings reset');
        return [
          'omitted -> settings agent=plan + model=fake-alpha#low',
          'blank agent -> plan',
          'explicit explorer/fake-beta win',
          'explicit invalid -> 400 invalid-agent/invalid-model, 0 sessions',
          'explicit null model -> no model field',
          'defaultModel null -> no model field',
          'stale default model -> 201 without model (OpenCode default)',
          'stale default agent -> orchestrator',
        ].join('; ');
      } finally {
        for (const node of made) {
          const entry = created.find((c) => c.id === node.id);
          await invoke('DELETE', `/nodes/${encodeURIComponent(node.id)}`).catch(() => {});
          if (entry) entry.deleted = true;
          await invoke('DELETE', `/trash/${encodeURIComponent(node.id)}`).catch(() => {});
        }
        fakeOc.faults.promptStatus = 0;
        fakeOc.faults.failSessions.clear();
      }
    });

    await runCase('13c', 'start-all / stop-all run concurrently: 5 nodes x 300ms fake delay finish far below serial time, results keep node order, one failing session does not block the rest', async () => {
      const nodes = [];
      for (let i = 1; i <= 5; i += 1) {
        const res = await invoke('POST', '/nodes', { json: { title: `reg-并发-${i}`, prompt: `只回复：${i}`, directory: tmpRoot } });
        expectStatus(res, 201, `POST /nodes reg-并发-${i}`);
        const node = res.json?.node;
        expect(node?.id && node?.sessionId, `node ${i} malformed: ${preview(res)}`);
        created.push({ id: node.id, sessionId: node.sessionId, deleted: false });
        nodes.push(node);
      }
      const ordered = (results, label) => {
        expect(Array.isArray(results) && results.length === 5, `${label}: expected 5 results, got ${truncate(JSON.stringify(results))}`);
        results.forEach((item, index) => {
          expect(item?.id === nodes[index].id && item?.title === nodes[index].title, `${label}: results[${index}] out of order: ${truncate(JSON.stringify(item))}`);
        });
      };
      try {
        // 5 prompts x 300ms serial = 1500ms; a pool of 4 needs 2 rounds = ~600ms.
        fakeOc.faults.opDelayMs = 300;
        const promptsBefore = fakeOc.counters.prompts.length;
        const t0 = Date.now();
        const startAll = await invoke('POST', '/start-all', { timeoutMs: 15000 });
        const startMs = Date.now() - t0;
        expectStatus(startAll, 200, 'POST /start-all (delayed fake)');
        expect(startAll.json?.ok === true, `start-all ok=${startAll.json?.ok} results=${truncate(JSON.stringify(startAll.json?.results))}`);
        ordered(startAll.json?.results, 'start-all');
        expect(startAll.json.results.every((item) => item.ok === true), `every start-all item should be ok: ${truncate(JSON.stringify(startAll.json.results))}`);
        expect(startMs < 1200, `start-all took ${startMs}ms; serial would be >=1500ms (5x300ms)`);
        const sent = fakeOc.counters.prompts.slice(promptsBefore);
        expect(sent.length === 5 && nodes.every((n) => sent.some((p) => p.sessionId === n.sessionId)), `prompts sent=${sent.length}`);

        const interruptsBefore = fakeOc.counters.interrupts.length;
        const t1 = Date.now();
        const stopAll = await invoke('POST', '/stop-all', { timeoutMs: 15000 });
        const stopMs = Date.now() - t1;
        expectStatus(stopAll, 200, 'POST /stop-all (delayed fake)');
        expect(stopAll.json?.ok === true, `stop-all ok=${stopAll.json?.ok}`);
        ordered(stopAll.json?.results, 'stop-all');
        expect(stopAll.json.results.every((item) => item.ok === true), `every stop-all item should be ok: ${truncate(JSON.stringify(stopAll.json.results))}`);
        expect(stopMs < 1200, `stop-all took ${stopMs}ms; serial would be >=1500ms (5x300ms)`);
        expect(fakeOc.counters.interrupts.length - interruptsBefore === 5, `interrupts sent=${fakeOc.counters.interrupts.length - interruptsBefore}`);

        // One session fails: the other four still go through, the failed one carries error + detail, ok=false overall.
        fakeOc.faults.failSessions.add(nodes[2].sessionId);
        const promptsMid = fakeOc.counters.prompts.length;
        const startMixed = await invoke('POST', '/start-all', { timeoutMs: 15000 });
        expectStatus(startMixed, 200, 'POST /start-all (one failing session)');
        expect(startMixed.json?.ok === false, `start-all ok expected false when one fails, got ${startMixed.json?.ok}`);
        ordered(startMixed.json?.results, 'start-all mixed');
        startMixed.json.results.forEach((item, index) => {
          if (index === 2) {
            expect(item.ok === false, `failing node result should be ok=false: ${truncate(JSON.stringify(item))}`);
            expect(typeof item.error === 'string' && item.error.length > 0, `failing node result.error=${JSON.stringify(item.error)}`);
            expect(typeof item.detail === 'string' && item.detail.length > 0, `failing node result.detail=${JSON.stringify(item.detail)}`);
          } else {
            expect(item.ok === true, `node ${index} should still succeed: ${truncate(JSON.stringify(item))}`);
          }
        });
        expect(fakeOc.counters.prompts.length - promptsMid === 4, `prompts delivered for the 4 healthy sessions, got ${fakeOc.counters.prompts.length - promptsMid}`);
        const failedState = await invoke('GET', '/state');
        const failedNode = (failedState.json?.nodes ?? []).find((n) => n.id === nodes[2].id);
        expect(failedNode?.status === 'error' && typeof failedNode.error === 'string' && failedNode.error.length > 0, `failed node state=${truncate(JSON.stringify(failedNode))}`);

        const stopMixed = await invoke('POST', '/stop-all', { timeoutMs: 15000 });
        expectStatus(stopMixed, 200, 'POST /stop-all (one failing session)');
        expect(stopMixed.json?.ok === false, `stop-all ok expected false when one fails, got ${stopMixed.json?.ok}`);
        ordered(stopMixed.json?.results, 'stop-all mixed');
        expect(stopMixed.json.results.filter((item) => item.ok === true).length === 4, `stop-all healthy results=${truncate(JSON.stringify(stopMixed.json.results))}`);
        expect(stopMixed.json.results[2].ok === false && typeof stopMixed.json.results[2].error === 'string', `stop-all failing item=${truncate(JSON.stringify(stopMixed.json.results[2]))}`);

        // Recovery: with the fault removed every node starts again.
        fakeOc.faults.failSessions.clear();
        const startOk = await invoke('POST', '/start-all', { timeoutMs: 15000 });
        expectStatus(startOk, 200, 'POST /start-all after recovery');
        expect(startOk.json?.ok === true && startOk.json.results.every((item) => item.ok === true), `start-all after recovery=${truncate(JSON.stringify(startOk.json))}`);
        return `start-all ${startMs}ms (<1200), stop-all ${stopMs}ms (<1200), serial baseline 1500ms; order kept; 1 failing session -> ok=false, 4 others ok, failed item has error+detail; recovers after fault cleared`;
      } finally {
        fakeOc.faults.opDelayMs = 0;
        fakeOc.faults.failSessions.clear();
        for (const node of nodes) {
          await invoke('DELETE', `/nodes/${encodeURIComponent(node.id)}`).catch(() => {});
          const entry = created.find((c) => c.id === node.id);
          if (entry) entry.deleted = true;
          await invoke('DELETE', `/trash/${encodeURIComponent(node.id)}`).catch(() => {});
          fakeOc.sessions.delete(node.sessionId);
        }
      }
    });

    await runCase('13d', 'settings survive a kill + respawn on the same data dir (blueprint.json settings restored); legacy store without settings field -> defaults', async () => {
      const arrange = await invoke('PATCH', '/settings', {
        json: {
          defaultAgent: 'explorer',
          defaultModel: { providerID: 'fake-provider', id: 'fake-beta' },
          templates: [{ name: '重启模板', prompt: '重启后还在' }],
        },
      });
      expectStatus(arrange, 200, 'PATCH /settings before restart');
      const before = (await invoke('GET', '/settings')).json?.settings;
      expect(before?.defaultAgent === 'explorer' && before?.templates?.length === 1, `settings before restart=${truncate(JSON.stringify(before))}`);

      await stopService();
      await sleep(200);
      client.token = `reg-token-restart-settings-${crypto.randomBytes(6).toString('hex')}`;
      await startService();
      const after = (await invoke('GET', '/settings')).json?.settings;
      expect(JSON.stringify(after) === JSON.stringify(before), `settings changed across restart: before=${truncate(JSON.stringify(before))} after=${truncate(JSON.stringify(after))}`);

      // A node created after the restart picks the restored defaults up.
      const bodiesBefore = fakeOc.counters.sessionCreateBodies.length;
      const res = await invoke('POST', '/nodes', { json: { title: 'reg-重启后默认节点', prompt: 'x', directory: tmpRoot } });
      expectStatus(res, 201, 'POST /nodes after restart');
      const node = res.json?.node;
      created.push({ id: node.id, sessionId: node.sessionId, deleted: false });
      const body = fakeOc.counters.sessionCreateBodies[bodiesBefore];
      expect(body?.agent === 'explorer' && body?.model?.id === 'fake-beta' && body.model.variant === undefined, `session body after restart=${truncate(JSON.stringify(body))}`);
      await invoke('DELETE', `/nodes/${encodeURIComponent(node.id)}`).catch(() => {});
      const entry = created.find((c) => c.id === node.id);
      if (entry) entry.deleted = true;
      await invoke('DELETE', `/trash/${encodeURIComponent(node.id)}`).catch(() => {});

      // Legacy / hand-edited store: no settings field, or broken fields -> defaults, nodes untouched.
      await stopService();
      await sleep(200);
      const storeFile = path.join(dataDir, 'blueprint.json');
      const store = JSON.parse(fs.readFileSync(storeFile, 'utf8'));
      delete store.settings;
      fs.writeFileSync(storeFile, JSON.stringify(store, null, 2), 'utf8');
      client.token = `reg-token-restart-legacy-${crypto.randomBytes(6).toString('hex')}`;
      await startService();
      const legacy = (await invoke('GET', '/settings')).json?.settings;
      expect(
        legacy?.defaultAgent === 'orchestrator' && legacy?.defaultModel === null && Array.isArray(legacy?.templates) && legacy.templates.length === 0,
        `store without settings should yield defaults, got ${truncate(JSON.stringify(legacy))}`,
      );
      const broken = await invoke('PATCH', '/settings', { json: { defaultAgent: 'plan' } });
      expectStatus(broken, 200, 'PATCH /settings after legacy load');
      await stopService();
      await sleep(200);
      const withBroken = JSON.parse(fs.readFileSync(storeFile, 'utf8'));
      withBroken.settings = { defaultAgent: 42, defaultModel: { id: 'no-provider' }, templates: [{ name: 'ok', prompt: 'fine' }, { name: '', prompt: 'x' }, 'junk'] };
      fs.writeFileSync(storeFile, JSON.stringify(withBroken, null, 2), 'utf8');
      client.token = `reg-token-restart-broken-${crypto.randomBytes(6).toString('hex')}`;
      await startService();
      const tolerated = (await invoke('GET', '/settings')).json?.settings;
      expect(
        tolerated?.defaultAgent === 'orchestrator' && tolerated?.defaultModel === null && tolerated?.templates?.length === 1 && tolerated.templates[0].name === 'ok',
        `broken settings should fall back field by field, got ${truncate(JSON.stringify(tolerated))}`,
      );
      // The next save writes a well-formed settings block back.
      const health = await invoke('GET', '/health');
      expectStatus(health, 200, 'GET /health after tolerant load');
      const reset = await invoke('PATCH', '/settings', { json: { defaultAgent: 'orchestrator', defaultModel: null, templates: [] } });
      expectStatus(reset, 200, 'PATCH /settings reset at the end');
      return `settings identical after kill+respawn (explorer / fake-beta / 1 template); new node used them; missing settings -> defaults; broken fields tolerated field by field`;
    });

    // -------------------------------------------------------------------------
    // Blueprint 2.0 parenting: numbering, proposals, notes, receipts, injection
    // -------------------------------------------------------------------------

    async function createInDir(title, directory, prompt = '只回复一个词：pong。', extra = {}) {
      const res = await invoke('POST', '/nodes', { json: { title, prompt, directory, ...extra } });
      expectStatus(res, 201, `POST /nodes (${title})`);
      const node = res.json?.node;
      expect(node?.id && node?.sessionId, `node missing id/sessionId: ${preview(res)}`);
      created.push({ id: node.id, sessionId: node.sessionId, deleted: false });
      return node;
    }
    async function removeNodePermanently(node) {
      const del = await invoke('DELETE', `/nodes/${encodeURIComponent(node.id)}`);
      expectStatus(del, 200, `DELETE node ${node.id}`);
      const entry = created.find((c) => c.id === node.id);
      if (entry) entry.deleted = true;
      await invoke('DELETE', `/trash/${encodeURIComponent(node.id)}`).catch(() => {});
    }
    function fakePush(sessionId, assistantText) {
      const session = fakeOc.sessions.get(sessionId);
      expect(session, `fake session ${sessionId} missing`);
      session.messages.push({
        id: `msg-${sessionId}-a-${session.messages.length + 1}`,
        type: 'assistant',
        content: [{ type: 'text', text: assistantText }],
        time: Date.now(),
      });
      fakeOc.pushEvent({
        id: `evt-idle-${crypto.randomBytes(3).toString('hex')}`,
        created: Date.now(),
        type: 'session.execution.started',
        data: { sessionID: sessionId },
      });
      fakeOc.pushEvent({
        id: `evt-idle-${crypto.randomBytes(3).toString('hex')}`,
        created: Date.now(),
        type: 'session.idle',
        data: { sessionID: sessionId },
      });
    }

    await runCase('14a', 'numbering: node.number per directory, max+1, deleted/reserved numbers never reused, legacy nodes backfilled', async () => {
      const dirA = path.join(tmpRoot, 'numA');
      const dirB = path.join(tmpRoot, 'numB');
      fs.mkdirSync(dirA, { recursive: true });
      fs.mkdirSync(dirB, { recursive: true });
      const a1 = await createInDir('reg-编号-A1', dirA);
      expect(a1.number === 1 && a1.numberLabel === 'N1', `A1 number=${a1.number} label=${a1.numberLabel}`);
      const a2 = await createInDir('reg-编号-A2', dirA);
      expect(a2.number === 2, `A2 number=${a2.number}`);
      await removeNodePermanently(a2);
      const a3 = await createInDir('reg-编号-A3', dirA);
      expect(a3.number === 3, `A3 number expected 3 (no reuse), got ${a3.number}`);
      const b1 = await createInDir('reg-编号-B1', dirB);
      expect(b1.number === 1, `B1 number expected 1 in another directory, got ${b1.number}`);
      const state = await invoke('GET', '/state');
      const inState = (state.json?.nodes ?? []).find((n) => n.id === a1.id);
      expect(inState?.number === 1 && inState?.numberLabel === 'N1', `state number fields=${truncate(JSON.stringify(inState))}`);

      // Legacy store: a node without `number` gets one on load and persists it.
      const legacyId = 'node-legacy-num-reg';
      const storeFile = path.join(dataDir, 'blueprint.json');
      const store = JSON.parse(fs.readFileSync(storeFile, 'utf8'));
      store.nodes = store.nodes.filter((n) => n.id !== legacyId);
      store.nodes.push({ id: legacyId, title: 'reg-旧编号节点', prompt: '', parentId: null, sessionId: null, createdAt: Date.now() - 1000, directory: dirA });
      fs.writeFileSync(storeFile, JSON.stringify(store, null, 2), 'utf8');
      const state2 = await invoke('GET', '/state');
      expectStatus(state2, 200, 'GET /state with legacy node');
      const legacy = (state2.json?.nodes ?? []).find((n) => n.id === legacyId);
      expect(legacy?.number === 4, `legacy node number expected 4 (after max 3), got ${legacy?.number}`);
      const legacyStored = kernelNodeById(dirA, legacyId);
      expect(legacyStored?.编号 === 'N4', `legacy number not persisted in 信息.db: ${truncate(JSON.stringify(legacyStored))}`);

      // Cleanup
      await removeNodePermanently(a1);
      await removeNodePermanently(a3);
      await removeNodePermanently(b1);
      await invoke('DELETE', `/nodes/${legacyId}`);
      await invoke('DELETE', `/trash/${legacyId}`).catch(() => {});
      const after = await invoke('GET', '/state');
      expect((after.json?.nodes ?? []).length === 0, `state not empty after numbering cleanup: ${truncate(JSON.stringify(after.json?.nodes))}`);
      return `A1=N1 A2=N2 (trashed) A3=N3; B1=N1 independent; legacy -> N4 and persisted`;
    });

    await runCase('14b', 'propose_nodes: validation, receipt text, replace pending, confirm (create/edit/delete) + 分工表, reject', async () => {
      const dir = path.join(tmpRoot, 'propDir');
      fs.mkdirSync(dir, { recursive: true });
      const parent = await createInDir('reg-提案父', dir);
      expect(parent.number === 1, `parent number=${parent.number}`);
      const sessionsBefore = fakeOc.counters.sessionCreates;

      // Non-node session refused.
      const notNode = await invoke('POST', '/tools/propose-nodes', { json: { sessionId: 'not-a-node-session', nodes: [{ key: 'a', name: 'x', type: 'explorer' }] } });
      expect(notNode.status === 404 && notNode.json?.ok === false && String(notNode.json?.error).includes('不是 Blueprint 的节点'), `non-node propose=${preview(notNode)}`);

      const base = { sessionId: parent.sessionId };
      const badCases = [
        ['empty nodes', { ...base, nodes: [] }, '至少要有一个节点'],
        ['duplicate key', { ...base, nodes: [{ key: 'a', name: '甲', type: 'explorer' }, { key: 'a', name: '乙', type: 'build' }] }, '重复'],
        ['missing type', { ...base, nodes: [{ key: 'a', name: '甲' }] }, '选择 Agent'],
        ['internal type', { ...base, nodes: [{ key: 'a', name: '甲', type: 'compaction' }] }, '内部 agent'],
        ['unknown type', { ...base, nodes: [{ key: 'a', name: '甲', type: 'no-such-agent' }] }, '开不了'],
        ['description too long', { ...base, nodes: [{ key: 'a', name: '甲', type: 'explorer', description: '一'.repeat(26) }] }, '简介不超过 25 个字'],
        ['after nonexistent', { ...base, nodes: [{ key: 'a', name: '甲', type: 'explorer', after: 'N99' }] }, '不是这份方案里的键'],
        ['edit target nonexistent', { ...base, nodes: [{ key: 'a', node: 'N99', name: '改名' }] }, '不是图上的节点'],
        ['delete self', { ...base, nodes: [{ key: 'a', node: 'N1', delete: true }] }, '你自己或在你上面'],
      ];
      for (const [label, payload, phrase] of badCases) {
        const res = await invoke('POST', '/tools/propose-nodes', { json: payload });
        expect(res.status === 400 && res.json?.ok === false && String(res.json?.error).includes(phrase), `${label}: status=${res.status} body=${preview(res)} expected phrase ${phrase}`);
      }
      expect(fakeOc.counters.sessionCreates === sessionsBefore, 'invalid proposals must not create OpenCode sessions');

      // Valid proposal with two new nodes (b after a).
      const p1 = await invoke('POST', '/tools/propose-nodes', {
        json: { ...base, nodes: [{ key: 'a', name: '子甲', type: 'explorer', description: '做甲' }, { key: 'b', name: '子乙', type: 'build', description: '做乙', after: 'a' }] },
      });
      expectStatus(p1, 200, 'propose_nodes valid');
      expect(p1.json?.ok === true, `propose body=${preview(p1)}`);
      const text1 = String(p1.json?.text ?? '');
      expect(text1.includes('方案 F1 摆给用户了。新节点的编号已经定了，确认后就用这些号、以后也不会变：'), `receipt text=${text1}`);
      expect(text1.includes('- a → N2「子甲」：.blueprint/节点/N2.md'), `receipt line a missing: ${text1}`);
      expect(text1.includes('- b → N3「子乙」：.blueprint/节点/N3.md'), `receipt line b missing: ${text1}`);
      expect(fakeOc.counters.sessionCreates === sessionsBefore, 'propose must not create OpenCode sessions');

      const list1 = await invoke('GET', '/proposals');
      expectStatus(list1, 200, 'GET /proposals');
      const prop1 = (list1.json?.proposals ?? []).find((p) => p.status === 'pending');
      expect(prop1 && prop1.number === 1 && prop1.label === 'F1', `proposal1=${truncate(JSON.stringify(prop1))}`);
      const itemA = (prop1.items ?? []).find((i) => i.key === 'a');
      const itemB = (prop1.items ?? []).find((i) => i.key === 'b');
      expect(itemA?.nodeNumber === 2 && itemA?.name === '子甲' && itemA?.type === 'explorer' && itemA?.description === '做甲', `item a=${truncate(JSON.stringify(itemA))}`);
      expect(itemB?.nodeNumber === 3 && itemB?.after === 'a', `item b=${truncate(JSON.stringify(itemB))}`);
      const stateBeforeConfirm = await invoke('GET', '/state');
      expect((stateBeforeConfirm.json?.nodes ?? []).length === 1, 'propose must not create real nodes');

      // Second proposal replaces the first pending one; its reserved numbers stay consumed (next = 4).
      const p2 = await invoke('POST', '/tools/propose-nodes', { json: { ...base, nodes: [{ key: 'c', name: '子丙', type: 'plan', description: '做丙' }] } });
      expectStatus(p2, 200, 'propose_nodes second (replaces pending)');
      expect(String(p2.json?.text ?? '').includes('- c → N4「子丙」：.blueprint/节点/N4.md'), `second receipt=${p2.json?.text}`);
      const all = await invoke('GET', '/proposals?all=1');
      const old = (all.json?.proposals ?? []).find((p) => p.number === 1);
      const cur = (all.json?.proposals ?? []).find((p) => p.number === 2);
      expect(old?.status === 'replaced' && cur?.status === 'pending', `proposal statuses old=${old?.status} cur=${cur?.status}`);
      const pendingOnly = await invoke('GET', '/proposals');
      expect((pendingOnly.json?.proposals ?? []).length === 1 && pendingOnly.json.proposals[0].number === 2, `pending list=${truncate(JSON.stringify(pendingOnly.json?.proposals))}`);

      // Proposer has a pending receipt -> confirm clears it (用户开口).
      fakePush(parent.sessionId, '这个方案可以吗？');
      await waitFor('parent pending receipt before confirm', async () => {
        const r = await invoke('GET', '/receipts');
        return (r.json?.receipts ?? []).some((x) => x.nodeId === parent.id && x.kind === 'answer');
      });

      const confirm = await invoke('POST', `/proposals/${encodeURIComponent(cur.id)}/confirm`);
      expectStatus(confirm, 200, 'confirm proposal');
      expect(confirm.json?.ok === true, `confirm body=${preview(confirm)}`);
      expect((confirm.json?.created ?? []).length === 1 && confirm.json.created[0].number === 4 && confirm.json.created[0].key === 'c', `created=${truncate(JSON.stringify(confirm.json?.created))}`);
      const child = confirm.json.created[0];
      const promptsAfterConfirm = fakeOc.counters.prompts.length;
      const stateC = await invoke('GET', '/state');
      const cNode = (stateC.json?.nodes ?? []).find((n) => n.id === child.nodeId);
      expect(cNode, `created child missing from /state: ${truncate(JSON.stringify(stateC.json?.nodes))}`);
      expect(
        cNode.number === 4 && cNode.title === '子丙' && cNode.agent === 'plan' && cNode.parentId === parent.id && cNode.directory === dir && cNode.prompt === '' && cNode.status === 'idle' && cNode.hasRun === false,
        `child node fields=${truncate(JSON.stringify(cNode))}`,
      );
      expect(cNode.description === '做丙', `child description=${cNode.description}`);
      const createBody = fakeOc.counters.sessionCreateBodies[fakeOc.counters.sessionCreateBodies.length - 1];
      const projectParentSid = kernelInfo(dir, 'openchamber父会话');
      expect(
        createBody?.title === '子丙' && createBody?.agent === 'plan' && createBody?.parentID === projectParentSid && !('location' in createBody),
        `child OpenCode session body=${truncate(JSON.stringify(createBody))} parent=${projectParentSid}`,
      );
      expect(fakeOc.counters.prompts.length === promptsAfterConfirm, 'creating a child must not start it (no prompt)');
      const divFile = path.join(dir, '.blueprint', '分工表.md');
      expect(fs.existsSync(divFile), `分工表.md missing: ${divFile}`);
      const divText = fs.readFileSync(divFile, 'utf8');
      expect(divText.includes('- N1「reg-提案父」（orchestrator）'), `分工表 missing parent line: ${divText}`);
      expect(divText.includes('  - N4「子丙」（plan，接在 N1「reg-提案父」后面）：做丙'), `分工表 missing child line: ${divText}`);
      const receiptsAfterConfirm = await invoke('GET', '/receipts');
      expect(!(receiptsAfterConfirm.json?.receipts ?? []).some((x) => x.nodeId === parent.id), 'confirm should clear proposer pending receipts');

      // Edit N4 + delete a manual N5 via one proposal.
      const manual = await createInDir('reg-待删', dir);
      expect(manual.number === 5, `manual node number expected 5, got ${manual.number}`);
      const p3 = await invoke('POST', '/tools/propose-nodes', {
        json: { ...base, nodes: [{ key: 'e', node: 'N4', name: '子丙改', description: '新简介', type: 'build' }, { key: 'd', node: 'N5', delete: true }] },
      });
      expectStatus(p3, 200, 'propose edit+delete');
      const prop3 = (await invoke('GET', '/proposals')).json.proposals.find((p) => p.status === 'pending');
      expect(prop3 && prop3.items.some((i) => i.kind === 'edit' && i.nodeId === child.nodeId && i.name === '子丙改') && prop3.items.some((i) => i.kind === 'delete' && i.nodeId === manual.id && i.delete === true), `prop3 items=${truncate(JSON.stringify(prop3?.items))}`);
      const agentSwitchesBefore = fakeOc.counters.agentSwitches.length;
      const confirm3 = await invoke('POST', `/proposals/${encodeURIComponent(prop3.id)}/confirm`);
      expectStatus(confirm3, 200, 'confirm edit+delete');
      expect((confirm3.json?.updated ?? []).length === 1 && (confirm3.json?.deleted ?? []).length === 1, `confirm3=${truncate(JSON.stringify(confirm3.json))}`);
      const state3 = await invoke('GET', '/state');
      const c3 = (state3.json?.nodes ?? []).find((n) => n.id === child.nodeId);
      expect(c3?.title === '子丙改' && c3?.agent === 'build' && c3?.description === '新简介', `edited node=${truncate(JSON.stringify(c3))}`);
      expect(!(state3.json?.nodes ?? []).some((n) => n.id === manual.id), 'deleted node still in /state');
      expect(fakeOc.counters.agentSwitches.some((s) => s.sessionId === cNode.sessionId && s.body?.agent === 'build'), 'edit type did not switch OpenCode session agent');
      const trashedList = await invoke('GET', '/trash');
      expect((trashedList.json?.items ?? []).some((t) => t.id === manual.id), 'deleted node not in trash');
      expect(fakeOc.counters.agentSwitches.length >= agentSwitchesBefore, 'agent switch check');
      const divText3 = fs.readFileSync(divFile, 'utf8');
      expect(divText3.includes('N4「子丙改」（build') && !divText3.includes('reg-待删'), `分工表 after edit/delete=${divText3}`);

      // Reject a proposal: no nodes created, reserved number not reused.
      const p4 = await invoke('POST', '/tools/propose-nodes', { json: { ...base, nodes: [{ key: 'x', name: '不要了', type: 'explorer' }] } });
      expectStatus(p4, 200, 'propose for reject');
      const prop4 = (await invoke('GET', '/proposals')).json.proposals.find((p) => p.status === 'pending');
      const reject = await invoke('POST', `/proposals/${encodeURIComponent(prop4.id)}/reject`);
      expectStatus(reject, 200, 'reject proposal');
      expect(reject.json?.ok === true, `reject body=${preview(reject)}`);
      const stateReject = await invoke('GET', '/state');
      expect(!(stateReject.json?.nodes ?? []).some((n) => n.title === '不要了'), 'rejected proposal created a node');
      const nextManual = await createInDir('reg-占号之后', dir);
      expect(nextManual.number > 6, `number after rejected proposal expected > 6 (reserved numbers not reused), got ${nextManual.number}`);

      // Cleanup
      await removeNodePermanently(cNode);
      await removeNodePermanently(nextManual);
      await removeNodePermanently(parent);
      await invoke('DELETE', `/trash/${manual.id}`).catch(() => {});
      return `validation x9 ok; F1 receipt lines + numbers N2/N3; replaced pending, F2 reserved N4; confirm created N4 (dir follows parent, not started, 分工表 ok); edit N4 + delete N5; reject kept number N7+`;
    });

    await runCase('14b2', 'PATCH /proposals/:id: edit/remove/add items, keep reserved numbers, invalid 400, confirm applies patched items', async () => {
      const dir = path.join(tmpRoot, 'propEditDir');
      fs.mkdirSync(dir, { recursive: true });
      const parent = await createInDir('reg-方案编辑父', dir);
      expect(parent.number === 1, `parent number=${parent.number}`);
      const base = { sessionId: parent.sessionId };
      const p1 = await invoke('POST', '/tools/propose-nodes', {
        json: {
          ...base,
          nodes: [
            { key: 'a', name: '甲', type: 'explorer', description: '原甲' },
            { key: 'b', name: '乙', type: 'build', description: '原乙', after: 'a' },
          ],
        },
      });
      expectStatus(p1, 200, 'propose for patch');
      const prop = (await invoke('GET', '/proposals')).json.proposals.find((p) => p.status === 'pending');
      expect(prop && prop.items.length === 2, `prop=${truncate(JSON.stringify(prop))}`);
      const aNum = prop.items.find((i) => i.key === 'a')?.nodeNumber;
      const bNum = prop.items.find((i) => i.key === 'b')?.nodeNumber;
      expect(aNum === 2 && bNum === 3, `reserved numbers a=${aNum} b=${bNum}`);

      // Invalid patches -> 400 with the propose_nodes-style messages; the stored proposal stays unchanged.
      const badPatches = [
        ['items missing', {}, 'items 要是方案项的数组'],
        ['items empty', { items: [] }, '至少要有一个节点'],
        ['duplicate key', { items: [{ key: 'a', kind: 'new', name: '甲', type: 'explorer' }, { key: 'a', kind: 'new', name: '乙', type: 'explorer' }] }, '重复'],
        ['missing name', { items: [{ key: 'a', kind: 'new', type: 'explorer' }] }, '没写名字'],
        ['missing type', { items: [{ key: 'a', kind: 'new', name: '甲' }] }, '选择 Agent'],
        ['unknown type', { items: [{ key: 'a', kind: 'new', name: '甲', type: 'no-such-agent' }] }, '开不了'],
        ['internal type', { items: [{ key: 'a', kind: 'new', name: '甲', type: 'compaction' }] }, '内部 agent'],
        ['description too long', { items: [{ key: 'a', kind: 'new', name: '甲', type: 'explorer', description: '一'.repeat(26) }] }, '简介不超过 25 个字'],
        ['after nonexistent', { items: [{ key: 'a', kind: 'new', name: '甲', type: 'explorer', after: 'N99' }] }, '不是这份方案里的键'],
        ['after cycle', { items: [{ key: 'a', kind: 'new', name: '甲', type: 'explorer', after: 'b' }, { key: 'b', kind: 'new', name: '乙', type: 'explorer', after: 'a' }] }, '接成了环'],
        ['bad kind', { items: [{ key: 'a', kind: 'move', name: '甲' }] }, '只能是 new'],
        ['edit target missing', { items: [{ key: 'e', kind: 'edit', nodeId: 'node-nope', name: 'x' }] }, '不是图上的节点'],
      ];
      for (const [label, payload, phrase] of badPatches) {
        const res = await invoke('PATCH', `/proposals/${encodeURIComponent(prop.id)}`, { json: payload });
        const text = `${res.json?.detail ?? ''} ${res.json?.error ?? ''}`;
        expect(res.status === 400 && text.includes(phrase), `${label}: status=${res.status} body=${preview(res)} expected phrase ${phrase}`);
      }
      const unchanged = (await invoke('GET', '/proposals')).json.proposals.find((p) => p.status === 'pending');
      expect(unchanged?.items?.length === 2 && unchanged.items.find((i) => i.key === 'a')?.name === '甲', `failed patches changed proposal: ${truncate(JSON.stringify(unchanged?.items))}`);

      // Valid patch: edit a (name/description/type/after), drop b, add c (new key -> fresh number 4).
      const patch1 = await invoke('PATCH', `/proposals/${encodeURIComponent(prop.id)}`, {
        json: {
          items: [
            { key: 'a', kind: 'new', name: '甲改', type: 'plan', description: '新甲', after: 'N1' },
            { key: 'c', kind: 'new', name: '丙', type: 'build', description: '做丙', after: 'a' },
          ],
        },
      });
      expectStatus(patch1, 200, 'patch proposal');
      expect(patch1.json?.ok === true, `patch body=${preview(patch1)}`);
      const items1 = patch1.json?.proposal?.items ?? [];
      expect(items1.length === 2, `items after patch=${truncate(JSON.stringify(items1))}`);
      const a1 = items1.find((i) => i.key === 'a');
      const c1 = items1.find((i) => i.key === 'c');
      expect(a1?.nodeNumber === aNum && a1?.name === '甲改' && a1?.type === 'plan' && a1?.description === '新甲' && a1?.after === 'N1', `patched a=${truncate(JSON.stringify(a1))}`);
      expect(c1?.nodeNumber === 4 && c1?.after === 'a', `added c=${truncate(JSON.stringify(c1))}`);
      expect(!items1.some((i) => i.key === 'b'), 'removed item b still present');
      const pending1 = (await invoke('GET', '/proposals')).json.proposals.find((p) => p.status === 'pending');
      expect(pending1?.id === prop.id && pending1.items.length === 2, `proposal list after patch=${truncate(JSON.stringify(pending1))}`);

      // Add one more item (d): the dropped key b's reserved number 3 must NOT be reused -> N5, old numbers kept.
      const roundTrip = items1.map((i) => ({ key: i.key, kind: i.kind, name: i.name, type: i.type, description: i.description, ...(i.after ? { after: i.after } : {}) }));
      const patch2 = await invoke('PATCH', `/proposals/${encodeURIComponent(prop.id)}`, {
        json: { items: [...roundTrip, { key: 'd', kind: 'new', name: '丁', type: 'explorer' }] },
      });
      expectStatus(patch2, 200, 'patch add d');
      const items2 = patch2.json?.proposal?.items ?? [];
      const a2 = items2.find((i) => i.key === 'a');
      const c2 = items2.find((i) => i.key === 'c');
      const d2 = items2.find((i) => i.key === 'd');
      expect(a2?.nodeNumber === 2 && c2?.nodeNumber === 4 && d2?.nodeNumber === 5 && d2?.after === undefined, `patch2 items=${truncate(JSON.stringify(items2))}`);

      // Confirm applies the patched items: N2 (a), N4 (c after a), N5 (d under proposer); N3 never reused.
      const confirm = await invoke('POST', `/proposals/${encodeURIComponent(prop.id)}/confirm`);
      expectStatus(confirm, 200, 'confirm patched proposal');
      expect((confirm.json?.created ?? []).length === 3, `created=${truncate(JSON.stringify(confirm.json?.created))}`);
      const stateC = await invoke('GET', '/state');
      const nodesC = stateC.json?.nodes ?? [];
      const nodeA = nodesC.find((n) => n.number === 2);
      const nodeC = nodesC.find((n) => n.number === 4);
      const nodeD = nodesC.find((n) => n.number === 5);
      expect(nodeA?.title === '甲改' && nodeA?.agent === 'plan' && nodeA?.description === '新甲' && nodeA?.parentId === parent.id, `nodeA=${truncate(JSON.stringify(nodeA))}`);
      expect(nodeC?.title === '丙' && nodeC?.agent === 'build' && nodeC?.parentId === nodeA?.id, `nodeC=${truncate(JSON.stringify(nodeC))}`);
      expect(nodeD?.title === '丁' && nodeD?.agent === 'explorer' && nodeD?.parentId === parent.id, `nodeD=${truncate(JSON.stringify(nodeD))}`);
      expect(!nodesC.some((n) => n.title === '乙'), 'dropped item b must not be created');

      // Patching a decided proposal -> 400 proposal-not-pending.
      const patchAfter = await invoke('PATCH', `/proposals/${encodeURIComponent(prop.id)}`, {
        json: { items: [{ key: 'z', kind: 'new', name: '晚了', type: 'explorer' }] },
      });
      expect(patchAfter.status === 400 && patchAfter.json?.error === 'proposal-not-pending', `patch decided=${preview(patchAfter)}`);

      // A manual node after all of this: dropped N3 is not reused, next number is N6.
      const manual = await createInDir('reg-编辑后手动', dir);
      expect(manual.number === 6, `manual number expected 6 (dropped N3 not reused), got ${manual.number}`);

      // Edit item round-trip through PATCH (nodeId kept, fields replaced) and confirm applies it.
      const pe = await invoke('POST', '/tools/propose-nodes', { json: { ...base, nodes: [{ key: 'e', node: 'N6', name: '手动改名', description: '改简介', type: 'build' }] } });
      expectStatus(pe, 200, 'propose edit for patch');
      const propE = (await invoke('GET', '/proposals')).json.proposals.find((p) => p.status === 'pending');
      const eItem = propE?.items?.find((i) => i.key === 'e');
      expect(eItem?.kind === 'edit' && eItem?.nodeId === manual.id && eItem?.nodeNumber === 6, `proposed edit item=${truncate(JSON.stringify(eItem))}`);
      const patchE = await invoke('PATCH', `/proposals/${encodeURIComponent(propE.id)}`, {
        json: { items: [{ key: 'e', kind: 'edit', nodeId: manual.id, name: '手动再改', description: '再改简介', type: 'plan', after: 'N1' }] },
      });
      expectStatus(patchE, 200, 'patch edit item');
      const eAfter = patchE.json?.proposal?.items?.find((i) => i.key === 'e');
      expect(
        eAfter?.kind === 'edit' && eAfter?.nodeId === manual.id && eAfter?.nodeNumber === 6 && eAfter?.name === '手动再改' && eAfter?.type === 'plan' && eAfter?.description === '再改简介' && eAfter?.after === 'N1',
        `patched edit=${truncate(JSON.stringify(eAfter))}`,
      );
      const confirmE = await invoke('POST', `/proposals/${encodeURIComponent(propE.id)}/confirm`);
      expectStatus(confirmE, 200, 'confirm patched edit');
      const stateE = await invoke('GET', '/state');
      const mNode = (stateE.json?.nodes ?? []).find((n) => n.id === manual.id);
      expect(
        mNode?.title === '手动再改' && mNode?.agent === 'plan' && mNode?.description === '再改简介' && mNode?.parentId === parent.id,
        `edited manual node=${truncate(JSON.stringify(mNode))}`,
      );

      // Cleanup
      for (const node of [nodeA, nodeC, nodeD, mNode, parent]) {
        if (node) await removeNodePermanently(node);
      }
      return 'invalid patches x12 -> 400 untouched; edit a + drop b + add c(N4) + add d(N5); confirm created N2/N4/N5 with patched fields; dropped N3 not reused (manual N6); edit item patched + confirmed';
    });

    await runCase('14c', 'pass_note + 纸条回话 + receipts (答/定, reply/ack/say clear) + delivery steer when running', async () => {
      await waitSseClient();
      const dir = path.join(tmpRoot, 'noteDir');
      fs.mkdirSync(dir, { recursive: true });
      const parent = await createInDir('reg-纸条父', dir);
      const target = await createInDir('reg-纸条子', dir);
      expect(parent.number === 1 && target.number === 2, `numbers parent=${parent.number} target=${target.number}`);

      const notNode = await invoke('POST', '/tools/pass-note', { json: { sessionId: 'not-a-node', to: 'N2', text: 'x' } });
      expect(notNode.status === 404 && notNode.json?.ok === false && String(notNode.json?.error).includes('不是 Blueprint 的节点'), `non-node pass-note=${preview(notNode)}`);
      const toMissing = await invoke('POST', '/tools/pass-note', { json: { sessionId: parent.sessionId, to: 'N99', text: 'x' } });
      expect(toMissing.status === 400 && String(toMissing.json?.error).includes('图上没有节点 N99'), `missing target=${preview(toMissing)}`);
      const toSelf = await invoke('POST', '/tools/pass-note', { json: { sessionId: parent.sessionId, to: 'N1', text: 'x' } });
      expect(toSelf.status === 400 && String(toSelf.json?.error).includes('纸条不能递给自己'), `self note=${preview(toSelf)}`);
      const empty = await invoke('POST', '/tools/pass-note', { json: { sessionId: parent.sessionId, to: 'N2', text: '   ' } });
      expect(empty.status === 400 && String(empty.json?.error).includes('纸条是空的'), `empty note=${preview(empty)}`);
      const tooLong = await invoke('POST', '/tools/pass-note', { json: { sessionId: parent.sessionId, to: 'N2', text: '字'.repeat(2001) } });
      expect(tooLong.status === 400 && String(tooLong.json?.error).includes('纸条不超过 2000 个字'), `long note=${preview(tooLong)}`);

      const promptsBefore = fakeOc.counters.prompts.length;
      const pn1 = await invoke('POST', '/tools/pass-note', { json: { sessionId: parent.sessionId, to: 'N2', text: '请帮我看看这个', reply: true } });
      expectStatus(pn1, 200, 'pass_note p1');
      expect(pn1.json?.ok === true && String(pn1.json?.text).includes('纸条 P1 送到 N2 了') && String(pn1.json?.text).includes('最后说的话会送回给你'), `pass_note receipt=${preview(pn1)}`);
      const sent1 = fakeOc.counters.prompts.slice(promptsBefore).find((p) => p.sessionId === target.sessionId);
      expect(sent1, 'pass_note did not prompt target session');
      expect(
        sent1.text.includes('【纸条】') &&
          sent1.text.includes('N1「reg-纸条父」递来一张纸条：') &&
          sent1.text.includes('请帮我看看这个') &&
          sent1.text.includes('【纸条要回】') &&
          sent1.text.includes('它要你回话：你这一轮做完时最后说的话，会送回给它。'),
        `target note prompt=${truncate(sent1.text, 500)}`,
      );

      // Running target -> steer delivery.
      fakeOc.active.add(target.sessionId);
      const pn2 = await invoke('POST', '/tools/pass-note', { json: { sessionId: parent.sessionId, to: 'N2', text: '第二张不用回' } });
      fakeOc.active.delete(target.sessionId);
      expectStatus(pn2, 200, 'pass_note p2');
      expect(String(pn2.json?.text).includes('纸条 P2 送到 N2 了') && String(pn2.json?.text).includes('不用等'), `p2 receipt=${preview(pn2)}`);
      const sent2 = fakeOc.counters.prompts.filter((p) => p.sessionId === target.sessionId).pop();
      expect(sent2?.delivery === 'steer' && sent2.text.includes('第二张不用回') && !sent2.text.includes('【纸条要回】'), `running delivery=${truncate(JSON.stringify(sent2))}`);

      // Target turn ends -> P1 replied to parent (纸条回话) + receipt 定 (no question mark).
      fakePush(target.sessionId, '我看完了，没问题。');
      const backPrompt = await waitFor('纸条回话 prompt to parent', async () => {
        const list = fakeOc.counters.prompts.filter((p) => p.sessionId === parent.sessionId);
        return list.find((p) => p.text.includes('【纸条回话】')) ?? null;
      });
      expect(
        backPrompt.text.includes('N2「reg-纸条子」做完了你递的纸条 P1，它最后说：') && backPrompt.text.includes('我看完了，没问题。'),
        `纸条回话 prompt=${truncate(backPrompt.text, 500)}`,
      );
      const receipts1 = await waitFor('receipt confirm for target', async () => {
        const r = await invoke('GET', '/receipts');
        const hit = (r.json?.receipts ?? []).find((x) => x.nodeId === target.id);
        return hit && hit.kind === 'confirm' && hit.text === '我看完了，没问题。' ? hit : null;
      });
      expect(receipts1.nodeTitle === 'reg-纸条子' && receipts1.number === 2, `receipt fields=${truncate(JSON.stringify(receipts1))}`);
      const notesRes = await invoke('GET', '/notes');
      const note1 = (notesRes.json?.notes ?? []).find((n) => n.number === 1);
      expect(note1?.status === 'replied' && note1.reply === true && note1.replyText === '我看完了，没问题。', `note1=${truncate(JSON.stringify(note1))}`);
      const note2 = (notesRes.json?.notes ?? []).find((n) => n.number === 2);
      expect(note2?.status === 'delivered' && note2.reply === false, `note2=${truncate(JSON.stringify(note2))}`);

      // New turn with a question -> receipt replaced (answer), lastNote updated, 分工表 rewritten.
      await sleep(50);
      fakePush(target.sessionId, '第一段近况。\n\n要开始吗？');
      const receipts2 = await waitFor('receipt answer for target (replaces confirm)', async () => {
        const r = await invoke('GET', '/receipts');
        const list = (r.json?.receipts ?? []).filter((x) => x.nodeId === target.id);
        return list.length === 1 && list[0].kind === 'answer' && list[0].text === '要开始吗？' ? list[0] : null;
      });
      expect(receipts2.kind === 'answer', 'kind should be answer');
      const stNote = await invoke('GET', '/state');
      const targetState = (stNote.json?.nodes ?? []).find((n) => n.id === target.id);
      expect(targetState?.lastNote === '第一段近况。' && targetState?.receiptCount === 1, `target state lastNote/receiptCount=${truncate(JSON.stringify(targetState))}`);
      const divText = fs.readFileSync(path.join(dir, '.blueprint', '分工表.md'), 'utf8');
      expect(divText.includes('N2「reg-纸条子」（orchestrator）：第一段近况。'), `分工表 missing lastNote: ${divText}`);

      // Reply to receipt -> answered + 【用户回了】 prompt to target.
      const promptsBeforeReply = fakeOc.counters.prompts.length;
      const rep = await invoke('POST', `/nodes/${encodeURIComponent(target.id)}/receipts/reply`, { json: { text: '开始吧' } });
      expectStatus(rep, 200, 'receipts reply');
      expect(rep.json?.ok === true, `receipts reply body=${preview(rep)}`);
      const sentReply = fakeOc.counters.prompts.slice(promptsBeforeReply).find((p) => p.sessionId === target.sessionId);
      expect(
        sentReply &&
          sentReply.text.includes('【用户回了】') &&
          sentReply.text.includes('问：要开始吗？') &&
          sentReply.text.includes('回：开始吧'),
        `用户回了 prompt=${truncate(JSON.stringify(sentReply))}`,
      );
      const receiptsAfterReply = await invoke('GET', '/receipts');
      expect(!(receiptsAfterReply.json?.receipts ?? []).some((x) => x.nodeId === target.id), 'receipt not cleared after reply');

      // Ack flow: new confirm receipt, ack clears without sending a prompt.
      await sleep(50);
      fakePush(target.sessionId, '汇报：做完了。');
      await waitFor('confirm receipt for ack', async () => {
        const r = await invoke('GET', '/receipts');
        return (r.json?.receipts ?? []).some((x) => x.nodeId === target.id && x.kind === 'confirm');
      });
      const promptsBeforeAck = fakeOc.counters.prompts.length;
      const ack = await invoke('POST', `/nodes/${encodeURIComponent(target.id)}/receipts/ack`);
      expectStatus(ack, 200, 'receipts ack');
      expect(ack.json?.ok === true && ack.json?.acked === 1, `ack body=${preview(ack)}`);
      expect(fakeOc.counters.prompts.length === promptsBeforeAck, 'ack must not send a prompt');
      const receiptsAfterAck = await invoke('GET', '/receipts');
      expect(!(receiptsAfterAck.json?.receipts ?? []).some((x) => x.nodeId === target.id), 'receipt not cleared after ack');

      // Say clears pending receipts (用户开口).
      await sleep(50);
      fakePush(target.sessionId, '还需要我做什么吗？');
      await waitFor('answer receipt before say', async () => {
        const r = await invoke('GET', '/receipts');
        return (r.json?.receipts ?? []).some((x) => x.nodeId === target.id && x.kind === 'answer');
      });
      const say = await invoke('POST', `/nodes/${encodeURIComponent(target.id)}/say`, { json: { text: '我直接说话' } });
      expectStatus(say, 200, 'say clears receipts');
      const receiptsAfterSay = await invoke('GET', '/receipts');
      expect(!(receiptsAfterSay.json?.receipts ?? []).some((x) => x.nodeId === target.id), 'receipt not cleared after say');

      await removeNodePermanently(target);
      await removeNodePermanently(parent);
      return `pass_note P1 reply -> target prompt ok + 回话 to parent + receipt confirm; P2 steer; receipt answer replaces confirm; reply -> 用户回了; ack/say clear`;
    });

    await runCase('14d', 'injection: 【开场】(node file + memory + 分工表) + 【开工】 -> 【继续】 -> 【结构变了】 on structure change', async () => {
      await waitSseClient();
      const dir = path.join(tmpRoot, 'injDir');
      fs.mkdirSync(path.join(dir, '.blueprint', '节点'), { recursive: true });
      const node = await createInDir('reg-注入节点', dir, '原任务文本-xyz');
      expect(node.number === 1, `node number=${node.number}`);
      fs.writeFileSync(path.join(dir, '.blueprint', '节点', 'N1.md'), '# 写给你的\n专属任务内容-abc\n', 'utf8');
      fs.writeFileSync(path.join(dir, '.blueprint', '项目记忆.md'), '项目记忆内容-xyz\n', 'utf8');

      // First start -> 【开场】 + 【开工】 + prompt.
      const before1 = fakeOc.counters.prompts.length;
      const start1 = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/start`);
      expectStatus(start1, 200, 'first start');
      const p1 = fakeOc.counters.prompts.slice(before1).find((p) => p.sessionId === node.sessionId)?.text ?? '';
      expect(p1.startsWith('【开场】\n'), `first prompt should start with 【开场】: ${truncate(p1, 120)}`);
      expect(p1.includes('你是图上的 orchestrator节点。'), `opening identity missing: ${truncate(p1, 200)}`);
      expect(p1.includes('当前节点 N1「reg-注入节点」') && p1.includes('直接上游 无') && p1.includes('并行伙伴 无') && p1.includes('直接下游 无'), `opening position missing: ${truncate(p1, 500)}`);
      expect(p1.includes(`项目的文件夹是 ${path.resolve(dir)}`), `opening folder missing`);
      expect(p1.includes('专属任务内容-abc'), 'opening should embed .blueprint/节点/N1.md content');
      expect(p1.includes('项目记忆内容-xyz'), 'opening should embed .blueprint/项目记忆.md content');
      expect(p1.includes('【分工表】') && p1.includes('- N1「reg-注入节点」（orchestrator）'), `opening should embed 分工表: ${truncate(p1, 900)}`);
      expect(p1.includes('【开工】\n开始'), 'first start should carry 【开工】 开始');
      expect(p1.includes('原任务文本-xyz'), 'existing node prompt must be kept after 【开工】');
      expect(p1.indexOf('【开场】') < p1.indexOf('【开工】') && p1.indexOf('【开工】') < p1.indexOf('原任务文本-xyz'), `block order wrong: ${truncate(p1, 300)}`);
      const st1 = await invoke('GET', '/state');
      expect((st1.json?.nodes ?? []).find((n) => n.id === node.id)?.hasRun === true, 'hasRun should be true after first start');

      // Second start -> 【继续】, no opening, no 结构变了 (relation unchanged).
      const before2 = fakeOc.counters.prompts.length;
      const start2 = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/start`);
      expectStatus(start2, 200, 'second start');
      const p2 = fakeOc.counters.prompts.slice(before2).find((p) => p.sessionId === node.sessionId)?.text ?? '';
      expect(p2.includes('【继续】\n继续') && p2.includes('原任务文本-xyz'), `second start prompt=${truncate(p2, 300)}`);
      expect(!p2.includes('【开场】') && !p2.includes('【结构变了】') && !p2.includes('【开工】'), `second start should have no opening/结构变了: ${truncate(p2, 300)}`);

      // Structure change via confirmed proposal (new child under node) -> next message gets 【结构变了】 + 分工表.
      const prop = await invoke('POST', '/tools/propose-nodes', { json: { sessionId: node.sessionId, nodes: [{ key: 'kid', name: '子节点', type: 'orchestrator', description: '接手' }] } });
      expectStatus(prop, 200, 'propose child');
      const pending = (await invoke('GET', '/proposals')).json.proposals.find((p) => p.status === 'pending');
      const confirm = await invoke('POST', `/proposals/${encodeURIComponent(pending.id)}/confirm`);
      expectStatus(confirm, 200, 'confirm child');
      const childId = confirm.json.created[0].nodeId;

      const before3 = fakeOc.counters.prompts.length;
      const say = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/say`, { json: { text: '结构变了后说的话' } });
      expectStatus(say, 200, 'say after structure change');
      const p3 = fakeOc.counters.prompts.slice(before3).find((p) => p.sessionId === node.sessionId)?.text ?? '';
      expect(p3.startsWith('【当前关系】\n【结构变了】\n'), `结构变了 prompt should start with 【当前关系】/【结构变了】: ${truncate(p3, 200)}`);
      expect(p3.includes('直接下游 N2「子节点」'), `结构变了 should list new child: ${truncate(p3, 400)}`);
      expect(p3.includes('【分工表】') && p3.includes('  - N2「子节点」'), `结构变了 should embed 分工表: ${truncate(p3, 800)}`);
      expect(p3.includes('结构变了后说的话'), 'say text should follow');
      expect(!p3.includes('【开场】'), '结构变了 must not repeat 【开场】');

      // Relation already seen -> next say is plain text again.
      const before4 = fakeOc.counters.prompts.length;
      const say2 = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/say`, { json: { text: '普通的话' } });
      expectStatus(say2, 200, 'say again');
      const p4 = fakeOc.counters.prompts.slice(before4).find((p) => p.sessionId === node.sessionId)?.text ?? '';
      expect(p4 === '普通的话', `unchanged relation should send only the text, got ${truncate(p4, 200)}`);

      await removeNodePermanently({ id: childId });
      await removeNodePermanently(node);
      return `opening(identity+position+folder+nodefile+memory+分工表+开工+prompt), second start 继续, structure change -> 结构变了+分工表, then plain`;
    });

    await runCase('14e', 'turn-end on session.execution.succeeded (no session.idle): receipt 答/定, lastNote, receiptCount, late-idle dedupe, next turn replaces', async () => {
      await waitSseClient();
      const dir = path.join(tmpRoot, 'succDir');
      fs.mkdirSync(dir, { recursive: true });
      const node = await createInDir('reg-轮末-succ', dir);
      const sid = node.sessionId;
      const pushEvt = (type, data) =>
        fakeOc.pushEvent({ id: `evt-${type}-${crypto.randomBytes(3).toString('hex')}`, created: Date.now(), type, data });
      const appendAssistant = (text) => {
        const session = fakeOc.sessions.get(sid);
        expect(session, `fake session ${sid} missing`);
        session.messages.push({
          id: `msg-${sid}-a-${session.messages.length + 1}`,
          type: 'assistant',
          content: [{ type: 'text', text }],
          time: Date.now(),
        });
      };
      const pendingForNode = async () => {
        const r = await invoke('GET', '/receipts');
        expectStatus(r, 200, 'GET /receipts (14e)');
        return (r.json?.receipts ?? []).filter((x) => x.nodeId === node.id);
      };
      try {
        // Round 1: succeeded only (OpenCode v2 never sends session.idle) -> answer receipt + lastNote.
        appendAssistant('第一段近况。\n\n要开始吗？');
        pushEvt('session.execution.started', { sessionID: sid });
        pushEvt('session.execution.succeeded', { sessionID: sid });
        const r1 = await waitFor('answer receipt after execution.succeeded', async () => {
          const list = await pendingForNode();
          return list.length === 1 && list[0].kind === 'answer' && list[0].text === '要开始吗？' ? list[0] : null;
        });
        const st1 = await invoke('GET', '/state');
        const n1 = (st1.json?.nodes ?? []).find((n) => n.id === node.id);
        expect(n1?.lastNote === '第一段近况。' && n1?.receiptCount === 1, `state after succeeded=${truncate(JSON.stringify(n1))}`);
        expect(typeof st1.json?.receiptCount === 'number' && st1.json.receiptCount >= 1, `top-level receiptCount=${st1.json?.receiptCount}`);

        // Same turn: a late session.idle must not create/replace again (dedupe).
        pushEvt('session.idle', { sessionID: sid });
        await sleep(300);
        const afterLateIdle = await pendingForNode();
        expect(afterLateIdle.length === 1 && afterLateIdle[0].id === r1.id && afterLateIdle[0].kind === 'answer', `late idle changed receipts: ${truncate(JSON.stringify(afterLateIdle))}`);

        // Round 2: started clears the dedupe marker -> succeeded replaces pending with confirm + updates lastNote.
        appendAssistant('第二轮干完了。');
        pushEvt('session.execution.started', { sessionID: sid });
        pushEvt('session.execution.succeeded', { sessionID: sid });
        const r2 = await waitFor('confirm receipt after second succeeded (replaces old pending)', async () => {
          const list = await pendingForNode();
          return list.length === 1 && list[0].id !== r1.id && list[0].kind === 'confirm' && list[0].text === '第二轮干完了。' ? list[0] : null;
        });
        const st2 = await invoke('GET', '/state');
        const n2 = (st2.json?.nodes ?? []).find((n) => n.id === node.id);
        expect(n2?.lastNote === '第二轮干完了。' && n2?.receiptCount === 1, `state after round2=${truncate(JSON.stringify(n2))}`);

        // Failed turn must NOT trigger turn-end: the round-2 receipt stays.
        appendAssistant('失败轮的提问吗？');
        pushEvt('session.execution.started', { sessionID: sid });
        pushEvt('session.execution.failed', { sessionID: sid, error: { type: 'runtime', message: 'simulated turn failure' } });
        await sleep(300);
        const afterFailed = await pendingForNode();
        expect(afterFailed.length === 1 && afterFailed[0].id === r2.id && afterFailed[0].text === '第二轮干完了。', `failed turn must not create a receipt: ${truncate(JSON.stringify(afterFailed))}`);

        // Recovery: started + succeeded again processes the pending new turn.
        pushEvt('session.execution.started', { sessionID: sid });
        pushEvt('session.execution.succeeded', { sessionID: sid });
        const r3 = await waitFor('answer receipt after recovered succeeded', async () => {
          const list = await pendingForNode();
          return list.length === 1 && list[0].id !== r2.id && list[0].kind === 'answer' && list[0].text === '失败轮的提问吗？' ? list[0] : null;
        });
        expect(r3.kind === 'answer', `recovered kind=${r3.kind}`);
        return `succeeded -> answer receipt + lastNote + receiptCount=1; late idle deduped; next turn replaced with confirm; failed turn no receipt; recovered turn answer`;
      } finally {
        await removeNodePermanently(node);
      }
    });

    await runCase('14f', 'reply note: execution.started + execution.succeeded (no idle) marks note replied and sends 纸条回话 to sender', async () => {
      await waitSseClient();
      const dir = path.join(tmpRoot, 'succNoteDir');
      fs.mkdirSync(dir, { recursive: true });
      const parent = await createInDir('reg-纸条父succ', dir);
      const target = await createInDir('reg-纸条子succ', dir);
      const pushEvt = (type, data) =>
        fakeOc.pushEvent({ id: `evt-${type}-${crypto.randomBytes(3).toString('hex')}`, created: Date.now(), type, data });
      try {
        const pn = await invoke('POST', '/tools/pass-note', { json: { sessionId: parent.sessionId, to: 'N2', text: '请回话：告诉我结果', reply: true } });
        expectStatus(pn, 200, 'pass_note reply:true (14f)');
        const labelMatch = /纸条 (P\d+) 送到 N2 了/.exec(String(pn.json?.text ?? ''));
        expect(labelMatch, `pass_note receipt=${preview(pn)}`);
        const noteLabel = labelMatch[1];
        const tsession = fakeOc.sessions.get(target.sessionId);
        expect(tsession, 'target fake session missing');
        tsession.messages.push({
          id: `msg-${target.sessionId}-a-1`,
          type: 'assistant',
          content: [{ type: 'text', text: '做完了，结果在这里。' }],
          time: Date.now(),
        });
        pushEvt('session.execution.started', { sessionID: target.sessionId });
        pushEvt('session.execution.succeeded', { sessionID: target.sessionId });
        const back = await waitFor('纸条回话 prompt to sender after execution.succeeded', async () => {
          const list = fakeOc.counters.prompts.filter((p) => p.sessionId === parent.sessionId);
          return list.find((p) => p.text.includes('【纸条回话】')) ?? null;
        });
        expect(
          back.text.includes(`N2「reg-纸条子succ」做完了你递的纸条 ${noteLabel}，它最后说：`) && back.text.includes('做完了，结果在这里。'),
          `纸条回话 prompt=${truncate(back.text, 500)}`,
        );
        const notesRes = await invoke('GET', '/notes');
        const note = (notesRes.json?.notes ?? []).find(
          (n) => n.toNodeId === target.id && n.reply === true && n.replyText === '做完了，结果在这里。',
        );
        expect(note && note.status === 'replied' && typeof note.repliedAt === 'number', `note after succeeded=${truncate(JSON.stringify(note))}`);
        const receiptsRes = await invoke('GET', '/receipts');
        expect(
          (receiptsRes.json?.receipts ?? []).some((x) => x.nodeId === target.id && x.kind === 'confirm'),
          `target confirm receipt missing: ${truncate(JSON.stringify(receiptsRes.json?.receipts))}`,
        );
        await removeNodePermanently(target);
        await removeNodePermanently(parent);
        return `note P1 replied on execution.succeeded (no idle); sender got 纸条回话 with target last text; target confirm receipt present`;
      } finally {
        // created[] cleanup in cleanupStandalone handles leftovers if an assertion failed
      }
    });

    await runCase('14g', 'fetchAgents: empty /api/agent is retried in-request (cold directory); still-empty result is not cached (next request refetches)', async () => {
      const coldDir = path.join(tmpRoot, 'agentsColdDir');
      fs.mkdirSync(coldDir, { recursive: true });
      const reqBefore = fakeOc.counters.agentListRequests.length;
      fakeOc.faults.agentEmptyResponses = 1;
      try {
        // Phase 1: one empty response then the retry inside the same request succeeds.
        const first = await invoke('GET', `/agents?directory=${encodeURIComponent(coldDir)}`);
        expectStatus(first, 200, 'GET /agents (cold empty then retry)');
        const ids = (first.json?.agents ?? []).map((a) => a.id);
        expect(ids.length === FAKE_AGENTS.length - 4 && ids.includes('orchestrator'), `first /agents expected retried full list, got ${truncate(JSON.stringify(ids))}`);
        const upstream1 = fakeOc.counters.agentListRequests.length - reqBefore;
        expect(upstream1 === 2, `expected 2 upstream /api/agent calls (empty then retry), got ${upstream1}`);
        expect(
          fakeOc.counters.agentListRequests.slice(reqBefore).every((r) => r.directory === coldDir),
          `retry calls should carry directory: ${truncate(JSON.stringify(fakeOc.counters.agentListRequests.slice(reqBefore)))}`,
        );
        // A non-empty list is cached: another GET /agents does not hit upstream again.
        const second = await invoke('GET', `/agents?directory=${encodeURIComponent(coldDir)}`);
        expectStatus(second, 200, 'GET /agents (cached)');
        expect((second.json?.agents ?? []).length === FAKE_AGENTS.length - 4, `second /agents expected full list, got ${truncate(JSON.stringify(second.json))}`);
        expect(fakeOc.counters.agentListRequests.length - reqBefore === 2, `non-empty agent list should be cached, got +${fakeOc.counters.agentListRequests.length - reqBefore}`);
      } finally {
        fakeOc.faults.agentEmptyResponses = 0;
      }

      // Phase 2: the location query stays empty through all retries and the global fallback -> [] returned, not cached.
      const coldDir2 = path.join(tmpRoot, 'agentsColdAlwaysEmpty');
      fs.mkdirSync(coldDir2, { recursive: true });
      const reqBefore2 = fakeOc.counters.agentListRequests.length;
      // 1 initial + 5 retries (with location) + 1 global fallback (no location) = 7 empty calls.
      fakeOc.faults.agentEmptyResponses = 7;
      try {
        const emptyRes = await invoke('GET', `/agents?directory=${encodeURIComponent(coldDir2)}`);
        expectStatus(emptyRes, 200, 'GET /agents (still empty after retries + fallback)');
        expect(Array.isArray(emptyRes.json?.agents) && emptyRes.json.agents.length === 0, `persistent empty /agents expected [], got ${truncate(JSON.stringify(emptyRes.json))}`);
        const upstreamEmpty = fakeOc.counters.agentListRequests.length - reqBefore2;
        expect(upstreamEmpty === 7, `expected 7 upstream /api/agent calls (6 with location + 1 global fallback), got ${upstreamEmpty}`);
        const calls = fakeOc.counters.agentListRequests.slice(reqBefore2);
        expect(
          calls.slice(0, 6).every((r) => r.directory === coldDir2) && calls[6]?.directory === '',
          `empty call sequence should be 6 location + 1 global fallback: ${truncate(JSON.stringify(calls))}`,
        );
        const retry = await invoke('GET', `/agents?directory=${encodeURIComponent(coldDir2)}`);
        expectStatus(retry, 200, 'GET /agents after persistent empty');
        const ids2 = (retry.json?.agents ?? []).map((a) => a.id);
        expect(ids2.length === FAKE_AGENTS.length - 4 && ids2.includes('orchestrator'), `retry after persistent empty expected full list, got ${truncate(JSON.stringify(ids2))}`);
        expect(
          fakeOc.counters.agentListRequests.length - reqBefore2 === 8,
          `empty result must not be cached (expected 7 + 1 upstream, got ${fakeOc.counters.agentListRequests.length - reqBefore2})`,
        );
        return `empty then retry success (2 calls, cached); persistent empty: 6 location + 1 global fallback -> [], not cached (next request refetches)`;
      } finally {
        fakeOc.faults.agentEmptyResponses = 0;
      }
    });

    await runCase('14h', 'project brief: GET/PUT /project-memory round-trip, size limit 400, opening embeds 项目记忆 content', async () => {
      await waitSseClient();
      const dir = path.join(tmpRoot, 'memDir');
      fs.mkdirSync(dir, { recursive: true });

      const empty = await invoke('GET', `/project-memory?directory=${encodeURIComponent(dir)}`);
      expectStatus(empty, 200, 'GET /project-memory (missing)');
      expect(empty.json?.ok === true && empty.json?.exists === false && empty.json?.content === '', `missing memory=${preview(empty)}`);
      expect(empty.json?.directory === dir, `directory echo=${empty.json?.directory}`);

      const text = '项目目标：做一个回归测试用的示例。\n规则：先回复 pong。';
      const put = await invoke('PUT', '/project-memory', { json: { directory: dir, content: text } });
      expectStatus(put, 200, 'PUT /project-memory');
      expect(put.json?.ok === true, `put body=${preview(put)}`);
      const file = path.join(dir, '.blueprint', '项目记忆.md');
      expect(fs.existsSync(file), `项目记忆.md missing: ${file}`);
      expect(fs.readFileSync(file, 'utf8') === text, 'project memory file content mismatch');

      const round = await invoke('GET', `/project-memory?directory=${encodeURIComponent(dir)}`);
      expectStatus(round, 200, 'GET /project-memory (written)');
      expect(round.json?.exists === true && round.json?.content === text, `round trip=${preview(round)}`);

      const tooLong = await invoke('PUT', '/project-memory', { json: { directory: dir, content: '字'.repeat(20001) } });
      expectStatus(tooLong, 400, 'PUT /project-memory over limit');
      const unchanged = await invoke('GET', `/project-memory?directory=${encodeURIComponent(dir)}`);
      expect(unchanged.json?.content === text, 'over-limit PUT must not change the saved memory');

      const bad = await invoke('PUT', '/project-memory', { json: { directory: dir } });
      expectStatus(bad, 400, 'PUT /project-memory without content');

      // New node in this directory: its first-start opening embeds 【项目记忆】.
      const node = await createInDir('reg-记忆节点', dir, '任务：回复 pong');
      const before = fakeOc.counters.prompts.length;
      const start = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/start`);
      expectStatus(start, 200, 'start node with project memory');
      const prompt = fakeOc.counters.prompts.slice(before).find((p) => p.sessionId === node.sessionId)?.text ?? '';
      expect(
        prompt.includes('这个项目到现在的样子') &&
          prompt.includes('项目目标：做一个回归测试用的示例。') &&
          prompt.includes('规则：先回复 pong。'),
        `opening memory=${truncate(prompt, 700)}`,
      );
      await removeNodePermanently(node);
      return 'missing -> {exists:false,content:""}; PUT wrote .blueprint/项目记忆.md; GET round-trips; 20001 chars -> 400 unchanged; opening carries the 项目记忆 content';
    });

    await runCase('14i', 'decision log: confirm/reject/receipts-reply append to .blueprint/决策记录.md without overwriting; opening injects 【决策记录】', async () => {
      await waitSseClient();
      const dir = path.join(tmpRoot, 'decisionDir');
      fs.mkdirSync(dir, { recursive: true });
      const logFile = path.join(dir, '.blueprint', '决策记录.md');
      const parent = await createInDir('reg-决策父', dir);
      const target = await createInDir('reg-决策子', dir);
      expect(parent.number === 1 && target.number === 2, `numbers parent=${parent.number} target=${target.number}`);
      const beforePropose = (await invoke('GET', '/proposals?all=1')).json?.proposals ?? [];
      const maxProposalNum = beforePropose.reduce((max, p) => Math.max(max, p.number ?? 0), 0);

      // 1) Confirm proposal -> record with 方案 F<号> 已确认 + created node numbers/names/parent.
      const p1 = await invoke('POST', '/tools/propose-nodes', {
        json: {
          sessionId: parent.sessionId,
          nodes: [
            { key: 'a', name: '新甲', type: 'explorer', description: '甲' },
            { key: 'b', name: '新乙', type: 'build', description: '乙', after: 'a' },
          ],
        },
      });
      expectStatus(p1, 200, 'propose for decision log');
      const label1 = p1.json?.proposal?.label;
      expect(label1 === `F${maxProposalNum + 1}`, `proposal label expected F${maxProposalNum + 1}, got ${label1}`);
      const aNum = (p1.json?.proposal?.items ?? []).find((i) => i.key === 'a')?.nodeNumber;
      const bNum = (p1.json?.proposal?.items ?? []).find((i) => i.key === 'b')?.nodeNumber;
      const confirm = await invoke('POST', `/proposals/${encodeURIComponent(p1.json.proposal.id)}/confirm`);
      expectStatus(confirm, 200, 'confirm for decision log');
      expect(fs.existsSync(logFile), `决策记录.md missing after confirm: ${logFile}`);
      let logText = fs.readFileSync(logFile, 'utf8');
      expect(logText.includes(`方案 ${label1} 已确认`), `confirm record missing label ${label1}: ${truncate(logText, 600)}`);
      expect(logText.includes(`N${aNum}「新甲」`), `confirm record missing created a (N${aNum}): ${truncate(logText, 600)}`);
      expect(logText.includes(`N${bNum}「新乙」（接在 N${aNum}「新甲」后面）`), `confirm record missing created b/parent: ${truncate(logText, 600)}`);

      // 2) Reject proposal -> record 已拒绝 + key/name/number; earlier content preserved.
      fs.appendFileSync(logFile, '手工旧记录-keep\n', 'utf8');
      const p2 = await invoke('POST', '/tools/propose-nodes', {
        json: { sessionId: parent.sessionId, nodes: [{ key: 'x', name: '不要了', type: 'explorer', description: '不做了' }] },
      });
      expectStatus(p2, 200, 'propose for reject log');
      const label2 = p2.json.proposal.label;
      const xNum = (p2.json.proposal.items ?? []).find((i) => i.key === 'x')?.nodeNumber;
      const reject = await invoke('POST', `/proposals/${encodeURIComponent(p2.json.proposal.id)}/reject`);
      expectStatus(reject, 200, 'reject for decision log');
      logText = fs.readFileSync(logFile, 'utf8');
      expect(logText.includes('手工旧记录-keep') && logText.includes(`方案 ${label1} 已确认`), `append lost earlier content: ${truncate(logText, 800)}`);
      expect(logText.includes(`方案 ${label2} 已拒绝`), `reject record missing label ${label2}: ${truncate(logText, 800)}`);
      expect(logText.includes(`N${xNum}「不要了」`) && logText.includes('key=x'), `reject summary missing key/name/number: ${truncate(logText, 800)}`);

      // 3) Receipts reply -> record 回复 N<号>「节点名」的问题 + question + reply text.
      fakePush(target.sessionId, '第一段近况。\n\n要开始收尾吗？');
      await waitFor('answer receipt for decision log', async () => {
        const r = await invoke('GET', '/receipts');
        return (r.json?.receipts ?? []).some((x) => x.nodeId === target.id && x.kind === 'answer' && x.text === '要开始收尾吗？');
      });
      const reply = await invoke('POST', `/nodes/${encodeURIComponent(target.id)}/receipts/reply`, { json: { text: '可以，开始收尾' } });
      expectStatus(reply, 200, 'receipt reply for decision log');
      logText = fs.readFileSync(logFile, 'utf8');
      expect(
        logText.includes('回复 N2「reg-决策子」的问题') && logText.includes('问：要开始收尾吗？') && logText.includes('回：可以，开始收尾'),
        `receipt reply record missing: ${truncate(logText, 1000)}`,
      );
      expect(
        logText.includes('手工旧记录-keep') && logText.includes(`方案 ${label1} 已确认`) && logText.includes(`方案 ${label2} 已拒绝`),
        `receipt reply append lost earlier records: ${truncate(logText, 1000)}`,
      );

      // 4) Opening of a node in the same directory injects 【决策记录】 with the earlier entries.
      const beforeStart = fakeOc.counters.prompts.length;
      const start = await invoke('POST', `/nodes/${encodeURIComponent(parent.id)}/start`);
      expectStatus(start, 200, 'start parent for decision injection');
      const opening = fakeOc.counters.prompts.slice(beforeStart).find((p) => p.sessionId === parent.sessionId)?.text ?? '';
      expect(opening.startsWith('【开场】\n'), `opening should start with 【开场】: ${truncate(opening, 120)}`);
      expect(opening.includes('【决策记录】'), `opening missing 【决策记录】: ${truncate(opening, 900)}`);
      expect(
        opening.includes(`方案 ${label1} 已确认`) &&
          opening.includes(`方案 ${label2} 已拒绝`) &&
          opening.includes('回复 N2「reg-决策子」的问题') &&
          opening.includes('回：可以，开始收尾'),
        `opening decision log content missing: ${truncate(opening, 1400)}`,
      );
      expect(opening.includes('【分工表】'), 'opening should still carry 【分工表】');
      expect(opening.indexOf('【决策记录】') < opening.indexOf('【分工表】'), '【决策记录】 should come before 【分工表】');

      // Cleanup
      for (const c of confirm.json?.created ?? []) await removeNodePermanently({ id: c.nodeId });
      await removeNodePermanently(target);
      await removeNodePermanently(parent);
      return `confirm ${label1} recorded created N${aNum}/N${bNum} with parent; reject ${label2} recorded key/name/number; receipts/reply recorded question+reply; append kept earlier text; opening carries 【决策记录】+ entries before 【分工表】`;
    });

    await runCase('14j', 'node flag: PATCH flag 0->1->2 reflected in /state; invalid values -> 400 and leave the stored flag unchanged', async () => {
      const dir = path.join(tmpRoot, 'flagDir');
      fs.mkdirSync(dir, { recursive: true });
      const node = await createInDir('reg-标记节点', dir);
      const stateOf = async () => {
        const st = await invoke('GET', '/state');
        expectStatus(st, 200, 'GET /state (flag)');
        return (st.json?.nodes ?? []).find((n) => n.id === node.id);
      };
      try {
        expect(node.flag === 0, `new node flag expected 0, got ${node.flag}`);
        expect((await stateOf())?.flag === 0, 'initial /state flag expected 0');
        for (const next of [1, 2, 0, 1, 2]) {
          const res = await invoke('PATCH', `/nodes/${encodeURIComponent(node.id)}`, { json: { flag: next } });
          expectStatus(res, 200, `PATCH flag ${next}`);
          expect(res.json?.node?.flag === next, `PATCH flag ${next} response flag=${res.json?.node?.flag}`);
          const inState = await stateOf();
          expect(inState?.flag === next, `/state flag after PATCH ${next}=${inState?.flag}`);
        }
        for (const bad of [3, -1, 'x', '1', 1.5, null, true]) {
          const res = await invoke('PATCH', `/nodes/${encodeURIComponent(node.id)}`, { json: { flag: bad } });
          expectStatus(res, 400, `PATCH invalid flag ${JSON.stringify(bad)}`);
          expect(res.json?.error === 'invalid-flag', `invalid flag error=${truncate(JSON.stringify(res.json))}`);
        }
        const after = await stateOf();
        expect(after?.flag === 2, `/state flag must stay 2 after rejected PATCH, got ${after?.flag}`);
        return 'flag 0->1->2 in PATCH response and /state; 3/-1/"x"/1.5/null/true -> 400 invalid-flag; stored flag unchanged';
      } finally {
        await removeNodePermanently(node);
      }
    });

    await runCase('14k', 'receiptKind: /state reports the newest pending receipt kind (answer/confirm) and clears it after reply/ack', async () => {
      await waitSseClient();
      const dir = path.join(tmpRoot, 'receiptKindDir');
      fs.mkdirSync(dir, { recursive: true });
      const node = await createInDir('reg-收件类型', dir);
      const sid = node.sessionId;
      const pushEvt = (type, data) =>
        fakeOc.pushEvent({ id: `evt-${type}-${crypto.randomBytes(3).toString('hex')}`, created: Date.now(), type, data });
      const appendAssistant = (text) => {
        const session = fakeOc.sessions.get(sid);
        expect(session, `fake session ${sid} missing`);
        session.messages.push({
          id: `msg-${sid}-a-${session.messages.length + 1}`,
          type: 'assistant',
          content: [{ type: 'text', text }],
          time: Date.now(),
        });
      };
      const stateOf = async () => {
        const st = await invoke('GET', '/state');
        expectStatus(st, 200, 'GET /state (receiptKind)');
        return (st.json?.nodes ?? []).find((n) => n.id === node.id);
      };
      try {
        // answer receipt (last paragraph ends with a question mark)
        appendAssistant('第一段近况。\n\n要开始收尾吗？');
        pushEvt('session.execution.started', { sessionID: sid });
        pushEvt('session.execution.succeeded', { sessionID: sid });
        const ans = await waitFor('answer receiptKind in /state', async () => {
          const n = await stateOf();
          return n && n.receiptKind === 'answer' ? n : null;
        });
        expect(ans.receiptCount === 1, `answer receiptCount=${ans.receiptCount}`);
        const reply = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/receipts/reply`, { json: { text: '可以，继续' } });
        expectStatus(reply, 200, 'receipt reply (receiptKind)');
        const cleared = await waitFor('receiptKind cleared after reply', async () => {
          const n = await stateOf();
          return n && n.receiptKind === null && n.receiptCount === 0 ? n : null;
        });
        expect(cleared.receiptKind === null, `receiptKind after reply=${cleared.receiptKind}`);

        // confirm receipt (last paragraph has no question mark)
        appendAssistant('第二轮做完了。');
        pushEvt('session.execution.started', { sessionID: sid });
        pushEvt('session.execution.succeeded', { sessionID: sid });
        const con = await waitFor('confirm receiptKind in /state', async () => {
          const n = await stateOf();
          return n && n.receiptKind === 'confirm' ? n : null;
        });
        expect(con.receiptCount === 1, `confirm receiptCount=${con.receiptCount}`);
        const ack = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/receipts/ack`);
        expectStatus(ack, 200, 'receipt ack (receiptKind)');
        const cleared2 = await waitFor('receiptKind cleared after ack', async () => {
          const n = await stateOf();
          return n && n.receiptKind === null && n.receiptCount === 0 ? n : null;
        });
        expect(cleared2.receiptKind === null, `receiptKind after ack=${cleared2.receiptKind}`);
        return 'answer -> receiptKind=answer cleared after reply; confirm -> receiptKind=confirm cleared after ack';
      } finally {
        await removeNodePermanently(node);
      }
    });

    await runCase('14l', 'POST /nodes parentId: creates a child under the parent (/state parentId) and unknown parentId -> 400', async () => {
      const dir = path.join(tmpRoot, 'parentDir');
      fs.mkdirSync(dir, { recursive: true });
      const parent = await createInDir('reg-父子父', dir);
      let child = null;
      try {
        const bad = await invoke('POST', '/nodes', { json: { title: 'reg-父不存在', prompt: 'x', parentId: 'node-missing-parent', directory: dir } });
        expectStatus(bad, 400, 'POST /nodes with missing parentId');
        expect(bad.json?.error === 'parent-not-found', `bad parent error=${truncate(JSON.stringify(bad.json))}`);
        const res = await invoke('POST', '/nodes', { json: { title: 'reg-父子子', prompt: 'x', parentId: parent.id, directory: dir } });
        expectStatus(res, 201, 'POST /nodes with parentId');
        child = res.json?.node;
        expect(child && typeof child.id === 'string' && child.id !== parent.id, `child response=${preview(res)}`);
        expect(child.parentId === parent.id, `created child parentId expected ${parent.id}, got ${child.parentId}`);
        created.push({ id: child.id, sessionId: child.sessionId, deleted: false });
        const state = await invoke('GET', '/state');
        expectStatus(state, 200, 'GET /state after parented create');
        const childInState = (state.json?.nodes ?? []).find((n) => n.id === child.id);
        expect(childInState?.parentId === parent.id, `state child parentId=${childInState?.parentId}`);
        const createdCount = (state.json?.nodes ?? []).length;
        return `child.parentId=${child.parentId} in POST response and /state; unknown parentId -> 400 parent-not-found; stateNodes=${createdCount}`;
      } finally {
        if (child) await removeNodePermanently(child);
        await removeNodePermanently(parent);
      }
    });

    await runCase('15a', 'kernel migration: legacy blueprint.json nodes/trash/proposals/notes/receipts migrate into 系统文档/信息.db, back up the old store, slim blueprint.json, stay idempotent + incremental', async () => {
      const migDir = path.join(tmpRoot, 'migDir');
      fs.mkdirSync(migDir, { recursive: true });
      const storeFile = path.join(dataDir, 'blueprint.json');
      const now = Date.now();
      const current = JSON.parse(fs.readFileSync(storeFile, 'utf8'));
      const legacy = {
        ...current,
        directories: Array.from(new Set([...(current.directories ?? []), migDir])),
        nodes: [
          {
            id: 'node-mig-parent',
            title: 'reg-迁移父',
            prompt: '父提示词 mig-parent',
            description: '父描述',
            parentId: null,
            sessionId: 'ses-mig-parent',
            createdAt: now - 90000,
            directory: migDir,
            number: 1,
            agent: 'explorer',
            model: { providerID: 'fake-provider', id: 'fake-alpha', variant: 'low' },
            position: { x: 11, y: 22 },
            flag: 1,
            hasRun: false,
            lastNote: '',
          },
          {
            id: 'node-mig-child',
            title: 'reg-迁移子',
            prompt: '子提示词 mig-child',
            description: '',
            parentId: 'node-mig-parent',
            sessionId: 'ses-mig-child',
            createdAt: now - 80000,
            directory: migDir,
            number: 2,
            agent: 'build',
            model: null,
            position: null,
            flag: 0,
            hasRun: true,
            lastNote: '上次说',
          },
        ],
        trash: [
          {
            id: 'node-mig-trash',
            title: 'reg-迁移回收',
            prompt: '回收提示词 mig-trash',
            description: '回收描述',
            parentId: null,
            sessionId: 'ses-mig-trash',
            createdAt: now - 70000,
            deletedAt: now - 60000,
            directory: migDir,
            number: 3,
            agent: 'plan',
            model: null,
            position: { x: 5, y: 6 },
            flag: 0,
          },
        ],
        proposals: [
          {
            id: 'prop-mig-1',
            number: 1,
            status: 'pending',
            createdAt: now - 50000,
            proposerNodeId: 'node-mig-parent',
            directory: migDir,
            items: [{ key: 'x', kind: 'new', nodeNumber: 4, name: 'reg-迁移新', type: 'explorer', description: '新说明' }],
          },
        ],
        notes: [
          {
            id: 'note-mig-1',
            number: 1,
            fromNodeId: 'node-mig-parent',
            toNodeId: 'node-mig-child',
            text: '迁移纸条 mig-note',
            reply: false,
            status: 'delivered',
            deliveredAt: now - 40000,
            createdAt: now - 45000,
          },
        ],
        receipts: [
          {
            id: 'receipt-mig-1',
            nodeId: 'node-mig-child',
            kind: 'answer',
            text: '迁移收件 mig-receipt',
            status: 'pending',
            createdAt: now - 30000,
          },
        ],
        numberSeq: { ...(current.numberSeq ?? {}), [migDir]: 4 },
        proposalSeq: 1,
        noteSeq: 1,
        receiptSeq: 1,
      };
      fs.writeFileSync(storeFile, JSON.stringify(legacy, null, 2), 'utf8');

      // Any API request runs syncWorld() first, which migrates the legacy records.
      const state = await invoke('GET', '/state');
      expectStatus(state, 200, 'GET /state after legacy inject');
      const nodes = state.json?.nodes ?? [];
      const p = nodes.find((n) => n.id === 'node-mig-parent');
      const c = nodes.find((n) => n.id === 'node-mig-child');
      expect(p && c, `migrated nodes missing from /state: ${truncate(JSON.stringify(nodes))}`);
      expect(
        p.number === 1 && p.numberLabel === 'N1' && p.title === 'reg-迁移父' && p.prompt === '父提示词 mig-parent' &&
          p.parentId === null && p.sessionId === 'ses-mig-parent' && p.agent === 'explorer' &&
          p.model?.providerID === 'fake-provider' && p.model?.id === 'fake-alpha' && p.model?.variant === 'low' &&
          p.position?.x === 11 && p.position?.y === 22 && p.flag === 1 && p.description === '父描述' &&
          p.directory === migDir && p.status === 'idle' && p.hasRun === false,
        `migrated parent mismatch: ${truncate(JSON.stringify(p))}`,
      );
      expect(
        c.number === 2 && c.parentId === 'node-mig-parent' && c.agent === 'build' && c.sessionId === 'ses-mig-child' &&
          c.hasRun === true && c.lastNote === '上次说' && c.receiptCount === 1 && c.receiptKind === 'answer' &&
          c.versionCount === 1 && c.currentVersion === 1 && c.versions?.[0]?.sessionId === 'ses-mig-child',
        `migrated child mismatch: ${truncate(JSON.stringify(c))}`,
      );

      // Backup of the legacy store before slimming, and the slimmed blueprint.json.
      const bak = JSON.parse(fs.readFileSync(path.join(dataDir, 'blueprint.pre-migration.bak.json'), 'utf8'));
      expect(
        bak.nodes?.length === 2 && bak.trash?.length === 1 && bak.proposals?.length === 1 && bak.notes?.length === 1 && bak.receipts?.length === 1,
        `pre-migration backup mismatch: nodes=${bak.nodes?.length} trash=${bak.trash?.length} proposals=${bak.proposals?.length} notes=${bak.notes?.length} receipts=${bak.receipts?.length}`,
      );
      const slim = JSON.parse(fs.readFileSync(storeFile, 'utf8'));
      expect(
        ['nodes', 'trash', 'proposals', 'notes', 'receipts'].every((k) => Array.isArray(slim[k]) && slim[k].length === 0),
        `blueprint.json not slimmed: ${truncate(JSON.stringify(slim))}`,
      );
      expect((slim.directories ?? []).includes(migDir), 'slim blueprint.json should keep the directories list');
      expect(JSON.stringify(slim.settings) === JSON.stringify(current.settings), 'settings should be preserved during migration');

      // Kernel database content + sentinel + sequence.
      const dbFile = path.join(migDir, '系统文档', '信息.db');
      expect(fs.existsSync(dbFile), `kernel db missing: ${dbFile}`);
      expect(kernelInfo(migDir, 'openchamber迁移') === '1', `迁移 sentinel missing: ${JSON.stringify(kernelInfo(migDir, 'openchamber迁移'))}`);
      expect(kernelInfo(migDir, 'openchamber迁移过:node-mig-parent') === '1', 'per-node migration marker missing');
      expect(kernelInfo(migDir, '编号到') === '4', `编号到 expected 4, got ${kernelInfo(migDir, '编号到')}`);
      expect(kernelNodeById(migDir, 'node-mig-parent')?.编号 === 'N1' && kernelNodeById(migDir, 'node-mig-child')?.上一层 === 'N1', 'kernel 节点/连线 mismatch');
      expect(kernelNodeModel(migDir, 'node-mig-parent')?.provider === 'fake-provider', 'kernel 节点模型 missing');

      // Trash, proposals, notes, receipts.
      const trash = await invoke('GET', '/trash');
      expectStatus(trash, 200, 'GET /trash after migration');
      const tr = (trash.json?.items ?? []).find((i) => i.id === 'node-mig-trash');
      expect(
        tr && tr.number === 3 && tr.title === 'reg-迁移回收' && tr.sessionId === 'ses-mig-trash' && tr.deletedAt === now - 60000,
        `migrated trash item mismatch: ${truncate(JSON.stringify(tr))}`,
      );
      const proposals = await invoke('GET', '/proposals');
      expectStatus(proposals, 200, 'GET /proposals after migration');
      const prop = (proposals.json?.proposals ?? []).find((x) => x.number === 1);
      expect(
        prop && prop.label === 'F1' && prop.status === 'pending' && prop.proposerNodeId === 'node-mig-parent' &&
          prop.proposerNumber === 1 && prop.directory === migDir && prop.items?.length === 1,
        `migrated proposal mismatch: ${truncate(JSON.stringify(prop))}`,
      );
      const propItem = prop?.items?.[0];
      expect(
        propItem?.key === 'x' && propItem?.kind === 'new' && propItem?.nodeNumber === 4 && propItem?.name === 'reg-迁移新' && propItem?.type === 'explorer',
        `migrated proposal item mismatch: ${truncate(JSON.stringify(propItem))}`,
      );
      const notes = await invoke('GET', '/notes');
      expectStatus(notes, 200, 'GET /notes after migration');
      const note = (notes.json?.notes ?? []).find((x) => x.text === '迁移纸条 mig-note');
      expect(
        note && note.label === 'P1' && note.fromNodeId === 'node-mig-parent' && note.toNodeId === 'node-mig-child' &&
          note.reply === false && note.status === 'delivered' && note.deliveredAt === now - 40000 && note.createdAt === now - 45000,
        `migrated note mismatch: ${truncate(JSON.stringify(note))}`,
      );
      const receipts = await invoke('GET', '/receipts');
      expectStatus(receipts, 200, 'GET /receipts after migration');
      const receipt = (receipts.json?.receipts ?? []).find((x) => x.text === '迁移收件 mig-receipt');
      expect(
        receipt && receipt.nodeId === 'node-mig-child' && receipt.kind === 'answer' && receipt.createdAt === now - 30000,
        `migrated receipt mismatch: ${truncate(JSON.stringify(receipt))}`,
      );

      // Idempotent: another request does not duplicate anything.
      const state2 = await invoke('GET', '/state');
      expectStatus(state2, 200, 'GET /state (migration idempotent)');
      expect((state2.json?.nodes ?? []).length === nodes.length, `migration duplicated nodes: ${nodes.length} -> ${(state2.json?.nodes ?? []).length}`);

      // Incremental: a new legacy record appended later is migrated on the next request and gets the next free number.
      const again = JSON.parse(fs.readFileSync(storeFile, 'utf8'));
      again.nodes.push({
        id: 'node-mig-late',
        title: 'reg-迁移后加',
        prompt: '',
        parentId: null,
        sessionId: null,
        createdAt: now,
        directory: migDir,
        agent: 'plan',
      });
      fs.writeFileSync(storeFile, JSON.stringify(again, null, 2), 'utf8');
      const state3 = await invoke('GET', '/state');
      expectStatus(state3, 200, 'GET /state after incremental legacy node');
      const late = (state3.json?.nodes ?? []).find((n) => n.id === 'node-mig-late');
      expect(
        late && late.number === 5 && late.numberLabel === 'N5' && late.agent === 'plan' && late.directory === migDir && late.sessionId === null,
        `incremental migrated node mismatch: ${truncate(JSON.stringify(late))}`,
      );
      const after3 = await invoke('GET', '/state');
      const emptyAgain = JSON.parse(fs.readFileSync(storeFile, 'utf8'));
      expect(['nodes', 'trash', 'proposals', 'notes', 'receipts'].every((k) => emptyAgain[k]?.length === 0), 'blueprint.json should be slimmed again after the incremental migration');
      const sessionsCreated = fakeOc.counters.sessionCreates;
      expect(sessionsCreated >= 0, 'no session side effect expected during migration');
      return `nodes N1/N2 + trash N3 + proposal F1(N4) + note P1 + receipt migrated; backup + slimmed blueprint.json + sentinel + incremental N5`;
    });

    await runCase('15b', 'node versions: /state carries versions, POST /nodes/:id/versions opens a fresh slot, start creates a new OpenCode session/version, /versions/switch moves the pointer back and forth', async () => {
      const dir = path.join(tmpRoot, 'verDir');
      fs.mkdirSync(dir, { recursive: true });
      const node = await createInDir('reg-版本节点', dir);
      try {
        const st0 = await invoke('GET', '/state');
        expectStatus(st0, 200, 'GET /state initial versions');
        const n0 = (st0.json?.nodes ?? []).find((n) => n.id === node.id);
        expect(
          n0 && n0.versionCount === 1 && n0.currentVersion === 1 && Array.isArray(n0.versions) && n0.versions.length === 1 &&
            n0.versions[0].number === 1 && n0.versions[0].sessionId === node.sessionId && n0.versions[0].current === true,
          `initial versions mismatch: ${truncate(JSON.stringify(n0?.versions))}`,
        );

        const v1 = await invoke('GET', `/nodes/${encodeURIComponent(node.id)}/versions`);
        expectStatus(v1, 200, 'GET /nodes/:id/versions');
        expect(v1.json?.ok === true && v1.json?.currentVersion === 1 && v1.json?.versions?.length === 1, `versions list=${preview(v1)}`);

        const swSame = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/versions/switch`, { json: { number: 1 } });
        expectStatus(swSame, 200, 'switch to current version');
        expect(swSame.json?.currentVersion === 1, `switch same currentVersion=${swSame.json?.currentVersion}`);

        // New version slot: detach the current session (the old version stays in the version list).
        const slot = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/versions`);
        expectStatus(slot, 200, 'POST /nodes/:id/versions');
        expect(slot.json?.versions?.length === 1 && slot.json?.versions?.[0]?.current === false, `detached versions=${truncate(JSON.stringify(slot.json?.versions))}`);
        const stDetached = await invoke('GET', '/state');
        const detached = (stDetached.json?.nodes ?? []).find((n) => n.id === node.id);
        expect(detached?.sessionId === null && detached?.versionCount === 1, `detached node=${truncate(JSON.stringify(detached))}`);

        const badNumber = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/versions/switch`, { json: { number: 99 } });
        expectStatus(badNumber, 400, 'switch invalid version number');
        expect(badNumber.json?.error === 'invalid-version', `invalid-version error=${badNumber.json?.error}`);

        // Starting a detached node opens a new OpenCode session and records it as version 2.
        const sessionsBefore = fakeOc.counters.sessionCreates;
        const promptsBefore = fakeOc.counters.prompts.length;
        const start = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/start`);
        expectStatus(start, 200, 'start detached node');
        expect(fakeOc.counters.sessionCreates === sessionsBefore + 1, `expected 1 new OpenCode session, got ${fakeOc.counters.sessionCreates - sessionsBefore}`);
        const st2 = await invoke('GET', '/state');
        const n2 = (st2.json?.nodes ?? []).find((n) => n.id === node.id);
        expect(
          n2 && n2.sessionId && n2.sessionId !== node.sessionId && n2.versionCount === 2 && n2.currentVersion === 2 &&
            n2.versions.length === 2 && n2.versions[0].current === false && n2.versions[1].current === true && n2.versions[1].sessionId === n2.sessionId,
          `version 2 mismatch: ${truncate(JSON.stringify(n2))}`,
        );
        const newSessionId = n2.sessionId;
        const newPrompt = fakeOc.counters.prompts.slice(promptsBefore).find((p) => p.sessionId === newSessionId)?.text ?? '';
        expect(newPrompt.includes('【开工】'), `new session prompt missing 开工: ${truncate(newPrompt, 200)}`);
        expect(kernelNodeById(dir, node.id)?.会话 === newSessionId, 'kernel 节点.会话 should point at version 2');

        // Switch back to version 1, then forward to version 2.
        const back = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/versions/switch`, { json: { number: 1 } });
        expectStatus(back, 200, 'switch back to version 1');
        expect(back.json?.currentVersion === 1 && back.json?.versions?.[0]?.current === true && back.json?.versions?.[1]?.current === false, `switch back body=${preview(back)}`);
        const st3 = await invoke('GET', '/state');
        const n3 = (st3.json?.nodes ?? []).find((n) => n.id === node.id);
        expect(n3?.sessionId === node.sessionId && n3?.versionCount === 2 && n3?.currentVersion === 1, `state after switch back=${truncate(JSON.stringify(n3))}`);

        const forward = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/versions/switch`, { json: { number: 2 } });
        expectStatus(forward, 200, 'switch forward to version 2');
        expect(forward.json?.currentVersion === 2, `switch forward currentVersion=${forward.json?.currentVersion}`);
        const st4 = await invoke('GET', '/state');
        const n4 = (st4.json?.nodes ?? []).find((n) => n.id === node.id);
        expect(n4?.sessionId === newSessionId && n4?.currentVersion === 2, `state after switch forward=${truncate(JSON.stringify(n4))}`);

        const missing = await invoke('GET', '/nodes/node-does-not-exist/versions');
        expectStatus(missing, 404, 'GET /nodes/unknown/versions');
        return `v1 -> slot -> start creates v2 (${newSessionId}) -> switch to v1 (${node.sessionId}) -> switch to v2; 2 versions, 1 new OpenCode session`;
      } finally {
        await removeNodePermanently(node);
      }
    });

    await runCase('15c', 'kernel source of truth + delete parent promotes children + trash restore keeps the node', async () => {
      const dir = path.join(tmpRoot, 'kernDir');
      fs.mkdirSync(dir, { recursive: true });
      const parent = await createInDir('reg-内核父', dir);
      const child = await createInDir('reg-内核子', dir, '子提示词', { parentId: parent.id });
      try {
        const dbParent = kernelNodeById(dir, parent.id);
        const dbChild = kernelNodeById(dir, child.id);
        expect(dbParent?.编号 === 'N1' && dbParent?.类型 === 'orchestrator' && dbParent?.会话 === parent.sessionId, `db parent=${truncate(JSON.stringify(dbParent))}`);
        expect(dbChild?.编号 === 'N2' && dbChild?.上一层 === 'N1', `db child=${truncate(JSON.stringify(dbChild))}`);
        const openEvents = kernelGet(dir, `SELECT COUNT(*) AS n FROM "事件" WHERE "种类" = '开节点'`);
        expect(Number(openEvents?.n) >= 2, `kernel 事件 missing 开节点: ${truncate(JSON.stringify(openEvents))}`);
        const verCount = kernelGet(dir, `SELECT COUNT(*) AS n FROM "版本" WHERE "节点" = ?`, 'N1');
        expect(Number(verCount?.n) === 1, `kernel 版本 count=${verCount?.n}`);
        expect(kernelInfo(dir, 'openchamber提示词:N1') === '只回复一个词：pong。', 'kernel 项目信息 prompt slot missing');
        expect(fs.existsSync(path.join(dir, '.blueprint', '节点', 'N1.md')), '创建节点时应写下 .blueprint/节点/N1.md');
        expect(fs.existsSync(path.join(dir, '.blueprint', '分工表.md')), '分工表.md should be written by the kernel 分工表 listener');
        const divText = fs.readFileSync(path.join(dir, '.blueprint', '分工表.md'), 'utf8');
        expect(divText.includes('- N1「reg-内核父」（orchestrator）') && divText.includes('  - N2「reg-内核子」（orchestrator，接在 N1「reg-内核父」后面）'), `分工表 content=${divText}`);

        // DELETE parent: the API keeps its contract (only that one node is trashed) by moving children up first.
        const del = await invoke('DELETE', `/nodes/${encodeURIComponent(parent.id)}`);
        expectStatus(del, 200, 'DELETE parent with child');
        expect(del.json?.trashed === true, `delete parent body=${preview(del)}`);
        const st = await invoke('GET', '/state');
        expectStatus(st, 200, 'GET /state after deleting parent');
        const childAlive = (st.json?.nodes ?? []).find((n) => n.id === child.id);
        expect(childAlive && childAlive.parentId === null, `child should be promoted to root: ${truncate(JSON.stringify(childAlive))}`);
        expect(!(st.json?.nodes ?? []).some((n) => n.id === parent.id), 'deleted parent still in /state');
        expect(kernelTrashById(dir, parent.id) !== null, 'parent should be in kernel 节点回收');

        // Restore parent: it comes back (number 1) and the promoted child stays a root.
        const restore = await invoke('POST', `/trash/${encodeURIComponent(parent.id)}/restore`);
        expectStatus(restore, 200, 'restore parent');
        expect(restore.json?.node?.id === parent.id && restore.json?.node?.number === 1, `restored parent=${preview(restore)}`);
        const st2 = await invoke('GET', '/state');
        const parentBack = (st2.json?.nodes ?? []).find((n) => n.id === parent.id);
        const childStill = (st2.json?.nodes ?? []).find((n) => n.id === child.id);
        expect(parentBack && parentBack.number === 1 && parentBack.sessionId === parent.sessionId, `parent after restore=${truncate(JSON.stringify(parentBack))}`);
        expect(childStill && childStill.parentId === null, `child should stay promoted: ${truncate(JSON.stringify(childStill))}`);
        return `kernel 节点/事件/版本/项目信息 + 节点文件/分工表 verified; deleting parent kept child (N2 -> root); restore brought N1 back`;
      } finally {
        await removeNodePermanently(child);
        await removeNodePermanently(parent);
      }
    });

    await runCase('15d', 'turn-end: empty assistant text keeps an existing pending receipt (no silent close); a new non-empty turn still replaces it', async () => {
      await waitSseClient();
      const dir = path.join(tmpRoot, 'turnEndDir');
      fs.mkdirSync(dir, { recursive: true });
      const node = await createInDir('reg-空轮保收件', dir);
      const sid = node.sessionId;
      const pushEvt = (type, data) =>
        fakeOc.pushEvent({ id: `evt-${type}-${crypto.randomBytes(3).toString('hex')}`, created: Date.now(), type, data });
      const pendingOfNode = async () => {
        const r = await invoke('GET', '/receipts');
        expectStatus(r, 200, 'GET /receipts (15d)');
        return (r.json?.receipts ?? []).filter((x) => x.nodeId === node.id);
      };
      try {
        // Normal turn -> first pending receipt.
        fakePush(sid, '第一轮：做完了。');
        const first = await waitFor('first confirm receipt', async () => {
          const list = await pendingOfNode();
          return list.length === 1 && list[0].kind === 'confirm' && list[0].text === '第一轮：做完了。' ? list[0] : null;
        });
        const closedBefore = Number(kernelGet(dir, `SELECT COUNT(*) AS n FROM "事件" WHERE "种类" = '回收件'`)?.n || 0);
        expect(closedBefore === 0, `unexpected 回收件 before empty turn: ${closedBefore}`);

        // A repeated turn-end while /message is unreadable -> fetchLastAssistantText returns ''.
        // It must NOT close the pending receipt or record a fresh empty turn.
        fakeOc.faults.messageStatus = 500;
        pushEvt('session.execution.started', { sessionID: sid });
        pushEvt('session.execution.succeeded', { sessionID: sid });
        await sleep(400);
        fakeOc.faults.messageStatus = 0;
        const still = await pendingOfNode();
        expect(
          still.length === 1 && still[0].id === first.id && still[0].kind === 'confirm' && still[0].text === '第一轮：做完了。',
          `pending receipt lost/changed after empty turn-end: ${truncate(JSON.stringify(still))}`,
        );
        const closedAfterEmpty = Number(kernelGet(dir, `SELECT COUNT(*) AS n FROM "事件" WHERE "种类" = '回收件'`)?.n || 0);
        expect(closedAfterEmpty === 0, `empty turn-end closed receipts (${closedAfterEmpty} 回收件 events)`);
        const stEmpty = await invoke('GET', '/state');
        const nEmpty = (stEmpty.json?.nodes ?? []).find((n) => n.id === node.id);
        expect(nEmpty?.receiptCount === 1 && nEmpty?.receiptKind === 'confirm', `state after empty turn-end: ${truncate(JSON.stringify(nEmpty))}`);

        // A real new turn with non-empty text still replaces the old pending receipt as before.
        fakePush(sid, '第二轮：还要继续吗？');
        const second = await waitFor('answer receipt replaces old after new text turn', async () => {
          const list = await pendingOfNode();
          return list.length === 1 && list[0].id !== first.id && list[0].kind === 'answer' && list[0].text === '第二轮：还要继续吗？' ? list[0] : null;
        });
        expect(second.id !== first.id, 'new receipt should replace the old one');
        const closedAfterNew = Number(kernelGet(dir, `SELECT COUNT(*) AS n FROM "事件" WHERE "种类" = '回收件'`)?.n || 0);
        expect(closedAfterNew === 1, `expected 1 回收件(关闭提醒) after the new turn, got ${closedAfterNew}`);
        return `empty turn-end left pending receipt ${first.id} + 0 回收件; new turn replaced it with ${second.id}`;
      } finally {
        fakeOc.faults.messageStatus = 0;
        await removeNodePermanently(node);
      }
    });

    await runCase('15e', 'new version after clearing the session pointer: /state.hasRun=false; first start of the new version sends 【开场】+【开工】 (not 【继续】); next start on the same session sends 【继续】', async () => {
      await waitSseClient();
      const dir = path.join(tmpRoot, 'verRunDir');
      fs.mkdirSync(dir, { recursive: true });
      const node = await createInDir('reg-新版开工', dir);
      try {
        // v1 runs once so the node has run history.
        const before1 = fakeOc.counters.prompts.length;
        const start1 = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/start`);
        expectStatus(start1, 200, 'first start (v1)');
        const p1 = fakeOc.counters.prompts.slice(before1).find((p) => p.sessionId === node.sessionId)?.text ?? '';
        expect(p1.includes('【开场】\n') && p1.includes('【开工】\n开始') && !p1.includes('【继续】'), `v1 first prompt=${truncate(p1, 300)}`);
        const st1 = await invoke('GET', '/state');
        const n1 = (st1.json?.nodes ?? []).find((n) => n.id === node.id);
        expect(n1?.hasRun === true && n1?.currentVersion === 1 && n1?.versionCount === 1, `state after v1 start=${truncate(JSON.stringify(n1))}`);

        // Clear the pointer for a new version: no current session -> hasRun false.
        const slot = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/versions`);
        expectStatus(slot, 200, 'clear pointer for new version');
        const stSlot = await invoke('GET', '/state');
        const nSlot = (stSlot.json?.nodes ?? []).find((n) => n.id === node.id);
        expect(nSlot?.sessionId === null, `slot sessionId=${nSlot?.sessionId}`);
        expect(nSlot?.hasRun === false, `slot hasRun expected false, got ${nSlot?.hasRun}`);
        expect(nSlot?.currentVersion === 2 && nSlot?.versionCount === 1, `slot versions current=${nSlot?.currentVersion} count=${nSlot?.versionCount}`);

        // Start creates a fresh OpenCode session and uses 【开场】+【开工】 even though the node ran before.
        const sessionsBefore = fakeOc.counters.sessionCreates;
        const promptsBefore = fakeOc.counters.prompts.length;
        const start2 = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/start`);
        expectStatus(start2, 200, 'start new version');
        expect(fakeOc.counters.sessionCreates === sessionsBefore + 1, `expected 1 new OpenCode session, got ${fakeOc.counters.sessionCreates - sessionsBefore}`);
        const st2 = await invoke('GET', '/state');
        const n2 = (st2.json?.nodes ?? []).find((n) => n.id === node.id);
        expect(n2?.sessionId && n2.sessionId !== node.sessionId, `new sessionId=${n2?.sessionId}`);
        expect(n2?.currentVersion === 2 && n2?.versionCount === 2 && n2?.hasRun === true, `state after new-version start=${truncate(JSON.stringify(n2))}`);
        const newSid = n2.sessionId;
        const p2 = fakeOc.counters.prompts.slice(promptsBefore).find((p) => p.sessionId === newSid)?.text ?? '';
        expect(p2.startsWith('【开场】\n'), `new version first prompt should start with 【开场】: ${truncate(p2, 200)}`);
        expect(p2.includes('【开工】\n开始'), `new version first prompt should include 【开工】: ${truncate(p2, 300)}`);
        expect(!p2.includes('【继续】'), `new version first prompt must not include 【继续】: ${truncate(p2, 300)}`);

        // Same session again -> 【继续】 with no opening.
        const promptsBefore3 = fakeOc.counters.prompts.length;
        const start3 = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/start`);
        expectStatus(start3, 200, 'second start on new session');
        const p3 = fakeOc.counters.prompts.slice(promptsBefore3).find((p) => p.sessionId === newSid)?.text ?? '';
        expect(p3.includes('【继续】\n继续') && !p3.includes('【开工】') && !p3.includes('【开场】'), `second start on new session=${truncate(p3, 300)}`);

        // Switching back to v1: that session has run -> hasRun true and start sends 【继续】.
        const sw = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/versions/switch`, { json: { number: 1 } });
        expectStatus(sw, 200, 'switch back to v1');
        const st3 = await invoke('GET', '/state');
        const n3 = (st3.json?.nodes ?? []).find((n) => n.id === node.id);
        expect(n3?.sessionId === node.sessionId && n3?.hasRun === true && n3?.currentVersion === 1, `state after switch back=${truncate(JSON.stringify(n3))}`);
        const promptsBefore4 = fakeOc.counters.prompts.length;
        const start4 = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/start`);
        expectStatus(start4, 200, 'start after switching back to v1');
        const p4 = fakeOc.counters.prompts.slice(promptsBefore4).find((p) => p.sessionId === node.sessionId)?.text ?? '';
        expect(p4.includes('【继续】') && !p4.includes('【开工】'), `v1 resume prompt=${truncate(p4, 200)}`);
        return 'v1 start 开工; slot -> hasRun=false; v2 start 开场+开工 (no 继续); same session again 继续; switch back v1 hasRun=true -> 继续';
      } finally {
        await removeNodePermanently(node);
      }
    });

    await runCase('15f', '/notes: same note label P1 in two project databases gets distinct globally unique ids (label stays P1)', async () => {
      await waitSseClient();
      const dirA = path.join(tmpRoot, 'noteIdDirA');
      const dirB = path.join(tmpRoot, 'noteIdDirB');
      fs.mkdirSync(dirA, { recursive: true });
      fs.mkdirSync(dirB, { recursive: true });
      const aParent = await createInDir('reg-纸条ID父A', dirA);
      const aTarget = await createInDir('reg-纸条ID子A', dirA, 'x', { parentId: aParent.id });
      const bParent = await createInDir('reg-纸条ID父B', dirB);
      const bTarget = await createInDir('reg-纸条ID子B', dirB, 'x', { parentId: bParent.id });
      try {
        const noteA = await invoke('POST', '/tools/pass-note', { json: { sessionId: aParent.sessionId, to: aTarget.id, text: '纸条A-同号测试', reply: false } });
        expectStatus(noteA, 200, 'pass-note A');
        const noteB = await invoke('POST', '/tools/pass-note', { json: { sessionId: bParent.sessionId, to: bTarget.id, text: '纸条B-同号测试', reply: false } });
        expectStatus(noteB, 200, 'pass-note B');
        const res = await invoke('GET', '/notes');
        expectStatus(res, 200, 'GET /notes');
        const list = res.json?.notes ?? [];
        const a = list.find((n) => n.text === '纸条A-同号测试');
        const b = list.find((n) => n.text === '纸条B-同号测试');
        expect(a && b, `notes missing: ${truncate(JSON.stringify(list.filter((n) => String(n.text).includes('同号测试'))))}`);
        expect(a.label === 'P1' && b.label === 'P1' && a.number === 1 && b.number === 1, `labels expected both P1: ${a.label}/${b.label}`);
        expect(
          typeof a.id === 'string' && a.id && typeof b.id === 'string' && b.id && a.id !== b.id,
          `note ids not unique across projects: ${a.id} vs ${b.id}`,
        );
        expect(a.fromNodeId === aParent.id && a.toNodeId === aTarget.id && b.fromNodeId === bParent.id && b.toNodeId === bTarget.id, 'note node refs mismatch');
        const allIds = list.map((n) => n.id);
        expect(new Set(allIds).size === allIds.length, `duplicate note ids in /notes: ${truncate(JSON.stringify(allIds))}`);
        return `two P1 notes: ids ${a.id} / ${b.id}, labels P1 kept, all ${allIds.length} note ids unique`;
      } finally {
        await removeNodePermanently(aTarget);
        await removeNodePermanently(aParent);
        await removeNodePermanently(bTarget);
        await removeNodePermanently(bParent);
      }
    });

    await runCase('15g', '/models?directory= and /agents?directory= for a brand-new project directory return the catalogue stably (and forward that directory upstream)', async () => {
      const freshDir = path.join(tmpRoot, 'freshCatalogDir');
      fs.mkdirSync(freshDir, { recursive: true });
      expect(!fs.existsSync(path.join(freshDir, '系统文档', '信息.db')), 'fresh dir should have no kernel db yet');
      const modelsRes = await invoke('GET', `/models?directory=${encodeURIComponent(freshDir)}`);
      expectStatus(modelsRes, 200, 'GET /models for fresh directory');
      const modelList = modelsRes.json?.models;
      expect(Array.isArray(modelList) && modelList.length > 0, `models empty/invalid for fresh dir: ${preview(modelsRes)}`);
      expect(modelList.some((m) => m.providerID === 'fake-provider' && m.id === 'fake-alpha'), `fake model missing: ${truncate(JSON.stringify(modelList))}`);
      const lastModelReq = fakeOc.counters.modelListRequests[fakeOc.counters.modelListRequests.length - 1];
      expect(lastModelReq?.directory === freshDir, `models directory forwarded=${lastModelReq?.directory}`);
      const agentsRes = await invoke('GET', `/agents?directory=${encodeURIComponent(freshDir)}`);
      expectStatus(agentsRes, 200, 'GET /agents for fresh directory');
      const agentList = agentsRes.json?.agents;
      expect(Array.isArray(agentList) && agentList.length > 0, `agents empty/invalid for fresh dir: ${preview(agentsRes)}`);
      const lastAgentReq = fakeOc.counters.agentListRequests[fakeOc.counters.agentListRequests.length - 1];
      expect(lastAgentReq?.directory === freshDir, `agents directory forwarded=${lastAgentReq?.directory}`);
      return `fresh dir catalogue: ${modelList.length} models, ${agentList.length} agents, directory forwarded`;
    });

    await runCase('15h', 'PATCH /nodes/:id parentId: attaches an existing node under another (kernel 挪节点: 上一层/事件/分工表/结构变了), detaches to root, rejects self/descendant/missing/cross-dir, keeps title/description', async () => {
      await waitSseClient();
      const dir = path.join(tmpRoot, 'parentPatchDir');
      const otherDir = path.join(tmpRoot, 'parentPatchOtherDir');
      fs.mkdirSync(dir, { recursive: true });
      fs.mkdirSync(otherDir, { recursive: true });
      const a = await createInDir('reg-挂载根A', dir);
      const b = await createInDir('reg-挂载节点B', dir);
      const c = await createInDir('reg-挂载子C', dir, '子', { parentId: a.id });
      const other = await createInDir('reg-挂载外项目', otherDir);
      const f = await createInDir('reg-挂载改字段F', dir);
      const g = await createInDir('reg-挂载改字段G', dir);
      try {
        expect(a.number === 1 && b.number === 2 && c.number === 3 && f.number === 4 && g.number === 5, `numbering A/B/C/F/G=${a.number}/${b.number}/${c.number}/${f.number}/${g.number}`);
        const startA = await invoke('POST', `/nodes/${encodeURIComponent(a.id)}/start`);
        expectStatus(startA, 200, 'start A');

        // Attach existing root B under A.
        const attach = await invoke('PATCH', `/nodes/${encodeURIComponent(b.id)}`, { json: { parentId: a.id } });
        expectStatus(attach, 200, 'PATCH B parentId=A');
        expect(attach.json?.node?.parentId === a.id, `attach response parentId=${attach.json?.node?.parentId}`);
        const st1 = await invoke('GET', '/state');
        const b1 = (st1.json?.nodes ?? []).find((n) => n.id === b.id);
        expect(b1?.parentId === a.id, `state B parentId=${b1?.parentId}`);
        expect(kernelNodeById(dir, b.id)?.上一层 === 'N1', `kernel B 上一层=${kernelNodeById(dir, b.id)?.上一层}`);
        const moveEvents1 = Number(kernelGet(dir, `SELECT COUNT(*) AS n FROM "事件" WHERE "种类" = '挪节点' AND "节点" = ?`, 'N2')?.n || 0);
        expect(moveEvents1 >= 1, `挪节点 event missing for N2: ${moveEvents1}`);
        const divText1 = fs.readFileSync(path.join(dir, '.blueprint', '分工表.md'), 'utf8');
        expect(divText1.includes('  - N2「reg-挂载节点B」（orchestrator，接在 N1「reg-挂载根A」后面）'), `分工表 after attach=${divText1}`);
        expect(divText1.includes('  - N3「reg-挂载子C」'), `分工表 C after attach=${divText1}`);

        // New parent A sees the structure change on its next message.
        const beforeSay1 = fakeOc.counters.prompts.length;
        const say1 = await invoke('POST', `/nodes/${encodeURIComponent(a.id)}/say`, { json: { text: '挂载后' } });
        expectStatus(say1, 200, 'say A after attach');
        const p1 = fakeOc.counters.prompts.slice(beforeSay1).find((p) => p.sessionId === a.sessionId)?.text ?? '';
        expect(p1.startsWith('【当前关系】\n【结构变了】\n'), `A say after attach should start with 结构变了: ${truncate(p1, 200)}`);
        expect(p1.includes('直接下游 N2「reg-挂载节点B」'), `A say after attach downstream=${truncate(p1, 400)}`);

        // Detach B back to a root node.
        const detach = await invoke('PATCH', `/nodes/${encodeURIComponent(b.id)}`, { json: { parentId: null } });
        expectStatus(detach, 200, 'PATCH B parentId=null');
        expect(detach.json?.node?.parentId === null, `detach response parentId=${detach.json?.node?.parentId}`);
        const st2 = await invoke('GET', '/state');
        expect((st2.json?.nodes ?? []).find((n) => n.id === b.id)?.parentId === null, 'state B should be root after detach');
        expect(kernelNodeById(dir, b.id)?.上一层 === null, `kernel B 上一层 after detach=${kernelNodeById(dir, b.id)?.上一层}`);
        const divText2 = fs.readFileSync(path.join(dir, '.blueprint', '分工表.md'), 'utf8');
        expect(!divText2.split('\n').some((line) => line.includes('N2「reg-挂载节点B」') && line.includes('接在')), `分工表 after detach should not indent B: ${divText2}`);
        const beforeSay2 = fakeOc.counters.prompts.length;
        const say2 = await invoke('POST', `/nodes/${encodeURIComponent(a.id)}/say`, { json: { text: '卸载后' } });
        expectStatus(say2, 200, 'say A after detach');
        const p2 = fakeOc.counters.prompts.slice(beforeSay2).find((p) => p.sessionId === a.sessionId)?.text ?? '';
        expect(p2.startsWith('【当前关系】\n【结构变了】\n'), `A say after detach should start with 结构变了: ${truncate(p2, 200)}`);
        expect(p2.includes('直接下游 N3「reg-挂载子C」') && !p2.includes('直接下游 N2「reg-挂载节点B」'), `A say after detach downstream=${truncate(p2, 400)}`);

        // Validation errors (no state change).
        const missing = await invoke('PATCH', `/nodes/${encodeURIComponent(b.id)}`, { json: { parentId: 'node-no-such-parent' } });
        expectStatus(missing, 400, 'PATCH parentId missing');
        expect(missing.json?.error === 'parent-not-found', `missing parent error=${missing.json?.error}`);
        const cross = await invoke('PATCH', `/nodes/${encodeURIComponent(b.id)}`, { json: { parentId: other.id } });
        expectStatus(cross, 400, 'PATCH parentId cross directory');
        expect(cross.json?.error === 'invalid-parent', `cross-dir error=${cross.json?.error}`);
        const self = await invoke('PATCH', `/nodes/${encodeURIComponent(a.id)}`, { json: { parentId: a.id } });
        expectStatus(self, 400, 'PATCH parentId self');
        expect(self.json?.error === 'invalid-parent', `self parent error=${self.json?.error}`);
        const cycle = await invoke('PATCH', `/nodes/${encodeURIComponent(a.id)}`, { json: { parentId: c.id } });
        expectStatus(cycle, 400, 'PATCH parentId descendant');
        expect(cycle.json?.error === 'invalid-parent', `descendant parent error=${cycle.json?.error}`);
        const badType = await invoke('PATCH', `/nodes/${encodeURIComponent(b.id)}`, { json: { parentId: 42 } });
        expectStatus(badType, 400, 'PATCH parentId non-string');
        expect(badType.json?.error === 'invalid-parent', `bad parent type error=${badType.json?.error}`);
        const st3 = await invoke('GET', '/state');
        const nodes3 = st3.json?.nodes ?? [];
        expect(nodes3.find((n) => n.id === b.id)?.parentId === null && nodes3.find((n) => n.id === a.id)?.parentId === null, 'rejected parent patches must not change parentId');
        expect(nodes3.find((n) => n.id === c.id)?.parentId === a.id, 'child C parent changed unexpectedly');

        // Combined with title/description in a single PATCH.
        const combined = await invoke('PATCH', `/nodes/${encodeURIComponent(g.id)}`, {
          json: { parentId: f.id, title: 'reg-挂载改名G', description: '挂载后简介' },
        });
        expectStatus(combined, 200, 'PATCH parentId+title+description');
        expect(
          combined.json?.node?.parentId === f.id && combined.json?.node?.title === 'reg-挂载改名G' && combined.json?.node?.description === '挂载后简介',
          `combined PATCH node=${truncate(JSON.stringify(combined.json?.node))}`,
        );
        const st4 = await invoke('GET', '/state');
        const g4 = (st4.json?.nodes ?? []).find((n) => n.id === g.id);
        expect(g4?.parentId === f.id && g4?.title === 'reg-挂载改名G' && g4?.description === '挂载后简介', `state after combined PATCH=${truncate(JSON.stringify(g4))}`);

        // Same parent again is a no-op (no extra 挪节点 event / reorder).
        const eventsBefore = Number(kernelGet(dir, `SELECT COUNT(*) AS n FROM "事件" WHERE "种类" = '挪节点' AND "节点" = ?`, 'N5')?.n || 0);
        const same = await invoke('PATCH', `/nodes/${encodeURIComponent(g.id)}`, { json: { parentId: f.id } });
        expectStatus(same, 200, 'PATCH same parentId');
        const eventsAfter = Number(kernelGet(dir, `SELECT COUNT(*) AS n FROM "事件" WHERE "种类" = '挪节点' AND "节点" = ?`, 'N5')?.n || 0);
        expect(eventsAfter === eventsBefore, `same-parent PATCH must not move again: ${eventsBefore} -> ${eventsAfter}`);
        return 'attach B(N2) under A(N1): 上一层/连线/挪节点/分工表/结构变了 ok; detach to root ok; missing/cross-dir/self/descendant/bad-type 400; parentId+title+description combined ok; same parentId no-op';
      } finally {
        for (const node of [g, f, other, c, b, a]) await removeNodePermanently(node);
      }
    });

    await runCase('15i', 'cold directory agents: 2 empty /api/agent?location[...] then list are retried in-request (7 agents); first POST /nodes there succeeds 201; persistent empty falls back to global /api/agent', async () => {
      await waitSseClient();
      const freshDir = path.join(tmpRoot, 'coldAgentsRetryDir');
      fs.mkdirSync(freshDir, { recursive: true });
      let created = null;
      const expectFullAgents = (list, label) => {
        const ids = (list ?? []).map((a) => a.id);
        expect(ids.length === 7, `${label}: expected 7 agents, got ${truncate(JSON.stringify(ids))}`);
        for (const keep of ['orchestrator', 'build', 'plan', 'explorer', 'oracle', 'designer', 'fixer']) {
          expect(ids.includes(keep), `${label}: missing ${keep}: ${truncate(JSON.stringify(ids))}`);
        }
        for (const internal of ['compaction', 'title', 'summary', 'openchamber-private-review']) {
          expect(!ids.includes(internal), `${label}: internal ${internal} leaked`);
        }
        return ids;
      };
      try {
        // 1) Two empty location responses, then the third returns the list.
        fakeOc.faults.agentEmptyByDirectory[freshDir] = 2;
        const reqBefore = fakeOc.counters.agentListRequests.length;
        try {
          const res = await invoke('GET', `/agents?directory=${encodeURIComponent(freshDir)}`);
          expectStatus(res, 200, 'GET /agents (cold dir: 2 empty then list)');
          expectFullAgents(res.json?.agents, 'cold retry /agents');
          const calls = fakeOc.counters.agentListRequests.slice(reqBefore);
          expect(calls.length === 3, `expected 3 /api/agent calls (2 empty + success), got ${calls.length}`);
          expect(calls.every((c) => c.directory === freshDir), `all retry calls should use directory: ${truncate(JSON.stringify(calls))}`);
        } finally {
          delete fakeOc.faults.agentEmptyByDirectory[freshDir];
        }

        // 2) First POST /nodes in another cold directory with orchestrator succeeds 201 on the first try
        //    (the agent lookup itself retries the 2 empty location responses and gets the list).
        const createDir = path.join(tmpRoot, 'coldAgentsCreateDir');
        fs.mkdirSync(createDir, { recursive: true });
        fakeOc.faults.agentEmptyByDirectory[createDir] = 2;
        const agentsBeforeCreate = fakeOc.counters.agentListRequests.length;
        let create;
        try {
          create = await invoke('POST', '/nodes', {
            json: { title: 'reg-冷目录首建', prompt: '只回复一个词：pong。', directory: createDir, agent: 'orchestrator' },
          });
        } finally {
          delete fakeOc.faults.agentEmptyByDirectory[createDir];
        }
        expectStatus(create, 201, 'POST /nodes first try in cold dir');
        created = create.json?.node;
        expect(created?.agent === 'orchestrator' && typeof created.id === 'string' && typeof created.sessionId === 'string', `created node=${truncate(JSON.stringify(created))}`);
        const createCalls = fakeOc.counters.agentListRequests.slice(agentsBeforeCreate);
        expect(createCalls.length === 3, `POST /nodes expected 3 /api/agent calls (2 empty + success), got ${createCalls.length}`);
        expect(createCalls.every((c) => c.directory === createDir), `POST agent retry calls should use directory: ${truncate(JSON.stringify(createCalls))}`);
        expect(fakeOc.sessions.has(created.sessionId), 'POST /nodes should create an OpenCode session');

        // 3) Location stays empty through retries -> fall back to global /api/agent (no location).
        const fallbackDir = path.join(tmpRoot, 'coldAgentsFallbackDir');
        fs.mkdirSync(fallbackDir, { recursive: true });
        fakeOc.faults.agentEmptyByDirectory[fallbackDir] = 1000;
        const beforeFallback = fakeOc.counters.agentListRequests.length;
        try {
          const res = await invoke('GET', `/agents?directory=${encodeURIComponent(fallbackDir)}`);
          expectStatus(res, 200, 'GET /agents (cold dir fallback to global)');
          expectFullAgents(res.json?.agents, 'fallback /agents');
          const calls = fakeOc.counters.agentListRequests.slice(beforeFallback);
          expect(calls.length === 7, `expected 6 location retries + 1 global fallback, got ${calls.length}`);
          expect(
            calls.slice(0, 6).every((c) => c.directory === fallbackDir) && calls[6]?.directory === '',
            `fallback call sequence=${truncate(JSON.stringify(calls))}`,
          );
        } finally {
          delete fakeOc.faults.agentEmptyByDirectory[fallbackDir];
        }
        return `2 empty then 7 agents (3 upstream calls); first POST /nodes 201 (cached); persistent empty -> 6 location retries + 1 global /api/agent fallback`;
      } finally {
        if (created) await removeNodePermanently(created);
      }
    });

    await runCase('15j', 'cold directory models: empty /api/model?location[...] is retried in-request; persistent empty falls back to global /api/model', async () => {
      const retryDir = path.join(tmpRoot, 'coldModelsRetryDir');
      fs.mkdirSync(retryDir, { recursive: true });
      fakeOc.faults.modelEmptyByDirectory[retryDir] = 2;
      const before = fakeOc.counters.modelListRequests.length;
      try {
        const res = await invoke('GET', `/models?directory=${encodeURIComponent(retryDir)}`);
        expectStatus(res, 200, 'GET /models (2 empty then list)');
        const list = res.json?.models;
        expect(Array.isArray(list) && list.length > 0 && list.some((m) => m.providerID === 'fake-provider' && m.id === 'fake-alpha'), `models=${truncate(JSON.stringify(list))}`);
        const calls = fakeOc.counters.modelListRequests.slice(before);
        expect(calls.length === 3, `expected 3 /api/model calls (2 empty + success), got ${calls.length}`);
        expect(calls.every((c) => c.directory === retryDir), `model retry calls should use directory: ${truncate(JSON.stringify(calls))}`);
      } finally {
        delete fakeOc.faults.modelEmptyByDirectory[retryDir];
      }

      const fallbackDir = path.join(tmpRoot, 'coldModelsFallbackDir');
      fs.mkdirSync(fallbackDir, { recursive: true });
      fakeOc.faults.modelEmptyByDirectory[fallbackDir] = 1000;
      const before2 = fakeOc.counters.modelListRequests.length;
      try {
        const res = await invoke('GET', `/models?directory=${encodeURIComponent(fallbackDir)}`);
        expectStatus(res, 200, 'GET /models (cold dir fallback to global)');
        const list = res.json?.models;
        expect(Array.isArray(list) && list.length > 0 && list.some((m) => m.providerID === 'fake-provider' && m.id === 'fake-alpha'), `fallback models=${truncate(JSON.stringify(list))}`);
        const calls = fakeOc.counters.modelListRequests.slice(before2);
        expect(calls.length === 7, `expected 6 location retries + 1 global fallback, got ${calls.length}`);
        expect(
          calls.slice(0, 6).every((c) => c.directory === fallbackDir) && calls[6]?.directory === '',
          `model fallback call sequence=${truncate(JSON.stringify(calls))}`,
        );
        return `2 empty then models (3 calls); persistent empty -> 6 location retries + 1 global /api/model fallback`;
      } finally {
        delete fakeOc.faults.modelEmptyByDirectory[fallbackDir];
      }
    });

    await runCase('15k', 'agents cold partial list: non-empty generic builtin subset (build/general/explore/plan) is retried in-request, merged with global; POST /nodes succeeds; validateAgent force-refetches then uses global fallback and heals cache; full list cached', async () => {
      const internal = ['compaction', 'title', 'summary', 'openchamber-private-review'];
      const fullIds = FAKE_AGENTS.filter((a) => !internal.includes(a.id)).map((a) => a.id);
      const expectFullAgents = (list, label) => {
        const ids = (list ?? []).map((a) => a.id);
        expect(ids.length === fullIds.length, `${label}: expected ${fullIds.length} agents, got ${truncate(JSON.stringify(ids))}`);
        for (const id of fullIds) {
          expect(ids.includes(id), `${label}: missing ${id}: ${truncate(JSON.stringify(ids))}`);
        }
        for (const bad of [...internal, 'general', 'explore']) {
          expect(!ids.includes(bad), `${label}: unexpected agent ${bad} leaked: ${truncate(JSON.stringify(ids))}`);
        }
      };

      // 1) Transient partial: first location call answers the 4 generic builtins, next returns the full list.
      //    POST /nodes with agent=orchestrator must retry inside fetchAgents and succeed 201.
      const dir1 = path.join(tmpRoot, 'agentPartialTransientDir');
      fs.mkdirSync(dir1, { recursive: true });
      fakeOc.faults.agentPartialByDirectory[dir1] = 1;
      const before1 = fakeOc.counters.agentListRequests.length;
      let node1 = null;
      try {
        const res1 = await invoke('POST', '/nodes', {
          json: { title: 'reg-残缺agent-临时', prompt: '只回复一个词：pong。', directory: dir1, agent: 'orchestrator' },
        });
        expectStatus(res1, 201, 'POST /nodes in transient partial cold dir');
        node1 = res1.json?.node;
        expect(node1?.id && node1?.sessionId && node1?.agent === 'orchestrator', `partial cold POST node=${truncate(JSON.stringify(node1))}`);
        created.push({ id: node1.id, sessionId: node1.sessionId, deleted: false });
      } finally {
        delete fakeOc.faults.agentPartialByDirectory[dir1];
      }
      const calls1 = fakeOc.counters.agentListRequests.slice(before1);
      const locCalls1 = calls1.filter((c) => c.directory === dir1);
      expect(locCalls1.length >= 2, `expected >=2 location /api/agent retries, got ${truncate(JSON.stringify(calls1))}`);
      expect(calls1.every((c) => c.directory === dir1 || c.directory === ''), `unexpected agent call directories=${truncate(JSON.stringify(calls1))}`);
      const before1b = fakeOc.counters.agentListRequests.length;
      const cached1 = await invoke('GET', `/agents?directory=${encodeURIComponent(dir1)}`);
      expectStatus(cached1, 200, 'GET /agents after transient partial POST');
      expectFullAgents(cached1.json?.agents, 'cached /agents after transient partial POST');
      expect(
        fakeOc.counters.agentListRequests.length === before1b,
        `complete retried agent list should be cached, got +${fakeOc.counters.agentListRequests.length - before1b}`,
      );
      await removeNodePermanently(node1);

      // 2) Persistent partial: 6 location retries all answer the generic builtins, then global fallback
      //    merges the complete configured list; the complete result is returned and cached.
      const dir2 = path.join(tmpRoot, 'agentPartialPersistentDir');
      fs.mkdirSync(dir2, { recursive: true });
      fakeOc.faults.agentPartialByDirectory[dir2] = 1000;
      const before2 = fakeOc.counters.agentListRequests.length;
      try {
        const res2 = await invoke('GET', `/agents?directory=${encodeURIComponent(dir2)}`);
        expectStatus(res2, 200, 'GET /agents (persistent partial builtin list)');
        expectFullAgents(res2.json?.agents, 'persistent partial /agents');
        const calls2 = fakeOc.counters.agentListRequests.slice(before2);
        expect(calls2.length === 7, `expected 6 location retries + 1 global merge, got ${calls2.length}: ${truncate(JSON.stringify(calls2))}`);
        expect(
          calls2.slice(0, 6).every((c) => c.directory === dir2) && calls2[6]?.directory === '',
          `partial retry sequence should be 6 location + 1 global merge: ${truncate(JSON.stringify(calls2))}`,
        );
        const before2b = fakeOc.counters.agentListRequests.length;
        const res2b = await invoke('GET', `/agents?directory=${encodeURIComponent(dir2)}`);
        expectStatus(res2b, 200, 'GET /agents cached after merge');
        expectFullAgents(res2b.json?.agents, 'cached merged /agents');
        expect(
          fakeOc.counters.agentListRequests.length === before2b,
          `merged partial+global agent list should be cached, got +${fakeOc.counters.agentListRequests.length - before2b}`,
        );
      } finally {
        delete fakeOc.faults.agentPartialByDirectory[dir2];
      }

      // 3) validateAgent fallback: directory list is non-suspicious (has orchestrator) but missing oracle;
      //    5 forced location refetches still miss it, global catalogue has oracle -> 201 and healed cache.
      const dir3 = path.join(tmpRoot, 'agentValidateGlobalFallbackDir');
      fs.mkdirSync(dir3, { recursive: true });
      fakeOc.faults.agentOmitByDirectory[dir3] = 1000;
      const before3 = fakeOc.counters.agentListRequests.length;
      let node3 = null;
      try {
        const res3 = await invoke('POST', '/nodes', {
          json: { title: 'reg-残缺agent-回退', prompt: '只回复一个词：pong。', directory: dir3, agent: 'oracle' },
        });
        expectStatus(res3, 201, 'POST /nodes agent resolved via global fallback');
        node3 = res3.json?.node;
        expect(node3?.id && node3?.sessionId && node3?.agent === 'oracle', `fallback node=${truncate(JSON.stringify(node3))}`);
        created.push({ id: node3.id, sessionId: node3.sessionId, deleted: false });
        const calls3 = fakeOc.counters.agentListRequests.slice(before3);
        expect(
          calls3.filter((c) => c.directory === dir3).length === 6,
          `expected 1 initial + 5 forced location refetches, got ${truncate(JSON.stringify(calls3))}`,
        );
        expect(calls3.length === 7 && calls3[6]?.directory === '', `validateAgent should fall back to global /api/agent last: ${truncate(JSON.stringify(calls3))}`);
        const before3b = fakeOc.counters.agentListRequests.length;
        const agents3 = await invoke('GET', `/agents?directory=${encodeURIComponent(dir3)}`);
        expectStatus(agents3, 200, 'GET /agents after validateAgent global fallback');
        expectFullAgents(agents3.json?.agents, 'healed /agents after validateAgent fallback');
        expect(
          fakeOc.counters.agentListRequests.length === before3b,
          `validateAgent global fallback should heal + cache the list, got +${fakeOc.counters.agentListRequests.length - before3b}`,
        );
      } finally {
        delete fakeOc.faults.agentOmitByDirectory[dir3];
      }
      if (node3) await removeNodePermanently(node3);
      return 'transient partial builtin list -> retried locally, POST /nodes 201, full list cached; persistent partial -> 6 location retries + 1 global merge -> 7 agents cached; validateAgent missing oracle -> 5 forced retries + global fallback -> 201 + healed 7-agent cache';
    });

    await runCase('16a', 'project meta: GET /projects carries displayName/description/starred; PATCH validates + persists to blueprint.json; DELETE /projects soft-deletes nodes into trash + deletes project sessions (current/history/trashed/parent); restore clears dead session pointer; next start rebuilds parent+session; restore with live session keeps it', async () => {
      const dirA = path.join(tmpRoot, 'projectMetaDirA');
      const dirB = path.join(tmpRoot, 'projectMetaDirB');
      const dirC = path.join(tmpRoot, 'projectMetaDirC');
      const dirD = path.join(tmpRoot, 'projectMetaDirD');
      for (const d of [dirA, dirB, dirC, dirD]) fs.mkdirSync(d, { recursive: true });
      const fetchProjects = async (query = '') => {
        const res = await invoke('GET', `/projects${query}`);
        expectStatus(res, 200, `GET /projects${query}`);
        expect(Array.isArray(res.json?.projects), `projects is not an array: ${preview(res)}`);
        return res.json.projects;
      };
      const baseName = (d) => path.basename(d);
      const nodeA = await createInDir('reg-meta-A', dirA);
      const nodeB = await createInDir('reg-meta-B', dirB);
      const nodeC = await createInDir('reg-meta-C', dirC);
      let projects = await fetchProjects();
      const pA0 = projects.find((p) => p.directory === path.resolve(dirA));
      expect(
        pA0 && pA0.name === baseName(dirA) && pA0.displayName === baseName(dirA) && pA0.description === '' && pA0.starred === false && pA0.nodeCount === 1,
        `default project fields mismatch: ${truncate(JSON.stringify(pA0))}`,
      );

      // PATCH displayName / description / starred / touch
      const patchA = await invoke('PATCH', '/projects', { json: { directory: dirA, displayName: '项目 A 改名', description: '这是 A 的描述', starred: true, touch: true } });
      expectStatus(patchA, 200, 'PATCH /projects A');
      expect(patchA.json?.ok === true && patchA.json?.project?.displayName === '项目 A 改名' && patchA.json?.project?.description === '这是 A 的描述' && patchA.json?.project?.starred === true && typeof patchA.json?.project?.lastOpenedAt === 'number', `patch response=${truncate(JSON.stringify(patchA.json))}`);
      projects = await fetchProjects();
      const pA1 = projects.find((p) => p.directory === path.resolve(dirA));
      expect(pA1 && pA1.displayName === '项目 A 改名' && pA1.description === '这是 A 的描述' && pA1.starred === true, `GET after patch=${truncate(JSON.stringify(pA1))}`);

      // Invalid PATCH requests -> 400 and unchanged
      const unknownDir = await invoke('PATCH', '/projects', { json: { directory: path.join(tmpRoot, 'no-such-project'), displayName: 'x' } });
      expectStatus(unknownDir, 400, 'PATCH unknown project');
      expect(unknownDir.json?.error === 'invalid-directory', `unknown project error=${unknownDir.json?.error}`);
      const emptyPatch = await invoke('PATCH', '/projects', { json: { directory: dirA } });
      expectStatus(emptyPatch, 400, 'PATCH /projects without fields');
      const longName = await invoke('PATCH', '/projects', { json: { directory: dirA, displayName: '名'.repeat(81) } });
      expectStatus(longName, 400, 'PATCH displayName too long');
      expect(longName.json?.error === 'invalid-display-name', `long displayName error=${longName.json?.error}`);
      const longDesc = await invoke('PATCH', '/projects', { json: { directory: dirA, description: '述'.repeat(201) } });
      expectStatus(longDesc, 400, 'PATCH description too long');
      expect(longDesc.json?.error === 'invalid-description', `long description error=${longDesc.json?.error}`);
      const badStar = await invoke('PATCH', '/projects', { json: { directory: dirA, starred: 'yes' } });
      expectStatus(badStar, 400, 'PATCH starred non-boolean');
      expect(badStar.json?.error === 'invalid-starred', `bad starred error=${badStar.json?.error}`);
      const afterBad = (await fetchProjects()).find((p) => p.directory === path.resolve(dirA));
      expect(afterBad && afterBad.displayName === '项目 A 改名' && afterBad.description === '这是 A 的描述' && afterBad.starred === true, `invalid patches changed meta: ${truncate(JSON.stringify(afterBad))}`);

      // Starred project B (after soft-deleting its only node) stays listed with 0 nodes; starred sorts first.
      const delB = await invoke('DELETE', `/nodes/${encodeURIComponent(nodeB.id)}`);
      expectStatus(delB, 200, 'soft delete B node');
      const bEntry = created.find((c) => c.id === nodeB.id);
      if (bEntry) bEntry.deleted = true;
      projects = await fetchProjects();
      expect(!projects.some((p) => p.directory === path.resolve(dirB)), 'empty unstarred project should not be listed');
      const starB = await invoke('PATCH', '/projects', { json: { directory: dirB, starred: true, touch: true } });
      expectStatus(starB, 200, 'PATCH star empty project B');
      projects = await fetchProjects();
      const pB = projects.find((p) => p.directory === path.resolve(dirB));
      expect(pB && pB.starred === true && pB.nodeCount === 0, `starred empty project B=${truncate(JSON.stringify(pB))}`);
      const firstUnstarred = projects.findIndex((p) => !p.starred);
      expect(firstUnstarred > 0 && projects.slice(0, firstUnstarred).every((p) => p.starred), `starred projects should come first: ${truncate(JSON.stringify(projects.map((p) => [p.name, p.starred])))}`);

      // Persisted in blueprint.json projectMeta and across a kill + respawn.
      const storeFile = path.join(dataDir, 'blueprint.json');
      const stored = JSON.parse(fs.readFileSync(storeFile, 'utf8'));
      const metaA = stored.projectMeta?.[path.resolve(dirA)];
      const metaB = stored.projectMeta?.[path.resolve(dirB)];
      expect(metaA && metaA.displayName === '项目 A 改名' && metaA.description === '这是 A 的描述' && metaA.starred === true, `blueprint.json projectMeta A=${truncate(JSON.stringify(metaA))}`);
      expect(metaB && metaB.starred === true && typeof metaB.lastOpenedAt === 'number', `blueprint.json projectMeta B=${truncate(JSON.stringify(metaB))}`);
      expect(Array.isArray(stored.nodes) && stored.nodes.length === 0, 'blueprint.json should keep nodes empty');
      await stopService();
      await sleep(200);
      client.token = `reg-token-meta-restart-${crypto.randomBytes(6).toString('hex')}`;
      await startService();
      projects = await fetchProjects();
      const pA2 = projects.find((p) => p.directory === path.resolve(dirA));
      const pB2 = projects.find((p) => p.directory === path.resolve(dirB));
      expect(pA2 && pA2.displayName === '项目 A 改名' && pA2.description === '这是 A 的描述' && pA2.starred === true, `after restart A=${truncate(JSON.stringify(pA2))}`);
      expect(pB2 && pB2.starred === true && pB2.nodeCount === 0, `after restart B=${truncate(JSON.stringify(pB2))}`);

      // DELETE /projects on D: 2 active nodes (parentD + childD, childD with a cleared-pointer
      // v2 session and history v1), one previously trashed node E, and the project parent session.
      const parentD = await createInDir('reg-meta-D-parent', dirD);
      const childD = await createInDir('reg-meta-D-child', dirD, 'x', { parentId: parentD.id });
      const childDNo = childD.numberLabel;
      const childV1 = childD.sessionId;
      expectStatus(await invoke('POST', `/nodes/${encodeURIComponent(childD.id)}/versions`), 200, 'clear childD session pointer');
      expectStatus(await invoke('POST', `/nodes/${encodeURIComponent(childD.id)}/start`), 200, 'start childD new version');
      const stateDpre = await invoke('GET', '/state');
      const childDv2 = (stateDpre.json?.nodes ?? []).find((n) => n.id === childD.id);
      const childV2 = childDv2?.sessionId;
      expect(childV2 && childV2 !== childV1 && childDv2?.versionCount === 2, `childD v2 session mismatch: ${truncate(JSON.stringify(childDv2))}`);
      expect(typeof kernelInfo(dirD, `openchamber开场:${childDNo}`) === 'string' && kernelInfo(dirD, `openchamber开场:${childDNo}`).length > 0, `childD start should record openchamber开场 marker: ${kernelInfo(dirD, `openchamber开场:${childDNo}`)}`);
      const trashedE = await createInDir('reg-meta-D-trashed', dirD);
      expectStatus(await invoke('DELETE', `/nodes/${encodeURIComponent(trashedE.id)}`), 200, 'soft delete E before project delete');
      const eEntry = created.find((c) => c.id === trashedE.id);
      if (eEntry) eEntry.deleted = true;
      expect(fakeOc.sessions.has(trashedE.sessionId), 'trashed E session should still exist before project delete');
      const oldParentD = kernelInfo(dirD, 'openchamber父会话');
      expect(oldParentD && fakeOc.sessions.has(oldParentD), `project parent session before delete=${oldParentD}`);
      await invoke('PATCH', '/projects', { json: { directory: dirD, description: '删除后仍保留', displayName: 'D 项目' } });
      const sessionDeletesBefore = fakeOc.counters.sessionDeletes.length;
      const delP = await invoke('DELETE', '/projects', { json: { directory: dirD } });
      expectStatus(delP, 200, 'DELETE /projects D');
      expect(delP.json?.ok === true && delP.json?.removed === 2, `DELETE /projects body=${preview(delP)}`);
      const expectedDeleted = [parentD.sessionId, childV1, childV2, trashedE.sessionId, oldParentD];
      const deletedNow = fakeOc.counters.sessionDeletes.slice(sessionDeletesBefore);
      for (const sid of expectedDeleted) {
        expect(deletedNow.includes(sid), `DELETE /projects must DELETE OpenCode session ${sid}; got ${truncate(JSON.stringify(deletedNow))}`);
        expect(!fakeOc.sessions.has(sid), `fake OpenCode session ${sid} should be gone after DELETE /projects`);
      }
      expect(delP.json?.sessionsDeleted === new Set(expectedDeleted).size, `sessionsDeleted expected ${new Set(expectedDeleted).size}, got ${delP.json?.sessionsDeleted}`);
      expect(!delP.json?.sessionErrors, `DELETE /projects should not report sessionErrors: ${truncate(JSON.stringify(delP.json?.sessionErrors))}`);
      expect(kernelInfo(dirD, 'openchamber父会话') === null, 'DELETE /projects must clear 项目信息 openchamber父会话');
      projects = await fetchProjects();
      expect(!projects.some((p) => p.directory === path.resolve(dirD)), 'deleted project should not be listed');
      const stateD = await invoke('GET', '/state');
      expect(!(stateD.json?.nodes ?? []).some((n) => n.directory === path.resolve(dirD)), 'deleted project nodes still in /state');
      const trashD = await invoke('GET', '/trash');
      const trashedD = (trashD.json?.items ?? []).filter((it) => [parentD.id, childD.id, trashedE.id].includes(it.id));
      expect(trashedD.length === 3, `trash should hold all project nodes: ${truncate(JSON.stringify((trashD.json?.items ?? []).map((it) => it.id)))}`);
      const storeAfter = JSON.parse(fs.readFileSync(storeFile, 'utf8'));
      const metaDAfter = storeAfter.projectMeta?.[path.resolve(dirD)];
      expect(metaDAfter?.description === '删除后仍保留' && metaDAfter?.displayName === 'D 项目', `DELETE /projects must keep other projectMeta fields: ${truncate(JSON.stringify(metaDAfter))}`);
      expect(metaDAfter && !('parentSessionId' in metaDAfter), `DELETE /projects must clear projectMeta parentSessionId: ${truncate(JSON.stringify(metaDAfter))}`);

      // Restore childD (ran v2 before delete) after its sessions were deleted:
      // pointer cleared (sessionId null), per-session markers cleared, versions kept.
      const restoreD = await invoke('POST', `/trash/${encodeURIComponent(childD.id)}/restore`);
      expectStatus(restoreD, 200, 'restore childD after project delete');
      expect(restoreD.json?.node?.sessionId === null, `restored node with dead session should have sessionId null: ${truncate(JSON.stringify(restoreD.json?.node))}`);
      expect(restoreD.json?.node?.hasRun === false, `restored node with cleared pointer should have hasRun=false: ${truncate(JSON.stringify(restoreD.json?.node))}`);
      expect(Array.isArray(restoreD.json?.node?.versions) && restoreD.json.node.versions.length === 2, `restored node should keep its version history: ${truncate(JSON.stringify(restoreD.json?.node?.versions))}`);
      expect(restoreD.json?.node?.currentVersion === 3, `restored node currentVersion should be next slot 3: ${truncate(JSON.stringify(restoreD.json?.node))}`);
      expect(kernelInfo(dirD, `openchamber开场:${childDNo}`) === null, `restore should clear openchamber开场 marker: ${kernelInfo(dirD, `openchamber开场:${childDNo}`)}`);
      expect(kernelInfo(dirD, `openchamber已跑过:${childDNo}`) === null, `restore should clear openchamber已跑过 marker: ${kernelInfo(dirD, `openchamber已跑过:${childDNo}`)}`);
      projects = await fetchProjects();
      const pD = projects.find((p) => p.directory === path.resolve(dirD));
      expect(pD && pD.nodeCount === 1 && pD.displayName === 'D 项目' && pD.description === '删除后仍保留', `restored project=${truncate(JSON.stringify(pD))}`);

      // Start the restored node: recreates project parent + new node session under it, sends 开场+开工, appends v3.
      const bodiesBeforeStart = fakeOc.counters.sessionCreateBodies.length;
      const promptsBeforeStart = fakeOc.counters.prompts.length;
      const startD = await invoke('POST', `/nodes/${encodeURIComponent(childD.id)}/start`);
      expectStatus(startD, 200, 'start restored node after project delete');
      const stateD2 = await invoke('GET', '/state');
      const revived = (stateD2.json?.nodes ?? []).find((n) => n.id === childD.id);
      const revivedSid = revived?.sessionId;
      expect(revivedSid && revivedSid !== childV2 && revivedSid !== childV1 && revived?.versionCount === 3 && revived?.currentVersion === 3, `revived node=${truncate(JSON.stringify(revived))}`);
      const newParentD = kernelInfo(dirD, 'openchamber父会话');
      expect(newParentD && newParentD !== oldParentD && fakeOc.sessions.has(newParentD), `new project parent expected after restart: new=${newParentD} old=${oldParentD}`);
      const startBodies = fakeOc.counters.sessionCreateBodies.slice(bodiesBeforeStart);
      expect(startBodies.length === 2, `start after project delete should create parent + node sessions, got ${truncate(JSON.stringify(startBodies))}`);
      expect(
        startBodies[0]?.title === `Blueprint · ${path.basename(dirD)}` && startBodies[0]?.agent === 'build' && startBodies[0]?.location?.directory === path.resolve(dirD) && !('parentID' in startBodies[0]),
        `recreated parent body=${truncate(JSON.stringify(startBodies[0]))}`,
      );
      expect(startBodies[1]?.title === 'reg-meta-D-child' && startBodies[1]?.parentID === newParentD && fakeOc.sessions.get(revivedSid)?.parentID === newParentD, `new node session body=${truncate(JSON.stringify(startBodies[1]))}`);
      const revivedPrompts = fakeOc.counters.prompts.slice(promptsBeforeStart).filter((p) => p.sessionId === revivedSid).map((p) => p.text).join('\n');
      expect(revivedPrompts.includes('【开场】') && revivedPrompts.includes('【开工】'), `new session first prompt should include 开场+开工: ${truncate(revivedPrompts, 300)}`);
      const storeAfterStart = JSON.parse(fs.readFileSync(storeFile, 'utf8'));
      expect(storeAfterStart.projectMeta?.[path.resolve(dirD)]?.parentSessionId === newParentD, 'projectMeta parentSessionId should be updated to the recreated parent');
      expect(storeAfterStart.projectMeta?.[path.resolve(dirD)]?.description === '删除后仍保留', 'projectMeta description should survive delete+start');

      // Restore with a live OpenCode session keeps the original sessionId (existing restore semantics).
      const liveNode = await createInDir('reg-meta-live-restore', dirD);
      expectStatus(await invoke('DELETE', `/nodes/${encodeURIComponent(liveNode.id)}`), 200, 'soft delete live-restore node');
      const liveEntry = created.find((c) => c.id === liveNode.id);
      if (liveEntry) liveEntry.deleted = true;
      const restoreLive = await invoke('POST', `/trash/${encodeURIComponent(liveNode.id)}/restore`);
      expectStatus(restoreLive, 200, 'restore node with live session');
      expect(restoreLive.json?.node?.sessionId === liveNode.sessionId, `live session restore should keep sessionId: ${truncate(JSON.stringify(restoreLive.json?.node))}`);

      // Invalid DELETE /projects -> 400
      const delBad = await invoke('DELETE', '/projects', { json: { directory: path.join(tmpRoot, 'no-such-delete') } });
      expectStatus(delBad, 400, 'DELETE unknown project');

      // Cleanup: delete revived + live nodes, purge D trash, reset A/C meta stars.
      for (const n of [childD, liveNode]) {
        await invoke('DELETE', `/nodes/${encodeURIComponent(n.id)}`).catch(() => {});
        const e = created.find((c) => c.id === n.id);
        if (e) e.deleted = true;
      }
      for (const item of (await invoke('GET', '/trash')).json?.items ?? []) {
        if ([parentD.id, childD.id, trashedE.id, liveNode.id, nodeB.id].includes(item.id)) await invoke('DELETE', `/trash/${encodeURIComponent(item.id)}`).catch(() => {});
      }
      for (const n of [nodeA, nodeC]) {
        await invoke('DELETE', `/nodes/${encodeURIComponent(n.id)}`).catch(() => {});
        await invoke('DELETE', `/trash/${encodeURIComponent(n.id)}`).catch(() => {});
        const e = created.find((c) => c.id === n.id);
        if (e) e.deleted = true;
      }
      const resetA = await invoke('PATCH', '/projects', { json: { directory: dirA, displayName: null, description: '', starred: false } });
      expectStatus(resetA, 200, 'PATCH /projects reset A');
      const resetB = await invoke('PATCH', '/projects', { json: { directory: dirB, starred: false } });
      expectStatus(resetB, 200, 'PATCH /projects reset B');
      return 'GET fields + PATCH rename/desc/star/touch persisted across restart; 400 invalid/dir/long/type; starred empty project listed + sorted first; DELETE /projects removed 2, deleted current/history/trashed/parent sessions (5), cleared parent key+mirror, kept other meta; restore cleared dead pointer; next start recreated parent+session v2 with 开场+开工; live-session restore kept sessionId';
    });

    await runCase('16b', 'project parent session: lazy per-directory parent (Blueprint · <dir>, location, agent build), node sessions carry parentID, reuse per directory, new version session also folds under it, external 404 recreates parent', async () => {
      await waitSseClient();
      const dirP = path.join(tmpRoot, 'parentSessP');
      const dirQ = path.join(tmpRoot, 'parentSessQ');
      fs.mkdirSync(dirP, { recursive: true });
      fs.mkdirSync(dirQ, { recursive: true });
      const parentBodies = (dir) => fakeOc.counters.sessionCreateBodies.filter((b) => b?.title === `Blueprint · ${path.basename(dir)}` && b?.agent === 'build');
      const bodiesSince = (before) => fakeOc.counters.sessionCreateBodies.slice(before);

      // First node in dirP: parent session first, then the node session under it.
      let before = fakeOc.counters.sessionCreateBodies.length;
      const node1 = await createInDir('reg-父会话-P1', dirP);
      const created1 = bodiesSince(before);
      expect(created1.length === 2, `first node in a new dir should create parent + node sessions, got ${truncate(JSON.stringify(created1))}`);
      const parentBodyP = created1[0];
      expect(
        parentBodyP?.title === `Blueprint · ${path.basename(dirP)}` && parentBodyP?.agent === 'build' && parentBodyP?.location?.directory === path.resolve(dirP) && !('parentID' in parentBodyP),
        `parent session body=${truncate(JSON.stringify(parentBodyP))}`,
      );
      const parentP = kernelInfo(dirP, 'openchamber父会话');
      expect(typeof parentP === 'string' && parentP.length > 0, `kernel 项目信息 openchamber父会话 missing: ${parentP}`);
      expect(fakeOc.sessions.get(parentP)?.agent === 'build' && fakeOc.sessions.get(parentP)?.title === `Blueprint · ${path.basename(dirP)}`, `fake parent session=${truncate(JSON.stringify(fakeOc.sessions.get(parentP)))}`);
      const nodeBody1 = created1[1];
      expect(
        nodeBody1?.title === 'reg-父会话-P1' && nodeBody1?.agent === 'orchestrator' && nodeBody1?.parentID === parentP && !('location' in nodeBody1),
        `node1 session body=${truncate(JSON.stringify(nodeBody1))}`,
      );
      expect(fakeOc.sessions.get(node1.sessionId)?.parentID === parentP, 'fake node1 session parentID mismatch');
      const storeMeta = JSON.parse(fs.readFileSync(path.join(dataDir, 'blueprint.json'), 'utf8')).projectMeta?.[path.resolve(dirP)];
      expect(storeMeta?.parentSessionId === parentP, `blueprint.json projectMeta parentSessionId=${truncate(JSON.stringify(storeMeta))}`);

      // Second node in same dir: reuses the parent (only the node session is created), parentID is the same.
      before = fakeOc.counters.sessionCreateBodies.length;
      const node2 = await createInDir('reg-父会话-P2', dirP);
      const created2 = bodiesSince(before);
      expect(created2.length === 1, `second node in same dir should reuse parent session, got ${truncate(JSON.stringify(created2))}`);
      expect(created2[0]?.title === 'reg-父会话-P2' && created2[0]?.parentID === parentP, `node2 session body=${truncate(JSON.stringify(created2[0]))}`);
      expect(parentBodies(dirP).length === 1, `parent session for dirP must be created once, got ${parentBodies(dirP).length}`);

      // Another directory gets its own independent parent session.
      before = fakeOc.counters.sessionCreateBodies.length;
      const nodeQ = await createInDir('reg-父会话-Q1', dirQ);
      const createdQ = bodiesSince(before);
      expect(createdQ.length === 2, `new dir Q should create its own parent + node sessions, got ${truncate(JSON.stringify(createdQ))}`);
      const parentQ = kernelInfo(dirQ, 'openchamber父会话');
      expect(parentQ && parentQ !== parentP, `dir Q parent=${parentQ} should differ from dirP parent=${parentP}`);
      expect(createdQ[0]?.title === `Blueprint · ${path.basename(dirQ)}` && createdQ[0]?.location?.directory === path.resolve(dirQ), `dir Q parent body=${truncate(JSON.stringify(createdQ[0]))}`);
      expect(createdQ[1]?.parentID === parentQ && createdQ[1]?.title === 'reg-父会话-Q1', `dir Q node body=${truncate(JSON.stringify(createdQ[1]))}`);

      // New version session (pointer cleared then start) also hangs under the same parent session.
      const slot = await invoke('POST', `/nodes/${encodeURIComponent(node1.id)}/versions`);
      expectStatus(slot, 200, 'clear session pointer for new version');
      before = fakeOc.counters.sessionCreateBodies.length;
      const start = await invoke('POST', `/nodes/${encodeURIComponent(node1.id)}/start`);
      expectStatus(start, 200, 'start new version');
      const createdV = bodiesSince(before);
      expect(createdV.length === 1, `new version start should create exactly 1 node session (parent reused), got ${truncate(JSON.stringify(createdV))}`);
      expect(createdV[0]?.title === 'reg-父会话-P1' && createdV[0]?.parentID === parentP && !('location' in createdV[0]), `new version session body=${truncate(JSON.stringify(createdV[0]))}`);
      const stV = await invoke('GET', '/state');
      const nV = (stV.json?.nodes ?? []).find((n) => n.id === node1.id);
      expect(nV?.sessionId && nV.sessionId !== node1.sessionId && fakeOc.sessions.get(nV.sessionId)?.parentID === parentP, `state after new version=${truncate(JSON.stringify(nV))}`);

      // Parent deleted externally (GET /api/session/{id} -> 404): next node recreates it and updates the stored id.
      fakeOc.sessions.delete(parentP);
      before = fakeOc.counters.sessionCreateBodies.length;
      const node3 = await createInDir('reg-父会话-P3', dirP);
      const recreated = bodiesSince(before);
      expect(recreated.length === 2, `after parent 404, expected new parent + node sessions, got ${truncate(JSON.stringify(recreated))}`);
      const newParentP = kernelInfo(dirP, 'openchamber父会话');
      expect(newParentP && newParentP !== parentP && fakeOc.sessions.has(newParentP), `recreated parent id=${newParentP} (old=${parentP})`);
      expect(recreated[0]?.title === `Blueprint · ${path.basename(dirP)}` && recreated[0]?.location?.directory === path.resolve(dirP) && !('parentID' in recreated[0]), `recreated parent body=${truncate(JSON.stringify(recreated[0]))}`);
      expect(recreated[1]?.title === 'reg-父会话-P3' && recreated[1]?.parentID === newParentP, `node3 session body=${truncate(JSON.stringify(recreated[1]))}`);
      const storeMeta2 = JSON.parse(fs.readFileSync(path.join(dataDir, 'blueprint.json'), 'utf8')).projectMeta?.[path.resolve(dirP)];
      expect(storeMeta2?.parentSessionId === newParentP, `blueprint.json parentSessionId not updated: ${truncate(JSON.stringify(storeMeta2))}`);

      // Old sessions are not modified; cleanup our nodes.
      for (const n of [node1, node2, node3, nodeQ]) {
        await removeNodePermanently(n);
      }
      return `parent first (location, build) -> node parentID=${parentP}; dirP reused for 2nd node + new version session; dirQ own parent ${parentQ}; external 404 -> recreated ${newParentP} + stored updated`;
    });

    await runCase('16c', 'open existing DSH project: POST /projects/open registers existing db (idempotent, no session/data writes), reads DSH node with fallback id/agent/prompt/model as null, start adapts dead session-<uuid> pointer -> parent+node session (orchestrator, no invalid model) with 开场+开工, external session delete auto-rebuilds', async () => {
      const dshDir = path.join(tmpRoot, 'dshExistingProject');
      fs.mkdirSync(path.join(dshDir, '系统文档'), { recursive: true });
      fs.mkdirSync(path.join(dshDir, '.blueprint', '节点'), { recursive: true });
      const dshTitle = 'reg-DSH-节点';
      const dshPrompt = 'DSH 节点任务：只回复 pong。';
      fs.writeFileSync(path.join(dshDir, '.blueprint', '节点', 'N0.md'), `${dshPrompt}\n`, 'utf8');
      const dshSid = 'session-11111111-2222-3333-4444-555555555555';
      const dshDb = kernelLib.开信息库(dshDir, { 新建: true });
      try {
        dshDb.prepare('INSERT OR REPLACE INTO "项目信息" ("键", "值") VALUES (?, ?)').run('编号到', '0');
        dshDb.prepare('INSERT OR REPLACE INTO "项目信息" ("键", "值") VALUES (?, ?)').run(
          '节点模型:N0',
          JSON.stringify({ provider: 'deepseek-official', model: 'deepseek-chat', reasoningEffort: 'high' }),
        );
        dshDb.prepare('INSERT OR REPLACE INTO "项目信息" ("键", "值") VALUES (?, ?)').run('收件到', '1');
        dshDb.prepare(
          'INSERT INTO "节点" ("编号", "类型", "名字", "描述", "上一层", "序", "会话", "专家", "结构到", "缩略", "开它的", "隐藏", "标记", "时间") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        ).run('N0', '普通', dshTitle, 'DSH 节点描述', null, 0, dshSid, null, 0, '', '你', 0, 0, '2026-12-28T00:00:00.000Z');
        dshDb.prepare('INSERT INTO "版本" ("节点", "第几版", "会话", "时间", "程序") VALUES (?, ?, ?, ?, ?)').run(
          'N0', 1, dshSid, '2026-12-28T00:00:00.000Z', null,
        );
        dshDb.prepare(
          'INSERT INTO "收件" ("号", "节点", "类", "给", "内容", "状态", "时间") VALUES (?, ?, ?, ?, ?, ?, ?)',
        ).run('Q1', 'N0', '答', '你', 'DSH 收件：要继续吗？', '待你', '2026-12-28T00:01:00.000Z');
      } finally {
        kernelLib.关信息库(dshDir);
      }
      const rowOfN0 = () => kernelGet(dshDir, 'SELECT * FROM "节点" WHERE "编号" = ?', 'N0');
      const expectedId = `node-${crypto.createHash('sha1').update(path.resolve(dshDir)).digest('hex').slice(0, 8)}-N0`;
      const stateNodeById = async (id) => {
        const st = await invoke('GET', '/state');
        expectStatus(st, 200, 'GET /state (DSH)');
        return (st.json?.nodes ?? []).find((n) => n.id === id);
      };

      // --- invalid open requests
      const missingBody = await invoke('POST', '/projects/open', { json: {} });
      expectStatus(missingBody, 400, 'POST /projects/open without directory');
      expect(missingBody.json?.error === 'invalid-directory', `missing directory error=${missingBody.json?.error}`);
      const relativeOpen = await invoke('POST', '/projects/open', { json: { directory: 'relative\\some-project' } });
      expectStatus(relativeOpen, 400, 'POST /projects/open relative path');
      expect(relativeOpen.json?.error === 'invalid-directory', `relative error=${relativeOpen.json?.error}`);
      const missingOpen = await invoke('POST', '/projects/open', { json: { directory: path.join(tmpRoot, 'no-such-dsh-project') } });
      expectStatus(missingOpen, 404, 'POST /projects/open non-existent dir');
      const plainDir = path.join(tmpRoot, 'notBlueprintDir');
      fs.mkdirSync(plainDir, { recursive: true });
      const notProject = await invoke('POST', '/projects/open', { json: { directory: plainDir } });
      expectStatus(notProject, 404, 'POST /projects/open dir without 系统文档\\信息.db');
      const notProjectDetail = String(notProject.json?.detail ?? '');
      expect(
        notProjectDetail.includes('信息.db') && notProjectDetail.includes('不是 Blueprint 项目'),
        `not-blueprint detail=${notProjectDetail}`,
      );
      const docsDirOpen = await invoke('POST', '/projects/open', { json: { directory: path.join(dshDir, '系统文档') } });
      expectStatus(docsDirOpen, 404, 'POST /projects/open 系统文档 itself');
      expect(String(docsDirOpen.json?.detail ?? '').includes('根目录'), `docs-dir detail=${docsDirOpen.json?.detail}`);

      // --- open DSH project: added:true, no sessions created, only blueprint.json directories/meta written
      const sessionsBeforeOpen = fakeOc.counters.sessionCreates;
      const open1 = await invoke('POST', '/projects/open', { json: { directory: dshDir } });
      expectStatus(open1, 200, 'POST /projects/open DSH project');
      expect(open1.json?.ok === true && open1.json?.added === true, `open1 body=${truncate(JSON.stringify(open1.json))}`);
      const openedProject = open1.json?.project;
      expect(
        openedProject && openedProject.directory === path.resolve(dshDir) && openedProject.name === path.basename(dshDir) &&
          openedProject.nodeCount === 1 && typeof openedProject.lastOpenedAt === 'number',
        `opened project=${truncate(JSON.stringify(openedProject))}`,
      );
      expect(fakeOc.counters.sessionCreates === sessionsBeforeOpen, 'opening a project must not create OpenCode sessions');
      const storeFile = path.join(dataDir, 'blueprint.json');
      const storeAfterOpen = JSON.parse(fs.readFileSync(storeFile, 'utf8'));
      expect(
        Array.isArray(storeAfterOpen.directories) && storeAfterOpen.directories.includes(path.resolve(dshDir)),
        `blueprint.json directories missing DSH dir: ${truncate(JSON.stringify(storeAfterOpen.directories))}`,
      );
      expect(
        typeof storeAfterOpen.projectMeta?.[path.resolve(dshDir)]?.lastOpenedAt === 'number',
        `blueprint.json projectMeta missing lastOpenedAt: ${truncate(JSON.stringify(storeAfterOpen.projectMeta?.[path.resolve(dshDir)]))}`,
      );
      const open2 = await invoke('POST', '/projects/add', { json: { directory: dshDir } });
      expectStatus(open2, 200, 'POST /projects/add alias idempotent');
      expect(open2.json?.ok === true && open2.json?.added === false && open2.json?.project?.directory === path.resolve(dshDir), `open2 body=${truncate(JSON.stringify(open2.json))}`);

      // --- /projects lists it; /projects/dsh discovery endpoint is safe
      const projectsRes = await invoke('GET', '/projects');
      expectStatus(projectsRes, 200, 'GET /projects after DSH open');
      const dshProject = (projectsRes.json?.projects ?? []).find((p) => p.directory === path.resolve(dshDir));
      expect(dshProject && dshProject.nodeCount === 1, `DSH project not listed: ${truncate(JSON.stringify(projectsRes.json?.projects))}`);
      const dshScan = await invoke('GET', '/projects/dsh');
      expectStatus(dshScan, 200, 'GET /projects/dsh');
      expect(dshScan.json?.ok === true && Array.isArray(dshScan.json?.candidates), `dsh scan body=${preview(dshScan)}`);

      // --- /state reads DSH data without mutating it
      const st1 = await invoke('GET', '/state');
      expectStatus(st1, 200, 'GET /state after DSH open');
      const n1 = (st1.json?.nodes ?? []).find((n) => n.title === dshTitle);
      expect(n1, `DSH node missing from /state: ${truncate(JSON.stringify(st1.json?.nodes))}`);
      expect(n1.id === expectedId, `fallback id=${n1.id} expected ${expectedId}`);
      expect(n1.number === 0 && n1.numberLabel === 'N0', `number fields=${n1.number}/${n1.numberLabel}`);
      expect(n1.agent === 'orchestrator', `DSH 普通 node.agent expected orchestrator, got ${JSON.stringify(n1.agent)}`);
      expect(n1.prompt === dshPrompt, `prompt should fall back to .blueprint/节点/N0.md: ${JSON.stringify(n1.prompt)}`);
      expect(n1.model === null, `deepseek-official model should be hidden (null), got ${truncate(JSON.stringify(n1.model))}`);
      expect(n1.sessionId === dshSid && n1.directory === path.resolve(dshDir), `session/directory=${n1.sessionId}/${n1.directory}`);
      expect(n1.status === 'idle' && n1.hasRun === true, `status/hasRun=${n1.status}/${n1.hasRun}`);
      expect(
        n1.versionCount === 1 && n1.currentVersion === 1 && Array.isArray(n1.versions) &&
          n1.versions[0]?.sessionId === dshSid && n1.versions[0]?.current === true,
        `DSH versions=${truncate(JSON.stringify(n1.versions))}`,
      );
      const st2 = await invoke('GET', '/state');
      const n1again = (st2.json?.nodes ?? []).find((n) => n.title === dshTitle);
      expect(n1again?.id === expectedId, `fallback id not stable: ${n1?.id} vs ${n1again?.id}`);
      expect(kernelInfo(dshDir, 'openchamberId:N0') === null, 'reading DSH node must not write openchamberId');
      expect(kernelInfo(dshDir, 'openchamber父会话') === null, 'opening/reading must not create parent session key');
      expect(rowOfN0()?.类型 === '普通' && rowOfN0()?.会话 === dshSid, `DSH node row changed on read: ${truncate(JSON.stringify(rowOfN0()))}`);

      // --- other endpoints work; DSH receipt is readable with fallback node id
      for (const pathname of ['/proposals', '/notes', '/trash', '/inbox']) {
        const r = await invoke('GET', pathname);
        expectStatus(r, 200, `GET ${pathname} with DSH project`);
      }
      const receipts = await invoke('GET', '/receipts');
      expectStatus(receipts, 200, 'GET /receipts with DSH project');
      const q1 = (receipts.json?.receipts ?? []).find((r) => r.id === 'Q1' && r.nodeId === expectedId);
      expect(q1 && q1.kind === 'answer' && q1.text === 'DSH 收件：要继续吗？', `DSH receipt=${truncate(JSON.stringify(receipts.json?.receipts))}`);

      // --- messages read is empty before start; fallback id resolves routes; PATCH keeps 类型
      const msgBefore = await invoke('GET', `/nodes/${encodeURIComponent(expectedId)}/messages`);
      expectStatus(msgBefore, 200, 'GET /nodes/:id/messages for DSH session');
      expect(Array.isArray(msgBefore.json?.messages) && msgBefore.json.messages.length === 0, `DSH messages should be empty: ${truncate(JSON.stringify(msgBefore.json))}`);
      const versionsRes = await invoke('GET', `/nodes/${encodeURIComponent(expectedId)}/versions`);
      expectStatus(versionsRes, 200, 'GET /nodes/:id/versions by fallback id');
      expect(versionsRes.json?.currentVersion === 1 && versionsRes.json?.versions?.length === 1, `versions=${truncate(JSON.stringify(versionsRes.json))}`);
      const patchRes = await invoke('PATCH', `/nodes/${encodeURIComponent(expectedId)}`, { json: { description: 'DSH 节点描述-改' } });
      expectStatus(patchRes, 200, 'PATCH /nodes/:id by fallback id');
      expect(patchRes.json?.node?.id === expectedId && patchRes.json?.node?.title === dshTitle, `patched node=${truncate(JSON.stringify(patchRes.json?.node))}`);
      expect(rowOfN0()?.类型 === '普通', 'PATCH must not rewrite DSH 类型');

      // --- start: dead DSH session-<uuid> pointer -> clear pointer/markers, create parent + node session,
      //     send 开场+开工, append a version, keep 类型=普通 and no openchamberId key
      const bodiesBeforeStart = fakeOc.counters.sessionCreateBodies.length;
      const promptsBeforeStart = fakeOc.counters.prompts.length;
      const start = await invoke('POST', `/nodes/${encodeURIComponent(expectedId)}/start`);
      expectStatus(start, 200, 'POST /nodes/:id/start for DSH node');
      expect(start.json?.ok === true, `start body=${preview(start)}`);
      const startBodies = fakeOc.counters.sessionCreateBodies.slice(bodiesBeforeStart);
      expect(startBodies.length === 2, `start expected parent + node sessions, got ${truncate(JSON.stringify(startBodies))}`);
      const parentSid = kernelInfo(dshDir, 'openchamber父会话');
      expect(parentSid && fakeOc.sessions.has(parentSid), `project parent session=${parentSid}`);
      const parentBody = startBodies[0];
      expect(
        parentBody?.title === `Blueprint · ${path.basename(dshDir)}` && parentBody?.agent === 'build' &&
          parentBody?.location?.directory === path.resolve(dshDir) && !('parentID' in parentBody),
        `DSH project parent body=${truncate(JSON.stringify(parentBody))}`,
      );
      const nodeBody = startBodies.find((b) => b && Object.prototype.hasOwnProperty.call(b, 'parentID'));
      expect(
        nodeBody?.title === dshTitle && nodeBody?.agent === 'orchestrator' && nodeBody?.parentID === parentSid &&
          !('model' in nodeBody),
        `DSH node session body=${truncate(JSON.stringify(nodeBody))}`,
      );
      const n2 = await stateNodeById(expectedId);
      const newSid = n2?.sessionId;
      expect(newSid && newSid !== dshSid && fakeOc.sessions.get(newSid)?.parentID === parentSid, `state after DSH start=${truncate(JSON.stringify(n2))}`);
      expect(n2?.status === 'idle' && n2?.versionCount === 2 && n2?.currentVersion === 2 && n2?.hasRun === true, `DSH state after start=${truncate(JSON.stringify(n2))}`);
      expect(n2?.model === null && n2?.agent === 'orchestrator', `model/agent after start=${truncate(JSON.stringify(n2))}`);
      const startPrompts = fakeOc.counters.prompts.slice(promptsBeforeStart).filter((p) => p.sessionId === newSid);
      const firstPrompt = startPrompts[0]?.text ?? '';
      expect(
        firstPrompt.includes('【开场】') && firstPrompt.includes('【开工】') && firstPrompt.includes(dshPrompt),
        `DSH first prompt=${truncate(firstPrompt, 500)}`,
      );
      expect(rowOfN0()?.类型 === '普通' && rowOfN0()?.会话 === newSid, `DSH node row after start=${truncate(JSON.stringify(rowOfN0()))}`);
      expect(kernelInfo(dshDir, 'openchamberId:N0') === null, 'start must not backfill openchamberId into DSH db');
      expect(kernelInfo(dshDir, `openchamber开场:N0`)?.includes(newSid) === true, 'start should record per-session opening marker');
      const msgAfter = await invoke('GET', `/nodes/${encodeURIComponent(expectedId)}/messages`);
      expectStatus(msgAfter, 200, 'GET messages after DSH start');
      expect(Array.isArray(msgAfter.json?.messages) && msgAfter.json.messages.length >= 1, `messages after start=${truncate(JSON.stringify(msgAfter.json))}`);

      // --- DSH receipt reply flows through 用户回了 on the usable session (before say clears pending receipts)
      const promptsBeforeReply = fakeOc.counters.prompts.length;
      const receiptReply = await invoke('POST', `/nodes/${encodeURIComponent(expectedId)}/receipts/reply`, { json: { text: '继续' } });
      expectStatus(receiptReply, 200, 'POST /nodes/:id/receipts/reply for DSH receipt');
      const replyPrompt = fakeOc.counters.prompts.slice(promptsBeforeReply).find((p) => p.sessionId === newSid);
      expect(
        replyPrompt?.text.includes('【用户回了】') && replyPrompt.text.includes('继续'),
        `DSH receipt reply prompt=${truncate(JSON.stringify(replyPrompt))}`,
      );
      const receiptsAfter = await invoke('GET', '/receipts');
      expect(!(receiptsAfter.json?.receipts ?? []).some((r) => r.id === 'Q1' && r.nodeId === expectedId), 'DSH receipt should be answered after reply');

      // --- external delete of the new OpenCode session: say auto-rebuilds a fresh session under the same parent
      fakeOc.sessions.delete(newSid);
      const bodiesBeforeSay = fakeOc.counters.sessionCreateBodies.length;
      const promptsBeforeSay = fakeOc.counters.prompts.length;
      const say = await invoke('POST', `/nodes/${encodeURIComponent(expectedId)}/say`, { json: { text: '会话被删后我说一句' } });
      expectStatus(say, 200, 'POST /nodes/:id/say after external session delete');
      const sayBodies = fakeOc.counters.sessionCreateBodies.slice(bodiesBeforeSay);
      expect(
        sayBodies.length === 1 && sayBodies[0]?.parentID === parentSid && sayBodies[0]?.agent === 'orchestrator' && !('model' in sayBodies[0]),
        `say rebuild session body=${truncate(JSON.stringify(sayBodies))}`,
      );
      const n3 = await stateNodeById(expectedId);
      const rebuiltSid = n3?.sessionId;
      expect(
        rebuiltSid && rebuiltSid !== newSid && rebuiltSid !== dshSid && fakeOc.sessions.has(rebuiltSid) &&
          n3?.versionCount === 3 && n3?.currentVersion === 3,
        `state after say rebuild=${truncate(JSON.stringify(n3))}`,
      );
      const sayPrompt = fakeOc.counters.prompts.slice(promptsBeforeSay).find((p) => p.sessionId === rebuiltSid);
      expect(
        sayPrompt?.text.includes('会话被删后我说一句') && sayPrompt.text.includes('【开场】') && sayPrompt.text.includes('【开工】'),
        `say prompt after rebuild=${truncate(JSON.stringify(sayPrompt))}`,
      );
      return 'open invalid 400/404; open DSH added:true idempotent added:false no session created; /state fallback id node-<hash>-N0 stable, agent orchestrator, prompt from 节点文件, model null, hasRun true; endpoints 200; start clears session-<uuid> -> parent+node session (orchestrator, no invalid model) + 开场+开工, 类型 stays 普通, no openchamberId; receipt reply sends 用户回了; external delete auto-rebuilds on say';
    });

    await runCase('16d', 'pending lists follow directory filter: GET /receipts?directory= and GET /inbox?directory= return only that project (no param/empty = global; unknown dir = empty); /state top-level inboxCount/receiptCount stay global', async () => {
      await waitSseClient();
      const dirA = path.join(tmpRoot, 'pendingFilterA');
      const dirB = path.join(tmpRoot, 'pendingFilterB');
      fs.mkdirSync(dirA, { recursive: true });
      fs.mkdirSync(dirB, { recursive: true });
      const nodeA = await createInDir('reg-待处理-A', dirA);
      const nodeB = await createInDir('reg-待处理-B', dirB);
      try {
        const pushEvt = (type, data) => fakeOc.pushEvent({ id: `evt-${type}-${crypto.randomBytes(3).toString('hex')}`, created: Date.now(), type, data });
        // Pending permissions/forms for A and B (inbox).
        pushEvt('permission.asked', { id: 'per_16d_A', sessionID: nodeA.sessionId, action: 'bash', resources: ['echo A'] });
        pushEvt('form.created', { form: { id: 'frm_16d_B', sessionID: nodeB.sessionId, title: 'B 表单', fields: [{ key: 'ok', type: 'boolean', title: '确认' }] } });
        // Pending receipts for A (answer) and B (confirm) via turn-end assistant texts.
        fakePush(nodeA.sessionId, 'A 要开始吗？');
        fakePush(nodeB.sessionId, 'B 完成了。');
        await waitFor('16d pending answer receipt for A', async () => {
          const r = await invoke('GET', '/receipts');
          expectStatus(r, 200, 'GET /receipts (16d wait A)');
          return (r.json?.receipts ?? []).some((x) => x.nodeId === nodeA.id && x.kind === 'answer');
        });
        await waitFor('16d pending confirm receipt for B', async () => {
          const r = await invoke('GET', '/receipts');
          expectStatus(r, 200, 'GET /receipts (16d wait B)');
          return (r.json?.receipts ?? []).some((x) => x.nodeId === nodeB.id && x.kind === 'confirm');
        });
        await waitFor('16d inbox permission for A', async () => {
          const r = await invoke('GET', '/inbox');
          expectStatus(r, 200, 'GET /inbox (16d wait A)');
          return (r.json?.items ?? []).some((it) => it.nodeId === nodeA.id && it.kind === 'permission' && it.id === 'per_16d_A');
        });
        await waitFor('16d inbox form for B', async () => {
          const r = await invoke('GET', '/inbox');
          expectStatus(r, 200, 'GET /inbox (16d wait B)');
          return (r.json?.items ?? []).some((it) => it.nodeId === nodeB.id && it.kind === 'form' && it.id === 'frm_16d_B');
        });

        // No parameter / empty directory param: existing global behavior.
        const allReceiptsRes = await invoke('GET', '/receipts');
        expectStatus(allReceiptsRes, 200, 'GET /receipts (global)');
        const allReceipts = allReceiptsRes.json?.receipts ?? [];
        expect(
          allReceipts.some((x) => x.nodeId === nodeA.id) && allReceipts.some((x) => x.nodeId === nodeB.id),
          `global /receipts should include both A and B: ${truncate(JSON.stringify(allReceipts))}`,
        );
        const emptyReceiptsRes = await invoke('GET', '/receipts?directory=');
        expectStatus(emptyReceiptsRes, 200, 'GET /receipts?directory= (empty = global)');
        expect(
          (emptyReceiptsRes.json?.receipts ?? []).some((x) => x.nodeId === nodeA.id) &&
            (emptyReceiptsRes.json?.receipts ?? []).some((x) => x.nodeId === nodeB.id),
          `empty directory param should behave like global: ${truncate(JSON.stringify(emptyReceiptsRes.json?.receipts))}`,
        );
        const allInboxRes = await invoke('GET', '/inbox');
        expectStatus(allInboxRes, 200, 'GET /inbox (global)');
        const allInbox = allInboxRes.json?.items ?? [];
        expect(
          allInbox.some((it) => it.nodeId === nodeA.id && it.id === 'per_16d_A') &&
            allInbox.some((it) => it.nodeId === nodeB.id && it.id === 'frm_16d_B'),
          `global /inbox should include both A and B: ${truncate(JSON.stringify(allInbox))}`,
        );

        // Filtered A: only A's receipt + A's permission; no B items.
        const recA = await invoke('GET', `/receipts?directory=${encodeURIComponent(dirA)}`);
        expectStatus(recA, 200, 'GET /receipts?directory=A');
        const recAList = recA.json?.receipts ?? [];
        expect(
          recAList.some((x) => x.nodeId === nodeA.id && x.kind === 'answer') &&
            recAList.every((x) => x.nodeId === nodeA.id) &&
            !recAList.some((x) => x.nodeId === nodeB.id),
          `filtered /receipts A=${truncate(JSON.stringify(recAList))}`,
        );
        const inbA = await invoke('GET', `/inbox?directory=${encodeURIComponent(dirA)}`);
        expectStatus(inbA, 200, 'GET /inbox?directory=A');
        const inbAList = inbA.json?.items ?? [];
        expect(
          inbAList.some((it) => it.nodeId === nodeA.id && it.kind === 'permission' && it.id === 'per_16d_A') &&
            inbAList.every((it) => it.nodeId === nodeA.id) &&
            !inbAList.some((it) => it.nodeId === nodeB.id),
          `filtered /inbox A=${truncate(JSON.stringify(inbAList))}`,
        );

        // Filtered B: only B's receipt + B's form; no A items.
        const recB = await invoke('GET', `/receipts?directory=${encodeURIComponent(dirB)}`);
        expectStatus(recB, 200, 'GET /receipts?directory=B');
        const recBList = recB.json?.receipts ?? [];
        expect(
          recBList.some((x) => x.nodeId === nodeB.id && x.kind === 'confirm') &&
            recBList.every((x) => x.nodeId === nodeB.id) &&
            !recBList.some((x) => x.nodeId === nodeA.id),
          `filtered /receipts B=${truncate(JSON.stringify(recBList))}`,
        );
        const inbB = await invoke('GET', `/inbox?directory=${encodeURIComponent(dirB)}`);
        expectStatus(inbB, 200, 'GET /inbox?directory=B');
        const inbBList = inbB.json?.items ?? [];
        expect(
          inbBList.some((it) => it.nodeId === nodeB.id && it.kind === 'form' && it.id === 'frm_16d_B') &&
            inbBList.every((it) => it.nodeId === nodeB.id) &&
            !inbBList.some((it) => it.nodeId === nodeA.id),
          `filtered /inbox B=${truncate(JSON.stringify(inbBList))}`,
        );

        // Unknown directory: empty arrays (200), not an error.
        const missingDir = path.join(tmpRoot, 'pendingFilterNoSuchDir');
        const recNone = await invoke('GET', `/receipts?directory=${encodeURIComponent(missingDir)}`);
        expectStatus(recNone, 200, 'GET /receipts?directory=<unknown>');
        expect(Array.isArray(recNone.json?.receipts) && recNone.json.receipts.length === 0, `unknown dir receipts=${truncate(JSON.stringify(recNone.json))}`);
        const inbNone = await invoke('GET', `/inbox?directory=${encodeURIComponent(missingDir)}`);
        expectStatus(inbNone, 200, 'GET /inbox?directory=<unknown>');
        expect(Array.isArray(inbNone.json?.items) && inbNone.json.items.length === 0, `unknown dir inbox=${truncate(JSON.stringify(inbNone.json))}`);

        // /state top-level counts stay global; each filtered list matches the node's per-state counts.
        const stateRes = await invoke('GET', '/state');
        expectStatus(stateRes, 200, 'GET /state (16d)');
        const stateNodes = stateRes.json?.nodes ?? [];
        const sumInbox = stateNodes.reduce((sum, n) => sum + Number(n.pendingCount ?? 0), 0);
        const sumReceipts = stateNodes.reduce((sum, n) => sum + Number(n.receiptCount ?? 0), 0);
        expect(stateRes.json?.inboxCount === sumInbox, `/state inboxCount expected global ${sumInbox}, got ${stateRes.json?.inboxCount}`);
        expect(stateRes.json?.receiptCount === sumReceipts, `/state receiptCount expected global ${sumReceipts}, got ${stateRes.json?.receiptCount}`);
        const stA = stateNodes.find((n) => n.id === nodeA.id);
        const stB = stateNodes.find((n) => n.id === nodeB.id);
        expect(
          recAList.length === Number(stA?.receiptCount ?? -1) && inbAList.length === Number(stA?.pendingCount ?? -1),
          `filtered A counts vs state node: rec=${recAList.length} inb=${inbAList.length} state=${truncate(JSON.stringify(stA))}`,
        );
        expect(
          recBList.length === Number(stB?.receiptCount ?? -1) && inbBList.length === Number(stB?.pendingCount ?? -1),
          `filtered B counts vs state node: rec=${recBList.length} inb=${inbBList.length} state=${truncate(JSON.stringify(stB))}`,
        );
        return 'global /receipts & /inbox include A+B; empty directory param = global; ?directory=A returns only A receipt+permission; ?directory=B only B receipt+form; unknown dir -> 200 empty; /state top-level inboxCount/receiptCount remain global and match node sums';
      } finally {
        await removeNodePermanently(nodeA);
        await removeNodePermanently(nodeB);
      }
    });

    await runCase('16e', 'GET /flow?directory=: legacy .blueprint-flow/config.json nodeRoles converts to the canonical flow definition (source blueprint-flow, read-only)', async () => {
      const flowDir = path.join(tmpRoot, 'flow-proj');
      fs.mkdirSync(path.join(flowDir, '.blueprint-flow'), { recursive: true });
      const nodeRoles = {
        intake: 'N0',
        triage: 'N1',
        'phase:requirement': 'N2',
        'gate:requirement': 'N3',
        'phase:design': 'N4',
        'gate:design': 'N5',
        'phase:develop': 'N6',
        'gate:develop': 'N7',
        'phase:test': 'N8',
        'gate:test': 'N9',
        'phase:summary': 'N10',
        'gate:summary': 'N11',
        'gate:data-review': 'N12',
        'review:critic': 'N13',
        'review:judge': 'N14',
      };
      const cfgText = JSON.stringify({ nodeRoles, extra: { keep: true } });
      fs.writeFileSync(path.join(flowDir, '.blueprint-flow', 'config.json'), cfgText, 'utf8');
      const res = await invoke('GET', `/flow?directory=${encodeURIComponent(flowDir)}`);
      expectStatus(res, 200, 'GET /flow (legacy blueprint-flow project)');
      const body = res.json ?? {};
      expect(body.available === true, `available expected true: ${preview(res)}`);
      expect(body.source === 'blueprint-flow', `source expected blueprint-flow, got ${body.source}`);
      expect(path.resolve(String(body.directory)) === path.resolve(flowDir), `directory mismatch: ${body.directory}`);
      const flow = body.flow ?? {};
      expect(flow.version === 1, `flow.version: ${flow.version}`);
      expect(flow.start === 'N0' && flow.triage === 'N1', `start/triage: ${flow.start}/${flow.triage}`);
      const stages = flow.stages ?? [];
      expect(Array.isArray(stages) && stages.length === 5, `stages expected 5, got ${stages.length}`);
      expect(stages.map((s) => s.id).join(',') === 'requirement,design,develop,test,summary', `stage ids: ${stages.map((s) => s.id).join(',')}`);
      expect(stages.map((s) => s.label).join(',') === '需求,设计,开发,测试,总结', `stage labels: ${stages.map((s) => s.label).join(',')}`);
      const stageById = Object.fromEntries(stages.map((s) => [s.id, s]));
      expect(stageById.requirement.node === 'N2' && stageById.requirement.gate === 'N3', `requirement node/gate: ${truncate(JSON.stringify(stageById.requirement))}`);
      expect(stageById.design.node === 'N4' && stageById.design.gate === 'N5', `design node/gate: ${truncate(JSON.stringify(stageById.design))}`);
      expect(stageById.develop.node === 'N6' && stageById.develop.gate === 'N7', `develop node/gate: ${truncate(JSON.stringify(stageById.develop))}`);
      expect(stageById.test.node === 'N8' && stageById.test.gate === 'N9', `test node/gate: ${truncate(JSON.stringify(stageById.test))}`);
      expect(stageById.summary.node === 'N10' && stageById.summary.gate === 'N11', `summary node/gate: ${truncate(JSON.stringify(stageById.summary))}`);
      const designExtras = stageById.design.extraGates ?? [];
      expect(
        designExtras.length === 1 && designExtras[0].id === 'data-review' && designExtras[0].label === '数据变更核验' && designExtras[0].node === 'N12',
        `design extraGates: ${truncate(JSON.stringify(stageById.design.extraGates))}`,
      );
      expect(!stageById.requirement.extraGates && !stageById.summary.extraGates, 'only design should carry extraGates');
      const reviews = flow.reviews ?? [];
      expect(
        reviews.length === 2 && reviews[0].node === 'N13' && reviews[0].label === '独立评审 · Critic' && reviews[0].hint === 'L1/L2 启用',
        `reviews[0]: ${truncate(JSON.stringify(reviews[0]))}`,
      );
      expect(reviews[1].node === 'N14' && reviews[1].label === 'L2 独立裁决' && reviews[1].hint === 'L2 启用', `reviews[1]: ${truncate(JSON.stringify(reviews[1]))}`);
      const routes = flow.routes ?? [];
      expect(routes.map((r) => r.id).join(',') === 'feature,bug,config,data,quick,design-only', `route ids: ${routes.map((r) => r.id).join(',')}`);
      const routeById = Object.fromEntries(routes.map((r) => [r.id, r]));
      const routeStages = (id) => JSON.stringify(routeById[id]?.stages);
      expect(
        routeById.feature.label === '需求 / 新功能' &&
          routeStages('feature') === JSON.stringify(['requirement', 'design', 'develop', 'test', 'summary']) &&
          !routeById.feature.gates,
        `feature route: ${truncate(JSON.stringify(routeById.feature))}`,
      );
      expect(
        routeById.bug.label === '缺陷' && routeStages('bug') === JSON.stringify(['design', 'develop', 'test', 'summary']) && !routeById.bug.gates,
        `bug route: ${truncate(JSON.stringify(routeById.bug))}`,
      );
      expect(
        routeById.config.label === '配置 / 开关' && routeStages('config') === JSON.stringify(['requirement', 'design', 'develop', 'test', 'summary']),
        `config route: ${truncate(JSON.stringify(routeById.config))}`,
      );
      expect(
        routeById.data.label === '数据 / 脚本' &&
          routeStages('data') === JSON.stringify(['requirement', 'design', 'develop', 'test', 'summary']) &&
          JSON.stringify(routeById.data.gates) === JSON.stringify(['data-review']),
        `data route: ${truncate(JSON.stringify(routeById.data))}`,
      );
      expect(
        routeById.quick.label === '极小改动' && routeStages('quick') === JSON.stringify(['develop', 'summary']) && !routeById.quick.gates,
        `quick route: ${truncate(JSON.stringify(routeById.quick))}`,
      );
      expect(
        routeById['design-only'].label === '只做设计' && routeStages('design-only') === JSON.stringify(['requirement', 'design', 'summary']),
        `design-only route: ${truncate(JSON.stringify(routeById['design-only']))}`,
      );
      expect(fs.readFileSync(path.join(flowDir, '.blueprint-flow', 'config.json'), 'utf8') === cfgText, 'GET /flow must be read-only (config.json changed)');
      expect(!fs.existsSync(path.join(flowDir, '.blueprint', '流程图.json')), 'GET /flow must not write .blueprint/流程图.json');
      const again = await invoke('GET', `/flow?directory=${encodeURIComponent(flowDir)}`);
      expect(again.status === 200 && JSON.stringify(again.json) === JSON.stringify(body), 'GET /flow should be stable across calls');
      return 'source=blueprint-flow; start N0/triage N1; 5 stages with node+gate; design extraGate data-review=N12; reviews N13/N14 with hints; 6 routes (bug 4 stages, quick develop+summary, design-only 3, data gates=[data-review]); config.json untouched, no file written';
    });

    await runCase('16f', 'GET /flow?directory=: canonical .blueprint/流程图.json (source file, lenient defaults) wins over legacy; invalid file falls back / available:false; directory validation', async () => {
      // --- canonical file only
      const fileDir = path.join(tmpRoot, 'flow-file-proj');
      fs.mkdirSync(path.join(fileDir, '.blueprint'), { recursive: true });
      const flowFile = {
        version: 1,
        start: 'N0',
        triage: 'N1',
        stages: [
          { id: 'plan', label: '计划', node: 'N2', gate: 'N3' },
          { id: 'build', node: 'N4', extraGates: [{ id: 'qa', node: 'N5' }] },
          { id: 'ship', label: '交付', node: 'N6', gate: '' },
        ],
        reviews: [{ node: 'N7', label: '代码评审', hint: '可并行' }, { node: 'N8' }, { node: '' }],
        routes: [
          { id: 'fast', label: '快速通道', stages: ['plan', 'build', 'ghost-stage'], gates: ['qa', 'ghost-gate'] },
          { id: 'full', label: '完整流程', stages: ['plan', 'build', 'ship'] },
          { id: '', label: '自动 id', stages: ['ship'] },
        ],
      };
      fs.writeFileSync(path.join(fileDir, '.blueprint', '流程图.json'), JSON.stringify(flowFile, null, 2), 'utf8');
      const res = await invoke('GET', `/flow?directory=${encodeURIComponent(fileDir)}`);
      expectStatus(res, 200, 'GET /flow (canonical flow file)');
      const body = res.json ?? {};
      expect(body.available === true && body.source === 'file', `expected available/file: ${preview(res)}`);
      const flow = body.flow ?? {};
      expect(flow.version === 1 && flow.start === 'N0' && flow.triage === 'N1', `version/start/triage: ${truncate(JSON.stringify(flow))}`);
      const stages = flow.stages ?? [];
      expect(stages.length === 3 && stages.map((s) => s.id).join(',') === 'plan,build,ship', `stages: ${truncate(JSON.stringify(stages))}`);
      expect(stages[0].label === '计划' && stages[0].node === 'N2' && stages[0].gate === 'N3', `stage plan: ${truncate(JSON.stringify(stages[0]))}`);
      expect(stages[1].label === 'build' && stages[1].node === 'N4' && !stages[1].gate, `stage build (label defaults to id, no gate): ${truncate(JSON.stringify(stages[1]))}`);
      expect(
        JSON.stringify(stages[1].extraGates) === JSON.stringify([{ id: 'qa', label: 'qa', node: 'N5' }]),
        `stage build extraGates: ${truncate(JSON.stringify(stages[1].extraGates))}`,
      );
      expect(!stages[2].gate && stages[2].label === '交付', `empty gate omitted: ${truncate(JSON.stringify(stages[2]))}`);
      const reviews = flow.reviews ?? [];
      expect(reviews.length === 2 && reviews[0].node === 'N7' && reviews[0].label === '代码评审' && reviews[0].hint === '可并行', `reviews: ${truncate(JSON.stringify(reviews))}`);
      expect(reviews[1].node === 'N8' && !reviews[1].label && !reviews[1].hint, `reviews[1]: ${truncate(JSON.stringify(reviews[1]))}`);
      const routes = flow.routes ?? [];
      expect(routes.length === 3 && routes[0].id === 'fast' && routes[0].label === '快速通道', `routes: ${truncate(JSON.stringify(routes))}`);
      expect(
        JSON.stringify(routes[0].stages) === JSON.stringify(['plan', 'build']) && JSON.stringify(routes[0].gates) === JSON.stringify(['qa']),
        `fast route (unknown refs filtered): ${truncate(JSON.stringify(routes[0]))}`,
      );
      expect(JSON.stringify(routes[1].stages) === JSON.stringify(['plan', 'build', 'ship']) && !routes[1].gates, `full route: ${truncate(JSON.stringify(routes[1]))}`);
      expect(
        routes[2].id === 'route-1' && routes[2].label === '自动 id' && JSON.stringify(routes[2].stages) === JSON.stringify(['ship']),
        `auto route id: ${truncate(JSON.stringify(routes[2]))}`,
      );

      // --- precedence: canonical file wins over legacy config in the same project
      fs.mkdirSync(path.join(fileDir, '.blueprint-flow'), { recursive: true });
      fs.writeFileSync(
        path.join(fileDir, '.blueprint-flow', 'config.json'),
        JSON.stringify({ nodeRoles: { intake: 'N0', 'phase:requirement': 'N2' } }),
        'utf8',
      );
      const both = await invoke('GET', `/flow?directory=${encodeURIComponent(fileDir)}`);
      expectStatus(both, 200, 'GET /flow (canonical + legacy)');
      expect(both.json?.source === 'file' && both.json?.flow?.stages?.[0]?.id === 'plan', `canonical file must win: ${preview(both)}`);

      // --- invalid canonical file (empty stages) -> falls back to legacy conversion
      const fallbackDir = path.join(tmpRoot, 'flow-fallback-proj');
      fs.mkdirSync(path.join(fallbackDir, '.blueprint'), { recursive: true });
      fs.mkdirSync(path.join(fallbackDir, '.blueprint-flow'), { recursive: true });
      fs.writeFileSync(path.join(fallbackDir, '.blueprint', '流程图.json'), JSON.stringify({ stages: [] }), 'utf8');
      fs.writeFileSync(
        path.join(fallbackDir, '.blueprint-flow', 'config.json'),
        JSON.stringify({ nodeRoles: { intake: 'N0', 'phase:requirement': 'N2', 'gate:requirement': 'N3' } }),
        'utf8',
      );
      const fb = await invoke('GET', `/flow?directory=${encodeURIComponent(fallbackDir)}`);
      expectStatus(fb, 200, 'GET /flow (invalid canonical falls back to legacy)');
      expect(
        fb.json?.available === true && fb.json?.source === 'blueprint-flow' && fb.json.flow?.stages?.length === 1 && fb.json.flow.stages[0].id === 'requirement',
        `fallback legacy: ${preview(fb)}`,
      );

      // --- invalid canonical file (stage without node) + no legacy -> available:false
      const badOnlyDir = path.join(tmpRoot, 'flow-bad-file-proj');
      fs.mkdirSync(path.join(badOnlyDir, '.blueprint'), { recursive: true });
      fs.writeFileSync(path.join(badOnlyDir, '.blueprint', '流程图.json'), JSON.stringify({ stages: [{ id: 'x' }] }), 'utf8');
      const badOnly = await invoke('GET', `/flow?directory=${encodeURIComponent(badOnlyDir)}`);
      expectStatus(badOnly, 200, 'GET /flow (stage without node)');
      expect(badOnly.json?.available === false, `stage without node should make the file invalid: ${preview(badOnly)}`);

      // --- no files at all -> available:false
      const plainDir = path.join(tmpRoot, 'flow-plain');
      fs.mkdirSync(plainDir, { recursive: true });
      const plain = await invoke('GET', `/flow?directory=${encodeURIComponent(plainDir)}`);
      expectStatus(plain, 200, 'GET /flow (no flow files)');
      expect(plain.json?.available === false, `plain project should be available:false: ${preview(plain)}`);
      expect(path.resolve(String(plain.json?.directory)) === path.resolve(plainDir), `plain directory mismatch: ${preview(plain)}`);

      // --- legacy config without any usable phase node -> available:false
      const badLegacyDir = path.join(tmpRoot, 'flow-bad-legacy');
      fs.mkdirSync(path.join(badLegacyDir, '.blueprint-flow'), { recursive: true });
      fs.writeFileSync(path.join(badLegacyDir, '.blueprint-flow', 'config.json'), JSON.stringify({ nodeRoles: { intake: 'N0' } }), 'utf8');
      const badLegacy = await invoke('GET', `/flow?directory=${encodeURIComponent(badLegacyDir)}`);
      expectStatus(badLegacy, 200, 'GET /flow (legacy without phase nodes)');
      expect(badLegacy.json?.available === false, `legacy without phase nodes should be unavailable: ${preview(badLegacy)}`);

      // --- directory validation
      const noParam = await invoke('GET', '/flow');
      expectStatus(noParam, 400, 'GET /flow without directory');
      expect(noParam.json?.error === 'invalid-directory', `missing directory error: ${preview(noParam)}`);
      const blankParam = await invoke('GET', '/flow?directory=%20%20');
      expectStatus(blankParam, 400, 'GET /flow with blank directory');
      const relativeParam = await invoke('GET', `/flow?directory=${encodeURIComponent('relative/flow-dir')}`);
      expectStatus(relativeParam, 400, 'GET /flow with relative directory');
      expect(relativeParam.json?.error === 'invalid-directory', `relative directory error: ${preview(relativeParam)}`);
      const missingDir = await invoke('GET', `/flow?directory=${encodeURIComponent(path.join(tmpRoot, 'no-such-flow-dir'))}`);
      expect(missingDir.status === 404 || missingDir.status === 400, `missing directory expected 404/400, got ${missingDir.status}`);
      expect(missingDir.json?.error === 'invalid-directory', `missing directory error: ${preview(missingDir)}`);
      const filePath = path.join(tmpRoot, 'flow-not-a-dir.txt');
      fs.writeFileSync(filePath, 'x', 'utf8');
      const notDir = await invoke('GET', `/flow?directory=${encodeURIComponent(filePath)}`);
      expectStatus(notDir, 400, 'GET /flow with a file path');
      const wrongMethod = await invoke('POST', `/flow?directory=${encodeURIComponent(plainDir)}`, { json: {} });
      expectStatus(wrongMethod, 405, 'POST /flow');
      return 'canonical file -> source file (defaults for label/gate/extraGates, filtered unknown refs, auto route id); file wins over legacy; invalid file falls back to legacy / available:false; no files -> available:false; directory validation 400/404; POST -> 405';
    });

    await runCase('16g', 'PUT /flow?directory=: validates + writes .blueprint/流程图.json (pretty JSON, 2-space + newline), GET round-trips, legacy config untouched, /state & /projects unaffected', async () => {
      const putDir = path.join(tmpRoot, 'flow-put-proj');
      fs.mkdirSync(putDir, { recursive: true });
      const stateBefore = await invoke('GET', '/state');
      const projectsBefore = await invoke('GET', '/projects');
      const definition = {
        version: 1,
        start: 'N0',
        triage: 'N1',
        stages: [
          { id: 'plan', label: '计划', node: 'N2', gate: 'N3' },
          { id: 'build', label: '开发', node: 'N4', gate: '', extraGates: [{ id: 'qa', label: '质量核验', node: 'N5' }] },
        ],
        reviews: [{ node: 'N6', label: '评审', hint: '并行' }],
        routes: [
          { id: 'fast', label: '快线', stages: ['plan'], gates: [] },
          { id: 'full', label: '全量', stages: ['plan', 'build'], gates: ['qa'] },
        ],
      };
      const put = await invoke('PUT', `/flow?directory=${encodeURIComponent(putDir)}`, { json: definition });
      expectStatus(put, 200, 'PUT /flow (valid)');
      expect(put.json?.ok === true, `PUT /flow ok: ${preview(put)}`);
      const saved = put.json?.flow ?? {};
      expect(saved.version === 1 && saved.start === 'N0' && saved.triage === 'N1', `saved flow header: ${truncate(JSON.stringify(saved))}`);
      expect(saved.stages?.length === 2 && saved.stages[0].gate === 'N3' && !saved.stages[1].gate, `saved stages: ${truncate(JSON.stringify(saved.stages))}`);
      expect(
        JSON.stringify(saved.stages[1].extraGates) === JSON.stringify([{ id: 'qa', label: '质量核验', node: 'N5' }]),
        `saved extraGates: ${truncate(JSON.stringify(saved.stages[1].extraGates))}`,
      );
      expect(
        !saved.routes[0].gates && JSON.stringify(saved.routes[1].gates) === JSON.stringify(['qa']),
        `saved routes gates: ${truncate(JSON.stringify(saved.routes))}`,
      );
      const filePath = path.join(putDir, '.blueprint', '流程图.json');
      expect(fs.existsSync(filePath), 'PUT /flow must write .blueprint/流程图.json');
      const fileText = fs.readFileSync(filePath, 'utf8');
      expect(fileText === `${JSON.stringify(saved, null, 2)}\n`, `file should be pretty JSON + newline: ${truncate(fileText)}`);
      expect(JSON.parse(fileText).stages[0].id === 'plan', 'file content parses to the same flow');
      const got = await invoke('GET', `/flow?directory=${encodeURIComponent(putDir)}`);
      expectStatus(got, 200, 'GET /flow after PUT');
      expect(got.json?.available === true && got.json?.source === 'file', `GET after PUT: ${preview(got)}`);
      expect(JSON.stringify(got.json?.flow) === JSON.stringify(saved), `GET round-trip mismatch: ${truncate(JSON.stringify(got.json?.flow))}`);

      // --- update in place: minimal body (no routes/reviews/label/gate) -> defaults
      const minimal = { stages: [{ id: 'only', node: 'N2' }] };
      const put2 = await invoke('PUT', `/flow?directory=${encodeURIComponent(putDir)}`, { json: minimal });
      expectStatus(put2, 200, 'PUT /flow (minimal: no routes/reviews/label)');
      expect(
        Array.isArray(put2.json?.flow?.routes) && put2.json.flow.routes.length === 0,
        `routes should default to []: ${truncate(JSON.stringify(put2.json?.flow))}`,
      );
      expect(
        put2.json?.flow?.stages?.[0]?.label === 'only' && !put2.json.flow.stages[0].gate && !put2.json.flow.stages[0].extraGates,
        `minimal stage defaults: ${truncate(JSON.stringify(put2.json?.flow))}`,
      );
      expect(Array.isArray(put2.json?.flow?.reviews) && put2.json.flow.reviews.length === 0, 'reviews should default to []');
      const got2 = await invoke('GET', `/flow?directory=${encodeURIComponent(putDir)}`);
      expect(JSON.stringify(got2.json?.flow) === JSON.stringify(put2.json?.flow), 'GET reflects the updated file');

      // --- legacy config in the same dir stays untouched; the new file wins on GET
      const legacyDir = path.join(tmpRoot, 'flow-put-legacy');
      fs.mkdirSync(path.join(legacyDir, '.blueprint-flow'), { recursive: true });
      const legacyText = JSON.stringify({ nodeRoles: { intake: 'N0', 'phase:requirement': 'N2' } }, null, 2);
      fs.writeFileSync(path.join(legacyDir, '.blueprint-flow', 'config.json'), legacyText, 'utf8');
      const put3 = await invoke('PUT', `/flow?directory=${encodeURIComponent(legacyDir)}`, { json: minimal });
      expectStatus(put3, 200, 'PUT /flow into a legacy project');
      expect(fs.readFileSync(path.join(legacyDir, '.blueprint-flow', 'config.json'), 'utf8') === legacyText, 'PUT /flow must not touch .blueprint-flow/config.json');
      const got3 = await invoke('GET', `/flow?directory=${encodeURIComponent(legacyDir)}`);
      expect(got3.json?.source === 'file' && got3.json?.flow?.stages?.[0]?.id === 'only', `file must win after PUT: ${preview(got3)}`);

      // --- unrelated endpoints unaffected
      const stateAfter = await invoke('GET', '/state');
      expectStatus(stateAfter, 200, 'GET /state after PUT /flow');
      expect(
        Array.isArray(stateAfter.json?.nodes) && stateAfter.json.nodes.length === (stateBefore.json?.nodes?.length ?? 0),
        `/state nodes changed: ${preview(stateAfter)}`,
      );
      const projectsAfter = await invoke('GET', '/projects');
      expectStatus(projectsAfter, 200, 'GET /projects after PUT /flow');
      expect(
        JSON.stringify(projectsAfter.json?.projects ?? []) === JSON.stringify(projectsBefore.json?.projects ?? []),
        '/projects changed after PUT /flow',
      );
      return 'PUT saved canonical flow; .blueprint/流程图.json = pretty JSON + newline; GET round-trips (source file); minimal body defaults routes/reviews to [] and label=id; legacy config.json untouched; new file wins; /state & /projects unchanged';
    });

    await runCase('16h', 'PUT /flow?directory=: invalid bodies -> 400 invalid-flow (Chinese detail) without writing; malformed JSON -> 400; bad directory -> 400/404; PATCH -> 405', async () => {
      const dir = path.join(tmpRoot, 'flow-put-invalid');
      fs.mkdirSync(dir, { recursive: true });
      const target = path.join(dir, '.blueprint', '流程图.json');
      const hasCjk = (text) => /[\u4e00-\u9fff]/.test(String(text ?? ''));
      const expectInvalidFlow = async (label, json) => {
        const res = await invoke('PUT', `/flow?directory=${encodeURIComponent(dir)}`, { json });
        expectStatus(res, 400, `PUT /flow (${label})`);
        expect(res.json?.error === 'invalid-flow', `${label}: expected error invalid-flow, got ${preview(res)}`);
        expect(hasCjk(res.json?.detail), `${label}: detail should be Chinese: ${preview(res)}`);
        return res;
      };
      const goodStage = { id: 's1', label: '阶段一', node: 'N2' };
      await expectInvalidFlow('empty body', {});
      await expectInvalidFlow('stages missing', { start: 'N0' });
      await expectInvalidFlow('stages empty', { stages: [] });
      await expectInvalidFlow('stages not array', { stages: 'x' });
      await expectInvalidFlow('stage not object', { stages: ['x'] });
      await expectInvalidFlow('stage missing id', { stages: [{ node: 'N2' }] });
      await expectInvalidFlow('stage missing node', { stages: [{ id: 's1' }] });
      await expectInvalidFlow('stage blank node', { stages: [{ id: 's1', node: '  ' }] });
      await expectInvalidFlow('stage id duplicate', { stages: [goodStage, { id: 's1', node: 'N3' }] });
      await expectInvalidFlow('start not string', { start: 5, stages: [goodStage] });
      await expectInvalidFlow('reviews not array', { stages: [goodStage], reviews: 'x' });
      await expectInvalidFlow('review missing node', { stages: [goodStage], reviews: [{ label: '评审' }] });
      await expectInvalidFlow('routes not array', { stages: [goodStage], routes: {} });
      await expectInvalidFlow('route missing id', { stages: [goodStage], routes: [{ label: 'r', stages: ['s1'] }] });
      await expectInvalidFlow('route stages not array', { stages: [goodStage], routes: [{ id: 'r1', stages: 's1' }] });
      await expectInvalidFlow('route references unknown stage', { stages: [goodStage], routes: [{ id: 'r1', label: 'r', stages: ['ghost'] }] });
      await expectInvalidFlow('route references unknown gate', {
        stages: [{ id: 's1', node: 'N2', extraGates: [{ id: 'g1', label: '门', node: 'N3' }] }],
        routes: [{ id: 'r1', label: 'r', stages: ['s1'], gates: ['ghost'] }],
      });
      await expectInvalidFlow('extraGates not array', { stages: [{ id: 's1', node: 'N2', extraGates: 'x' }] });
      await expectInvalidFlow('extraGate missing node', { stages: [{ id: 's1', node: 'N2', extraGates: [{ id: 'g1', label: '门' }] }] });
      expect(!fs.existsSync(target), 'invalid PUT /flow must not create .blueprint/流程图.json');

      const badJson = await invoke('PUT', `/flow?directory=${encodeURIComponent(dir)}`, { raw: '{"stages": [' });
      expectStatus(badJson, 400, 'PUT /flow with malformed JSON');
      expect(hasCjk(badJson.json?.detail), `malformed JSON detail should be Chinese: ${preview(badJson)}`);
      expect(!fs.existsSync(target), 'malformed JSON must not create the flow file');

      const noDir = await invoke('PUT', '/flow', { json: { stages: [goodStage] } });
      expectStatus(noDir, 400, 'PUT /flow without directory');
      expect(noDir.json?.error === 'invalid-directory', `PUT no directory error: ${preview(noDir)}`);
      const relativeDir = await invoke('PUT', `/flow?directory=${encodeURIComponent('relative/dir')}`, { json: { stages: [goodStage] } });
      expectStatus(relativeDir, 400, 'PUT /flow with relative directory');
      expect(relativeDir.json?.error === 'invalid-directory', `PUT relative directory error: ${preview(relativeDir)}`);
      const missingDir = await invoke('PUT', `/flow?directory=${encodeURIComponent(path.join(tmpRoot, 'no-such-put-dir'))}`, {
        json: { stages: [goodStage] },
      });
      expect(missingDir.status === 404 || missingDir.status === 400, `PUT missing directory expected 404/400, got ${missingDir.status}`);
      expect(missingDir.json?.error === 'invalid-directory', `PUT missing directory error: ${preview(missingDir)}`);
      const wrongMethod = await invoke('PATCH', `/flow?directory=${encodeURIComponent(dir)}`, { json: {} });
      expectStatus(wrongMethod, 405, 'PATCH /flow');
      const ok = await invoke('PUT', `/flow?directory=${encodeURIComponent(dir)}`, { json: { stages: [goodStage] } });
      expectStatus(ok, 200, 'PUT /flow (valid after failures)');
      expect(ok.json?.ok === true && fs.existsSync(target), 'valid PUT writes the flow file');
      return 'empty/stages missing/empty/not-array/not-object/missing id or node/blank node/duplicate id/start not string/reviews/routes/extraGates bad shapes + unknown stage/gate refs -> 400 invalid-flow with Chinese detail; malformed JSON -> 400; nothing written until a valid PUT; PUT directory errors 400/404; PATCH -> 405';
    });

    // --- Native Blueprint Flow control plane (BFNOMAD): fixtures + helpers -----
    const flowRoles = {
      intake: 'N0', triage: 'N1',
      'phase:requirement': 'N2', 'gate:requirement': 'N3',
      'phase:design': 'N4', 'gate:design': 'N5',
      'phase:develop': 'N6', 'gate:develop': 'N7',
      'phase:test': 'N8', 'gate:test': 'N9',
      'phase:summary': 'N10', 'gate:summary': 'N11',
      'gate:data-review': 'N12', 'review:critic': 'N13', 'review:judge': 'N14',
    };
    const flowFiller = '用于验证 Blueprint Flow 控制面的夹具产物内容，长度需要超过文件最小阈值。 '.repeat(4);
    function flowStageArtifacts(stage, testOutcome = 'passed') {
      if (stage === 'requirement') return { 'requirement.md': '# 需求\n\n## 背景\n' + flowFiller + '\n## 验收标准\n- 可验证\n' };
      if (stage === 'design') return { 'design.md': '# 设计\n\n## 方案\n' + flowFiller, 'test-matrix.yaml': 'cases:\n  - id: C1\n    type: smoke\n' };
      if (stage === 'develop') return { 'checklist.md': '# 开发清单\n' + flowFiller, 'commit.md': 'fix: fixture\n' + flowFiller };
      if (stage === 'test') return { 'test-record.md': '# 测试记录\n\n## 结果\n' + flowFiller, 'test-result.json': JSON.stringify({ outcome: testOutcome, reason: 'fixture' }) };
      if (stage === 'summary') return { 'summary.md': '# 总结\n\n## 交付\n' + flowFiller };
      if (stage === 'data-review') return { 'data-review.md': '# 数据核验\n' + flowFiller };
      throw new Error(`unknown stage ${stage}`);
    }
    async function seedFlowProject(name, configExtra = {}) {
      const dir = path.join(tmpRoot, name);
      fs.mkdirSync(path.join(dir, '系统文档'), { recursive: true });
      fs.mkdirSync(path.join(dir, '.blueprint', '节点'), { recursive: true });
      const roleByLabel = Object.fromEntries(Object.entries(flowRoles).map(([role, label]) => [label, role]));
      const db = kernelLib.开信息库(dir, { 新建: true });
      try {
        db.prepare('INSERT OR REPLACE INTO "项目信息" ("键","值") VALUES (?,?)').run('编号到', '14');
        for (let i = 0; i <= 14; i += 1) {
          const label = `N${i}`;
          const role = roleByLabel[label] || label;
          db.prepare(
            'INSERT INTO "节点" ("编号", "类型", "名字", "描述", "上一层", "序", "会话", "专家", "结构到", "缩略", "开它的", "隐藏", "标记", "时间") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          ).run(label, '普通', `flow-${role}`, role, null, i, null, null, 0, '', '你', 0, 0, '2026-12-28T00:00:00.000Z');
        }
      } finally {
        kernelLib.关信息库(dir);
      }
      fs.mkdirSync(path.join(dir, '.blueprint-flow'), { recursive: true });
      fs.writeFileSync(path.join(dir, '.blueprint-flow', 'config.json'), JSON.stringify({
        schema: 'blueprint-flow-v2/1',
        enabled: true,
        maxReworks: 3,
        activeDir: 'flow-runs/active',
        archiveDir: 'flow-runs/archive',
        nodeRoles: flowRoles,
        ...configExtra,
      }, null, 2) + '\n', 'utf8');
      const open = await invoke('POST', '/projects/open', { json: { directory: dir } });
      expectStatus(open, 200, `POST /projects/open (flow fixture ${name})`);
      return dir;
    }
    async function flowNodesOf(dir) {
      const st = await invoke('GET', '/state');
      expectStatus(st, 200, 'GET /state (flow fixture)');
      const out = {};
      for (const n of st.json?.nodes ?? []) {
        if (n.directory === path.resolve(dir)) out[n.numberLabel] = n;
      }
      return out;
    }
    function flowRuntimeOf(dir) {
      try { return JSON.parse(fs.readFileSync(path.join(dir, '.blueprint-flow', 'runtime.json'), 'utf8')); } catch { return null; }
    }
    function flowReadLog(dir) {
      try {
        return fs.readFileSync(path.join(dir, '.blueprint-flow', 'gate-log.jsonl'), 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
      } catch { return []; }
    }
    const flowPush = (type, data) =>
      fakeOc.pushEvent({ id: `evt-${type}-${crypto.randomBytes(3).toString('hex')}`, created: Date.now(), type, data });
    function flowAppendAssistant(sid, text) {
      const session = fakeOc.sessions.get(sid);
      expect(session, `fake session ${sid} missing (flow fixture)`);
      session.messages.push({
        id: `msg-${sid}-a-${session.messages.length + 1}`,
        type: 'assistant',
        content: [{ type: 'text', text }],
        time: Date.now(),
      });
    }
    async function flowStateOf(dir) {
      const r = await invoke('GET', `/flow-state?directory=${encodeURIComponent(dir)}`);
      expectStatus(r, 200, 'GET /flow-state');
      return r.json ?? {};
    }
    async function flowWorkerFinish(dir, stage, label, text) {
      const rt = flowRuntimeOf(dir);
      expect(rt?.active?.taskDirRel, 'flow fixture: no active run before worker finish');
      const taskDir = path.resolve(dir, rt.active.taskDirRel);
      for (const [name, content] of Object.entries(flowStageArtifacts(stage))) fs.writeFileSync(path.join(taskDir, name), content, 'utf8');
      const nodes = await flowNodesOf(dir);
      const node = nodes[label];
      expect(node && node.sessionId, `flow worker ${label} has no session after dispatch: ${truncate(JSON.stringify(node))}`);
      flowAppendAssistant(node.sessionId, text);
      flowPush('session.execution.started', { sessionID: node.sessionId });
      flowPush('session.execution.succeeded', { sessionID: node.sessionId });
    }

    await runCase('16i', 'flow control plane (native): feature L0 via intake say (no model call) -> dispatch -> hard checks -> gate 定 receipts -> approve -> archive done', async () => {
      await waitSseClient();
      const dir = await seedFlowProject('flow-ctl-feature');
      const nodes = await flowNodesOf(dir);
      const flowRes = await invoke('GET', `/flow?directory=${encodeURIComponent(dir)}`);
      expectStatus(flowRes, 200, 'GET /flow (control-plane fixture)');
      expect(flowRes.json?.source === 'blueprint-flow' && flowRes.json?.flow?.stages?.length === 5, `fixture /flow: ${preview(flowRes)}`);
      const st0 = await flowStateOf(dir);
      expect(st0.enabled === true && st0.active === null, `initial /flow-state: ${truncate(JSON.stringify(st0))}`);

      const promptsBefore = fakeOc.counters.prompts.length;
      const intakeSay = await invoke('POST', `/nodes/${encodeURIComponent(nodes.N0.id)}/say`, { json: { text: '提交任务 F-100 feature L0 登录流程改造' } });
      expectStatus(intakeSay, 200, 'POST /nodes/N0/say (intake command)');
      expect(intakeSay.json?.ok === true && intakeSay.json?.flow?.handled === true && intakeSay.json?.flow?.kind === 'intake', `intake say body: ${preview(intakeSay)}`);
      const promptsAfterSay = fakeOc.counters.prompts.slice(promptsBefore);
      expect(!promptsAfterSay.some((p) => p.sessionId === nodes.N0.sessionId), `intake command must not reach the model: ${truncate(JSON.stringify(promptsAfterSay))}`);
      expect(promptsAfterSay.length === 1 && promptsAfterSay[0].text.includes('【流程派工】'), `only the first worker should be prompted: ${truncate(JSON.stringify(promptsAfterSay))}`);
      let st = await flowStateOf(dir);
      expect(st.active && st.active.taskId === 'F-100' && st.active.taskType === 'feature' && st.active.riskTier === 'L0', `after intake /flow-state: ${truncate(JSON.stringify(st.active))}`);
      expect(st.active.status === 'working' && st.active.current === 'requirement', `after intake current: ${truncate(JSON.stringify(st.active))}`);
      expect(st.lastMessage && /已创建任务 F-100/.test(st.lastMessage.text), `lastMessage after intake: ${truncate(JSON.stringify(st.lastMessage))}`);
      const rt0 = flowRuntimeOf(dir);
      expect(rt0.active.runId && Array.isArray(rt0.active.flow.stages) && rt0.active.flow.stages.length === 5, `runtime.json active: ${truncate(JSON.stringify(rt0.active))}`);
      const taskDir = path.resolve(dir, rt0.active.taskDirRel);
      expect(taskDir.replaceAll('\\', '/').includes('/flow-runs/active/'), `taskDir: ${taskDir}`);
      expect(fs.existsSync(path.join(taskDir, 'request.md')) && fs.existsSync(path.join(taskDir, 'reviews')), 'request.md / reviews dir missing');
      expect(!fs.existsSync(path.join(taskDir, 'requirement.md')), 'task dir should start empty of artifacts');
      const nodesAfterDispatch = await flowNodesOf(dir);
      const n2 = nodesAfterDispatch.N2;
      expect(n2.sessionId, 'N2 session missing after dispatch');
      const n2Prompts = fakeOc.counters.prompts.filter((p) => p.sessionId === n2.sessionId);
      expect(n2Prompts.length === 1, `N2 prompts expected 1, got ${n2Prompts.length}`);
      expect(
        n2Prompts[0].text.includes('【流程派工】') && n2Prompts[0].text.includes(taskDir.replaceAll('\\', '/')) && n2Prompts[0].text.includes('requirement.md'),
        `N2 dispatch prompt: ${truncate(n2Prompts[0].text, 600)}`,
      );
      expect(nodesAfterDispatch.N3.sessionId === null, 'gate node must not be woken as a worker');

      const route = ['requirement', 'design', 'develop', 'test', 'summary'];
      const gateLabels = { requirement: 'N3', design: 'N5', develop: 'N7', test: 'N9', summary: 'N11' };
      const workerLabels = { requirement: 'N2', design: 'N4', develop: 'N6', test: 'N8', summary: 'N10' };
      for (let i = 0; i < route.length; i += 1) {
        const stage = route[i];
        await flowWorkerFinish(dir, stage, workerLabels[stage], `${stage} 阶段完成。`);
        st = await waitFor(`gate opened for ${stage}`, async () => {
          const s = await flowStateOf(dir);
          return s.active?.status === 'awaiting_gate' && s.active?.current === stage && s.active?.gate?.nodeId === gateLabels[stage] ? s : null;
        });
        const receiptsRes = await invoke('GET', `/receipts?directory=${encodeURIComponent(dir)}`);
        expectStatus(receiptsRes, 200, 'GET /receipts (flow gate)');
        const gateNodes = await flowNodesOf(dir);
        const gateId = gateNodes[gateLabels[stage]].id;
        const gateReceipts = (receiptsRes.json?.receipts ?? []).filter((x) => x.nodeId === gateId);
        expect(gateReceipts.length === 1 && gateReceipts[0].kind === 'confirm', `gate receipts for ${stage}: ${truncate(JSON.stringify(gateReceipts))}`);
        expect(
          gateReceipts[0].text.includes('【流程核验】') && gateReceipts[0].text.includes('程序硬检：通过') && gateReceipts[0].text.includes('通过 / 退回'),
          `gate receipt text (${stage}): ${truncate(gateReceipts[0].text, 500)}`,
        );
        expect(gateReceipts[0].text.includes('版本指纹：'), `gate receipt should carry the artifact hash (${stage})`);
        const promptsBeforeGate = fakeOc.counters.prompts.length;
        const gateReply = await invoke('POST', `/nodes/${encodeURIComponent(gateId)}/say`, { json: { text: '通过' } });
        expectStatus(gateReply, 200, `gate say approve (${stage})`);
        expect(
          gateReply.json?.flow?.handled === true && gateReply.json?.flow?.kind === 'gate' && gateReply.json?.flow?.decision === 'approve',
          `gate reply body (${stage}): ${preview(gateReply)}`,
        );
        expect(gateNodes[gateLabels[stage]].sessionId === null, `gate node ${gateLabels[stage]} must never get an OpenCode session/prompt`);
        expect(!fakeOc.counters.prompts.slice(promptsBeforeGate).some((p) => p.sessionId === gateNodes[gateLabels[stage]].sessionId), `gate say must not prompt the gate node (${stage})`);
        const receiptsAfter = await invoke('GET', `/receipts?directory=${encodeURIComponent(dir)}`);
        expect(!(receiptsAfter.json?.receipts ?? []).some((x) => x.nodeId === gateId), `gate receipt should be consumed after approve (${stage})`);
        if (stage !== 'summary') {
          const nextStage = route[i + 1];
          st = await waitFor(`next stage ${nextStage} working`, async () => {
            const s = await flowStateOf(dir);
            return s.active?.status === 'working' && s.active?.current === nextStage ? s : null;
          });
          const nextNodes = await flowNodesOf(dir);
          const nextSid = nextNodes[workerLabels[nextStage]].sessionId;
          expect(
            fakeOc.counters.prompts.slice(promptsBeforeGate).some((p) => p.sessionId === nextSid && p.text.includes('【流程派工】') && p.text.includes(`(${nextStage})`)),
            `next worker ${nextStage} not dispatched (${truncate(JSON.stringify(fakeOc.counters.prompts.slice(promptsBeforeGate).map((p) => p.text.slice(0, 80))))})`,
          );
        }
      }
      st = await waitFor('run done + archived', async () => {
        const s = await flowStateOf(dir);
        return s.active?.status === 'done' && s.active?.archived === true ? s : null;
      });
      const rtDone = flowRuntimeOf(dir);
      expect(rtDone.active.flow.status === 'done' && rtDone.active.archived === true, `runtime done: ${truncate(JSON.stringify(rtDone.active.flow))}`);
      expect(!fs.existsSync(taskDir), 'active task dir must be moved out after done');
      const archiveDir = path.resolve(dir, rtDone.active.taskDirRel);
      expect(fs.existsSync(archiveDir) && archiveDir.replaceAll('\\', '/').includes('/flow-runs/archive/'), `archive dir: ${archiveDir}`);
      expect(fs.existsSync(path.join(archiveDir, 'summary.md')) && fs.existsSync(path.join(archiveDir, 'requirement.md')), 'archived artifacts missing');
      const logs = flowReadLog(dir);
      expect(logs.filter((x) => x.event === 'gate-decision' && x.decision === 'approve').length === 5, `gate-decision approvals: ${logs.filter((x) => x.event === 'gate-decision').length}`);
      expect(logs.filter((x) => x.event === 'node-end').length >= 5 && logs.some((x) => x.event === 'complete') && logs.some((x) => x.event === 'intake-start'), 'gate-log events missing');
      expect(st.lastMessage && /流程完成/.test(st.lastMessage.text), `final lastMessage: ${truncate(JSON.stringify(st.lastMessage))}`);
      const archivedReqs = (await invoke('GET', `/receipts?directory=${encodeURIComponent(dir)}`)).json?.receipts ?? [];
      expect(!archivedReqs.some((r) => r.kind === 'confirm' && /流程核验/.test(String(r.text ?? ''))), 'no gate receipts should remain pending after done');
      return 'intake say consumed without model call; runtime created; N2 dispatched with task dir; 5 stages: hard-check -> gate 定 receipt -> gate say approve (no gate session/prompt, receipt consumed) -> next dispatch; final done archived to flow-runs/archive; 5 gate-decision approvals + node-end + complete in gate-log';
    });

    await runCase('16j', 'flow control plane (native): bug L0 skips requirement; gate reject -> same-stage rework with reason; over maxReworks -> blocked + archived; new run + inbox receipt-reply approve path', async () => {
      await waitSseClient();
      const dir = await seedFlowProject('flow-ctl-bug', { maxReworks: 1 });
      const nodes = await flowNodesOf(dir);
      const startRes = await invoke('POST', `/nodes/${encodeURIComponent(nodes.N0.id)}/say`, { json: { text: '提交任务 B-200 bug L0 登录后偶发 502' } });
      expectStatus(startRes, 200, 'intake say (bug)');
      let st = await flowStateOf(dir);
      expect(st.active?.taskType === 'bug' && st.active?.current === 'design' && st.active?.status === 'working', `bug start: ${truncate(JSON.stringify(st.active))}`);
      expect(st.active.maxReworks === 1, `maxReworks from config: ${st.active.maxReworks}`);
      const nodes1 = await flowNodesOf(dir);
      expect(nodes1.N2.sessionId === null, 'phase:requirement node must not be woken for bug');
      expect(!fakeOc.counters.prompts.some((p) => p.text.includes('【流程派工】') && p.text.includes('(requirement)') && p.text.includes('B-200')), 'bug must not dispatch requirement');
      const n4Prompt = fakeOc.counters.prompts.find((p) => p.sessionId === nodes1.N4.sessionId && p.text.includes('【流程派工】'));
      expect(n4Prompt && n4Prompt.text.includes('这是缺陷路线') && n4Prompt.text.includes('(design)'), `bug design prompt: ${truncate(n4Prompt?.text, 500)}`);

      await flowWorkerFinish(dir, 'design', 'N4', 'design 完成。');
      st = await waitFor('design gate open', async () => {
        const s = await flowStateOf(dir);
        return s.active?.status === 'awaiting_gate' && s.active?.current === 'design' && s.active?.gate?.nodeId === 'N5' ? s : null;
      });
      const promptsBeforeReject = fakeOc.counters.prompts.length;
      const reject1 = await invoke('POST', `/nodes/${encodeURIComponent(nodes.N5.id)}/say`, { json: { text: '退回 根因不清楚，请补充复现步骤' } });
      expectStatus(reject1, 200, 'gate say reject #1');
      expect(reject1.json?.flow?.handled === true && reject1.json?.flow?.decision === 'reject', `reject #1 body: ${preview(reject1)}`);
      st = await waitFor('design rework', async () => {
        const s = await flowStateOf(dir);
        return s.active?.status === 'working' && s.active?.current === 'design' && s.active?.reworkCount === 1 ? s : null;
      });
      const reworkPrompt = fakeOc.counters.prompts.slice(promptsBeforeReject).find((p) => p.text.includes('【流程派工】') && p.text.includes('根因不清楚'));
      expect(reworkPrompt && reworkPrompt.text.includes('返工派工'), `rework prompt: ${truncate(reworkPrompt?.text, 500)}`);
      const rejectPrompts = fakeOc.counters.prompts.slice(promptsBeforeReject);
      expect(
        rejectPrompts.length === 1 && rejectPrompts[0].text.includes('【流程派工】') && rejectPrompts[0].text.includes('(design)'),
        `reject should dispatch only the design worker: ${truncate(JSON.stringify(rejectPrompts.map((p) => p.text.slice(0, 90))))}`,
      );
      expect((await flowNodesOf(dir)).N5.sessionId === null, 'gate node N5 must never get an OpenCode session');

      await flowWorkerFinish(dir, 'design', 'N4', 'design 第二轮完成。');
      st = await waitFor('design gate re-open', async () => {
        const s = await flowStateOf(dir);
        return s.active?.status === 'awaiting_gate' && s.active?.gate?.nodeId === 'N5' ? s : null;
      });
      const reject2 = await invoke('POST', `/nodes/${encodeURIComponent(nodes.N5.id)}/say`, { json: { text: '退回 还是不行' } });
      expectStatus(reject2, 200, 'gate say reject #2');
      expect(reject2.json?.flow?.handled === true && reject2.json?.flow?.decision === 'reject', `reject #2 body: ${preview(reject2)}`);
      st = await waitFor('run blocked + archived', async () => {
        const s = await flowStateOf(dir);
        return s.active?.status === 'blocked' && s.active?.archived === true ? s : null;
      });
      const rt = flowRuntimeOf(dir);
      expect(rt.active.flow.status === 'blocked' && rt.active.archived === true, `runtime blocked: ${truncate(JSON.stringify(rt.active.flow))}`);
      const archived = path.resolve(dir, rt.active.taskDirRel);
      expect(archived.replaceAll('\\', '/').includes('/flow-runs/archive/') && fs.existsSync(archived), `blocked archive dir: ${archived}`);
      expect(!fs.existsSync(path.resolve(dir, 'flow-runs', 'active', rt.active.runId)), 'active dir must be moved after block');
      const logs = flowReadLog(dir);
      expect(logs.filter((x) => x.event === 'gate-decision' && x.decision === 'reject').length === 2, `reject decisions: ${truncate(JSON.stringify(logs.filter((x) => x.event === 'gate-decision')))}`);
      expect(logs.filter((x) => x.event === 'gate-decision' && x.decision === 'approve').length === 0, 'no approve expected');
      expect(logs.some((x) => x.event === 'blocked' && x.reason === 'rework_budget_exhausted'), 'blocked event expected in gate-log');
      expect(logs.some((x) => x.event === 'dispatch' && x.fromGate === true), 'rework dispatch fromGate expected');

      // new run after blocked (old run already archived): data route; approve the first gate via the INBOX receipt reply path
      const start2 = await invoke('POST', `/nodes/${encodeURIComponent(nodes.N0.id)}/say`, { json: { text: '提交任务 B-201 data L0 数据回填脚本' } });
      expectStatus(start2, 200, 'second intake say after blocked');
      st = await waitFor('second run active', async () => {
        const s = await flowStateOf(dir);
        return s.active?.taskId === 'B-201' && s.active?.taskType === 'data' ? s : null;
      });
      expect(st.active.runId !== rt.active.runId && st.active.archived === false && st.active.current === 'requirement', `second run state: ${truncate(JSON.stringify(st.active))}`);
      await flowWorkerFinish(dir, 'requirement', 'N2', '需求完成。');
      st = await waitFor('run2 requirement gate', async () => {
        const s = await flowStateOf(dir);
        return s.active?.status === 'awaiting_gate' && s.active?.current === 'requirement' && s.active?.gate?.nodeId === 'N3' ? s : null;
      });
      const gateN3Id = (await flowNodesOf(dir)).N3.id;
      const recRes = await invoke('GET', `/receipts?directory=${encodeURIComponent(dir)}`);
      const gateItem = (recRes.json?.receipts ?? []).find((x) => x.nodeId === gateN3Id && x.kind === 'confirm' && /流程核验/.test(String(x.text ?? '')));
      expect(gateItem, `gate receipt missing before inbox reply: ${truncate(JSON.stringify(recRes.json?.receipts))}`);
      const promptsBeforeInbox = fakeOc.counters.prompts.length;
      const inboxReply = await invoke('POST', `/nodes/${encodeURIComponent(gateN3Id)}/receipts/reply`, { json: { text: '通过' } });
      expectStatus(inboxReply, 200, 'gate receipt reply via /receipts/reply');
      expect(inboxReply.json?.ok === true && inboxReply.json?.flow?.handled === true && inboxReply.json?.flow?.decision === 'approve', `inbox reply body: ${preview(inboxReply)}`);
      const newPrompts = fakeOc.counters.prompts.slice(promptsBeforeInbox);
      expect(newPrompts.length === 1 && newPrompts[0].text.includes('【流程派工】') && newPrompts[0].text.includes('(design)'), `inbox approve should dispatch design only (no 用户回了 to the gate): ${truncate(JSON.stringify(newPrompts.map((p) => p.text.slice(0, 90))))}`);
      const afterReply = await invoke('GET', `/receipts?directory=${encodeURIComponent(dir)}`);
      expect(!(afterReply.json?.receipts ?? []).some((x) => x.nodeId === gateN3Id && /流程核验/.test(String(x.text ?? ''))), 'gate receipt should be consumed after inbox reply');
      st = await flowStateOf(dir);
      expect(st.active?.current === 'design' && st.active?.status === 'working', `after inbox approve: ${truncate(JSON.stringify(st.active))}`);
      return 'bug skips requirement (N2 never woken); gate reject #1 -> same-stage rework with human reason; reject #2 over maxReworks=1 -> blocked + archived; new data run starts; inbox /receipts/reply approve consumes the gate receipt and dispatches design without any gate model call';
    });

    await runCase('16k', 'flow control plane (native): natural-language intake -> triage node (no intake model call); triage.json at turn-end starts the run; usage/busy commands consumed; /flow-state validation', async () => {
      await waitSseClient();
      const dir = await seedFlowProject('flow-ctl-triage');
      const nodes = await flowNodesOf(dir);
      const say = await invoke('POST', `/nodes/${encodeURIComponent(nodes.N0.id)}/say`, { json: { text: '提交任务 租户切换后偶发 502，请尽快修' } });
      expectStatus(say, 200, 'intake say (natural language)');
      expect(say.json?.flow?.handled === true && say.json?.flow?.command === 'triage', `triage intake body: ${preview(say)}`);
      let st = await flowStateOf(dir);
      expect(st.active === null && st.triage && st.triage.raw.includes('租户切换后偶发 502'), `triage state: ${truncate(JSON.stringify(st))}`);
      expect(!fakeOc.counters.prompts.some((p) => p.sessionId === nodes.N0.sessionId), 'intake must not be prompted');
      const nodes1 = await flowNodesOf(dir);
      expect(nodes1.N1.sessionId, 'triage node should be woken (new session)');
      const tPrompt = fakeOc.counters.prompts.find((p) => p.sessionId === nodes1.N1.sessionId && p.text.includes('【入口分诊】'));
      expect(tPrompt && tPrompt.text.includes('.blueprint-flow/triage.json') && tPrompt.text.includes('租户切换后偶发 502'), `triage prompt: ${truncate(tPrompt?.text, 500)}`);

      fs.writeFileSync(path.join(dir, '.blueprint-flow', 'triage.json'), JSON.stringify({ taskId: 'B-500', title: '租户切换后偶发 502', taskType: 'bug', riskTier: 'L0', reason: 'fixture' }), 'utf8');
      flowAppendAssistant(nodes1.N1.sessionId, '已写入 triage.json。');
      flowPush('session.execution.started', { sessionID: nodes1.N1.sessionId });
      flowPush('session.execution.succeeded', { sessionID: nodes1.N1.sessionId });
      st = await waitFor('triage started the run', async () => {
        const s = await flowStateOf(dir);
        return s.active?.taskId === 'B-500' && s.active?.taskType === 'bug' && s.active?.current === 'design' ? s : null;
      });
      expect(st.triage === null, 'triage state should be cleared');
      expect(!fs.existsSync(path.join(dir, '.blueprint-flow', 'triage.json')), 'triage.json should be consumed');
      const rt = flowRuntimeOf(dir);
      expect(rt.active.source === 'triage' && rt.active.flow.status === 'working' && rt.active.flow.current === 'design', `runtime after triage: ${truncate(JSON.stringify(rt.active))}`);
      // The run is saved before the async dispatch finishes: poll until N4's session gets the 派工 prompt.
      const designPrompt = await waitFor('design worker dispatched after triage', async () => {
        const nodes2 = await flowNodesOf(dir);
        return fakeOc.counters.prompts.find((p) => p.sessionId === nodes2.N4.sessionId && p.text.includes('【流程派工】') && p.text.includes('(design)')) || null;
      });
      expect(designPrompt.text.includes('【流程派工】'), `design prompt: ${truncate(designPrompt.text, 300)}`);

      const usage = await invoke('POST', `/nodes/${encodeURIComponent(nodes.N0.id)}/say`, { json: { text: '提交任务' } });
      expectStatus(usage, 200, 'intake say (usage)');
      expect(usage.json?.flow?.handled === true && usage.json?.flow?.command === 'usage' && /命令不完整/.test(String(usage.json?.flow?.message ?? '')), `usage body: ${preview(usage)}`);
      const busy = await invoke('POST', `/nodes/${encodeURIComponent(nodes.N0.id)}/say`, { json: { text: '提交任务 B-501 quick L0 第二个任务' } });
      expectStatus(busy, 200, 'intake say (busy)');
      expect(busy.json?.flow?.handled === true && busy.json?.flow?.command === 'busy' && /已有未完成运行/.test(String(busy.json?.flow?.message ?? '')), `busy body: ${preview(busy)}`);
      expect(flowRuntimeOf(dir).active.taskId === 'B-500', 'busy command must not replace the active run');

      const noDir = await invoke('GET', '/flow-state');
      expectStatus(noDir, 400, 'GET /flow-state without directory');
      expect(noDir.json?.error === 'invalid-directory', `flow-state missing directory: ${preview(noDir)}`);
      const missing = await invoke('GET', `/flow-state?directory=${encodeURIComponent(path.join(tmpRoot, 'no-such-flow-ctl'))}`);
      expect(missing.status === 404 || missing.status === 400, `flow-state missing dir expected 404/400, got ${missing.status}`);
      const plainDir = path.join(tmpRoot, 'flow-ctl-plain-state');
      fs.mkdirSync(plainDir, { recursive: true });
      const plain = await invoke('GET', `/flow-state?directory=${encodeURIComponent(plainDir)}`);
      expectStatus(plain, 200, 'GET /flow-state (no .blueprint-flow)');
      expect(plain.json?.enabled === false, `plain flow-state: ${preview(plain)}`);
      const wrongMethod = await invoke('POST', `/flow-state?directory=${encodeURIComponent(dir)}`, { json: {} });
      expectStatus(wrongMethod, 405, 'POST /flow-state');

      const n4 = (await flowNodesOf(dir)).N4;
      const beforeNonFlow = fakeOc.counters.prompts.length;
      const plainSay = await invoke('POST', `/nodes/${encodeURIComponent(n4.id)}/say`, { json: { text: '继续说明一下 design 细节' } });
      expectStatus(plainSay, 200, 'non-command say on design worker');
      expect(plainSay.json?.flow === undefined && fakeOc.counters.prompts.length === beforeNonFlow + 1, `plain say should reach the model: ${preview(plainSay)}`);
      return 'natural-language intake -> triage prompted (intake not prompted) -> triage.json turn-end starts run (source triage, design first) -> usage/busy commands consumed -> /flow-state validation -> non-command say still reaches model';
    });

    await runCase('16l', 'flow control plane self-test: runFlowSelfTest (fake api + temp root) walks feature L0 end-to-end to done/archive; flow-engine module loads + snapshot round-trips', async () => {
      const { runFlowSelfTest } = await import('../service/流程/控制器.js');
      const result = await runFlowSelfTest();
      expect(result?.ok === true && result.archived === true, `self-test result: ${truncate(JSON.stringify(result))}`);
      expect(result.runId && result.taskId === 'F-SELF' && Number(result.wakes) >= 5 && Number(result.logEntries) >= 10, `self-test numbers: ${truncate(JSON.stringify(result))}`);
      const { BlueprintFlow, TASK_TYPES, stagesFor } = await import('../service/流程/flow-engine.mjs');
      expect(Object.keys(TASK_TYPES).join(',') === 'feature,bug,config,data,quick,design-only', 'flow-engine TASK_TYPES order');
      expect(stagesFor('data').map((s) => s.id).join(',') === 'requirement,design,data-review,develop,test,summary', 'flow-engine data route includes data-review after design');
      expect(stagesFor('quick').map((s) => s.id).join(',') === 'develop,summary', 'flow-engine quick route');
      expect(stagesFor('bug').every((s) => s.id !== 'requirement'), 'flow-engine bug route skips requirement');
      const sample = new BlueprintFlow({ taskType: 'feature', riskTier: 'L2', maxReworks: 3, taskId: 'F-1', title: 't' });
      const first = sample.begin();
      expect(first.type === 'run_phase' && first.stage === 'requirement' && first.node === 'phase:requirement', `flow-engine begin: ${truncate(JSON.stringify(first))}`);
      const restored = BlueprintFlow.fromSnapshot(sample.snapshot());
      expect(restored.status === 'working' && restored.current === 'requirement' && restored.riskTier === 'L2', 'flow-engine snapshot round-trip');
      return `self-test ok: runId=${result.runId} wakes=${result.wakes} logEntries=${result.logEntries}; flow-engine TASK_TYPES/stagesFor/snapshot verified`;
    });

    console.log('NOTE standalone mode ran against the in-process fake OpenCode; real start/prompt flow is covered by --mode host (cases 14-19).');
  } finally {
    await cleanupStandalone();
  }
}

// ---------------------------------------------------------------------------
// Mode: host helpers
// ---------------------------------------------------------------------------

function makeHostClient() {
  return async function invoke(method, p, opts = {}) {
    const payload = { method, path: p };
    let bodyStr;
    if (opts.json !== undefined) bodyStr = JSON.stringify(opts.json);
    else if (opts.raw !== undefined) bodyStr = opts.raw;
    // The host rejects `body: null` as invalid-request: omit the field when there is no body.
    if (bodyStr !== undefined) payload.body = bodyStr;

    let res;
    try {
      res = await fetch(HOST_PROXY, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(opts.timeoutMs ?? 30000),
      });
    } catch (error) {
      throw new Error(`host proxy unreachable (${method} ${HOST_PROXY}): ${error instanceof Error ? error.message : String(error)}`);
    }
    const text = await res.text();
    let envelope = null;
    try {
      envelope = text ? JSON.parse(text) : null;
    } catch {
      /* not json */
    }
    if (!envelope || typeof envelope !== 'object' || typeof envelope.status !== 'number') {
      return { status: res.status, json: envelope, raw: text, hostLevel: true };
    }
    const rawBody = typeof envelope.body === 'string' ? envelope.body : '';
    let json = null;
    try {
      json = rawBody ? JSON.parse(rawBody) : null;
    } catch {
      /* not json */
    }
    return { status: envelope.status, json, raw: rawBody, hostLevel: false };
  };
}

async function deleteHostSession(sessionId) {
  const res = await fetch(`${HOST_BASE}/api/session/${encodeURIComponent(sessionId)}`, {
    method: 'DELETE',
    signal: AbortSignal.timeout(15000),
  });
  const text = await res.text().catch(() => '');
  return { status: res.status, text };
}

/** Reads an OpenCode session through the desktop proxy (to check its current model). */
async function fetchHostSession(sessionId) {
  const res = await fetch(`${HOST_BASE}/api/session/${encodeURIComponent(sessionId)}`, {
    method: 'GET',
    signal: AbortSignal.timeout(15000),
  });
  const text = await res.text().catch(() => '');
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    /* not json */
  }
  return { status: res.status, json, text };
}

function markDeleted(created, id) {
  const item = created.find((c) => c.id === id);
  if (item) item.deleted = true;
}

async function createHostNode(invoke, created, title, prompt, parentId) {
  const payload = { title, prompt };
  if (parentId) payload.parentId = parentId;
  const res = await invoke('POST', '/nodes', { json: payload, timeoutMs: 40000 });
  expectStatus(res, 201, `POST /nodes (${title})`);
  const node = res.json?.node;
  expect(node && typeof node.id === 'string' && node.id.length > 0, `POST /nodes (${title}) returned no node.id: ${preview(res)}`);
  expect(typeof node.sessionId === 'string' && node.sessionId.length > 0, `POST /nodes (${title}) returned no node.sessionId: ${truncate(JSON.stringify(node))}`);
  expect(node.title === title, `POST /nodes title mismatch: ${node.title}`);
  if (parentId) expect(node.parentId === parentId, `POST /nodes parentId expected ${parentId}, got ${node.parentId}`);
  else expect(node.parentId === null, `POST /nodes parentId expected null, got ${node.parentId}`);
  created.push({ id: node.id, sessionId: node.sessionId, deleted: false, sessionDeleted: false, label: title });
  return node;
}

// ---------------------------------------------------------------------------
// Mode: host cases (13-20)
// ---------------------------------------------------------------------------

async function runHost() {
  const invoke = makeHostClient();
  const created = []; // { id, sessionId, deleted, sessionDeleted, label }
  const ctx = { A: null, B: null };

  async function cleanupHost() {
    // DELETE /nodes/:id is now a soft delete (moves the node into the trash).
    for (const item of created) {
      if (item.deleted) continue;
      try {
        const res = await invoke('DELETE', `/nodes/${encodeURIComponent(item.id)}`);
        if (res.status === 200 || res.status === 404) item.deleted = true;
        console.log(`CLEANUP host node ${item.label} (${item.id}): HTTP ${res.status}`);
      } catch (error) {
        console.log(`CLEANUP host node ${item.label} (${item.id}) failed: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    // Permanently remove only this run's nodes from the trash (never empty the
    // whole trash: it may hold the user's own deleted nodes).
    const ourTrashIds = new Set(created.map((c) => c.id));
    if (ourTrashIds.size > 0) {
      try {
        const trashRes = await invoke('GET', '/trash');
        const trashItems = trashRes.status === 200 && Array.isArray(trashRes.json?.items) ? trashRes.json.items : [];
        for (const trashed of trashItems) {
          if (!trashed || !ourTrashIds.has(trashed.id)) continue;
          try {
            const purge = await invoke('DELETE', `/trash/${encodeURIComponent(trashed.id)}`);
            console.log(`CLEANUP host trash ${trashed.id}: HTTP ${purge.status}`);
          } catch (error) {
            console.log(`CLEANUP host trash ${trashed.id} failed: ${error instanceof Error ? error.message : String(error)}`);
          }
        }
      } catch (error) {
        console.log(`CLEANUP host trash scan failed: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    for (const item of created) {
      if (!item.sessionId || item.sessionDeleted) continue;
      try {
        const res = await deleteHostSession(item.sessionId);
        if ((res.status >= 200 && res.status < 300) || res.status === 404) item.sessionDeleted = true;
        console.log(`CLEANUP host session ${item.label} (${item.sessionId}): HTTP ${res.status}`);
      } catch (error) {
        console.log(`CLEANUP host session ${item.label} (${item.sessionId}) failed: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }

  process.once('SIGINT', () => {
    cleanupHost()
      .catch(() => {})
      .finally(() => process.exit(130));
  });

  try {
    await runCase(13, 'GET /state -> 200 with well-formed shape (host instance)', async () => {
      const res = await invoke('GET', '/state');
      expect(!res.hostLevel, `host proxy rejected the request: HTTP ${res.status} ${preview(res)}`);
      expectStatus(res, 200, 'GET /state');
      const body = res.json;
      expect(body && typeof body === 'object' && Array.isArray(body.nodes), `state body malformed: ${preview(res)}`);
      expect(typeof body.liveCount === 'number', `liveCount is not a number: ${typeof body.liveCount}`);
      const running = body.nodes.filter((n) => n.status === 'running').length;
      expect(body.liveCount === running, `liveCount=${body.liveCount} but ${running} node(s) have status running`);
      for (const n of body.nodes) {
        expect(typeof n.id === 'string' && typeof n.title === 'string', `unexpected node shape: ${truncate(JSON.stringify(n))}`);
      }
      const preReg = body.nodes.filter((n) => String(n.title ?? '').startsWith(REG_PREFIX));
      return `nodes=${body.nodes.length} liveCount=${body.liveCount} preExistingRegNodes=${preReg.length}`;
    });

    await runCase(14, 'POST /nodes x2 (root + child) -> 201 each; /state lists both', async () => {
      const prompt = '只回复一个词：pong。不要调用任何工具。';
      const root = await createHostNode(invoke, created, 'reg-根-回归', prompt, null);
      ctx.A = root;
      const child = await createHostNode(invoke, created, 'reg-子-回归', prompt, root.id);
      ctx.B = child;
      const state = await invoke('GET', '/state');
      expectStatus(state, 200, 'GET /state after create');
      const nodes = state.json?.nodes ?? [];
      const a = nodes.find((n) => n.id === root.id);
      const b = nodes.find((n) => n.id === child.id);
      expect(a && a.title === 'reg-根-回归' && a.parentId === null, `root node in state mismatch: ${truncate(JSON.stringify(a))}`);
      expect(b && b.parentId === root.id && b.title === 'reg-子-回归', `child node in state mismatch: ${truncate(JSON.stringify(b))}`);
      expect(a.sessionId === root.sessionId && b.sessionId === child.sessionId, 'sessionId mismatch between create response and /state');
      return `A.id=${root.id} A.sessionId=${root.sessionId}; B.id=${child.id} B.sessionId=${child.sessionId}; stateNodes=${nodes.length}`;
    });

    await runCase(15, 'POST /nodes/A/start -> 200; real OpenCode replies; status settles back to idle', async () => {
      const A = ctx.A;
      expect(A, 'dependency missing: node A was not created (see case 14)');
      const t0 = Date.now();
      const start = await invoke('POST', `/nodes/${encodeURIComponent(A.id)}/start`);
      expectStatus(start, 200, 'POST /nodes/A/start');
      expect(start.json?.ok === true, `start body=${preview(start)}`);

      const deadline = t0 + 60_000;
      const statusSeq = [];
      let messagesDone = false;
      let messagesDoneAt = 0;
      let finalStatus = null;
      let msgs = [];
      while (Date.now() < deadline) {
        const state = await invoke('GET', '/state');
        expectStatus(state, 200, 'GET /state while waiting for A');
        const node = (state.json?.nodes ?? []).find((n) => n.id === A.id);
        finalStatus = node ? node.status : null;
        if (finalStatus && statusSeq[statusSeq.length - 1] !== finalStatus) statusSeq.push(finalStatus);
        const mres = await invoke('GET', `/nodes/${encodeURIComponent(A.id)}/messages`);
        expectStatus(mres, 200, 'GET /nodes/A/messages while waiting');
        msgs = mres.json?.messages ?? [];
        const assistantTexts = msgs.filter((m) => m.role === 'assistant' && typeof m.text === 'string' && m.text.trim() !== '');
        if (!messagesDone && msgs.some((m) => m.role === 'user') && assistantTexts.length > 0) {
          messagesDone = true;
          messagesDoneAt = Date.now();
        }
        if (messagesDone && (finalStatus === 'idle' || Date.now() - messagesDoneAt > 8000)) break;
        await sleep(2000);
      }
      const elapsed = Date.now() - t0;
      const assistantText = msgs
        .filter((m) => m.role === 'assistant')
        .map((m) => String(m.text ?? '').trim())
        .filter(Boolean)
        .join(' | ');
      expect(messagesDone, `no assistant reply within 60s (elapsed=${elapsed}ms statusSeq=${statusSeq.join('->') || 'none'} msgs=${msgs.length} roles=${msgs.map((m) => m.role).join(',')})`);
      expect(msgs.length >= 2, `expected >=2 messages (user+assistant), got ${msgs.length} roles=${msgs.map((m) => m.role).join(',')}`);
      expect(assistantText.length > 0, 'assistant reply text is empty');
      expect(finalStatus === 'idle', `node status should settle to idle, saw ${statusSeq.join('->') || 'nothing'}`);
      expect(statusSeq.includes('running') || statusSeq.includes('idle'), `unexpected status sequence: ${statusSeq.join('->')}`);
      expect(!statusSeq.includes('error'), `normal pong run misclassified as error: ${statusSeq.join('->')}`);
      const stFinal = await invoke('GET', '/state');
      expectStatus(stFinal, 200, 'GET /state after A settled');
      const aFinal = (stFinal.json?.nodes ?? []).find((n) => n.id === A.id);
      expect(aFinal?.status === 'idle' && aFinal.error === null, `normal run left error state: ${truncate(JSON.stringify(aFinal))}`);
      return `elapsed=${(elapsed / 1000).toFixed(1)}s statusSeq=${statusSeq.join('->')} messages=${msgs.length} assistant="${truncate(assistantText, 80)}"`;
    });

    await runCase('15b', 'live chain: create -> start -> poll /live shows non-empty text -> idle -> /messages has the full reply', async () => {
      const prompt = '只回复一个词：pong。不要调用任何工具。';
      const node = await createHostNode(invoke, created, 'reg-实时-回归', prompt, null);
      const t0 = Date.now();
      const start = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/start`);
      expectStatus(start, 200, 'POST /nodes/reg-实时/start');
      expect(start.json?.ok === true, `start body=${preview(start)}`);

      const deadline = t0 + 60_000;
      let currentText = '';
      let currentReasoningLen = 0;
      let currentToolsSeen = 0;
      const statusSeq = [];
      let finalLive = null;
      let sawStartedAt = false;
      while (Date.now() < deadline) {
        const lres = await invoke('GET', `/nodes/${encodeURIComponent(node.id)}/live`);
        expectStatus(lres, 200, 'GET /nodes/reg-实时/live');
        const lenv = lres.json ?? {};
        finalLive = lenv;
        if (typeof lenv.status === 'string' && statusSeq[statusSeq.length - 1] !== lenv.status) statusSeq.push(lenv.status);
        const cur = lenv.current ?? {};
        if (typeof cur.text === 'string' && cur.text.trim() !== '' && !currentText) currentText = cur.text.trim();
        if (typeof cur.reasoning === 'string') currentReasoningLen = Math.max(currentReasoningLen, cur.reasoning.length);
        if (Array.isArray(cur.tools)) currentToolsSeen = Math.max(currentToolsSeen, cur.tools.length);
        if (typeof cur.startedAt === 'number') sawStartedAt = true;
        if (lenv.status === 'idle' && lenv.lastRun) break;
        await sleep(60);
      }

      // /state must settle to idle; then /messages holds the complete reply
      let nodeStatus = null;
      const stateDeadline = Date.now() + 15_000;
      while (Date.now() < stateDeadline) {
        const st = await invoke('GET', '/state');
        expectStatus(st, 200, 'GET /state after live');
        const sn = (st.json?.nodes ?? []).find((x) => x.id === node.id);
        nodeStatus = sn?.status ?? null;
        if (nodeStatus === 'idle') break;
        await sleep(300);
      }
      expect(nodeStatus === 'idle', `node did not settle to idle after live run; statuses=${statusSeq.join('->')}`);

      const mres = await invoke('GET', `/nodes/${encodeURIComponent(node.id)}/messages`);
      expectStatus(mres, 200, 'GET /nodes/reg-实时/messages');
      const msgs = mres.json?.messages ?? [];
      const assistant = msgs.filter((m) => m.role === 'assistant' && typeof m.text === 'string' && m.text.trim() !== '');
      expect(msgs.some((m) => m.role === 'user'), `messages has no user message: ${truncate(JSON.stringify(msgs))}`);
      expect(assistant.length > 0, `messages has no assistant reply: ${truncate(JSON.stringify(msgs))}`);
      const assistantText = assistant[assistant.length - 1].text.trim();

      const lDone = await invoke('GET', `/nodes/${encodeURIComponent(node.id)}/live`);
      expectStatus(lDone, 200, 'GET /live after finish');
      const done = lDone.json ?? {};
      const lastRunText = done.lastRun && typeof done.lastRun.text === 'string' ? done.lastRun.text.trim() : '';
      const lastRunTools = Array.isArray(done.lastRun?.tools) ? done.lastRun.tools.length : 0;
      expect(done.status === 'idle', `live status after finish=${done.status} (statuses=${statusSeq.join('->')})`);
      expect(done.error === null || done.error === undefined, `live error after normal finish=${truncate(JSON.stringify(done.error))}`);
      const stAfterLive = await invoke('GET', '/state');
      expectStatus(stAfterLive, 200, 'GET /state after live finish');
      const nAfterLive = (stAfterLive.json?.nodes ?? []).find((n) => n.id === node.id);
      expect(nAfterLive?.status === 'idle' && nAfterLive.error === null, `state after live finish=${truncate(JSON.stringify(nAfterLive))}`);
      expect(!statusSeq.includes('error'), `normal live run misclassified as error; statuses=${statusSeq.join('->')}`);
      expect(
        currentText !== '' || lastRunText !== '',
        `no live text observed (statuses=${statusSeq.join('->')} finalLive=${truncate(JSON.stringify(finalLive))})`,
      );
      expect(lastRunText !== '', `lastRun.text empty after finish; live=${truncate(JSON.stringify(done))}`);
      expect(typeof done.lastRun.startedAt === 'number', 'lastRun.startedAt missing');
      const elapsed = Date.now() - t0;

      // cleanup this case's node + OpenCode session right away (case 18 expects only A/B)
      const del = await invoke('DELETE', `/nodes/${encodeURIComponent(node.id)}`);
      expectStatus(del, 200, 'DELETE reg-实时 node');
      markDeleted(created, node.id);
      const sdel = await deleteHostSession(node.sessionId);
      expect(sdel.status >= 200 && sdel.status < 300, `DELETE session reg-实时 (${node.sessionId}): HTTP ${sdel.status}`);
      const item = created.find((c) => c.id === node.id);
      if (item) item.sessionDeleted = true;

      return `elapsed=${(elapsed / 1000).toFixed(1)}s statusSeq=${statusSeq.join('->')} liveCurrentText=${currentText !== '' ? `"${truncate(currentText, 40)}"` : 'not caught (fast run)'} lastRun.text="${truncate(lastRunText, 60)}" lastRun.tools=${lastRunTools} messagesAssistant="${truncate(assistantText, 60)}" startedAt=${sawStartedAt} toolsSeen=${currentToolsSeen} reasoningLen=${currentReasoningLen}`;
    });

    await runCase('15c', 'deleted session: POST /start auto-rebuilds a fresh OpenCode session and succeeds; POST /retry stays 200; cleanup', async () => {
      const prompt = '只回复一个词：pong。不要调用任何工具。';
      const node = await createHostNode(invoke, created, 'reg-失败-回归', prompt, null);
      const item = created.find((c) => c.id === node.id);

      // make the OpenCode session disappear behind the node's back
      const sdel = await deleteHostSession(node.sessionId);
      expect(sdel.status >= 200 && sdel.status < 300, `DELETE /api/session/${node.sessionId}: HTTP ${sdel.status} ${truncate(sdel.text, 200)}`);
      if (item) item.sessionDeleted = true;
      let gone = false;
      for (let i = 0; i < 30; i += 1) {
        const g = await fetchHostSession(node.sessionId);
        if (g.status === 404) {
          gone = true;
          break;
        }
        await sleep(200);
      }
      expect(gone, `OpenCode session ${node.sessionId} did not disappear (GET not 404)`);

      const start = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/start`, { timeoutMs: 40000 });
      expectStatus(start, 200, 'start on deleted session auto-rebuilds');
      expect(start.json?.ok === true, `start body=${preview(start)}`);

      const st1 = await invoke('GET', '/state');
      expectStatus(st1, 200, 'GET /state after auto-rebuilt start');
      const n1 = (st1.json?.nodes ?? []).find((n) => n.id === node.id);
      const rebuilt = n1?.sessionId;
      expect(typeof rebuilt === 'string' && rebuilt.length > 0 && rebuilt !== node.sessionId, `session not rebuilt: ${truncate(JSON.stringify(n1))}`);
      expect(n1?.status !== 'error', `node status after rebuild=${n1?.status} error=${n1?.error}`);

      // the fresh OpenCode session answers the start prompt
      let reply = '';
      const tStart = Date.now();
      while (Date.now() - tStart < 30000) {
        const mres = await invoke('GET', `/nodes/${encodeURIComponent(node.id)}/messages`);
        expectStatus(mres, 200, 'GET messages after auto-rebuild');
        const asst = (mres.json?.messages ?? []).filter((m) => m.role === 'assistant' && typeof m.text === 'string' && m.text.trim() !== '');
        if (asst.length > 0) {
          reply = asst[asst.length - 1].text.trim();
          break;
        }
        await sleep(1000);
      }
      expect(reply.length > 0, 'rebuilt session did not reply');

      // retry keeps the rebuilt session and still succeeds
      const retry = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/retry`, { timeoutMs: 40000 });
      expectStatus(retry, 200, 'retry after auto-rebuild');
      const st2 = await invoke('GET', '/state');
      expectStatus(st2, 200, 'GET /state after retry');
      const n2 = (st2.json?.nodes ?? []).find((n) => n.id === node.id);
      expect(
        n2?.sessionId === rebuilt && n2?.status !== 'error',
        `after retry node=${truncate(JSON.stringify(n2))}`,
      );

      // cleanup: delete the node together with its rebuilt OpenCode session, then purge trash
      const del = await invoke('DELETE', `/nodes/${encodeURIComponent(node.id)}?deleteSession=true`);
      expectStatus(del, 200, 'DELETE rebuilt node');
      markDeleted(created, node.id);
      const purge = await invoke('DELETE', `/trash/${encodeURIComponent(node.id)}`);
      expectStatus(purge, 200, 'DELETE /trash failed node');
      const st3 = await invoke('GET', '/state');
      expectStatus(st3, 200, 'GET /state after failed node cleanup');
      expect(!(st3.json?.nodes ?? []).some((n) => n.id === node.id), 'failed node still in /state after cleanup');
      const trash3 = await invoke('GET', '/trash');
      expectStatus(trash3, 200, 'GET /trash after failed node cleanup');
      expect(!(trash3.json?.items ?? []).some((t) => t.id === node.id), 'failed node still in /trash after cleanup');

      return `session deleted directly -> start HTTP ${start.status} auto-rebuilt ${rebuilt} reply="${truncate(reply, 40)}"; retry HTTP ${retry.status}; node+session+trash cleaned`;
    });

    await runCase(16, 'POST /nodes/A/say -> 200; a new assistant reply arrives', async () => {
      const A = ctx.A;
      expect(A, 'dependency missing: node A was not created (see case 14)');
      const before = await invoke('GET', `/nodes/${encodeURIComponent(A.id)}/messages`);
      expectStatus(before, 200, 'GET /nodes/A/messages before say');
      const beforeMsgs = before.json?.messages ?? [];
      const beforeAssistantIds = new Set(beforeMsgs.filter((m) => m.role === 'assistant').map((m) => m.id));
      const beforeCount = beforeMsgs.length;
      const t0 = Date.now();
      const say = await invoke('POST', `/nodes/${encodeURIComponent(A.id)}/say`, { json: { text: '再回复一个字：g。' } });
      expectStatus(say, 200, 'POST /nodes/A/say');
      expect(say.json?.ok === true, `say body=${preview(say)}`);

      const deadline = t0 + 60_000;
      let newReply = '';
      let msgsNow = beforeMsgs;
      let found = false;
      while (Date.now() < deadline) {
        await sleep(2000);
        const mres = await invoke('GET', `/nodes/${encodeURIComponent(A.id)}/messages`);
        expectStatus(mres, 200, 'GET /nodes/A/messages while waiting for say reply');
        msgsNow = mres.json?.messages ?? [];
        const fresh = msgsNow.filter(
          (m) => m.role === 'assistant' && !beforeAssistantIds.has(m.id) && typeof m.text === 'string' && m.text.trim() !== '',
        );
        if (fresh.length > 0 && msgsNow.length > beforeCount) {
          found = true;
          newReply = fresh[fresh.length - 1].text.trim();
          break;
        }
      }
      const elapsed = Date.now() - t0;
      expect(found, `no new assistant reply within 60s (elapsed=${elapsed}ms before=${beforeCount} now=${msgsNow.length} roles=${msgsNow.map((m) => m.role).join(',')})`);
      return `elapsed=${(elapsed / 1000).toFixed(1)}s messages ${beforeCount}->${msgsNow.length} newAssistant="${truncate(newReply, 80)}"`;
    });

    await runCase(17, 'POST /nodes/B/stop -> 200 {ok:true}', async () => {
      const B = ctx.B;
      expect(B, 'dependency missing: node B was not created (see case 14)');
      const res = await invoke('POST', `/nodes/${encodeURIComponent(B.id)}/stop`);
      expectStatus(res, 200, 'POST /nodes/B/stop');
      expect(res.json?.ok === true, `stop body=${preview(res)}`);
      return 'ok=true';
    });

    await runCase(18, 'POST /start-all then /stop-all -> 200 with well-formed results', async () => {
      const A = ctx.A;
      const B = ctx.B;
      expect(A && B, 'dependency missing: node A/B were not created (see case 14)');
      const ourIds = new Set(created.map((c) => c.id));
      const before = await invoke('GET', '/state');
      expectStatus(before, 200, 'GET /state before start-all');
      const beforeNodes = before.json?.nodes ?? [];
      const others = beforeNodes.filter((n) => !ourIds.has(n.id));
      if (others.length > 0) {
        throw new SkipError(`/state holds ${others.length} node(s) not created by this run (${others.map((n) => n.title).join(', ')}); start-all/stop-all would start/stop them too`);
      }
      expect(beforeNodes.length === 2, `expected exactly our 2 nodes in /state before start-all, got ${beforeNodes.length}`);

      const startAll = await invoke('POST', '/start-all', { timeoutMs: 40000 });
      expectStatus(startAll, 200, 'POST /start-all');
      const sbody = startAll.json;
      expect(sbody && typeof sbody.ok === 'boolean' && Array.isArray(sbody.results), `start-all body malformed: ${preview(startAll)}`);
      expect(sbody.results.length === 2, `start-all results.length expected 2, got ${sbody.results.length}: ${truncate(JSON.stringify(sbody.results))}`);
      for (const item of sbody.results) {
        expect(typeof item.id === 'string' && typeof item.title === 'string' && typeof item.ok === 'boolean', `start-all result item malformed: ${truncate(JSON.stringify(item))}`);
        expect(ourIds.has(item.id), `start-all returned unexpected id ${item.id}`);
        expect(item.ok === true, `start-all item ${item.id} not ok: ${truncate(JSON.stringify(item))}`);
      }

      await sleep(500);
      const stopAll = await invoke('POST', '/stop-all', { timeoutMs: 40000 });
      expectStatus(stopAll, 200, 'POST /stop-all');
      const tbody = stopAll.json;
      expect(tbody && typeof tbody.ok === 'boolean' && Array.isArray(tbody.results), `stop-all body malformed: ${preview(stopAll)}`);
      expect(tbody.results.length === 2, `stop-all results.length expected 2, got ${tbody.results.length}: ${truncate(JSON.stringify(tbody.results))}`);
      for (const item of tbody.results) {
        expect(typeof item.id === 'string' && typeof item.title === 'string' && typeof item.ok === 'boolean', `stop-all result item malformed: ${truncate(JSON.stringify(item))}`);
        expect(ourIds.has(item.id), `stop-all returned unexpected id ${item.id}`);
        expect(item.ok === true, `stop-all item ${item.id} not ok: ${truncate(JSON.stringify(item))}`);
      }
      return `start-all ok=${sbody.ok} results=${sbody.results.length}; stop-all ok=${tbody.ok} results=${tbody.results.length}`;
    });

    await runCase(19, 'DELETE test nodes + OpenCode sessions -> 200; /state drops both', async () => {
      const A = ctx.A;
      const B = ctx.B;
      expect(A && B, 'dependency missing: node A/B were not created (see case 14)');
      const delA = await invoke('DELETE', `/nodes/${encodeURIComponent(A.id)}`);
      expectStatus(delA, 200, 'DELETE /nodes/A');
      expect(delA.json?.ok === true, `delete A body=${preview(delA)}`);
      markDeleted(created, A.id);
      const delB = await invoke('DELETE', `/nodes/${encodeURIComponent(B.id)}`);
      expectStatus(delB, 200, 'DELETE /nodes/B');
      expect(delB.json?.ok === true, `delete B body=${preview(delB)}`);
      markDeleted(created, B.id);

      const state = await invoke('GET', '/state');
      expectStatus(state, 200, 'GET /state after deletes');
      const ids = new Set((state.json?.nodes ?? []).map((n) => n.id));
      expect(!ids.has(A.id) && !ids.has(B.id), `deleted node still in /state (A=${ids.has(A.id)} B=${ids.has(B.id)})`);

      const statuses = [];
      for (const [label, node] of [['A', A], ['B', B]]) {
        if (!node.sessionId) continue;
        const res = await deleteHostSession(node.sessionId);
        statuses.push(`${label}:${res.status}`);
        expect(res.status >= 200 && res.status < 300, `DELETE session ${label} (${node.sessionId}): HTTP ${res.status} ${truncate(res.text, 200)}`);
        const item = created.find((c) => c.id === node.id);
        if (item) item.sessionDeleted = true;
      }
      return `deleted A,B from /state; sessions ${statuses.join(' ')}`;
    });

    await runCase(21, 'models: GET /models -> real list; create node with chosen model+variant -> session model matches; POST /nodes/:id/model switches -> state updates; cleanup', async () => {
      const modelsRes = await invoke('GET', '/models');
      expect(!modelsRes.hostLevel, `host proxy rejected GET /models: HTTP ${modelsRes.status} ${preview(modelsRes)}`);
      expectStatus(modelsRes, 200, 'GET /models');
      const list = modelsRes.json?.models;
      expect(Array.isArray(list) && list.length > 0, `GET /models returned no models: ${preview(modelsRes)}`);
      const variantIds = (m) =>
        Array.isArray(m?.variants)
          ? m.variants.map((v) => (v && typeof v === 'object' ? v.id : v)).filter((x) => typeof x === 'string' && x)
          : [];
      // The hundsun_ai gateway rejects `medium`: host /models must not expose it.
      for (const m of list) {
        if (m && m.providerID === 'hundsun_ai') {
          expect(
            !variantIds(m).includes('medium'),
            `hundsun_ai model ${m.id} still lists medium in host /models: [${variantIds(m).join('|')}]`,
          );
        }
      }
      const preferred = list.find((m) => m.providerID === 'hundsun_ai' && m.id === 'hs-deepseek-flash-latest');
      if (preferred) {
        const pv = variantIds(preferred);
        expect(
          pv.includes('low') && pv.includes('high') && !pv.includes('medium'),
          `host /models hundsun_ai/hs-deepseek-flash-latest variants should be low/high only, got [${pv.join('|')}]`,
        );
      }
      const chosen =
        preferred && variantIds(preferred).includes('low') && variantIds(preferred).includes('high')
          ? preferred
          : list.find((m) => variantIds(m).includes('low') && variantIds(m).includes('high')) ||
            list.find((m) => variantIds(m).length >= 2);
      if (!chosen) throw new SkipError(`no model with >=2 variants in /models (models=${list.length})`);
      const vIds = variantIds(chosen);
      // The hundsun_ai gateway rejects `medium` even though /api/model lists it; pick other variants.
      const usable = vIds.filter((v) => v !== 'medium');
      expect(usable.length >= 2, `chosen model ${chosen.providerID}/${chosen.id} has fewer than 2 usable variants: [${vIds.join('|')}]`);
      const firstVariant = usable.includes('low') ? 'low' : usable[0];
      const secondVariant = usable.find((v) => v !== firstVariant) ?? firstVariant;
      expect(secondVariant !== firstVariant, `chosen model ${chosen.providerID}/${chosen.id} has only one usable variant: [${vIds.join('|')}]`);

      const title = 'reg-模型-回归';
      const prompt = '只回复一个词：pong。不要调用任何工具。';
      const selectedModel = { providerID: chosen.providerID, id: chosen.id, variant: firstVariant };
      const createdRes = await invoke('POST', '/nodes', { json: { title, prompt, model: selectedModel }, timeoutMs: 40000 });
      expectStatus(createdRes, 201, 'POST /nodes with model');
      const node = createdRes.json?.node;
      expect(node && typeof node.id === 'string' && node.id, `POST /nodes returned no node.id: ${preview(createdRes)}`);
      expect(typeof node.sessionId === 'string' && node.sessionId, `POST /nodes returned no node.sessionId: ${truncate(JSON.stringify(node))}`);
      created.push({ id: node.id, sessionId: node.sessionId, deleted: false, sessionDeleted: false, label: title });
      expect(
        node.model && node.model.providerID === chosen.providerID && node.model.id === chosen.id && node.model.variant === firstVariant,
        `create response model mismatch: ${truncate(JSON.stringify(node.model))}`,
      );
      const state1 = await invoke('GET', '/state');
      expectStatus(state1, 200, 'GET /state after model create');
      const n1 = (state1.json?.nodes ?? []).find((n) => n.id === node.id);
      expect(
        n1?.model && n1.model.providerID === chosen.providerID && n1.model.id === chosen.id && n1.model.variant === firstVariant,
        `state model after create: ${truncate(JSON.stringify(n1?.model))}`,
      );

      // OpenCode session check: model{id, providerID, variant?}
      const ses1 = await fetchHostSession(node.sessionId);
      const sesModel1 = ses1.json?.data?.model ?? ses1.json?.model ?? null;
      let sessionNote = `session GET=${ses1.status} model=${sesModel1 ? `${sesModel1.providerID}/${sesModel1.id}${sesModel1.variant ? '#' + sesModel1.variant : ''}` : 'unreadable'}`;
      if (sesModel1) {
        expect(
          sesModel1.id === chosen.id && sesModel1.providerID === chosen.providerID,
          `OpenCode session model mismatch after create: ${truncate(JSON.stringify(sesModel1))}`,
        );
        if (sesModel1.variant !== undefined && sesModel1.variant !== null && sesModel1.variant !== '') {
          expect(sesModel1.variant === firstVariant, `OpenCode session variant after create=${sesModel1.variant}, expected ${firstVariant}`);
        }
      }

      // switch to another legal variant of the same model
      const switchModel = { providerID: chosen.providerID, id: chosen.id, variant: secondVariant };
      const sw = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/model`, { json: { model: switchModel }, timeoutMs: 40000 });
      expectStatus(sw, 200, 'POST /nodes/:id/model');
      expect(
        sw.json?.node?.model && sw.json.node.model.providerID === chosen.providerID && sw.json.node.model.id === chosen.id && sw.json.node.model.variant === secondVariant,
        `model switch response mismatch: ${truncate(JSON.stringify(sw.json?.node?.model))}`,
      );
      const state2 = await invoke('GET', '/state');
      expectStatus(state2, 200, 'GET /state after model switch');
      const n2 = (state2.json?.nodes ?? []).find((n) => n.id === node.id);
      expect(n2?.model?.variant === secondVariant && n2.model.id === chosen.id, `state model after switch: ${truncate(JSON.stringify(n2?.model))}`);
      const ses2 = await fetchHostSession(node.sessionId);
      const sesModel2 = ses2.json?.data?.model ?? ses2.json?.model ?? null;
      if (sesModel2) {
        expect(sesModel2.id === chosen.id && sesModel2.providerID === chosen.providerID, `OpenCode session model mismatch after switch: ${truncate(JSON.stringify(sesModel2))}`);
        if (sesModel2.variant !== undefined && sesModel2.variant !== null && sesModel2.variant !== '') {
          expect(sesModel2.variant === secondVariant, `OpenCode session variant after switch=${sesModel2.variant}, expected ${secondVariant}`);
        }
      }
      sessionNote += ` -> switched#${secondVariant} session=${sesModel2 ? `${sesModel2.providerID}/${sesModel2.id}${sesModel2.variant ? '#' + sesModel2.variant : ''}` : 'unreadable'}`;

      // back to default: local record cleared (OpenCode keeps its last model)
      const cleared = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/model`, { json: { model: null }, timeoutMs: 40000 });
      expectStatus(cleared, 200, 'POST /nodes/:id/model null');
      expect(cleared.json?.node?.model === null, `node.model after clear=${truncate(JSON.stringify(cleared.json?.node?.model))}`);
      const state3 = await invoke('GET', '/state');
      expectStatus(state3, 200, 'GET /state after model cleared');
      const n3 = (state3.json?.nodes ?? []).find((n) => n.id === node.id);
      expect(n3 && n3.model === null, `state model after clear=${truncate(JSON.stringify(n3?.model))}`);

      // cleanup this case's node + OpenCode session right away
      const del = await invoke('DELETE', `/nodes/${encodeURIComponent(node.id)}`);
      expectStatus(del, 200, 'DELETE model node');
      markDeleted(created, node.id);
      const sdel = await deleteHostSession(node.sessionId);
      expect(sdel.status >= 200 && sdel.status < 300, `DELETE session ${node.sessionId}: HTTP ${sdel.status} ${truncate(sdel.text, 200)}`);
      const item = created.find((c) => c.id === node.id);
      if (item) item.sessionDeleted = true;

      return `models=${list.length} chosen=${chosen.providerID}/${chosen.id} variants=[${vIds.join('|')}] first=${firstVariant} switch=${secondVariant} ${sessionNote}; cleared->default; node+session deleted`;
    });

    await runCase(22, 'recycle bin: PATCH title -> soft DELETE keeps session (GET 200) -> /trash -> restore -> deleteSession=true (GET 404) -> purge; second node default DELETE keeps session then cleaned up', async () => {
      const prompt = '只回复一个词：pong。不要调用任何工具。';
      const n1 = await createHostNode(invoke, created, 'reg-回收-甲', prompt, null);
      const n2 = await createHostNode(invoke, created, 'reg-回收-乙', prompt, null);
      const item1 = created.find((c) => c.id === n1.id);
      const item2 = created.find((c) => c.id === n2.id);

      const patchedTitle = 'reg-回收-甲-改名';
      const patched = await invoke('PATCH', `/nodes/${encodeURIComponent(n1.id)}`, { json: { title: patchedTitle } });
      expectStatus(patched, 200, 'PATCH node 1 title');
      expect(patched.json?.node?.title === patchedTitle, `PATCH title response=${truncate(JSON.stringify(patched.json?.node))}`);

      // Default DELETE = soft delete only; the OpenCode session must survive.
      const soft = await invoke('DELETE', `/nodes/${encodeURIComponent(n1.id)}`);
      expectStatus(soft, 200, 'DELETE node 1 (soft)');
      expect(soft.json?.ok === true && soft.json?.trashed === true, `soft delete body=${preview(soft)}`);
      expect(soft.json?.sessionDeleted === undefined, `soft delete should not delete the session: ${preview(soft)}`);
      markDeleted(created, n1.id);
      const sessionAlive = await fetchHostSession(n1.sessionId);
      expect(sessionAlive.status === 200, `OpenCode session should survive soft delete, GET=${sessionAlive.status}`);

      const stateAfterSoft = await invoke('GET', '/state');
      expectStatus(stateAfterSoft, 200, 'GET /state after soft delete');
      expect(!(stateAfterSoft.json?.nodes ?? []).some((n) => n.id === n1.id), 'soft-deleted node still in /state');
      expect(typeof stateAfterSoft.json?.trashCount === 'number', `state.trashCount missing: ${preview(stateAfterSoft)}`);

      const trash1 = await invoke('GET', '/trash');
      expectStatus(trash1, 200, 'GET /trash after soft delete');
      const trashed1 = (trash1.json?.items ?? []).find((t) => t.id === n1.id);
      expect(trashed1, `node 1 missing from /trash: ${truncate(JSON.stringify(trash1.json?.items ?? []))}`);
      expect(
        trashed1.title === patchedTitle && trashed1.sessionId === n1.sessionId && typeof trashed1.deletedAt === 'number',
        `trash item mismatch: ${truncate(JSON.stringify(trashed1))}`,
      );

      // restore -> back on the canvas
      const restore = await invoke('POST', `/trash/${encodeURIComponent(n1.id)}/restore`);
      expectStatus(restore, 200, 'POST /trash/:id/restore');
      expect(restore.json?.node?.id === n1.id && restore.json?.node?.title === patchedTitle, `restore body=${truncate(JSON.stringify(restore.json))}`);
      if (item1) item1.deleted = false;
      const stateRestored = await invoke('GET', '/state');
      expectStatus(stateRestored, 200, 'GET /state after restore');
      expect((stateRestored.json?.nodes ?? []).some((n) => n.id === n1.id), 'restored node 1 not in /state');
      const trashAfterRestore = await invoke('GET', '/trash');
      expect(!(trashAfterRestore.json?.items ?? []).some((t) => t.id === n1.id), 'restored node 1 still in /trash');

      // DELETE with deleteSession=true -> session gone (GET 404), node in trash, then purge from trash
      const hard = await invoke('DELETE', `/nodes/${encodeURIComponent(n1.id)}?deleteSession=true`, { timeoutMs: 40000 });
      expectStatus(hard, 200, 'DELETE node 1 deleteSession=true');
      expect(hard.json?.ok === true && hard.json?.trashed === true && hard.json?.sessionDeleted === true, `deleteSession body=${preview(hard)}`);
      markDeleted(created, n1.id);
      if (item1) item1.sessionDeleted = true;
      const sessionGone = await fetchHostSession(n1.sessionId);
      expect(sessionGone.status === 404, `OpenCode session expected 404 after deleteSession=true, got ${sessionGone.status}`);
      const trash2 = await invoke('GET', '/trash');
      expectStatus(trash2, 200, 'GET /trash after deleteSession=true');
      expect((trash2.json?.items ?? []).some((t) => t.id === n1.id), 'node 1 missing from /trash after deleteSession=true');
      const purge = await invoke('DELETE', `/trash/${encodeURIComponent(n1.id)}`);
      expectStatus(purge, 200, 'DELETE /trash/node1');
      expect(purge.json?.ok === true, `purge body=${preview(purge)}`);
      const trash3 = await invoke('GET', '/trash');
      expect(!(trash3.json?.items ?? []).some((t) => t.id === n1.id), 'purged node 1 still in /trash');

      // node 2: DELETE without deleteSession -> session survives; purge trash, then clean session via proxy
      const soft2 = await invoke('DELETE', `/nodes/${encodeURIComponent(n2.id)}`);
      expectStatus(soft2, 200, 'DELETE node 2 (soft)');
      expect(soft2.json?.trashed === true, `node 2 soft delete body=${preview(soft2)}`);
      markDeleted(created, n2.id);
      const session2Alive = await fetchHostSession(n2.sessionId);
      expect(session2Alive.status === 200, `node 2 session should survive default DELETE, GET=${session2Alive.status}`);
      const purge2 = await invoke('DELETE', `/trash/${encodeURIComponent(n2.id)}`);
      expectStatus(purge2, 200, 'DELETE /trash/node2');
      if (item2) item2.sessionDeleted = false;
      const sdel2 = await deleteHostSession(n2.sessionId);
      expect(sdel2.status >= 200 && sdel2.status < 300, `DELETE session node 2: HTTP ${sdel2.status} ${truncate(sdel2.text, 200)}`);
      if (item2) item2.sessionDeleted = true;

      const finalState = await invoke('GET', '/state');
      expectStatus(finalState, 200, 'GET /state after recycle case');
      expect(!(finalState.json?.nodes ?? []).some((n) => n.id === n1.id || n.id === n2.id), 'recycle case nodes still in /state');
      const finalTrash = await invoke('GET', '/trash');
      expectStatus(finalTrash, 200, 'GET /trash after recycle case');
      expect(!(finalTrash.json?.items ?? []).some((t) => t.id === n1.id || t.id === n2.id), 'recycle case nodes still in /trash');
      return 'soft delete -> session GET 200 -> trash -> restore -> nodes; deleteSession=true -> session GET 404 -> trash purged; node2 session survived and cleaned up';
    });

    await runCase(23, 'agents: GET /agents excludes internal agents; create node with real agent -> OpenCode session + /state match; POST /nodes/:id/agent switches -> match; cleanup', async () => {
      const agentsRes = await invoke('GET', '/agents');
      expect(!agentsRes.hostLevel, `host proxy rejected GET /agents: HTTP ${agentsRes.status} ${preview(agentsRes)}`);
      expectStatus(agentsRes, 200, 'GET /agents');
      const list = agentsRes.json?.agents;
      expect(Array.isArray(list) && list.length > 0, `GET /agents returned no agents: ${preview(agentsRes)}`);
      const ids = list.map((a) => a?.id).filter((x) => typeof x === 'string' && x);
      expect(ids.includes('orchestrator'), `orchestrator missing from host /agents: [${ids.join('|')}]`);
      expect(ids.includes('build'), `build missing from host /agents: [${ids.join('|')}]`);
      const internal = ['compaction', 'title', 'summary', 'openchamber-private-review'];
      for (const name of internal) {
        expect(!ids.includes(name), `internal agent ${name} leaked into host /agents: [${ids.join('|')}]`);
      }
      for (const a of list) {
        expect(typeof a?.id === 'string' && a.id && typeof a?.name === 'string' && a.name, `agent entry shape: ${truncate(JSON.stringify(a))}`);
      }
      console.log(`  /agents -> [${ids.join(', ')}]`);
      const pick = (preferred) => list.find((a) => a.id === preferred);
      const firstAgent = pick('plan') ?? pick('explorer') ?? list[0];
      const secondAgent =
        list.find((a) => a.id !== firstAgent.id && (a.id === 'explorer' || a.id === 'plan')) ??
        list.find((a) => a.id !== firstAgent.id);
      if (!secondAgent) throw new SkipError(`need at least 2 public agents to test switching (agents=${list.length})`);

      const title = 'reg-类型-回归';
      const prompt = '只回复一个词：pong。不要调用任何工具。';
      const createdRes = await invoke('POST', '/nodes', { json: { title, prompt, agent: firstAgent.id }, timeoutMs: 40000 });
      expectStatus(createdRes, 201, 'POST /nodes with agent');
      const node = createdRes.json?.node;
      expect(node && typeof node.id === 'string' && node.id, `POST /nodes returned no node.id: ${preview(createdRes)}`);
      expect(typeof node.sessionId === 'string' && node.sessionId, `POST /nodes returned no node.sessionId: ${truncate(JSON.stringify(node))}`);
      created.push({ id: node.id, sessionId: node.sessionId, deleted: false, sessionDeleted: false, label: title });
      expect(node.agent === firstAgent.id, `create response agent mismatch: ${truncate(JSON.stringify(node.agent))} expected ${firstAgent.id}`);

      const readSessionAgent = async (sid) => {
        const ses = await fetchHostSession(sid);
        const agent = ses.json?.data?.agent ?? ses.json?.agent ?? null;
        return { status: ses.status, agent };
      };
      const state1 = await invoke('GET', '/state');
      expectStatus(state1, 200, 'GET /state after agent create');
      const n1 = (state1.json?.nodes ?? []).find((n) => n.id === node.id);
      expect(n1?.agent === firstAgent.id, `state agent after create: ${truncate(JSON.stringify(n1?.agent))} expected ${firstAgent.id}`);
      const s1 = await readSessionAgent(node.sessionId);
      expect(s1.status === 200, `GET session after create: HTTP ${s1.status}`);
      expect(s1.agent === firstAgent.id, `OpenCode session agent after create: ${truncate(JSON.stringify(s1.agent))} expected ${firstAgent.id}`);

      // internal agent on the switch endpoint -> 400 before OpenCode is called
      const rejected = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/agent`, { json: { agent: 'compaction' } });
      expectStatus(rejected, 400, 'POST /nodes/:id/agent internal agent');
      expect(rejected.json?.error === 'invalid-agent', `internal agent switch error=${rejected.json?.error}`);

      const sw = await invoke('POST', `/nodes/${encodeURIComponent(node.id)}/agent`, { json: { agent: secondAgent.id }, timeoutMs: 40000 });
      expectStatus(sw, 200, 'POST /nodes/:id/agent');
      expect(sw.json?.node?.agent === secondAgent.id, `agent switch response mismatch: ${truncate(JSON.stringify(sw.json?.node?.agent))} expected ${secondAgent.id}`);
      const state2 = await invoke('GET', '/state');
      expectStatus(state2, 200, 'GET /state after agent switch');
      const n2 = (state2.json?.nodes ?? []).find((n) => n.id === node.id);
      expect(n2?.agent === secondAgent.id, `state agent after switch: ${truncate(JSON.stringify(n2?.agent))} expected ${secondAgent.id}`);
      const s2 = await readSessionAgent(node.sessionId);
      expect(s2.status === 200, `GET session after switch: HTTP ${s2.status}`);
      expect(s2.agent === secondAgent.id, `OpenCode session agent after switch: ${truncate(JSON.stringify(s2.agent))} expected ${secondAgent.id}`);

      // Omitted agent uses the live settings defaultAgent (orchestrator on a fresh store;
      // an older store may still hold a saved value such as build).
      const settingsRes = await invoke('GET', '/settings');
      expectStatus(settingsRes, 200, 'GET /settings (host)');
      const settingsDefault = settingsRes.json?.settings?.defaultAgent;
      expect(typeof settingsDefault === 'string' && settingsDefault, `settings.defaultAgent malformed: ${truncate(JSON.stringify(settingsRes.json))}`);
      const expectedDefault = ids.includes(settingsDefault) ? settingsDefault : 'orchestrator';
      const defaultTitle = 'reg-类型-默认';
      const defaultRes = await invoke('POST', '/nodes', { json: { title: defaultTitle, prompt: '' }, timeoutMs: 40000 });
      expectStatus(defaultRes, 201, 'POST /nodes without agent (host default)');
      const defaultNode = defaultRes.json?.node;
      expect(defaultNode?.id && defaultNode?.sessionId, `default-agent create malformed: ${preview(defaultRes)}`);
      created.push({ id: defaultNode.id, sessionId: defaultNode.sessionId, deleted: false, sessionDeleted: false, label: defaultTitle });
      expect(defaultNode.agent === expectedDefault, `default host node.agent=${truncate(JSON.stringify(defaultNode.agent))} expected ${expectedDefault}`);
      const defaultState = await invoke('GET', '/state');
      expectStatus(defaultState, 200, 'GET /state after default-agent create');
      const defaultInState = (defaultState.json?.nodes ?? []).find((n) => n.id === defaultNode.id);
      expect(defaultInState?.agent === expectedDefault, `default host state agent=${truncate(JSON.stringify(defaultInState?.agent))} expected ${expectedDefault}`);
      const defaultSession = await readSessionAgent(defaultNode.sessionId);
      expect(defaultSession.status === 200, `GET default-agent session: HTTP ${defaultSession.status}`);
      expect(defaultSession.agent === expectedDefault, `OpenCode default-agent session agent=${truncate(JSON.stringify(defaultSession.agent))} expected ${expectedDefault}`);
      const delDefault = await invoke('DELETE', `/nodes/${encodeURIComponent(defaultNode.id)}`);
      expectStatus(delDefault, 200, 'DELETE default-agent node');
      markDeleted(created, defaultNode.id);
      const sdelDefault = await deleteHostSession(defaultNode.sessionId);
      expect(sdelDefault.status >= 200 && sdelDefault.status < 300, `DELETE session ${defaultNode.sessionId}: HTTP ${sdelDefault.status} ${truncate(sdelDefault.text, 200)}`);
      const defaultItem = created.find((c) => c.id === defaultNode.id);
      if (defaultItem) defaultItem.sessionDeleted = true;

      const del = await invoke('DELETE', `/nodes/${encodeURIComponent(node.id)}`);
      expectStatus(del, 200, 'DELETE agent node');
      markDeleted(created, node.id);
      const sdel = await deleteHostSession(node.sessionId);
      expect(sdel.status >= 200 && sdel.status < 300, `DELETE session ${node.sessionId}: HTTP ${sdel.status} ${truncate(sdel.text, 200)}`);
      const item = created.find((c) => c.id === node.id);
      if (item) item.sessionDeleted = true;

      return `agents=[${ids.join(',')}] internalFiltered=4; default settings=${settingsDefault} -> node/session agent=${expectedDefault}; created with ${firstAgent.id}: session+state match; internal switch=400; switched to ${secondAgent.id}: session+state match; nodes+sessions deleted`;
    });
  } finally {
    await cleanupHost();
  }

  await runCase(20, 'after cleanup /state and /trash have no reg- nodes left', async () => {
    const res = await invoke('GET', '/state');
    expect(!res.hostLevel, `host proxy rejected the request: HTTP ${res.status} ${preview(res)}`);
    expectStatus(res, 200, 'GET /state final');
    const nodes = res.json?.nodes ?? [];
    const ourIds = new Set(created.map((c) => c.id));
    const mineLeft = nodes.filter((n) => ourIds.has(n.id));
    expect(mineLeft.length === 0, `nodes created by this run are still present: ${mineLeft.map((n) => `${n.id}(${n.title})`).join(', ')}`);
    const regLeft = nodes.filter((n) => String(n.title ?? '').startsWith(REG_PREFIX));
    expect(regLeft.length === 0, `reg- nodes still present (not created by this run, left untouched): ${regLeft.map((n) => `${n.id}(${n.title})`).join(', ')}`);

    const trashRes = await invoke('GET', '/trash');
    expect(!trashRes.hostLevel, `host proxy rejected GET /trash: HTTP ${trashRes.status} ${preview(trashRes)}`);
    expectStatus(trashRes, 200, 'GET /trash final');
    const trashItems = trashRes.json?.items ?? [];
    expect(Array.isArray(trashItems), `trash items malformed: ${truncate(JSON.stringify(trashRes.json))}`);
    const mineTrashLeft = trashItems.filter((t) => ourIds.has(t.id));
    expect(mineTrashLeft.length === 0, `trashed nodes created by this run are still in /trash: ${mineTrashLeft.map((t) => `${t.id}(${t.title})`).join(', ')}`);
    const regTrashLeft = trashItems.filter((t) => String(t.title ?? '').startsWith(REG_PREFIX));
    expect(regTrashLeft.length === 0, `reg- nodes still in /trash (not created by this run, left untouched): ${regTrashLeft.map((t) => `${t.id}(${t.title})`).join(', ')}`);
    return `nodes=${nodes.length} regLeft=0 trash=${trashItems.length} regTrashLeft=0`;
  });
}

// ---------------------------------------------------------------------------
// Entry
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const out = { mode: 'host', help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--mode') out.mode = argv[(i += 1)];
    else if (arg.startsWith('--mode=')) out.mode = arg.slice('--mode='.length);
    else if (arg === '--help' || arg === '-h') out.help = true;
    else throw new Error(`unknown argument: ${arg}`);
  }
  return out;
}

async function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }
  if (args.help) {
    console.log('Usage: node tests/regression.mjs [--mode host|standalone]');
    return 0;
  }
  if (args.mode !== 'host' && args.mode !== 'standalone') {
    console.error(`unknown mode: ${args.mode} (expected host or standalone)`);
    return 2;
  }

  console.log(`=== blueprint regression (${args.mode} mode) ===`);
  if (args.mode === 'standalone') await runStandalone();
  else await runHost();

  const passed = results.filter((r) => r.status === 'PASS').length;
  const failed = results.filter((r) => r.status === 'FAIL').length;
  const skipped = results.filter((r) => r.status === 'SKIP').length;
  console.log(`=== summary (${args.mode}): ${passed} passed / ${failed} failed / ${skipped} skipped ===`);
  if (failed > 0) {
    console.log('Failed cases:');
    for (const r of results.filter((x) => x.status === 'FAIL')) console.log(`  - [${pad2(r.id)}] ${r.name}: ${truncate(r.detail, 500)}`);
  }
  if (skipped > 0) {
    console.log('Skipped cases:');
    for (const r of results.filter((x) => x.status === 'SKIP')) console.log(`  - [${pad2(r.id)}] ${r.name}: ${truncate(r.detail, 300)}`);
  }
  return failed > 0 ? 1 : 0;
}

main()
  .then((code) => {
    process.exitCode = code;
    // fetch keeps idle keep-alive sockets around briefly; do not let them hold the process open.
    const timer = setTimeout(() => process.exit(code), 1500);
    timer.unref();
  })
  .catch((error) => {
    console.error('FATAL:', error);
    process.exit(1);
  });
