/**
 * Blueprint page: a multi-node agent canvas.
 *
 * Runs both as a sidebar panel and as a full-screen page (`contributes.page`).
 * Vanilla TS + DOM, no framework. All data goes through host.serviceRequest to
 * the extension's local service; the page never talks to the network directly.
 */
import { connectHost } from '@openchamber/sdk';
import type { HostClient } from '@openchamber/sdk';
import { applyHostReady } from '@openchamber/sdk/ui';

import { STYLES } from './styles.ts';

// ---------------------------------------------------------------------------
// Types shared with the service
// ---------------------------------------------------------------------------

type NodeStatus = 'running' | 'waiting' | 'idle' | 'error' | 'unknown';

/** `{ providerID, id, variant? }` exactly as OpenCode takes it on session create/switch. */
type BpModelRef = { providerID: string; id: string; variant?: string };

/** Trimmed entry from the service's `GET /models`. */
type BpModelOption = {
  providerID: string;
  id: string;
  name: string;
  variants: Array<{ id: string }>;
  isDefault?: boolean;
};

/** Trimmed entry from the service's `GET /agents` (internal agents already filtered out). */
type BpAgentOption = { id: string; name: string };

type BpNode = {
  id: string;
  title: string;
  prompt: string;
  parentId: string | null;
  sessionId: string | null;
  createdAt: number;
  /** Project directory; null = legacy node created before the field was recorded. */
  directory?: string | null;
  status: NodeStatus;
  pendingCount?: number;
  waitingReason?: string | null;
  model?: BpModelRef | null;
  /** OpenCode agent id (node type); 'orchestrator' when unset/legacy. */
  agent?: string;
  error?: string | null;
  /** Manually placed canvas position; null/absent = auto layered layout. */
  position?: { x: number; y: number } | null;
};

type BpState = { nodes: BpNode[]; liveCount: number; trashCount?: number; inboxCount?: number };

/** Trimmed entry from the service's `GET /projects`. */
type BpProject = { directory: string; name: string; nodeCount: number };

/** Shape of the service's GET/PATCH /settings payload. */
type BpSettings = {
  defaultAgent: string;
  defaultModel: BpModelRef | null;
  templates: Array<{ name: string; prompt: string }>;
};

type BpTrashItem = {
  id: string;
  title: string;
  prompt: string;
  parentId: string | null;
  sessionId: string | null;
  model?: BpModelRef | null;
  createdAt: number;
  deletedAt: number;
};

type BpMessage = {
  id: string;
  role: 'user' | 'assistant' | 'other';
  text: string;
  tools: string[];
  time?: number;
  cost?: number;
};

/** Form field as defined by OpenAPI `Form.Field` (StringField / NumberField / ...). */
type FormField = {
  key: string;
  type: string;
  title?: string;
  description?: string;
  required?: boolean;
  hidden?: boolean;
  when?: Array<{ key: string; op: 'eq' | 'neq'; value: string | number | boolean }>;
  format?: string;
  placeholder?: string;
  default?: unknown;
  options?: Array<{ value: string; label: string; description?: string }>;
  minimum?: number | string;
  maximum?: number | string;
  minItems?: number;
  maxItems?: number;
  minLength?: number;
  maxLength?: number;
  url?: string;
};

type FormInfo = {
  id: string;
  sessionID?: string;
  title?: string;
  metadata?: Record<string, unknown>;
  fields?: FormField[];
};

type PendingPermission = {
  kind: 'permission';
  id: string;
  sessionID?: string;
  action: string;
  resources?: string[];
  save?: string[];
  message?: string;
  metadata?: Record<string, unknown>;
};

type PendingForm = {
  kind: 'form';
  id: string;
  sessionID?: string;
  title?: string;
  form: FormInfo;
};

type PendingItem = PendingPermission | PendingForm;

/** One aggregated entry from the service's `GET /inbox`: a pending item plus the node that owns its session. */
type InboxEntry = { nodeId: string; nodeTitle: string } & PendingItem;

type LiveTool = { name: string; state: string; detail?: string; time?: number };

type LiveSnapshot = { text: string; reasoning: string; tools: LiveTool[]; startedAt?: number };

type LiveBody = {
  status?: string;
  error?: string | null;
  current?: LiveSnapshot;
  lastRun?: LiveSnapshot | null;
  pending?: PendingItem[];
};

type ErrBody = {
  error?: string;
  detail?: string;
  nodes?: BpNode[];
  liveCount?: number;
  results?: Array<{ id: string; title?: string; ok: boolean; error?: string; detail?: string }>;
};

type ApiResult = { status: number; json: any };

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const POLL_MS = 1500;
const LIVE_POLL_MS = 800;
const CARD_W = 240;
const CARD_H = 110;
const COL_STEP = 280; // 240 card + 40 gap
const ROW_STEP = 160; // 110 card + 50 gap
const PAD = 32;
const PANEL_HEIGHT = 760;

// Canvas view (pan/zoom) constraints and persisted view key.
const ZOOM_MIN = 0.4;
const ZOOM_MAX = 1.8;
const ZOOM_STEP = 0.1;
const VIEW_KEY = 'bp-view';
/** Pointer movement (in canvas px) below which a press stays a click, not a drag. */
const DRAG_THRESHOLD = 4;

/** Node type (OpenCode agent) used when a node / the create modal does not choose one. */
const DEFAULT_AGENT_ID = 'orchestrator';

/** Canvas grid cell size in content px (mirrors the CSS background-size default). */
const GRID_STEP = 24;

/** Fallback project directory when the host does not report one (matches the service's DEFAULT_DIRECTORY). */
const DEFAULT_DIR_FALLBACK = 'C:\\Users\\hspcadmin';

const STATUS_TEXT: Record<NodeStatus, string> = {
  running: '运行中',
  waiting: '待批准',
  idle: '空闲',
  error: '失败',
  unknown: '未知',
};

const WAIT_RUN_HINT = '节点正在等待批准或表单答复；再次运行会再发一次任务';

// ---------------------------------------------------------------------------
// Module state
// ---------------------------------------------------------------------------

const root = document.querySelector<HTMLElement>('#root')!;
const host: HostClient = connectHost();

let mounted = false;
let directory: string | null = null;
let currentState: BpState | null = null;
let selectedId: string | null = null;

// Multi-project support: '' = show all projects; otherwise the selected
// project directory. Module-level so the 1.5s poll never wipes the filter.
let projectFilter = '';
let projects: BpProject[] | null = null;
let projectsError: string | null = null;
let projectsLoading = false;
let projectSelectSig = '';

let ticking = false;
let nodesSignature = '';
let messagesSignature = '';
let messagesNodeId: string | null = null;
const pending = new Set<string>();

let stateError: string | null = null;
let notice: { text: string; kind: 'error' | 'warn' } | null = null;
let noticeTimer = 0;

// Second-step delete confirmation, bound to the selected node at module level
// so re-renders never lose it. `expireAt` (epoch ms) is pushed forward by every
// interaction in the confirm box (delete button, session checkbox); only the
// expiry timer ends the confirm window.
const DELETE_CONFIRM_MS = 15_000;
let deleteConfirmState: { nodeId: string; expireAt: number } | null = null;
let deleteConfirmTimer = 0;

// Inline node editing in the detail panel. While `editNodeId === selectedId`
// the 1.5s poll still updates everything else but never touches the inputs.
let editNodeId: string | null = null;
let editError: string | null = null;

// Recycle bin overlay (top-bar button + modal).
let trashCount = 0;
let trashItems: BpTrashItem[] = [];
let trashBusy = false;

// Canvas view: pan offset (px in the wrap's viewport) and zoom factor. The
// content layer (grid + SVG edges + node cards) is one transform'ed div.
let viewX = 0;
let viewY = 0;
let zoom = 1;
/** Positions manually dragged this session; kept even when the PATCH fails. */
const localPositions = new Map<string, { x: number; y: number }>();
/** Render coordinates of the cards currently on the canvas (drag source of truth). */
let renderedPositions = new Map<string, { x: number; y: number }>();
/** Active node drag (header press); skips canvas re-renders while set. */
let nodeDrag: {
  id: string;
  card: HTMLElement;
  pointerId: number;
  startClientX: number;
  startClientY: number;
  originX: number;
  originY: number;
  moved: boolean;
} | null = null;
/** Active canvas pan (press on empty canvas). */
let panDrag: {
  pointerId: number;
  startClientX: number;
  startClientY: number;
  originViewX: number;
  originViewY: number;
  moved: boolean;
} | null = null;
/** A drag/pan just ended: swallow the click that browsers fire after pointerup. */
let suppressNextCanvasClick = false;

// Pending approvals / forms of the selected node (feature A).
let pendingItems: PendingItem[] = [];
let pendingItemsNodeId: string | null = null;
let pendingSignature = '';
/**
 * Unsaved form input values, keyed by `${nodeId}::${formId}` then field key,
 * kept across re-renders. The node id in the key lets the detail panel and the
 * inbox modal share the same form without overwriting each other's drafts.
 */
const formDrafts = new Map<string, Record<string, unknown>>();

// Inbox overlay (top-bar button + modal): every visible node's pendings, aggregated.
let inboxCount = 0;
let inboxItems: InboxEntry[] = [];
let inboxSignature = '';
let inboxLoading = false;

// Model catalogue (`GET /models`), shared by the create modal and the detail panel.
let models: BpModelOption[] | null = null;
let modelsLoaded = false;
let modelsLoading = false;
let modelsError: string | null = null;
/** Signature of what the detail panel's model selects currently show; avoids rebuilding on every poll. */
let detailModelSig = '';

// Agent catalogue (`GET /agents`) = node types, shared by the create modal and the detail panel.
let agents: BpAgentOption[] | null = null;
let agentsLoaded = false;
let agentsLoading = false;
let agentsError: string | null = null;
let detailAgentSig = '';

// Settings (`GET/PATCH /settings`): default agent/model + prompt templates.
let settings: BpSettings | null = null;
/** In-flight GET /settings, shared so concurrent callers await the same request. */
let settingsLoadPromise: Promise<void> | null = null;
let settingsBusy = false;
let settingsError: string | null = null; // inline error bar inside the settings modal

// Live output of the selected node (feature B).
let liveBody: LiveBody | null = null;
let liveNodeId: string | null = null;
let liveSignature = '';
let liveFetching = false;
let lastObservedStatus: string | null = null;

// DOM references, filled by buildShell().
let shellEl!: HTMLDivElement;
let liveEl!: HTMLSpanElement;
let liveDot!: HTMLSpanElement;
let liveCountEl!: HTMLSpanElement;
let bannerEl!: HTMLDivElement;
let newBtn!: HTMLButtonElement;
let projectSelect!: HTMLSelectElement;
let startAllBtn!: HTMLButtonElement;
let stopAllBtn!: HTMLButtonElement;
let trashBtn!: HTMLButtonElement;
let detailEl!: HTMLElement;
let dDot!: HTMLSpanElement;
let dTitle!: HTMLHeadingElement;
let dStatus!: HTMLDivElement;
let dProjectText!: HTMLDivElement;
let dErrorBar!: HTMLDivElement;
let dErrorText!: HTMLDivElement;
let dRetry!: HTMLButtonElement;
let dPrompt!: HTMLDivElement;
let dModelText!: HTMLDivElement;
let dModelSelect!: HTMLSelectElement;
let dVariantSelect!: HTMLSelectElement;
let dAgentText!: HTMLDivElement;
let dAgentSelect!: HTMLSelectElement;
let dRun!: HTMLButtonElement;
let dStop!: HTMLButtonElement;
let dEdit!: HTMLButtonElement;
let dDelete!: HTMLButtonElement;
let dClose!: HTMLButtonElement;
let editBoxEl!: HTMLDivElement;
let editTitleEl!: HTMLInputElement;
let editPromptEl!: HTMLTextAreaElement;
let editErrEl!: HTMLDivElement;
let editSaveBtn!: HTMLButtonElement;
let editCancelBtn!: HTMLButtonElement;
let deleteConfirmEl!: HTMLDivElement;
let deleteSessionEl!: HTMLInputElement;
let pendingEl!: HTMLDivElement;
let liveOutEl!: HTMLDivElement;
let liveOutTitleEl!: HTMLSpanElement;
let liveOutToolsEl!: HTMLDivElement;
let liveOutTextEl!: HTMLDivElement;
let liveOutReasonWrapEl!: HTMLDetailsElement;
let liveOutReasonEl!: HTMLDivElement;
let messagesEl!: HTMLDivElement;
let inputEl!: HTMLTextAreaElement;
let sendBtn!: HTMLButtonElement;
let canvasWrap!: HTMLDivElement;
let canvasEl!: HTMLDivElement;
let canvasInner!: HTMLDivElement;
let edgesEl!: SVGSVGElement;
let nodesEl!: HTMLDivElement;
let zoomEl!: HTMLDivElement;
let zoomOutBtn!: HTMLButtonElement;
let zoomLabel!: HTMLSpanElement;
let zoomInBtn!: HTMLButtonElement;
let zoomFitBtn!: HTMLButtonElement;
let emptyEl!: HTMLDivElement;
let emptyTitleEl!: HTMLDivElement;
let emptySubEl!: HTMLDivElement;
let modalEl!: HTMLDivElement;
let modalTitleEl!: HTMLDivElement;
let titleInput!: HTMLInputElement;
let promptInput!: HTMLTextAreaElement;
let dirSelect!: HTMLSelectElement;
let parentSelect!: HTMLSelectElement;
let agentSelect!: HTMLSelectElement;
let modelSelect!: HTMLSelectElement;
let variantSelect!: HTMLSelectElement;
let modalErrorEl!: HTMLDivElement;
let cancelBtn!: HTMLButtonElement;
let submitBtn!: HTMLButtonElement;
let trashModalEl!: HTMLDivElement;
let trashListEl!: HTMLDivElement;
let trashDeleteSessionEl!: HTMLInputElement;
let trashEmptyBtn!: HTMLButtonElement;
let trashCloseBtn!: HTMLButtonElement;
let inboxBtn!: HTMLButtonElement;
let inboxModalEl!: HTMLDivElement;
let inboxListEl!: HTMLDivElement;
let inboxCloseBtn!: HTMLButtonElement;
let inboxErrorEl!: HTMLDivElement;

// Settings modal (top-bar gear button).
let settingsBtn!: HTMLButtonElement;
let settingsModalEl!: HTMLDivElement;
let sAgentSelect!: HTMLSelectElement;
let sModelSelect!: HTMLSelectElement;
let sVariantSelect!: HTMLSelectElement;
let sTemplatesListEl!: HTMLDivElement;
let sAddTemplateBtn!: HTMLButtonElement;
let sSaveBtn!: HTMLButtonElement;
let sCloseBtn!: HTMLButtonElement;
let sErrorEl!: HTMLDivElement;

// Create-modal prompt template picker.
let templateSelect!: HTMLSelectElement;

// ---------------------------------------------------------------------------
// Tiny DOM helpers
// ---------------------------------------------------------------------------

function div(className?: string, text?: string): HTMLDivElement {
  const node = document.createElement('div');
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function span(className?: string, text?: string): HTMLSpanElement {
  const node = document.createElement('span');
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(label: string, className: string): HTMLButtonElement {
  const node = document.createElement('button');
  node.type = 'button';
  node.className = className;
  node.textContent = label;
  return node;
}

function labeledField(label: string, control: HTMLElement): HTMLLabelElement {
  const field = document.createElement('label');
  field.className = 'bp-field';
  const caption = document.createElement('span');
  caption.textContent = label;
  field.append(caption, control);
  return field;
}

// ---------------------------------------------------------------------------
// Host wiring
// ---------------------------------------------------------------------------

function boot(): void {
  host.onDirectory((dir) => {
    directory = dir;
  });

  host.onReady((context) => {
    applyHostReady(context, document.documentElement);
    const isPage = context.surface === 'page';
    document.documentElement.classList.toggle('bp-surface-panel', !isPage);
    if (context.directory !== undefined) directory = context.directory;
    if (mounted) return;
    mounted = true;
    buildShell();
    void loadView();
    void loadModels();
    void loadAgents();
    void loadProjects();
    void loadSettings();
    if (!isPage) {
      // Sidebar panel: ask the host for a usable height once; the CSS anchors
      // the page to 100vh so whatever height the host grants is filled.
      void host.setHeight(PANEL_HEIGHT).catch(() => undefined);
    }
    void tick();
    window.setInterval(() => {
      void tick();
    }, POLL_MS);
    // Live output: only fetches while the selected node is running or waiting.
    window.setInterval(() => {
      void liveTick();
    }, LIVE_POLL_MS);
  });
}

async function call(method: 'GET' | 'POST' | 'PATCH' | 'DELETE', path: string, body?: unknown): Promise<ApiResult> {
  const result = await host.serviceRequest({
    method,
    path,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json: any = null;
  if (result.body) {
    try {
      json = JSON.parse(result.body);
    } catch {
      json = null;
    }
  }
  return { status: result.status, json };
}

function describeError(error: unknown): string {
  if (error && typeof error === 'object') {
    const anyError = error as { code?: unknown; message?: unknown };
    const code = typeof anyError.code === 'string' ? anyError.code : '';
    const message = typeof anyError.message === 'string' ? anyError.message : '';
    if (code && message) return `${code}（${message}）`;
    if (code) return code;
    if (message) return message;
  }
  return String(error);
}

function errText(body: ErrBody | null | undefined, status: number): string {
  if (body && typeof body.error === 'string' && body.error) {
    return body.detail ? `${body.error}：${body.detail}` : body.error;
  }
  return `HTTP ${status}`;
}

// ---------------------------------------------------------------------------
// Shell
// ---------------------------------------------------------------------------

function buildShell(): void {
  const style = document.createElement('style');
  style.textContent = STYLES;
  document.head.append(style);

  shellEl = div('bp-root');

  // --- top bar
  const top = div('bp-top');
  const brand = div('bp-brand');
  brand.append(span('bp-brand-mark'), span('bp-brand-title', 'Blueprint'));
  const actions = div('bp-actions');
  projectSelect = document.createElement('select');
  projectSelect.className = 'bp-input bp-project-select';
  projectSelect.setAttribute('aria-label', '按项目筛选画布');
  projectSelect.title = '按项目筛选画布节点';
  newBtn = button('+ 新建独立节点', 'bp-btn bp-btn-primary');
  startAllBtn = button('全部启动', 'bp-btn');
  stopAllBtn = button('全部停止', 'bp-btn');
  trashBtn = button('回收站 (0)', 'bp-btn');
  trashBtn.title = '打开回收站';
  inboxBtn = button('收件箱 (0)', 'bp-btn');
  inboxBtn.title = '打开收件箱（所有节点的待处理项）';
  settingsBtn = button('⚙ 设置', 'bp-btn');
  settingsBtn.title = '默认节点类型、默认模型与 prompt 模板';
  settingsBtn.setAttribute('aria-label', '设置');
  liveEl = span('bp-live');
  liveEl.dataset.live = 'false';
  liveDot = span('bp-dot');
  liveDot.dataset.status = 'idle';
  liveCountEl = span('bp-live-count', '0');
  liveEl.append(liveDot, span('bp-live-label', 'LIVE'), liveCountEl);
  actions.append(projectSelect, newBtn, startAllBtn, stopAllBtn, trashBtn, inboxBtn, settingsBtn, liveEl);
  top.append(brand, actions);

  bannerEl = div('bp-banner');
  bannerEl.hidden = true;

  // --- body
  const body = div('bp-body');

  detailEl = document.createElement('aside');
  detailEl.className = 'bp-detail';
  detailEl.hidden = true;

  const dHead = div('bp-detail-head');
  const dTitleRow = div('bp-detail-titlerow');
  dDot = span('bp-dot');
  dDot.dataset.status = 'idle';
  dTitle = document.createElement('h2');
  dTitle.className = 'bp-detail-title';
  dClose = button('×', 'bp-icon-btn');
  dClose.title = '关闭详情';
  dClose.setAttribute('aria-label', '关闭详情');
  dTitleRow.append(dDot, dTitle, dClose);
  dStatus = div('bp-detail-status');
  // Project line: shows the node's directory in small muted text.
  dProjectText = div('bp-detail-project');
  // Failure banner: shown above the prompt while the selected node is failed.
  dErrorBar = div('bp-detail-error');
  dErrorBar.hidden = true;
  dErrorText = div('bp-detail-error-text');
  dRetry = button('重试', 'bp-btn bp-btn-primary bp-sm');
  dRetry.title = '清除失败状态并重新发送节点任务';
  dErrorBar.append(dErrorText, dRetry);
  dPrompt = div('bp-detail-prompt');

  // Node model block: current model line + "switch model" selects.
  const dModelBox = div('bp-detail-model');
  dModelText = div('bp-detail-model-text', '当前模型：默认模型');
  const dModelRow = div('bp-detail-model-row');
  dModelSelect = document.createElement('select');
  dModelSelect.className = 'bp-input bp-model-select';
  dModelSelect.setAttribute('aria-label', '切换节点模型');
  dVariantSelect = document.createElement('select');
  dVariantSelect.className = 'bp-input bp-variant-select';
  dVariantSelect.setAttribute('aria-label', '切换思考强度');
  dModelRow.append(dModelSelect, dVariantSelect);
  dModelBox.append(dModelText, dModelRow);

  // Node type (OpenCode agent) block: current type line + switch select.
  const dAgentBox = div('bp-detail-model bp-detail-agent');
  dAgentText = div('bp-detail-model-text', `当前类型：${DEFAULT_AGENT_ID}`);
  const dAgentRow = div('bp-detail-model-row');
  dAgentSelect = document.createElement('select');
  dAgentSelect.className = 'bp-input bp-model-select';
  dAgentSelect.setAttribute('aria-label', '切换节点类型（OpenCode agent）');
  dAgentRow.append(dAgentSelect);
  dAgentBox.append(dAgentText, dAgentRow);

  const dActions = div('bp-detail-actions');
  dRun = button('运行', 'bp-btn bp-btn-primary bp-sm');
  dStop = button('停止', 'bp-btn bp-sm');
  dEdit = button('编辑', 'bp-btn bp-sm');
  dDelete = button('删除节点', 'bp-btn bp-btn-danger bp-sm');
  dActions.append(dRun, dStop, dEdit, dDelete);

  // Inline edit form: shown instead of the title/prompt text while editing.
  editBoxEl = div('bp-detail-edit');
  editBoxEl.hidden = true;
  editTitleEl = document.createElement('input');
  editTitleEl.type = 'text';
  editTitleEl.className = 'bp-input';
  editTitleEl.maxLength = 120;
  editTitleEl.autocomplete = 'off';
  editTitleEl.setAttribute('aria-label', '节点名称');
  editPromptEl = document.createElement('textarea');
  editPromptEl.className = 'bp-textarea';
  editPromptEl.rows = 3;
  editPromptEl.setAttribute('aria-label', '任务描述');
  editErrEl = div('bp-detail-edit-error');
  editErrEl.hidden = true;
  const editActions = div('bp-detail-actions');
  editSaveBtn = button('保存', 'bp-btn bp-btn-primary bp-sm');
  editCancelBtn = button('取消', 'bp-btn bp-sm');
  editActions.append(editSaveBtn, editCancelBtn);
  editBoxEl.append(labeledField('名称', editTitleEl), labeledField('任务描述', editPromptEl), editErrEl, editActions);

  // Second-step delete confirmation + optional OpenCode session deletion.
  deleteConfirmEl = div('bp-delete-confirm');
  deleteConfirmEl.hidden = true;
  const deleteCheckLabel = document.createElement('label');
  deleteCheckLabel.className = 'bp-check';
  deleteSessionEl = document.createElement('input');
  deleteSessionEl.type = 'checkbox';
  deleteCheckLabel.append(deleteSessionEl, span('', '同时删除 OpenCode 会话'));
  deleteConfirmEl.append(
    deleteCheckLabel,
    div('bp-delete-confirm-hint', '节点会进入回收站，可在回收站恢复。'),
  );

  dHead.append(dTitleRow, dStatus, dProjectText, dErrorBar, dPrompt, editBoxEl, dModelBox, dAgentBox, dActions, deleteConfirmEl);

  pendingEl = div('bp-pending');
  pendingEl.hidden = true;

  messagesEl = div('bp-messages');

  // Live output block (feature B): shown while the node is running/waiting.
  liveOutEl = div('bp-liveout');
  liveOutEl.hidden = true;
  const liveOutHead = div('bp-liveout-head');
  liveOutTitleEl = span('bp-liveout-title', '实时输出');
  liveOutHead.append(liveOutTitleEl);
  liveOutToolsEl = div('bp-liveout-tools');
  liveOutToolsEl.hidden = true;
  liveOutReasonWrapEl = document.createElement('details');
  liveOutReasonWrapEl.className = 'bp-liveout-reason';
  liveOutReasonWrapEl.hidden = true;
  const reasonSummary = document.createElement('summary');
  reasonSummary.textContent = '思考过程';
  liveOutReasonEl = div('bp-liveout-reason-body');
  liveOutReasonWrapEl.append(reasonSummary, liveOutReasonEl);
  liveOutTextEl = div('bp-liveout-text');
  liveOutEl.append(liveOutHead, liveOutToolsEl, liveOutReasonWrapEl, liveOutTextEl);

  const composer = div('bp-composer');
  inputEl = document.createElement('textarea');
  inputEl.className = 'bp-textarea';
  inputEl.rows = 2;
  inputEl.placeholder = '给这个节点发消息…（Ctrl+Enter 发送）';
  inputEl.setAttribute('aria-label', '发送给节点的消息');
  sendBtn = button('发送', 'bp-btn bp-btn-primary');
  composer.append(inputEl, sendBtn);

  detailEl.append(dHead, pendingEl, messagesEl, liveOutEl, composer);

  canvasWrap = div('bp-canvas-wrap');
  canvasEl = div('bp-canvas');
  // One content layer carries grid background, edge SVG and node cards, so a
  // single CSS transform pans/zooms everything together.
  canvasInner = div('bp-canvas-inner');
  edgesEl = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  edgesEl.setAttribute('class', 'bp-edges');
  edgesEl.style.display = 'none';
  nodesEl = div('bp-nodes');
  canvasInner.append(edgesEl, nodesEl);
  canvasEl.append(canvasInner);

  // Zoom controls, bottom-right corner.
  zoomEl = div('bp-zoom');
  zoomOutBtn = button('−', 'bp-zoom-btn');
  zoomOutBtn.title = '缩小';
  zoomOutBtn.setAttribute('aria-label', '缩小画布');
  zoomLabel = span('bp-zoom-label', '100%');
  zoomInBtn = button('+', 'bp-zoom-btn');
  zoomInBtn.title = '放大';
  zoomInBtn.setAttribute('aria-label', '放大画布');
  zoomFitBtn = button('适应', 'bp-zoom-btn bp-zoom-fit');
  zoomFitBtn.title = '缩放到能看全所有节点（已能看全时重置 100%）';
  zoomEl.append(zoomOutBtn, zoomLabel, zoomInBtn, zoomFitBtn);

  emptyEl = div('bp-empty');
  emptyEl.hidden = true;
  const emptyCard = div('bp-empty-card');
  const emptyNew = button('新建独立节点', 'bp-btn bp-btn-primary');
  emptyTitleEl = div('bp-empty-title', '画布还是空的');
  emptySubEl = div('bp-empty-sub', '新建一个节点，把一句话交给一个 agent，让它开始工作。');
  emptyCard.append(emptyTitleEl, emptySubEl, emptyNew);
  emptyEl.append(emptyCard);
  canvasWrap.append(canvasEl, zoomEl, emptyEl);

  body.append(detailEl, canvasWrap);

  // --- modal
  modalEl = div('bp-modal-backdrop');
  modalEl.hidden = true;
  const modal = div('bp-modal');
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modalTitleEl = div('bp-modal-title', '新建节点');
  modalTitleEl.id = 'bp-modal-title';

  titleInput = document.createElement('input');
  titleInput.type = 'text';
  titleInput.className = 'bp-input';
  titleInput.placeholder = '例如：调研登录流程';
  titleInput.maxLength = 120;
  titleInput.autocomplete = 'off';

  promptInput = document.createElement('textarea');
  promptInput.className = 'bp-textarea';
  promptInput.rows = 4;
  promptInput.placeholder = '节点启动时会把这个任务描述发给 agent…';

  dirSelect = document.createElement('select');
  dirSelect.className = 'bp-input';
  dirSelect.setAttribute('aria-label', '项目目录');
  dirSelect.title = '节点所属的项目目录（OpenCode 会话将在此目录打开）';

  parentSelect = document.createElement('select');
  parentSelect.className = 'bp-input';

  // Prompt template picker: "no template" + the names saved in settings.
  templateSelect = document.createElement('select');
  templateSelect.className = 'bp-input';
  templateSelect.setAttribute('aria-label', 'prompt 模板');

  agentSelect = document.createElement('select');
  agentSelect.className = 'bp-input';
  agentSelect.setAttribute('aria-label', '节点类型（OpenCode agent）');

  modelSelect = document.createElement('select');
  modelSelect.className = 'bp-input';
  modelSelect.setAttribute('aria-label', '模型');
  variantSelect = document.createElement('select');
  variantSelect.className = 'bp-input';
  variantSelect.setAttribute('aria-label', '思考强度');
  variantSelect.disabled = true;

  modalErrorEl = div('bp-modal-error');
  modalErrorEl.hidden = true;

  const modalActions = div('bp-modal-actions');
  cancelBtn = button('取消', 'bp-btn');
  submitBtn = button('创建', 'bp-btn bp-btn-primary');
  modalActions.append(cancelBtn, submitBtn);

  modal.append(
    modalTitleEl,
    labeledField('名称', titleInput),
    labeledField('模板', templateSelect),
    labeledField('任务描述', promptInput),
    labeledField('项目目录', dirSelect),
    labeledField('父节点', parentSelect),
    labeledField('节点类型', agentSelect),
    labeledField('模型', modelSelect),
    labeledField('思考强度', variantSelect),
    modalErrorEl,
    modalActions,
  );
  modalEl.append(modal);

  // --- recycle bin modal
  trashModalEl = div('bp-modal-backdrop');
  trashModalEl.hidden = true;
  const trashModal = div('bp-modal bp-trash-modal');
  trashModal.setAttribute('role', 'dialog');
  trashModal.setAttribute('aria-modal', 'true');
  const trashHead = div('bp-trash-head');
  trashHead.append(div('bp-modal-title', '回收站'));
  trashCloseBtn = button('×', 'bp-icon-btn');
  trashCloseBtn.title = '关闭回收站';
  trashCloseBtn.setAttribute('aria-label', '关闭回收站');
  trashHead.append(trashCloseBtn);
  trashListEl = div('bp-trash-list');
  const trashFoot = div('bp-trash-foot');
  const trashFootRow = div('bp-trash-foot-row');
  const trashCheckLabel = document.createElement('label');
  trashCheckLabel.className = 'bp-check';
  trashDeleteSessionEl = document.createElement('input');
  trashDeleteSessionEl.type = 'checkbox';
  trashCheckLabel.append(trashDeleteSessionEl, span('', '同时删除 OpenCode 会话'));
  trashEmptyBtn = button('清空回收站', 'bp-btn bp-btn-danger bp-sm');
  trashFootRow.append(trashCheckLabel, trashEmptyBtn);
  trashFoot.append(
    trashFootRow,
    div('bp-delete-confirm-hint', '「彻底删除」和「清空回收站」会遵循这个勾选项；「恢复」不受影响。'),
  );
  trashModal.append(trashHead, trashListEl, trashFoot);
  trashModalEl.append(trashModal);

  // --- inbox modal (aggregated pendings across all visible nodes)
  inboxModalEl = div('bp-modal-backdrop');
  inboxModalEl.hidden = true;
  const inboxModal = div('bp-modal bp-inbox-modal');
  inboxModal.setAttribute('role', 'dialog');
  inboxModal.setAttribute('aria-modal', 'true');
  const inboxHead = div('bp-inbox-head');
  inboxHead.append(div('bp-modal-title', '收件箱'));
  inboxCloseBtn = button('×', 'bp-icon-btn');
  inboxCloseBtn.title = '关闭收件箱';
  inboxCloseBtn.setAttribute('aria-label', '关闭收件箱');
  inboxHead.append(inboxCloseBtn);
  inboxErrorEl = div('bp-modal-error');
  inboxErrorEl.hidden = true;
  inboxListEl = div('bp-inbox-list');
  inboxModal.append(inboxHead, inboxErrorEl, inboxListEl);
  inboxModalEl.append(inboxModal);

  // --- settings modal (default agent/model + prompt templates)
  settingsModalEl = div('bp-modal-backdrop');
  settingsModalEl.hidden = true;
  const settingsModal = div('bp-modal bp-settings-modal');
  settingsModal.setAttribute('role', 'dialog');
  settingsModal.setAttribute('aria-modal', 'true');
  const sHead = div('bp-trash-head');
  sHead.append(div('bp-modal-title', '设置'));
  sCloseBtn = button('×', 'bp-icon-btn');
  sCloseBtn.title = '关闭设置';
  sCloseBtn.setAttribute('aria-label', '关闭设置');
  sHead.append(sCloseBtn);

  sAgentSelect = document.createElement('select');
  sAgentSelect.className = 'bp-input';
  sAgentSelect.setAttribute('aria-label', '默认节点类型（OpenCode agent）');

  sModelSelect = document.createElement('select');
  sModelSelect.className = 'bp-input bp-model-select';
  sModelSelect.setAttribute('aria-label', '默认模型');
  sVariantSelect = document.createElement('select');
  sVariantSelect.className = 'bp-input bp-variant-select';
  sVariantSelect.setAttribute('aria-label', '默认思考强度');
  sVariantSelect.disabled = true;
  const sModelRow = div('bp-detail-model-row');
  sModelRow.append(sModelSelect, sVariantSelect);

  const sTemplatesBox = div('bp-settings-templates');
  const sTemplatesHead = div('bp-trash-head');
  sTemplatesHead.append(div('bp-modal-title bp-settings-subtitle', 'Prompt 模板'));
  sAddTemplateBtn = button('+ 添加模板', 'bp-btn bp-sm');
  sTemplatesHead.append(sAddTemplateBtn);
  sTemplatesListEl = div('bp-settings-template-list');
  sTemplatesBox.append(
    sTemplatesHead,
    div('bp-delete-confirm-hint', '新建节点时可选用模板，把内容填入「任务描述」后再修改。名称最多 80 字，最多 20 条。'),
    sTemplatesListEl,
  );

  sErrorEl = div('bp-modal-error');
  sErrorEl.hidden = true;

  const sActions = div('bp-modal-actions');
  sSaveBtn = button('保存', 'bp-btn bp-btn-primary');
  sActions.append(sSaveBtn);

  settingsModal.append(
    sHead,
    labeledField('默认节点类型', sAgentSelect),
    labeledField('默认模型', sModelRow),
    sTemplatesBox,
    sErrorEl,
    sActions,
  );
  settingsModalEl.append(settingsModal);

  shellEl.append(top, bannerEl, body, modalEl, trashModalEl, inboxModalEl, settingsModalEl);
  root.replaceChildren(shellEl);

  bindEvents(emptyNew);
  applyViewTransform();
}

function bindEvents(emptyNew: HTMLButtonElement): void {
  newBtn.addEventListener('click', openModal);
  emptyNew.addEventListener('click', openModal);
  projectSelect.addEventListener('change', () => {
    projectFilter = projectSelect.value;
    projectSelectSig = '';
    if (currentState) applyState(currentState);
  });
  startAllBtn.addEventListener('click', () => void bulkAction('start-all'));
  stopAllBtn.addEventListener('click', () => void bulkAction('stop-all'));

  dClose.addEventListener('click', () => clearSelection());
  dRun.addEventListener('click', () => {
    if (selectedId) void nodeAction(selectedId, 'run');
  });
  dRetry.addEventListener('click', () => {
    if (selectedId) void nodeAction(selectedId, 'run');
  });
  dStop.addEventListener('click', () => {
    if (selectedId) void nodeAction(selectedId, 'stop');
  });
  dEdit.addEventListener('click', startEdit);
  editSaveBtn.addEventListener('click', () => void saveEdit());
  editCancelBtn.addEventListener('click', cancelEdit);
  editTitleEl.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      void saveEdit();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      cancelEdit();
    }
  });
  editPromptEl.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      void saveEdit();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      cancelEdit();
    }
  });
  dDelete.addEventListener('click', onDeleteClick);
  // Ticking the checkbox counts as an interaction: restart the confirm window.
  deleteSessionEl.addEventListener('change', () => touchDeleteConfirm());
  trashBtn.addEventListener('click', openTrash);
  trashCloseBtn.addEventListener('click', closeTrash);
  trashEmptyBtn.addEventListener('click', () => void emptyTrash());
  trashModalEl.addEventListener('mousedown', (event) => {
    if (event.target === trashModalEl) closeTrash();
  });
  inboxBtn.addEventListener('click', openInbox);
  inboxCloseBtn.addEventListener('click', closeInbox);
  inboxModalEl.addEventListener('mousedown', (event) => {
    if (event.target === inboxModalEl) closeInbox();
  });
  sendBtn.addEventListener('click', () => void sendMessage());
  inputEl.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      void sendMessage();
    }
  });

  nodesEl.addEventListener('click', (event) => {
    if (suppressNextCanvasClick) {
      suppressNextCanvasClick = false;
      event.stopPropagation();
      return;
    }
    const target = event.target as HTMLElement | null;
    if (!target) return;
    const card = target.closest<HTMLElement>('[data-node-id]');
    const nodeId = card?.dataset.nodeId;
    if (!nodeId) return;
    const actionBtn = target.closest<HTMLElement>('[data-action]');
    if (actionBtn) {
      const action = actionBtn.dataset.action;
      if (action === 'run') void nodeAction(nodeId, 'run');
      else if (action === 'stop') void nodeAction(nodeId, 'stop');
      return;
    }
    selectNode(nodeId);
  });

  nodesEl.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const target = event.target as HTMLElement | null;
    if (!target || target.closest('[data-action]')) return;
    const card = target.closest<HTMLElement>('[data-node-id]');
    const nodeId = card?.dataset.nodeId;
    if (!nodeId) return;
    event.preventDefault();
    selectNode(nodeId);
  });

  canvasEl.addEventListener('click', (event) => {
    if (suppressNextCanvasClick) {
      suppressNextCanvasClick = false;
      return;
    }
    if (event.target === canvasEl || event.target === canvasInner || event.target === nodesEl) clearSelection();
  });

  // --- canvas interactions: node drag (header) / pan (empty canvas) / zoom
  bindCanvasInteractions();
  zoomOutBtn.addEventListener('click', () => {
    const rect = canvasEl.getBoundingClientRect();
    zoomAt(zoom - ZOOM_STEP, rect.width / 2, rect.height / 2);
  });
  zoomInBtn.addEventListener('click', () => {
    const rect = canvasEl.getBoundingClientRect();
    zoomAt(zoom + ZOOM_STEP, rect.width / 2, rect.height / 2);
  });
  zoomFitBtn.addEventListener('click', () => fitView());
  // Wheel zooms around the pointer; plain and Ctrl+wheel behave the same
  // (Ctrl+wheel would otherwise zoom the page).
  canvasEl.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      const rect = canvasEl.getBoundingClientRect();
      zoomAt(zoom * (event.deltaY > 0 ? 0.9 : 1.1), event.clientX - rect.left, event.clientY - rect.top);
    },
    { passive: false },
  );

  // --- detail model selects
  dModelSelect.addEventListener('change', () => {
    rebuildDetailVariantOptions('');
    void applyDetailModel();
  });
  dVariantSelect.addEventListener('change', () => void applyDetailModel());
  dAgentSelect.addEventListener('change', () => void applyDetailAgent());

  // --- modal
  modelSelect.addEventListener('change', () => {
    modalModelChoice = { key: modelSelect.value, variant: '' };
    populateModalVariants('');
  });
  variantSelect.addEventListener('change', () => {
    modalModelChoice = { key: modelSelect.value, variant: variantSelect.value };
  });
  agentSelect.addEventListener('change', () => {
    modalAgentChoice = agentSelect.value;
  });
  templateSelect.addEventListener('change', applyModalTemplate);
  cancelBtn.addEventListener('click', closeModal);
  submitBtn.addEventListener('click', () => void submitModal());
  modalEl.addEventListener('mousedown', (event) => {
    if (event.target === modalEl) closeModal();
  });

  // --- settings modal
  settingsBtn.addEventListener('click', () => void openSettings());
  sCloseBtn.addEventListener('click', closeSettings);
  sSaveBtn.addEventListener('click', () => void saveSettings());
  sAddTemplateBtn.addEventListener('click', addTemplateRow);
  sModelSelect.addEventListener('change', () => populateSettingsVariants());
  settingsModalEl.addEventListener('mousedown', (event) => {
    if (event.target === settingsModalEl) closeSettings();
  });
  titleInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      void submitModal();
    }
  });
  promptInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      void submitModal();
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !modalEl.hidden) {
      event.preventDefault();
      closeModal();
    } else if (event.key === 'Escape' && !trashModalEl.hidden) {
      event.preventDefault();
      closeTrash();
    } else if (event.key === 'Escape' && !inboxModalEl.hidden) {
      event.preventDefault();
      closeInbox();
    } else if (event.key === 'Escape' && !settingsModalEl.hidden) {
      event.preventDefault();
      closeSettings();
    }
  });
}

// ---------------------------------------------------------------------------
// Banner / notices
// ---------------------------------------------------------------------------

function renderBanner(): void {
  const text = stateError ?? notice?.text ?? null;
  const kind = stateError ? 'error' : notice?.kind ?? 'error';
  if (!text) {
    bannerEl.hidden = true;
    bannerEl.textContent = '';
    delete bannerEl.dataset.kind;
    return;
  }
  bannerEl.hidden = false;
  bannerEl.textContent = text;
  bannerEl.dataset.kind = kind;
}

function setStateError(text: string | null): void {
  if (stateError === text) return;
  stateError = text;
  renderBanner();
}

function showNotice(text: string, kind: 'error' | 'warn' | 'ok' = 'error', ms = 6000): void {
  notice = { text, kind };
  renderBanner();
  window.clearTimeout(noticeTimer);
  noticeTimer = window.setTimeout(() => {
    notice = null;
    renderBanner();
  }, ms);
}

// ---------------------------------------------------------------------------
// Polling
// ---------------------------------------------------------------------------

async function tick(): Promise<void> {
  if (!mounted || ticking) return;
  ticking = true;
  try {
    let res: ApiResult;
    try {
      res = await call('GET', '/state');
    } catch (error) {
      setStateError(`服务不可用：${describeError(error)}`);
      return;
    }
    if (res.status >= 200 && res.status < 300 && res.json && Array.isArray(res.json.nodes)) {
      setStateError(null);
      applyState({
        nodes: res.json.nodes as BpNode[],
        liveCount: typeof res.json.liveCount === 'number' ? res.json.liveCount : 0,
        ...(typeof res.json.trashCount === 'number' ? { trashCount: res.json.trashCount as number } : {}),
      });
    } else {
      const errBody = (res.json ?? {}) as ErrBody;
      setStateError(`读取状态失败：${errText(errBody, res.status)}`);
      if (Array.isArray(errBody.nodes)) {
        applyState({
          nodes: errBody.nodes as BpNode[],
          liveCount: typeof errBody.liveCount === 'number' ? errBody.liveCount : 0,
          ...(typeof (res.json ?? {}).trashCount === 'number' ? { trashCount: res.json.trashCount as number } : {}),
        });
      }
    }
    if (selectedId) {
      await refreshMessages(selectedId);
      const selNode = currentState?.nodes.find((node) => node.id === selectedId);
      if (selNode && (selNode.pendingCount ?? 0) > 0) await refreshPending(selectedId);
      else clearPendingItems();
    }
    // Inbox refresh only while the modal is open; the badge count comes from /state above.
    if (!inboxModalEl.hidden) void loadInbox();
    // Project list for the top-bar filter and the create modal (cheap local
    // endpoint; re-render is signature-guarded inside loadProjects).
    void loadProjects(true);
  } finally {
    ticking = false;
  }
}

// ---------------------------------------------------------------------------
// State -> DOM
// ---------------------------------------------------------------------------

function applyState(state: BpState): void {
  currentState = state;

  liveCountEl.textContent = String(state.liveCount);
  liveEl.dataset.live = state.liveCount > 0 ? 'true' : 'false';
  liveDot.dataset.status = state.liveCount > 0 ? 'running' : 'idle';
  if (typeof state.trashCount === 'number') {
    trashCount = state.trashCount;
    updateTrashButton();
  }
  if (typeof state.inboxCount === 'number') {
    inboxCount = state.inboxCount;
    updateInboxButton();
  }

  // Rebuild the top-bar project select first: it may reset a filter whose
  // project no longer exists, and the canvas below must render with that.
  renderProjectSelect();
  const filtered = visibleNodes();

  if (selectedId && !state.nodes.some((node) => node.id === selectedId)) {
    clearSelection();
  } else if (selectedId && !filtered.some((node) => node.id === selectedId)) {
    // Selected node exists but is hidden by the project filter: drop the
    // selection so the detail panel never shows a node outside the view.
    clearSelection();
  }

  const hasNodes = filtered.length > 0;
  emptyEl.hidden = hasNodes;
  nodesEl.hidden = !hasNodes;
  edgesEl.style.display = hasNodes ? '' : 'none';
  if (projectFilter) {
    emptyTitleEl.textContent = '该项目暂无节点';
    emptySubEl.textContent = '当前项目过滤后没有节点；切换到「全部项目」查看全部，或把新节点建到该项目。';
  } else {
    emptyTitleEl.textContent = '画布还是空的';
    emptySubEl.textContent = '新建一个节点，把一句话交给一个 agent，让它开始工作。';
  }

  renderCanvas(filtered);
  updateDetail();
  refreshButtons();
}

/** Nodes visible on the canvas after the top-bar project filter. */
function visibleNodes(): BpNode[] {
  const nodes = currentState?.nodes ?? [];
  if (!projectFilter) return nodes;
  // Legacy nodes without a stored directory were created in the default one.
  return nodes.filter((node) => (node.directory ?? DEFAULT_DIR_FALLBACK) === projectFilter);
}

/**
 * Rebuilds the top-bar project select from `GET /projects` (+ the host's
 * current directory). Guarded by a signature so the 1.5s poll does not rebuild
 * (and close) an unchanged dropdown; the selected value is module state and is
 * re-applied after every rebuild. A filter whose project disappeared resets
 * to 「全部项目」.
 */
function renderProjectSelect(): void {
  if (!projectSelect) return;
  const list = Array.isArray(projects) ? projects : [];
  const sig = JSON.stringify([list, directory, projectFilter]);
  const options: Array<{ value: string; label: string; title?: string }> = [{ value: '', label: '全部项目' }];
  for (const project of list) {
    const isCurrent = directory !== null && project.directory === directory;
    options.push({
      value: project.directory,
      label: isCurrent ? `${project.name}（当前）` : `${project.name} (${project.nodeCount})`,
      title: project.directory,
    });
  }
  if (directory && !list.some((project) => project.directory === directory)) {
    options.push({ value: directory, label: `当前项目（${directoryBasename(directory)}）`, title: directory });
  }
  if (sig !== projectSelectSig) {
    projectSelectSig = sig;
    projectSelect.replaceChildren();
    for (const option of options) {
      const opt = document.createElement('option');
      opt.value = option.value;
      opt.textContent = option.label;
      if (option.title) opt.title = option.title;
      projectSelect.append(opt);
    }
  }
  if (projectFilter && !options.some((option) => option.value === projectFilter)) {
    projectFilter = '';
  }
  if (projectSelect.value !== projectFilter) projectSelect.value = projectFilter;
}

/** Last path segment of a directory, used for card badges and short labels. */
function directoryBasename(dir: string): string {
  const norm = dir.replace(/[\\/]+$/, '');
  if (!norm) return dir;
  const idx = Math.max(norm.lastIndexOf('\\'), norm.lastIndexOf('/'));
  const name = idx >= 0 ? norm.slice(idx + 1) : norm;
  return name || norm;
}

type Position = { x: number; y: number; depth: number };

function computeLayout(nodes: BpNode[]): { placed: Map<string, Position>; width: number; height: number } {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const ordered = [...nodes].sort((a, b) => a.createdAt - b.createdAt);
  const depthCache = new Map<string, number>();

  const depthOf = (node: BpNode, seen: Set<string>): number => {
    const cached = depthCache.get(node.id);
    if (cached !== undefined) return cached;
    let depth = 0;
    if (node.parentId && byId.has(node.parentId) && !seen.has(node.id)) {
      seen.add(node.id);
      depth = 1 + depthOf(byId.get(node.parentId)!, seen);
    }
    depthCache.set(node.id, depth);
    return depth;
  };

  const cols = new Map<number, number>();
  const placed = new Map<string, Position>();
  let maxX = 0;
  let maxY = 0;
  for (const node of ordered) {
    const depth = depthOf(node, new Set());
    const col = cols.get(depth) ?? 0;
    cols.set(depth, col + 1);
    const x = PAD + col * COL_STEP;
    const y = PAD + depth * ROW_STEP;
    placed.set(node.id, { x, y, depth });
    maxX = Math.max(maxX, x + CARD_W);
    maxY = Math.max(maxY, y + CARD_H);
  }
  return { placed, width: maxX ? maxX + PAD : 0, height: maxY ? maxY + PAD : 0 };
}

/**
 * Final render coordinates of a node: this session's manual drag wins, then a
 * position saved on the service, then the auto layered layout.
 */
function nodeRenderPosition(node: BpNode, placed: Map<string, Position>): { x: number; y: number } {
  const local = localPositions.get(node.id);
  if (local) return local;
  const saved = node.position;
  if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) return { x: saved.x, y: saved.y };
  const auto = placed.get(node.id);
  return auto ? { x: auto.x, y: auto.y } : { x: PAD, y: PAD };
}

function renderCanvas(nodes: BpNode[]): void {
  // While a node drag is active a poll re-render would rebuild the DOM under
  // the pointer and break the drag; the drag end re-renders synchronously.
  if (nodeDrag) return;

  // Project badges on cards only make sense with more than one project.
  const showProjectBadges = (Array.isArray(projects) ? projects.length : 0) > 1;

  const { placed } = computeLayout(nodes);
  renderedPositions = new Map(nodes.map((node) => [node.id, nodeRenderPosition(node, placed)]));

  // The signature includes the final render coordinates so a moved node (drag,
  // saved position, another client) rebuilds the canvas exactly once.
  const signature = JSON.stringify([
    showProjectBadges,
    nodes.map((n) => {
      const pos = renderedPositions.get(n.id) ?? { x: PAD, y: PAD };
      return [
        n.id,
        n.title,
        n.prompt,
        n.parentId,
        n.status,
        n.pendingCount ?? 0,
        n.waitingReason ?? null,
        n.agent ?? DEFAULT_AGENT_ID,
        n.error ?? null,
        n.directory ?? null,
        Math.round(pos.x),
        Math.round(pos.y),
      ];
    }),
  ]);
  if (signature === nodesSignature) return;
  nodesSignature = signature;

  let maxX = 0;
  let maxY = 0;
  for (const pos of renderedPositions.values()) {
    maxX = Math.max(maxX, pos.x + CARD_W);
    maxY = Math.max(maxY, pos.y + CARD_H);
  }
  const w = Math.max(maxX + PAD, 1);
  const h = Math.max(maxY + PAD, 1);
  canvasInner.style.width = `${w}px`;
  canvasInner.style.height = `${h}px`;
  edgesEl.setAttribute('width', String(w));
  edgesEl.setAttribute('height', String(h));
  edgesEl.setAttribute('viewBox', `0 0 ${w} ${h}`);

  renderEdges(nodes, renderedPositions);

  nodesEl.replaceChildren();
  for (const node of nodes) {
    const pos = renderedPositions.get(node.id);
    if (!pos) continue;
    nodesEl.append(buildCard(node, pos.x, pos.y, showProjectBadges));
  }
}

/** Rebuilds every edge from the given card coordinates (also used while dragging). */
function renderEdges(nodes: BpNode[], coords: Map<string, { x: number; y: number }>): void {
  const svgNs = 'http://www.w3.org/2000/svg';
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const parts: SVGPathElement[] = [];
  for (const node of nodes) {
    if (!node.parentId) continue;
    const parentPos = coords.get(node.parentId);
    const childPos = coords.get(node.id);
    if (!parentPos || !childPos) continue;
    const x1 = parentPos.x + CARD_W / 2;
    const y1 = parentPos.y + CARD_H;
    const x2 = childPos.x + CARD_W / 2;
    const y2 = childPos.y;
    const midY = y1 + (y2 - y1) / 2;
    const path = document.createElementNS(svgNs, 'path');
    path.setAttribute('d', `M ${x1} ${y1} V ${midY} H ${x2} V ${y2}`);
    const live = node.status === 'running' || byId.get(node.parentId)?.status === 'running';
    path.setAttribute('class', live ? 'bp-edge bp-edge-live' : 'bp-edge');
    parts.push(path);
  }
  edgesEl.replaceChildren(...parts);
}

// ---------------------------------------------------------------------------
// Canvas view: transform, zoom, fit, pan, node drag, persisted view state
// ---------------------------------------------------------------------------

function applyViewTransform(): void {
  canvasInner.style.transform = `translate(${viewX}px, ${viewY}px) scale(${zoom})`;
  // The grid lives on the viewport (.bp-canvas) so it always fills the canvas;
  // its offset/scale mirror the content transform, keeping the lines anchored
  // to canvas coordinates while panning and zooming.
  const gridSize = GRID_STEP * zoom;
  canvasEl.style.backgroundSize = `${gridSize}px ${gridSize}px`;
  canvasEl.style.backgroundPosition = `${viewX}px ${viewY}px`;
  zoomLabel.textContent = `${Math.round(zoom * 100)}%`;
}

/** Zooms to `next` keeping the canvas point under viewport coords (px/py) fixed. */
function zoomAt(next: number, px: number, py: number): void {
  const target = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, next));
  if (Math.abs(target - zoom) < 0.0001) return;
  const contentX = (px - viewX) / zoom;
  const contentY = (py - viewY) / zoom;
  zoom = target;
  viewX = px - contentX * zoom;
  viewY = py - contentY * zoom;
  applyViewTransform();
  void saveView();
}

/**
 * 「适应」: zoom+pan so every node is visible. When everything already fits at
 * 100%, reset to 100% with the content at its natural origin instead.
 */
function fitView(): void {
  // Fit what is actually on the canvas: the project filter may hide some nodes.
  const nodes = visibleNodes();
  if (nodes.length === 0) {
    viewX = 0;
    viewY = 0;
    zoom = 1;
    applyViewTransform();
    void saveView();
    return;
  }
  const { placed } = computeLayout(nodes);
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const node of nodes) {
    const pos = nodeRenderPosition(node, placed);
    minX = Math.min(minX, pos.x);
    minY = Math.min(minY, pos.y);
    maxX = Math.max(maxX, pos.x + CARD_W);
    maxY = Math.max(maxY, pos.y + CARD_H);
  }
  const bw = maxX - minX;
  const bh = maxY - minY;
  const rect = canvasEl.getBoundingClientRect();
  const vw = Math.max(rect.width - PAD * 2, 50);
  const vh = Math.max(rect.height - PAD * 2, 50);
  if (bw <= vw && bh <= vh) {
    zoom = 1;
  } else {
    zoom = Math.min(1, Math.max(ZOOM_MIN, Math.min(vw / bw, vh / bh)));
  }
  viewX = (rect.width - bw * zoom) / 2 - minX * zoom;
  viewY = (rect.height - bh * zoom) / 2 - minY * zoom;
  applyViewTransform();
  void saveView();
}

/** Persists the view so a reload restores it; storage failures are ignored. */
async function saveView(): Promise<void> {
  try {
    await host.storage.set(VIEW_KEY, { x: Math.round(viewX), y: Math.round(viewY), zoom: Math.round(zoom * 1000) / 1000 });
  } catch {
    /* host unavailable / not logged in: view state stays session-only */
  }
}

async function loadView(): Promise<void> {
  try {
    const view = (await host.storage.get(VIEW_KEY)) as { x?: unknown; y?: unknown; zoom?: unknown } | undefined;
    if (!view || typeof view !== 'object') return;
    const x = typeof view.x === 'number' && Number.isFinite(view.x) ? view.x : 0;
    const y = typeof view.y === 'number' && Number.isFinite(view.y) ? view.y : 0;
    const z = typeof view.zoom === 'number' && Number.isFinite(view.zoom) ? view.zoom : 1;
    viewX = x;
    viewY = y;
    zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z));
    applyViewTransform();
  } catch {
    /* ignore */
  }
}

/**
 * Starts a pointer gesture. No setPointerCapture: capturing on the canvas would
 * retarget the click that follows pointerup to the canvas, breaking the normal
 * click-to-select on a card header. Move/up are listened on window instead, and
 * `.bp-interacting` turns off text selection while the gesture runs.
 */
function beginCanvasInteraction(): void {
  canvasWrap.classList.add('bp-interacting');
}

function endCanvasInteraction(): void {
  canvasWrap.classList.remove('bp-interacting');
  canvasEl.classList.remove('bp-panning');
}

function bindCanvasInteractions(): void {
  canvasEl.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    // Any new press starts a fresh gesture: a stale swallow flag (e.g. from a
    // drag that ended without a click) must not eat this gesture's click.
    suppressNextCanvasClick = false;
    const target = event.target as HTMLElement | null;
    if (!target) return;
    const card = target.closest<HTMLElement>('[data-node-id]');
    if (card) {
      // Only the card header (title row, never the buttons) starts a drag;
      // presses elsewhere on the card fall through to the click-to-select path.
      if (target.closest('.bp-node-head') && card.dataset.nodeId) {
        startNodeDrag(card, card.dataset.nodeId, event);
      }
      return;
    }
    if (target === canvasEl || target === canvasInner || target === nodesEl) {
      panDrag = {
        pointerId: event.pointerId,
        startClientX: event.clientX,
        startClientY: event.clientY,
        originViewX: viewX,
        originViewY: viewY,
        moved: false,
      };
      canvasEl.classList.add('bp-panning');
      beginCanvasInteraction();
    }
  });

  // Move/up live on window so a drag keeps working outside the canvas; they
  // only act while a node drag or canvas pan is in progress.
  window.addEventListener('pointermove', (event) => {
    if (nodeDrag) {
      const dx = (event.clientX - nodeDrag.startClientX) / zoom;
      const dy = (event.clientY - nodeDrag.startClientY) / zoom;
      if (!nodeDrag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      nodeDrag.moved = true;
      const nx = Math.round(nodeDrag.originX + dx);
      const ny = Math.round(nodeDrag.originY + dy);
      const pos = { x: nx, y: ny };
      localPositions.set(nodeDrag.id, pos);
      renderedPositions.set(nodeDrag.id, pos);
      nodeDrag.card.style.left = `${nx}px`;
      nodeDrag.card.style.top = `${ny}px`;
      // Edges follow the dragged card live; nodes DOM is left untouched.
      if (currentState) renderEdges(currentState.nodes, renderedPositions);
      return;
    }
    if (panDrag) {
      const dx = event.clientX - panDrag.startClientX;
      const dy = event.clientY - panDrag.startClientY;
      if (!panDrag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      panDrag.moved = true;
      viewX = panDrag.originViewX + dx;
      viewY = panDrag.originViewY + dy;
      applyViewTransform();
    }
  });

  const finishPointer = (event: PointerEvent): void => {
    if (nodeDrag && nodeDrag.pointerId === event.pointerId) {
      const drag = nodeDrag;
      nodeDrag = null;
      drag.card.classList.remove('bp-dragging');
      endCanvasInteraction();
      if (drag.moved) {
        // The click browsers fire after pointerup must not re-select/clear.
        suppressNextCanvasClick = true;
        const pos = localPositions.get(drag.id);
        if (pos && currentState) {
          renderEdges(currentState.nodes, renderedPositions);
          void saveNodePosition(drag.id, pos);
        }
      }
      return;
    }
    if (panDrag && panDrag.pointerId === event.pointerId) {
      const pan = panDrag;
      panDrag = null;
      endCanvasInteraction();
      if (pan.moved) {
        suppressNextCanvasClick = true;
        void saveView();
      }
    }
  };
  window.addEventListener('pointerup', finishPointer);
  window.addEventListener('pointercancel', finishPointer);
}

function startNodeDrag(card: HTMLElement, id: string, event: PointerEvent): void {
  const origin = renderedPositions.get(id);
  if (!origin) return;
  nodeDrag = {
    id,
    card,
    pointerId: event.pointerId,
    startClientX: event.clientX,
    startClientY: event.clientY,
    originX: origin.x,
    originY: origin.y,
    moved: false,
  };
  card.classList.add('bp-dragging');
  beginCanvasInteraction();
}

/**
 * Saves a dragged position. On failure the local (dragged) position is kept on
 * screen and an error banner explains it; the next successful drag retries.
 */
async function saveNodePosition(id: string, pos: { x: number; y: number }): Promise<void> {
  try {
    const res = await call('PATCH', `/nodes/${encodeURIComponent(id)}`, { position: pos });
    if (res.status < 200 || res.status >= 300) {
      showNotice(`节点位置保存失败：${errText(res.json as ErrBody, res.status)}（画布上保留新位置）`);
    }
  } catch (error) {
    showNotice(`节点位置保存失败：${describeError(error)}（画布上保留新位置）`);
  }
}

function buildCard(node: BpNode, x: number, y: number, showProjectBadge: boolean): HTMLElement {
  const card = div('bp-node');
  card.dataset.nodeId = node.id;
  card.dataset.status = node.status;
  card.style.left = `${x}px`;
  card.style.top = `${y}px`;
  card.tabIndex = 0;
  if (node.id === selectedId) card.classList.add('bp-selected');

  const head = div('bp-node-head');
  const dot = span('bp-dot');
  dot.dataset.status = node.status;
  const title = span('bp-node-title', node.title);
  title.title = node.title;
  const agentId = node.agent || DEFAULT_AGENT_ID;
  const agentBadge = span('bp-agent-badge', `[${agentId}]`);
  agentBadge.title = `节点类型：${agentLabel(agentId)}`;
  head.append(dot, title, agentBadge);
  if (node.status === 'waiting') {
    const badge = span('bp-wait-badge', `待批准 ${node.pendingCount ?? 0}`);
    badge.title = node.waitingReason ? `等待：${node.waitingReason}` : '等待批准或表单答复';
    head.append(badge);
  }

  const statusText = statusLabel(node);
  const status = div('bp-node-status', statusText);
  if (node.status === 'error' && node.error) status.title = node.error;
  if (showProjectBadge) {
    // Tiny project badge on the status row (full path in the detail panel).
    const dir = node.directory ?? DEFAULT_DIR_FALLBACK;
    const badge = span('bp-proj-badge', directoryBasename(dir));
    badge.title = `项目：${dir}`;
    status.append(badge);
  }

  const promptText = node.prompt.replace(/\s+/g, ' ').trim();
  const prompt = div('bp-node-prompt', promptText || '（无任务描述）');
  prompt.title = node.prompt.trim();

  const actions = div('bp-node-actions');
  const runBtn = button(node.status === 'error' ? '重试' : '运行', 'bp-mini bp-mini-run');
  runBtn.dataset.action = 'run';
  const stopBtn = button('停止', 'bp-mini bp-mini-stop');
  stopBtn.dataset.action = 'stop';
  actions.append(runBtn, stopBtn);

  card.append(head, status, prompt, actions);
  return card;
}

function statusLabel(node: BpNode): string {
  if (node.status === 'waiting') {
    const count = node.pendingCount ?? 0;
    const reason = node.waitingReason ? ` · ${node.waitingReason}` : '';
    return `${STATUS_TEXT.waiting}${count > 0 ? ` (${count})` : ''}${reason}`;
  }
  return STATUS_TEXT[node.status] ?? node.status;
}

function refreshButtons(): void {
  const nodes = new Map((currentState?.nodes ?? []).map((node) => [node.id, node]));
  for (const card of nodesEl.querySelectorAll<HTMLElement>('.bp-node')) {
    const id = card.dataset.nodeId ?? '';
    const node = nodes.get(id);
    const running = node?.status === 'running';
    const waiting = node?.status === 'waiting';
    const runBtn = card.querySelector<HTMLButtonElement>('[data-action="run"]');
    const stopBtn = card.querySelector<HTMLButtonElement>('[data-action="stop"]');
    if (runBtn) {
      runBtn.textContent = node?.status === 'error' ? '重试' : '运行';
      runBtn.disabled = running || pending.has(`run:${id}`);
      // Waiting keeps "run" usable, but says why the node is paused.
      runBtn.title = waiting ? WAIT_RUN_HINT : node?.status === 'error' && node.error ? node.error : '';
    }
    if (stopBtn) stopBtn.disabled = !running || pending.has(`stop:${id}`);
  }
  const selected = selectedId ? nodes.get(selectedId) : undefined;
  const running = selected?.status === 'running';
  const waiting = selected?.status === 'waiting';
  const editing = selected ? editNodeId === selected.id : false;
  const editBusy = selected ? pending.has(`edit:${selected.id}`) : false;
  dRun.textContent = selected?.status === 'error' ? '重试' : '运行';
  dRun.disabled = !selected || running || pending.has(`run:${selectedId}`);
  dRun.title = waiting ? WAIT_RUN_HINT : selected?.status === 'error' ? '清除失败状态并重新发送节点任务' : '';
  dRetry.disabled = !selected || pending.has(`run:${selectedId ?? ''}`);
  dStop.disabled = !selected || !running || pending.has(`stop:${selectedId}`);
  dEdit.disabled = !selected || editing || editBusy;
  dDelete.disabled = !selected || pending.has(`del:${selectedId}`);
  editSaveBtn.disabled = !editing || editBusy;
  editCancelBtn.disabled = editBusy;
  sendBtn.disabled = !selected || pending.has('say');
  const modelBusy = selected ? pending.has(`model:${selected.id}`) : false;
  const hasModels = Array.isArray(models) && models.length > 0;
  const chosenInfo = findModel(parseModelRef(dModelSelect.value));
  dModelSelect.disabled = !selected || modelBusy || !hasModels;
  dVariantSelect.disabled = !selected || modelBusy || !chosenInfo || chosenInfo.variants.length === 0;
  const agentBusy = selected ? pending.has(`agent:${selected.id}`) : false;
  dAgentSelect.disabled = !selected || agentBusy || !Array.isArray(agents) || agents.length === 0;
  const bulkBusy = pending.has('start-all') || pending.has('stop-all');
  startAllBtn.disabled = bulkBusy;
  stopAllBtn.disabled = bulkBusy;
}

function renderSelectionHighlight(): void {
  for (const card of nodesEl.querySelectorAll<HTMLElement>('.bp-node')) {
    card.classList.toggle('bp-selected', card.dataset.nodeId === selectedId);
  }
}

// ---------------------------------------------------------------------------
// Detail panel
// ---------------------------------------------------------------------------

function selectNode(id: string): void {
  if (selectedId === id) return;
  resetDeleteArm();
  resetEditState();
  selectedId = id;
  messagesSignature = '';
  messagesNodeId = null;
  inputEl.value = '';
  resetPendingView();
  resetLiveView();
  detailEl.hidden = false;
  messagesEl.replaceChildren(div('bp-msg-empty', '加载消息中…'));
  renderSelectionHighlight();
  updateDetail();
  refreshButtons();
  void refreshMessages(id);
}

function clearSelection(): void {
  if (selectedId === null && detailEl.hidden) return;
  resetDeleteArm();
  resetEditState();
  selectedId = null;
  messagesSignature = '';
  messagesNodeId = null;
  inputEl.value = '';
  resetPendingView();
  resetLiveView();
  detailEl.hidden = true;
  messagesEl.replaceChildren();
  renderSelectionHighlight();
  refreshButtons();
}

function updateDetail(): void {
  const node = currentState?.nodes.find((item) => item.id === selectedId);
  if (!node) {
    if (!selectedId) detailEl.hidden = true;
    return;
  }
  detailEl.hidden = false;
  dDot.dataset.status = node.status;
  dTitle.textContent = node.title;
  dTitle.title = node.title;
  dStatus.textContent = statusLabel(node);
  const nodeDir = node.directory ?? null;
  dProjectText.textContent = nodeDir ? `项目：${nodeDir}` : '项目：默认目录（未记录）';
  dProjectText.title = nodeDir ?? '该节点创建时未记录目录（旧数据），按默认目录处理';
  const failed = node.status === 'error';
  dErrorBar.hidden = !failed;
  if (failed) dErrorText.textContent = node.error || '节点执行失败';
  const prompt = node.prompt.trim();
  dPrompt.textContent = prompt || '（无任务描述）';
  dPrompt.classList.toggle('bp-placeholder', !prompt);

  // Edit mode swaps the title/prompt text for the inline form. Polling only
  // toggles visibility here and never writes into the inputs, so unsaved edits
  // survive the 1.5s /state refresh.
  const editing = editNodeId === node.id;
  if (!editing && editNodeId !== null) resetEditState();
  dTitle.hidden = editing;
  dPrompt.hidden = editing;
  editBoxEl.hidden = !editing;
  if (editing) renderEditError();
  // Sync the delete-confirm UI from module state on every render, so polling
  // or any other re-render can never wipe the confirm state (only its expiry
  // timer, or selecting another node, can end it).
  if (deleteConfirmState && deleteConfirmState.nodeId !== node.id) resetDeleteArm();
  const confirming = isDeleteConfirming(node.id);
  dDelete.textContent = confirming ? '再点一次确认删除' : '删除节点';
  deleteConfirmEl.hidden = !confirming;
  if (deleteConfirmState !== null && !confirming) resetDeleteArm(); // expired window

  renderDetailModel(node);
  renderDetailAgent(node);

  // Live output area only exists while the node is running or waiting; once it
  // settles to idle the full message list (from /messages) takes over again.
  if (isLiveActive(node)) {
    if (liveNodeId !== node.id) resetLiveView();
  } else {
    const wasActive = lastObservedStatus === 'running' || lastObservedStatus === 'waiting';
    if (liveBody || liveNodeId === node.id) {
      hideLive();
      if (wasActive) void refreshMessages(node.id);
    }
  }
  lastObservedStatus = node.status;
  refreshButtons();
}

// ---------------------------------------------------------------------------
// Models: model + thinking variant (GET /models, POST /nodes/:id/model)
//
// Variant ids always come from the service's `/models` (which mirrors OpenCode
// `GET /api/model`); nothing is hard coded, because a gateway may reject some
// of the variants it lists (hundsun_ai lists `medium` and rejects it).
// ---------------------------------------------------------------------------

function modelKey(ref: { providerID: string; id: string }): string {
  return JSON.stringify([ref.providerID, ref.id]);
}

function findModel(ref: { providerID: string; id: string } | null | undefined): BpModelOption | null {
  if (!ref || !Array.isArray(models)) return null;
  return models.find((item) => item.providerID === ref.providerID && item.id === ref.id) ?? null;
}

function modelDisplayName(model: BpModelOption): string {
  return `${model.providerID} / ${model.name || model.id}`;
}

function modelShortRef(ref: BpModelRef | null | undefined): string {
  if (!ref) return '默认模型';
  const info = findModel(ref);
  const name = info ? info.name || info.id : ref.id;
  return ref.variant ? `${name} · ${ref.variant}` : name;
}

function parseModelRef(value: string): BpModelRef | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as unknown;
    if (Array.isArray(parsed) && typeof parsed[0] === 'string' && typeof parsed[1] === 'string') {
      return { providerID: parsed[0], id: parsed[1] };
    }
  } catch {
    /* not a model option value */
  }
  return null;
}

async function loadModels(force = false): Promise<void> {
  if (modelsLoading) return;
  if (modelsLoaded && !force) return;
  modelsLoading = true;
  try {
    const res = await call('GET', '/models');
    if (res.status >= 200 && res.status < 300 && res.json && Array.isArray(res.json.models)) {
      models = res.json.models as BpModelOption[];
      modelsLoaded = true;
      modelsError = null;
    } else {
      models = null;
      modelsError = errText((res.json ?? {}) as ErrBody, res.status);
    }
  } catch (error) {
    models = null;
    modelsError = describeError(error);
  } finally {
    modelsLoading = false;
    if (!modalEl.hidden) populateModalModels();
    if (!detailEl.hidden) updateDetail();
    if (!settingsModalEl.hidden) refreshSettingsSelects();
  }
}

// ---------------------------------------------------------------------------
// Projects (GET /projects): top-bar filter + create-modal directory options
// ---------------------------------------------------------------------------

async function loadProjects(force = false): Promise<void> {
  if (projectsLoading) return;
  if (!force && projects !== null) return;
  projectsLoading = true;
  try {
    const res = await call('GET', '/projects');
    if (res.status >= 200 && res.status < 300 && res.json && Array.isArray(res.json.projects)) {
      projects = res.json.projects as BpProject[];
      projectsError = null;
    } else {
      projectsError = errText((res.json ?? {}) as ErrBody, res.status);
    }
  } catch (error) {
    projectsError = describeError(error);
  } finally {
    projectsLoading = false;
    // The top-bar select re-renders signature-guarded; the modal (when open)
    // keeps whatever directory the user already picked.
    renderProjectSelect();
    if (!modalEl.hidden) populateModalDirs(true);
  }
}

/** Known project directories for the create modal: /projects + the host's current directory. */
function modalDirOptions(): string[] {
  const dirs: string[] = [];
  if (Array.isArray(projects)) {
    for (const project of projects) {
      if (!dirs.includes(project.directory)) dirs.push(project.directory);
    }
  }
  const current = directory || DEFAULT_DIR_FALLBACK;
  if (!dirs.includes(current)) dirs.push(current);
  return dirs;
}

/** Default directory for a new node: the top-bar filter's project, else the host's current directory. */
function defaultModalDir(dirs: string[]): string {
  if (projectFilter && dirs.includes(projectFilter)) return projectFilter;
  const current = directory || DEFAULT_DIR_FALLBACK;
  if (dirs.includes(current)) return current;
  return dirs[0] ?? current;
}

function populateModalDirs(keepSelection = false): void {
  if (!dirSelect) return;
  const previous = dirSelect.value;
  const dirs = modalDirOptions();
  dirSelect.replaceChildren();
  for (const dir of dirs) {
    const option = document.createElement('option');
    option.value = dir;
    option.textContent = `${directoryBasename(dir)} — ${dir}`;
    option.title = dir;
    dirSelect.append(option);
  }
  const wanted = keepSelection && previous && dirs.includes(previous) ? previous : defaultModalDir(dirs);
  dirSelect.value = wanted;
  if (dirSelect.value !== wanted) dirSelect.value = dirs[0] ?? '';
}

// --- create modal ------------------------------------------------------------

/**
 * What the create modal's model/variant selects are meant to show. Set from
 * settings when the modal opens (so a saved default model is pre-selected) and
 * updated by the user's own changes; populateModalModels re-applies it after
 * the catalogue (re)loads.
 */
let modalModelChoice: { key: string; variant: string } = { key: '', variant: '' };

function populateModalModels(): void {
  if (!modelSelect) return;
  const wanted = modalModelChoice.key;
  modelSelect.replaceChildren();
  const def = document.createElement('option');
  def.value = '';
  const defaultModel = settings?.defaultModel ?? null;
  if (Array.isArray(models)) {
    def.textContent = defaultModel ? `默认（${modelShortRef(defaultModel)}）` : '默认（跟随 OpenCode）';
    def.title = defaultModel ? '使用设置里的默认模型' : '不指定模型，由 OpenCode 决定';
    modelSelect.disabled = false;
    modelSelect.append(def);
    for (const model of models) {
      const option = document.createElement('option');
      option.value = modelKey(model);
      option.textContent = modelDisplayName(model);
      option.title = `${model.providerID}/${model.id}`;
      modelSelect.append(option);
    }
    modelSelect.value = wanted;
    if (modelSelect.value !== wanted) modelSelect.value = '';
  } else if (modelsError !== null) {
    // Do not block node creation: it simply falls back to the default model.
    def.textContent = '模型列表加载失败（将使用默认模型）';
    modelSelect.disabled = true;
    modelSelect.append(def);
    modelSelect.value = '';
  } else {
    def.textContent = '加载模型列表中…';
    modelSelect.disabled = true;
    modelSelect.append(def);
    modelSelect.value = '';
  }
  populateModalVariants(modalModelChoice.variant);
}

function populateModalVariants(selected = ''): void {
  if (!variantSelect) return;
  const ref = parseModelRef(modelSelect.value);
  const info = findModel(ref);
  const variants = info && Array.isArray(info.variants) ? info.variants : [];
  variantSelect.replaceChildren();
  const def = document.createElement('option');
  def.value = '';
  def.textContent = '默认';
  variantSelect.append(def);
  for (const variant of variants) {
    const option = document.createElement('option');
    option.value = variant.id;
    option.textContent = variant.id;
    variantSelect.append(option);
  }
  if (selected && !variants.some((variant) => variant.id === selected)) {
    // Variant of the configured default the catalogue no longer lists: keep it visible.
    const option = document.createElement('option');
    option.value = selected;
    option.textContent = selected;
    variantSelect.append(option);
  }
  variantSelect.value = selected;
  variantSelect.disabled = !ref || !info || variants.length === 0;
}

/** Pre-selects the saved default model (or the "default" entry) and its variant. */
function resetModalModel(): void {
  const defaultModel = settings?.defaultModel ?? null;
  modalModelChoice = { key: defaultModel ? modelKey(defaultModel) : '', variant: defaultModel?.variant ?? '' };
  populateModalModels();
}

function readModalModel(): BpModelRef | null {
  const ref = parseModelRef(modelSelect.value);
  if (!ref) return null;
  const variant = variantSelect.value || undefined;
  return variant ? { ...ref, variant } : ref;
}

// --- detail panel ------------------------------------------------------------

function detailModelSignature(node: BpNode): string {
  return JSON.stringify([
    node.id,
    node.model ?? null,
    Array.isArray(models)
      ? models.map((item) => [item.providerID, item.id, item.name, item.variants.map((v) => v.id).join('|')])
      : null,
    modelsError,
  ]);
}

/** Rebuilds the variant select for the model currently chosen in `dModelSelect`. */
function rebuildDetailVariantOptions(selected: string): void {
  const info = findModel(parseModelRef(dModelSelect.value));
  const variants = info && Array.isArray(info.variants) ? info.variants : [];
  dVariantSelect.replaceChildren();
  const def = document.createElement('option');
  def.value = '';
  def.textContent = '默认';
  dVariantSelect.append(def);
  for (const variant of variants) {
    const option = document.createElement('option');
    option.value = variant.id;
    option.textContent = variant.id;
    dVariantSelect.append(option);
  }
  if (selected && !variants.some((variant) => variant.id === selected)) {
    // Unknown/legacy variant of the stored model: keep it visible rather than dropping it.
    const option = document.createElement('option');
    option.value = selected;
    option.textContent = selected;
    dVariantSelect.append(option);
  }
  dVariantSelect.value = selected;
}

function renderDetailModel(node: BpNode): void {
  const ref = node.model ?? null;
  dModelText.textContent = `当前模型：${modelShortRef(ref)}`;
  dModelText.title = ref ? `${ref.providerID}/${ref.id}${ref.variant ? ' · ' + ref.variant : ''}` : '跟随 OpenCode 默认模型';
  if (pending.has(`model:${node.id}`)) return; // a switch request is in flight: keep the user's selection

  const sig = detailModelSignature(node);
  const wantedModel = ref ? modelKey(ref) : '';
  const wantedVariant = ref?.variant ?? '';
  if (sig !== detailModelSig) {
    detailModelSig = sig;
    dModelSelect.replaceChildren();
    const def = document.createElement('option');
    def.value = '';
    def.textContent = Array.isArray(models)
      ? '默认模型'
      : modelsError !== null
        ? '模型列表加载失败'
        : '默认模型（加载中…）';
    dModelSelect.append(def);
    if (Array.isArray(models)) {
      for (const model of models) {
        const option = document.createElement('option');
        option.value = modelKey(model);
        option.textContent = modelDisplayName(model);
        option.title = `${model.providerID}/${model.id}`;
        dModelSelect.append(option);
      }
    }
    if (ref && !findModel(ref)) {
      const option = document.createElement('option');
      option.value = wantedModel;
      option.textContent = `${ref.providerID} / ${ref.id}`;
      dModelSelect.append(option);
    }
    dModelSelect.value = wantedModel;
    if (dModelSelect.value !== wantedModel) dModelSelect.value = '';
    rebuildDetailVariantOptions(wantedVariant);
  }

  const busy = pending.has(`model:${node.id}`);
  const info = findModel(parseModelRef(dModelSelect.value));
  const variants = info && Array.isArray(info.variants) ? info.variants : [];
  dModelSelect.disabled = !Array.isArray(models) || models.length === 0 || busy;
  dVariantSelect.disabled = busy || !info || variants.length === 0;
}

function readDetailModelSelection(): BpModelRef | null {
  const ref = parseModelRef(dModelSelect.value);
  if (!ref) return null;
  const variant = dVariantSelect.value || undefined;
  return variant ? { ...ref, variant } : ref;
}

async function applyDetailModel(): Promise<void> {
  const id = selectedId;
  if (!id) return;
  const key = `model:${id}`;
  if (pending.has(key)) return;
  if (!Array.isArray(models)) {
    showNotice('模型列表尚未加载，无法切换模型', 'error');
    updateDetail();
    return;
  }
  const model = readDetailModelSelection();
  pending.add(key);
  refreshButtons();
  try {
    const res = await call('POST', `/nodes/${encodeURIComponent(id)}/model`, { model });
    if (res.status >= 200 && res.status < 300) {
      const updated = res.json?.node as BpNode | undefined;
      if (updated && updated.id === id && currentState) {
        const nodes = currentState.nodes.map((n) => (n.id === id ? { ...n, model: updated.model ?? null } : n));
        applyState({ nodes, liveCount: currentState.liveCount });
      }
      void tick();
    } else {
      showNotice(`切换模型失败：${errText((res.json ?? {}) as ErrBody, res.status)}`, 'error');
    }
  } catch (error) {
    showNotice(`切换模型失败：${describeError(error)}`, 'error');
  } finally {
    pending.delete(key);
    updateDetail();
    refreshButtons();
  }
}

// ---------------------------------------------------------------------------
// Node type / OpenCode agent (GET /agents, POST /nodes/:id/agent)
//
// Options always come from the service's `/agents` (which proxies OpenCode
// `GET /api/agent` and hides internal plumbing agents). `orchestrator` is the
// default for new nodes and for legacy nodes without an `agent` field.
// ---------------------------------------------------------------------------

/** Human label for an agent id: `name (id)`, or just the id when both match. */
function agentLabel(id: string): string {
  const info = Array.isArray(agents) ? agents.find((item) => item.id === id) : null;
  if (info && info.name && info.name !== id) return `${info.name} (${id})`;
  return id;
}

function agentOptionText(agent: BpAgentOption): string {
  return agent.name && agent.name !== agent.id ? `${agent.name} (${agent.id})` : agent.id;
}

async function loadAgents(force = false): Promise<void> {
  if (agentsLoading) return;
  if (agentsLoaded && !force) return;
  agentsLoading = true;
  try {
    const res = await call('GET', '/agents');
    if (res.status >= 200 && res.status < 300 && res.json && Array.isArray(res.json.agents)) {
      agents = res.json.agents as BpAgentOption[];
      agentsLoaded = true;
      agentsError = null;
    } else {
      agents = null;
      agentsError = errText((res.json ?? {}) as ErrBody, res.status);
    }
  } catch (error) {
    agents = null;
    agentsError = describeError(error);
  } finally {
    agentsLoading = false;
    if (!modalEl.hidden) populateModalAgents();
    if (!detailEl.hidden) updateDetail();
    if (!settingsModalEl.hidden) refreshSettingsSelects();
  }
}

// --- create modal ------------------------------------------------------------

/** Agent id the service uses when POST /nodes does not carry one. */
function configuredDefaultAgent(): string {
  return settings?.defaultAgent?.trim() || DEFAULT_AGENT_ID;
}

/**
 * The create modal's agent choice: null = untouched, follow the configured
 * default; '' = the user picked the "default" entry (agent omitted from the
 * request); otherwise the chosen agent id.
 */
let modalAgentChoice: string | null = null;

function populateModalAgents(): void {
  if (!agentSelect) return;
  agentSelect.replaceChildren();
  const defaultAgent = configuredDefaultAgent();
  const def = document.createElement('option');
  def.value = '';
  def.textContent = `默认（${defaultAgent}）`;
  def.title = '使用设置里的默认节点类型';
  agentSelect.append(def);
  if (Array.isArray(agents) && agents.length > 0) {
    agentSelect.disabled = false;
    for (const agent of agents) {
      const option = document.createElement('option');
      option.value = agent.id;
      option.textContent = agentOptionText(agent);
      option.title = `节点类型（OpenCode agent）：${agent.id}`;
      agentSelect.append(option);
    }
    // Initial state pre-selects the configured default agent; if OpenCode no
    // longer lists it, stay on "default" (the service then falls back to `orchestrator`).
    const wanted = modalAgentChoice === null ? defaultAgent : modalAgentChoice;
    agentSelect.value = wanted;
    if (agentSelect.value !== wanted) agentSelect.value = '';
  } else if (agentsError !== null) {
    // Do not block node creation: it simply falls back to the default agent.
    def.textContent = `节点类型列表加载失败（将使用默认 ${defaultAgent}）`;
    agentSelect.disabled = true;
    agentSelect.value = '';
  } else {
    def.textContent = '加载节点类型中…';
    agentSelect.disabled = true;
    agentSelect.value = '';
  }
}

function resetModalAgent(): void {
  modalAgentChoice = null;
  populateModalAgents();
}

/** '' = use the configured default (agent left out of the POST /nodes body). */
function readModalAgent(): string {
  return agentSelect.value || '';
}

// --- detail panel ------------------------------------------------------------

function detailAgentSignature(node: BpNode): string {
  return JSON.stringify([
    node.id,
    node.agent ?? DEFAULT_AGENT_ID,
    Array.isArray(agents) ? agents.map((item) => [item.id, item.name]) : null,
    agentsError,
  ]);
}

function renderDetailAgent(node: BpNode): void {
  const current = node.agent || DEFAULT_AGENT_ID;
  dAgentText.textContent = `当前类型：${agentLabel(current)}`;
  dAgentText.title = `节点类型（OpenCode agent）：${current}`;
  if (pending.has(`agent:${node.id}`)) return; // a switch request is in flight: keep the user's selection

  const sig = detailAgentSignature(node);
  if (sig !== detailAgentSig) {
    detailAgentSig = sig;
    dAgentSelect.replaceChildren();
    if (Array.isArray(agents)) {
      for (const agent of agents) {
        const option = document.createElement('option');
        option.value = agent.id;
        option.textContent = agentOptionText(agent);
        option.title = `节点类型（OpenCode agent）：${agent.id}`;
        dAgentSelect.append(option);
      }
    }
    if (!Array.isArray(agents) || !agents.some((agent) => agent.id === current)) {
      // Keep the stored type visible even when the list is missing/loading/failed.
      const option = document.createElement('option');
      option.value = current;
      option.textContent = agentsError !== null && !Array.isArray(agents) ? `${current}（类型列表加载失败）` : current;
      dAgentSelect.append(option);
    }
  }
  // Always resync the select to the stored type: a failed switch falls back here.
  if (dAgentSelect.value !== current) dAgentSelect.value = current;

  const busy = pending.has(`agent:${node.id}`);
  dAgentSelect.disabled = busy || !Array.isArray(agents) || agents.length === 0;
}

async function applyDetailAgent(): Promise<void> {
  const id = selectedId;
  if (!id) return;
  const key = `agent:${id}`;
  if (pending.has(key)) return;
  if (!Array.isArray(agents)) {
    showNotice('节点类型列表尚未加载，无法切换', 'error');
    updateDetail();
    return;
  }
  const agent = dAgentSelect.value;
  pending.add(key);
  refreshButtons();
  try {
    const res = await call('POST', `/nodes/${encodeURIComponent(id)}/agent`, { agent });
    if (res.status >= 200 && res.status < 300) {
      const updated = res.json?.node as BpNode | undefined;
      if (updated && updated.id === id && currentState) {
        const nodes = currentState.nodes.map((n) => (n.id === id ? { ...n, agent: updated.agent ?? agent } : n));
        applyState({ nodes, liveCount: currentState.liveCount });
      }
      void tick();
    } else {
      showNotice(`切换节点类型失败：${errText((res.json ?? {}) as ErrBody, res.status)}`, 'error');
    }
  } catch (error) {
    showNotice(`切换节点类型失败：${describeError(error)}`, 'error');
  } finally {
    pending.delete(key);
    updateDetail();
    refreshButtons();
  }
}

// ---------------------------------------------------------------------------
// Pending approvals & forms (feature A)
// ---------------------------------------------------------------------------

function resetPendingView(): void {
  pendingItems = [];
  pendingItemsNodeId = null;
  pendingSignature = '';
  // formDrafts is keyed by `${nodeId}::${formId}` and shared with the inbox
  // modal, so it is NOT cleared here: clearing it would wipe drafts the user is
  // typing in the inbox (and vice versa). Drafts are dropped per key when their
  // form is answered (see submitReply).
  if (pendingEl) {
    pendingEl.replaceChildren();
    pendingEl.hidden = true;
  }
}

function clearPendingItems(): void {
  if (pendingItems.length === 0 && pendingSignature === '' && pendingItemsNodeId === null) return;
  resetPendingView();
}

async function refreshPending(id: string): Promise<void> {
  let res: ApiResult;
  try {
    res = await call('GET', `/nodes/${encodeURIComponent(id)}/pending`);
  } catch (error) {
    setStateError(`服务不可用：${describeError(error)}`);
    return;
  }
  if (selectedId !== id) return;
  if (res.status >= 200 && res.status < 300 && res.json && Array.isArray(res.json.pending)) {
    pendingItems = res.json.pending as PendingItem[];
    pendingItemsNodeId = id;
    renderPending();
  } else if (res.status !== 404) {
    showNotice(`读取待办失败：${errText((res.json ?? {}) as ErrBody, res.status)}`, 'error');
  }
}

function renderPending(): void {
  const signature = JSON.stringify(pendingItems);
  if (signature === pendingSignature) return;
  pendingSignature = signature;
  pendingEl.replaceChildren();
  pendingEl.hidden = pendingItems.length === 0;
  if (pendingItems.length === 0) return;
  pendingEl.append(div('bp-pending-title', `待处理（${pendingItems.length}）`));
  const nodeId = pendingItemsNodeId;
  for (const item of pendingItems) {
    pendingEl.append(item.kind === 'permission' ? buildPermissionCard(item, nodeId) : buildFormCard(item, nodeId));
  }
}

/** Draft key shared by the detail panel and the inbox modal: node id + form id. */
function formDraftKey(nodeId: string | null, formId: string): string {
  return `${nodeId ?? ''}::${formId}`;
}

function buildPermissionCard(item: PendingPermission, nodeId: string | null): HTMLElement {
  const card = div('bp-pending-card');
  card.dataset.pendingKind = 'permission';
  card.dataset.pendingId = item.id;

  const head = div('bp-pending-head');
  head.append(span('bp-pending-kind', '权限请求'), span('bp-pending-action', item.action || 'unknown'));
  card.append(head);

  if (item.message) card.append(div('bp-pending-msg', item.message));

  const resources = Array.isArray(item.resources) ? item.resources : [];
  if (resources.length > 0) {
    const box = div('bp-pending-resources');
    for (const resource of resources) box.append(div('bp-pending-resource', String(resource)));
    card.append(box);
  }

  const actions = div('bp-pending-actions');
  // Decision values follow OpenAPI `Permission.Reply` enum: once | always | reject.
  const approve = button('批准 (once)', 'bp-btn bp-btn-primary bp-sm');
  approve.addEventListener('click', () => void submitReply(item, { decision: 'once' }, { nodeId }));
  const always = button('总是允许 (always)', 'bp-btn bp-sm');
  always.addEventListener('click', () => void submitReply(item, { decision: 'always' }, { nodeId }));
  const reject = button('拒绝 (reject)', 'bp-btn bp-btn-danger bp-sm');
  reject.addEventListener('click', () => void submitReply(item, { decision: 'reject' }, { nodeId }));
  actions.append(approve, always, reject);
  card.append(actions);
  return card;
}

type FormControl = {
  field: FormField;
  wrap: HTMLDivElement;
  read: () => unknown;
};

function normalizeConditionValue(value: unknown): string {
  if (value === undefined || value === null) return '';
  if (Array.isArray(value)) return value.map(String).join(',');
  return String(value);
}

/** `hidden` + `when` conditions (OpenAPI `Form.When`: { key, op: eq|neq, value }). */
function isFieldVisible(field: FormField, values: Record<string, unknown>): boolean {
  if (field.hidden) return false;
  if (!Array.isArray(field.when) || field.when.length === 0) return true;
  for (const condition of field.when) {
    if (!condition || typeof condition.key !== 'string') continue;
    const equal = normalizeConditionValue(values[condition.key]) === normalizeConditionValue(condition.value);
    if (condition.op === 'eq' && !equal) return false;
    if (condition.op === 'neq' && equal) return false;
  }
  return true;
}

function currentValues(controls: FormControl[]): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const control of controls) values[control.field.key] = control.read();
  return values;
}

function readInputValue(
  field: FormField,
  input: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
): unknown {
  if (field.type === 'boolean') return (input as HTMLInputElement).checked;
  if (field.type === 'multiselect') {
    const select = input as HTMLSelectElement;
    return Array.from(select.selectedOptions).map((option) => option.value);
  }
  return input.value;
}

function buildFormControl(draftKey: string, field: FormField, draft: Record<string, unknown>, controls: FormControl[]): FormControl | null {
  const wrap = div('bp-form-field');
  wrap.dataset.fieldKey = field.key;
  const labelText = field.title || field.key;
  const current = draft[field.key] !== undefined ? draft[field.key] : field.default;

  if (field.type === 'external') {
    // External fields carry no answer value: show the link only.
    wrap.append(div('bp-form-label', `${labelText}（外部内容，无需填写）`));
    if (field.description) wrap.append(div('bp-form-desc', field.description));
    if (typeof field.url === 'string' && field.url) {
      const link = document.createElement('a');
      link.href = field.url;
      link.target = '_blank';
      link.rel = 'noreferrer';
      link.textContent = field.url;
      link.className = 'bp-form-link';
      wrap.append(link);
    }
    return null;
  }

  let control: HTMLInputElement | HTMLSelectElement;
  if (field.type === 'boolean') {
    const row = document.createElement('label');
    row.className = 'bp-form-check';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = current === true;
    row.append(input, span('', labelText));
    wrap.append(row);
    if (field.description) wrap.append(div('bp-form-desc', field.description));
    control = input;
  } else {
    const label = document.createElement('label');
    label.className = 'bp-form-label';
    label.textContent = `${labelText}${field.required ? ' *' : ''}`;
    wrap.append(label);

    if (field.type === 'string' && Array.isArray(field.options) && field.options.length > 0) {
      const select = document.createElement('select');
      select.className = 'bp-input';
      const empty = document.createElement('option');
      empty.value = '';
      empty.textContent = field.required ? '请选择…' : '（不填写）';
      select.append(empty);
      for (const option of field.options) {
        const opt = document.createElement('option');
        opt.value = String(option.value);
        opt.textContent = option.label || option.value;
        if (option.description) opt.title = option.description;
        select.append(opt);
      }
      const wanted = typeof current === 'string' ? current : '';
      select.value = wanted;
      if (select.value !== wanted) select.value = '';
      control = select;
    } else if (field.type === 'multiselect') {
      const select = document.createElement('select');
      select.className = 'bp-input';
      select.multiple = true;
      const options = Array.isArray(field.options) ? field.options : [];
      select.size = Math.min(Math.max(options.length, 2), 5);
      const selected = new Set(Array.isArray(current) ? current.map(String) : []);
      for (const option of options) {
        const opt = document.createElement('option');
        opt.value = String(option.value);
        opt.textContent = option.label || option.value;
        if (option.description) opt.title = option.description;
        opt.selected = selected.has(String(option.value));
        select.append(opt);
      }
      control = select;
    } else if (field.type === 'number' || field.type === 'integer') {
      const input = document.createElement('input');
      input.type = 'number';
      input.className = 'bp-input';
      input.step = field.type === 'integer' ? '1' : 'any';
      if (typeof field.minimum === 'number') input.min = String(field.minimum);
      if (typeof field.maximum === 'number') input.max = String(field.maximum);
      input.value = typeof current === 'number' || typeof current === 'string' ? String(current) : '';
      control = input;
    } else {
      const input = document.createElement('input');
      input.type =
        field.format === 'email'
          ? 'email'
          : field.format === 'uri'
            ? 'url'
            : field.format === 'date'
              ? 'date'
              : field.format === 'date-time'
                ? 'datetime-local'
                : 'text';
      input.className = 'bp-input';
      if (field.placeholder) input.placeholder = field.placeholder;
      if (typeof field.minLength === 'number') input.minLength = field.minLength;
      if (typeof field.maxLength === 'number') input.maxLength = field.maxLength;
      input.value = typeof current === 'string' ? current : '';
      control = input;
    }
    wrap.append(control);
    if (field.description) wrap.append(div('bp-form-desc', field.description));
  }

  let entry: FormControl;
  entry = {
    field,
    wrap,
    read: () => readInputValue(field, control),
  };
  const changed = () => {
    // Remember the draft so a pending-list refresh does not wipe typed input.
    const bucket = formDrafts.get(draftKey) ?? {};
    bucket[field.key] = entry.read();
    formDrafts.set(draftKey, bucket);
    const values: Record<string, unknown> = {};
    for (const item of controls) values[item.field.key] = item.read();
    values[field.key] = entry.read();
    for (const item of controls) item.wrap.hidden = !isFieldVisible(item.field, values);
  };
  control.addEventListener('input', changed);
  control.addEventListener('change', changed);
  controls.push(entry);
  return entry;
}

function collectFormAnswer(controls: FormControl[]): { answer: Record<string, unknown>; error?: string } {
  const answer: Record<string, unknown> = {};
  const values = currentValues(controls);
  for (const control of controls) {
    const field = control.field;
    if (!isFieldVisible(field, values)) continue;
    const name = field.title || field.key;
    const raw = values[field.key];
    if (field.type === 'string') {
      const value = typeof raw === 'string' ? raw : raw === undefined || raw === null ? '' : String(raw);
      if (value === '') {
        if (field.required) return { answer, error: `请填写「${name}」` };
        continue;
      }
      answer[field.key] = value;
    } else if (field.type === 'number' || field.type === 'integer') {
      const text = typeof raw === 'string' ? raw.trim() : raw === undefined || raw === null ? '' : String(raw);
      if (text === '') {
        if (field.required) return { answer, error: `请填写「${name}」` };
        continue;
      }
      const num = Number(text);
      if (!Number.isFinite(num)) return { answer, error: `「${name}」必须是数字` };
      if (field.type === 'integer' && !Number.isInteger(num)) return { answer, error: `「${name}」必须是整数` };
      answer[field.key] = num;
    } else if (field.type === 'boolean') {
      answer[field.key] = raw === true;
    } else if (field.type === 'multiselect') {
      const list = Array.isArray(raw) ? raw.map(String) : [];
      if (list.length === 0) {
        if (field.required) return { answer, error: `请至少选择一项「${name}」` };
        continue;
      }
      answer[field.key] = list;
    } else if (typeof raw === 'string' && raw !== '') {
      answer[field.key] = raw;
    } else if (field.required) {
      return { answer, error: `请填写「${name}」` };
    }
  }
  return { answer };
}

function buildFormCard(item: PendingForm, nodeId: string | null): HTMLElement {
  const form: FormInfo = item.form ?? { id: item.id, title: item.title ?? '', fields: [] };
  const title = form.title || item.title || item.id;
  const card = div('bp-pending-card');
  card.dataset.pendingKind = 'form';
  card.dataset.pendingId = item.id;

  const head = div('bp-pending-head');
  head.append(span('bp-pending-kind', '表单'), span('bp-pending-action', title));
  card.append(head);

  const draftKey = formDraftKey(nodeId, item.id);
  const draft = formDrafts.get(draftKey) ?? {};
  const controls: FormControl[] = [];
  const fieldsEl = div('bp-form-fields');
  const formFields = Array.isArray(form.fields) ? form.fields : [];
  for (const field of formFields) {
    if (!field || typeof field.key !== 'string' || field.hidden) continue;
    const entry = buildFormControl(draftKey, field, draft, controls);
    if (entry) fieldsEl.append(entry.wrap);
  }
  if (controls.length === 0) fieldsEl.append(div('bp-form-desc', '这个表单没有可填写的字段，可直接提交。'));
  const initialValues = currentValues(controls);
  for (const entry of controls) entry.wrap.hidden = !isFieldVisible(entry.field, initialValues);
  card.append(fieldsEl);

  const actions = div('bp-pending-actions');
  const submit = button('提交', 'bp-btn bp-btn-primary bp-sm');
  submit.addEventListener('click', () => {
    const collected = collectFormAnswer(controls);
    if (collected.error) {
      const message = `表单「${title}」：${collected.error}`;
      if (nodeId && !inboxModalEl.hidden) setInboxError(message);
      else showNotice(message, 'error');
      return;
    }
    void submitReply(item, { body: { answer: collected.answer } }, { nodeId });
  });
  const cancel = button('取消表单', 'bp-btn bp-sm');
  cancel.addEventListener('click', () => void submitReply(item, { cancel: true }, { nodeId }));
  actions.append(submit, cancel);
  card.append(actions);
  return card;
}

function setPendingCardBusy(kind: string, id: string, busy: boolean): void {
  // The same card may render in both the detail panel and the inbox modal.
  for (const container of [pendingEl, inboxListEl]) {
    if (!container) continue;
    for (const card of container.querySelectorAll<HTMLElement>('.bp-pending-card')) {
      if (card.dataset.pendingKind !== kind || card.dataset.pendingId !== id) continue;
      for (const element of card.querySelectorAll<HTMLButtonElement | HTMLInputElement | HTMLSelectElement>('button, input, select')) {
        element.disabled = busy;
      }
      card.classList.toggle('bp-pending-busy', busy);
    }
  }
}

async function submitReply(
  item: PendingItem,
  extra: { decision?: string; body?: unknown; cancel?: boolean; message?: string },
  opts: { nodeId?: string | null; inbox?: boolean } = {},
): Promise<void> {
  // The inbox passes the entry's node id explicitly; the detail panel replies
  // for the selected node.
  const nodeId = opts.nodeId !== undefined ? opts.nodeId : selectedId;
  if (!nodeId) return;
  const key = `reply:${item.kind}:${item.id}`;
  if (pending.has(key)) return;
  pending.add(key);
  setPendingCardBusy(item.kind, item.id, true);
  const payload: Record<string, unknown> = { kind: item.kind, id: item.id, ...extra };
  try {
    const res = await call('POST', `/nodes/${encodeURIComponent(nodeId)}/reply`, payload);
    if (res.status >= 200 && res.status < 300) {
      // Remove the item locally right away; the next /state refresh confirms it.
      if (selectedId === nodeId) {
        pendingItems = pendingItems.filter((it) => !(it.kind === item.kind && it.id === item.id));
        renderPending();
        const node = currentState?.nodes.find((n) => n.id === nodeId);
        if (node) updateDetail();
      }
      if (!inboxModalEl.hidden) {
        inboxItems = inboxItems.filter((it) => !(it.nodeId === nodeId && it.kind === item.kind && it.id === item.id));
        renderInbox();
        setInboxError(null);
      }
      formDrafts.delete(formDraftKey(nodeId, item.id));
      void tick();
    } else {
      const message = `提交失败：${errText((res.json ?? {}) as ErrBody, res.status)}`;
      if (!inboxModalEl.hidden) setInboxError(message);
      else showNotice(message, 'error');
    }
  } catch (error) {
    const message = `提交失败：${describeError(error)}`;
    if (!inboxModalEl.hidden) setInboxError(message);
    else showNotice(message, 'error');
  } finally {
    pending.delete(key);
    setPendingCardBusy(item.kind, item.id, false);
    refreshButtons();
  }
}

// ---------------------------------------------------------------------------
// Live output (feature B)
// ---------------------------------------------------------------------------

function isLiveActive(node: BpNode): boolean {
  return node.status === 'running' || node.status === 'waiting' || (node.pendingCount ?? 0) > 0;
}

function resetLiveView(): void {
  liveBody = null;
  liveNodeId = null;
  liveSignature = '';
  lastObservedStatus = null;
  if (liveOutEl) {
    liveOutEl.hidden = true;
    liveOutEl.scrollTop = 0;
  }
  if (liveOutToolsEl) liveOutToolsEl.replaceChildren();
  if (liveOutTextEl) {
    liveOutTextEl.textContent = '';
    liveOutTextEl.classList.remove('bp-placeholder-text');
  }
  if (liveOutReasonEl) liveOutReasonEl.textContent = '';
  if (liveOutReasonWrapEl) liveOutReasonWrapEl.hidden = true;
}

function hideLive(): void {
  liveBody = null;
  liveNodeId = null;
  liveSignature = '';
  if (liveOutEl) liveOutEl.hidden = true;
  if (liveOutToolsEl) liveOutToolsEl.replaceChildren();
  if (liveOutTextEl) {
    liveOutTextEl.textContent = '';
    liveOutTextEl.classList.remove('bp-placeholder-text');
  }
  if (liveOutReasonEl) liveOutReasonEl.textContent = '';
  if (liveOutReasonWrapEl) liveOutReasonWrapEl.hidden = true;
}

async function liveTick(): Promise<void> {
  if (!mounted || liveFetching) return;
  const id = selectedId;
  if (!id) return;
  const node = currentState?.nodes.find((item) => item.id === id);
  if (!node || !isLiveActive(node)) {
    // Node is idle: stop polling /live; stale output is cleared in updateDetail.
    if (liveBody || liveNodeId) hideLive();
    return;
  }
  liveFetching = true;
  try {
    let res: ApiResult;
    try {
      res = await call('GET', `/nodes/${encodeURIComponent(id)}/live`);
    } catch {
      return; // transient; next tick retries
    }
    if (selectedId !== id) return;
    if (res.status >= 200 && res.status < 300 && res.json && typeof res.json === 'object') {
      liveBody = res.json as LiveBody;
      liveNodeId = id;
      renderLive();
      if (liveBody.status === 'idle' && node.status !== 'idle') {
        // The run ended on the event stream; pull /state + /messages right away.
        void tick();
      }
    }
  } finally {
    liveFetching = false;
  }
}

function renderLive(): void {
  const body = liveBody;
  const id = liveNodeId;
  if (!body || !id || selectedId !== id) return;
  const current: LiveSnapshot = body.current ?? { text: '', reasoning: '', tools: [] };
  const tools = Array.isArray(current.tools) ? current.tools : [];
  const text = typeof current.text === 'string' ? current.text : '';
  const reasoning = typeof current.reasoning === 'string' ? current.reasoning : '';
  const status = typeof body.status === 'string' ? body.status : '';

  liveOutEl.hidden = false;
  liveOutTitleEl.textContent = status === 'waiting' ? '实时输出（等待批准/答复）' : '实时输出';

  const signature = JSON.stringify([id, status, text, reasoning, tools.map((tool) => [tool.name, tool.state, tool.detail ?? ''])]);
  if (signature === liveSignature) return;
  const stick = liveOutEl.scrollHeight - liveOutEl.scrollTop - liveOutEl.clientHeight < 48;
  liveSignature = signature;

  liveOutToolsEl.hidden = tools.length === 0;
  liveOutToolsEl.replaceChildren();
  for (const tool of tools) {
    const row = div('bp-liveout-tool');
    row.dataset.state = tool.state;
    const name = tool.name || 'tool';
    row.textContent = `[tool] ${name} ${tool.state}${tool.detail ? ' · ' + tool.detail : ''}`;
    row.title = row.textContent;
    liveOutToolsEl.append(row);
  }

  liveOutReasonWrapEl.hidden = reasoning === '';
  liveOutReasonEl.textContent = reasoning;

  const placeholder = !text && tools.length === 0 && !reasoning;
  liveOutTextEl.textContent = placeholder ? '等待模型输出…' : text;
  liveOutTextEl.classList.toggle('bp-placeholder-text', placeholder);

  if (stick) liveOutEl.scrollTop = liveOutEl.scrollHeight;
}

// ---------------------------------------------------------------------------
// Messages
// ---------------------------------------------------------------------------

async function refreshMessages(id: string): Promise<void> {
  let res: ApiResult;
  try {
    res = await call('GET', `/nodes/${encodeURIComponent(id)}/messages`);
  } catch (error) {
    setStateError(`服务不可用：${describeError(error)}`);
    return;
  }
  if (selectedId !== id) return;
  if (res.status >= 200 && res.status < 300 && res.json && Array.isArray(res.json.messages)) {
    renderMessages(id, res.json.messages as BpMessage[]);
  } else if (res.status !== 404) {
    showNotice(`读取消息失败：${errText((res.json ?? {}) as ErrBody, res.status)}`, 'error');
  }
}

function renderMessages(nodeId: string, messages: BpMessage[]): void {
  const signature = JSON.stringify(messages);
  const sameNode = messagesNodeId === nodeId;
  if (sameNode && signature === messagesSignature) return;
  const nearBottom = !sameNode || messagesEl.scrollHeight - messagesEl.scrollTop - messagesEl.clientHeight < 48;
  messagesSignature = signature;
  messagesNodeId = nodeId;

  messagesEl.replaceChildren();
  if (messages.length === 0) {
    messagesEl.append(div('bp-msg-empty', '还没有消息。点击「运行」让节点开始工作，或在下方发送消息。'));
    return;
  }
  for (const message of messages) messagesEl.append(buildMessage(message));
  if (nearBottom) messagesEl.scrollTop = messagesEl.scrollHeight;
}

function buildMessage(message: BpMessage): HTMLElement {
  const role = message.role === 'user' || message.role === 'assistant' ? message.role : 'other';
  const row = div(`bp-msg bp-msg-${role}`);
  const bubble = div('bp-bubble');
  const text = typeof message.text === 'string' ? message.text : '';
  const tools = Array.isArray(message.tools) ? message.tools : [];
  if (text) bubble.append(div('bp-msg-text', text));
  for (const tool of tools) bubble.append(div('bp-tool', `[tool] ${tool}`));
  if (!text && tools.length === 0) bubble.append(div('bp-tool', '…'));
  row.append(bubble);
  return row;
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------

async function nodeAction(id: string, kind: 'run' | 'stop'): Promise<void> {
  const key = `${kind}:${id}`;
  if (pending.has(key)) return;
  pending.add(key);
  refreshButtons();
  const node = currentState?.nodes.find((item) => item.id === id);
  const retrying = kind === 'run' && node?.status === 'error';
  const action = kind === 'stop' ? 'stop' : retrying ? 'retry' : 'start';
  const label = kind === 'stop' ? '停止' : retrying ? '重试' : '启动';
  try {
    const res = await call('POST', `/nodes/${encodeURIComponent(id)}/${action}`);
    if (!(res.status >= 200 && res.status < 300)) {
      showNotice(`${label}失败：${errText((res.json ?? {}) as ErrBody, res.status)}`, 'error');
    }
  } catch (error) {
    showNotice(`${label}失败：${describeError(error)}`, 'error');
  } finally {
    pending.delete(key);
    refreshButtons();
    void tick();
  }
}

async function bulkAction(kind: 'start-all' | 'stop-all'): Promise<void> {
  if (pending.has('start-all') || pending.has('stop-all')) return;
  pending.add(kind);
  refreshButtons();
  const label = kind === 'start-all' ? '全部启动' : '全部停止';
  try {
    const res = await call('POST', `/${kind}`);
    if (res.status >= 200 && res.status < 300) {
      const body = (res.json ?? {}) as ErrBody;
      const failed = (body.results ?? []).filter((item) => !item.ok);
      if (failed.length > 0) {
        const first = failed[0];
        const reason = `${first.title ?? first.id}：${first.error ?? '失败'}${first.detail ? ' — ' + first.detail : ''}`;
        showNotice(`${label}：${failed.length} 个节点失败（${reason}）`, 'warn', 8000);
      }
    } else {
      showNotice(`${label}失败：${errText((res.json ?? {}) as ErrBody, res.status)}`, 'error');
    }
  } catch (error) {
    showNotice(`${label}失败：${describeError(error)}`, 'error');
  } finally {
    pending.delete(kind);
    refreshButtons();
    void tick();
  }
}

async function sendMessage(): Promise<void> {
  const id = selectedId;
  if (!id) return;
  const text = inputEl.value.trim();
  if (!text) {
    inputEl.focus();
    return;
  }
  if (pending.has('say')) return;
  pending.add('say');
  refreshButtons();
  try {
    const res = await call('POST', `/nodes/${encodeURIComponent(id)}/say`, { text });
    if (res.status >= 200 && res.status < 300) {
      if (selectedId === id) inputEl.value = '';
      await refreshMessages(id);
      void tick();
    } else {
      showNotice(`发送失败：${errText((res.json ?? {}) as ErrBody, res.status)}`, 'error');
    }
  } catch (error) {
    showNotice(`发送失败：${describeError(error)}`, 'error');
  } finally {
    pending.delete('say');
    refreshButtons();
  }
}

function resetDeleteArm(): void {
  if (deleteConfirmState === null) return;
  deleteConfirmState = null;
  window.clearTimeout(deleteConfirmTimer);
  dDelete.textContent = '删除节点';
  deleteConfirmEl.hidden = true;
  deleteSessionEl.checked = false;
}

/** True while the confirm window for `nodeId` is armed and not expired. */
function isDeleteConfirming(nodeId: string): boolean {
  return deleteConfirmState !== null && deleteConfirmState.nodeId === nodeId && Date.now() < deleteConfirmState.expireAt;
}

/** (Re)starts the single expiry timer; it only clears the state, never the UI directly. */
function armDeleteConfirmTimer(): void {
  window.clearTimeout(deleteConfirmTimer);
  deleteConfirmTimer = window.setTimeout(() => {
    const state = deleteConfirmState;
    if (!state || Date.now() < state.expireAt) return; // re-armed in the meantime
    resetDeleteArm();
  }, DELETE_CONFIRM_MS + 50);
}

/** Any interaction inside the confirm box pushes the expiry window forward. */
function touchDeleteConfirm(): void {
  if (!deleteConfirmState) return;
  deleteConfirmState.expireAt = Date.now() + DELETE_CONFIRM_MS;
  armDeleteConfirmTimer();
}

function onDeleteClick(): void {
  const id = selectedId;
  if (!id) return;
  if (isDeleteConfirming(id)) {
    const deleteSession = deleteSessionEl.checked;
    resetDeleteArm();
    void doDelete(id, deleteSession);
    return;
  }
  // Arm (or re-arm after expiry). Arming counts as an interaction, so the
  // window always starts fresh from this click.
  deleteConfirmState = { nodeId: id, expireAt: Date.now() + DELETE_CONFIRM_MS };
  armDeleteConfirmTimer();
  deleteSessionEl.checked = false;
  deleteConfirmEl.hidden = false;
  dDelete.textContent = '再点一次确认删除';
}

async function doDelete(id: string, deleteSession: boolean): Promise<void> {
  const key = `del:${id}`;
  if (pending.has(key)) return;
  pending.add(key);
  refreshButtons();
  try {
    const res = await call('DELETE', `/nodes/${encodeURIComponent(id)}`, { deleteSession });
    if (res.status >= 200 && res.status < 300) {
      const body = (res.json ?? {}) as { sessionDeleteError?: unknown };
      if (typeof body.sessionDeleteError === 'string' && body.sessionDeleteError) {
        showNotice(`节点已移入回收站，但删除 OpenCode 会话失败：${body.sessionDeleteError}`, 'warn', 8000);
      }
      if (selectedId === id) clearSelection();
      void tick();
      if (!trashModalEl.hidden) void loadTrash();
    } else {
      showNotice(`删除失败：${errText((res.json ?? {}) as ErrBody, res.status)}`, 'error');
    }
  } catch (error) {
    showNotice(`删除失败：${describeError(error)}`, 'error');
  } finally {
    pending.delete(key);
    refreshButtons();
  }
}

// ---------------------------------------------------------------------------
// Inline node editing (PATCH /nodes/:id { title?, prompt? })
// ---------------------------------------------------------------------------

function resetEditState(): void {
  editNodeId = null;
  editError = null;
  if (editErrEl) {
    editErrEl.hidden = true;
    editErrEl.textContent = '';
  }
}

function renderEditError(): void {
  if (!editErrEl) return;
  editErrEl.hidden = !editError;
  editErrEl.textContent = editError ?? '';
}

function startEdit(): void {
  const id = selectedId;
  if (!id) return;
  const node = currentState?.nodes.find((item) => item.id === id);
  if (!node) return;
  resetDeleteArm();
  editNodeId = id;
  editError = null;
  editTitleEl.value = node.title;
  editPromptEl.value = node.prompt;
  updateDetail();
  refreshButtons();
  editTitleEl.focus();
}

function cancelEdit(): void {
  if (editNodeId === null) return;
  editNodeId = null;
  editError = null;
  updateDetail();
  refreshButtons();
}

async function saveEdit(): Promise<void> {
  const id = editNodeId;
  if (!id) return;
  const key = `edit:${id}`;
  if (pending.has(key)) return;
  const title = editTitleEl.value.trim();
  if (!title) {
    editError = '节点名称不能为空';
    renderEditError();
    refreshButtons();
    editTitleEl.focus();
    return;
  }
  pending.add(key);
  editError = null;
  renderEditError();
  refreshButtons();
  try {
    const res = await call('PATCH', `/nodes/${encodeURIComponent(id)}`, {
      title,
      prompt: editPromptEl.value.trim(),
    });
    const updated = res.json?.node as BpNode | undefined;
    if (res.status >= 200 && res.status < 300 && updated && updated.id === id) {
      if (editNodeId === id) {
        editNodeId = null;
        editError = null;
      }
      if (currentState) {
        const nodes = currentState.nodes.map((node) =>
          node.id === id ? { ...node, title: updated.title, prompt: updated.prompt } : node,
        );
        applyState({ ...currentState, nodes });
      }
      void tick();
    } else if (editNodeId === id) {
      // Keep the edit state and the typed values; show the failure inline.
      editError = `保存失败：${errText((res.json ?? {}) as ErrBody, res.status)}`;
      renderEditError();
    }
  } catch (error) {
    if (editNodeId === id) {
      editError = `保存失败：${describeError(error)}`;
      renderEditError();
    }
  } finally {
    pending.delete(key);
    refreshButtons();
  }
}

// ---------------------------------------------------------------------------
// Recycle bin (GET /trash, restore, purge, empty)
// ---------------------------------------------------------------------------

function updateTrashButton(): void {
  if (!trashBtn) return;
  trashBtn.textContent = `回收站 (${trashCount})`;
  trashBtn.title = '打开回收站';
}

function formatTime(ts: number): string {
  if (typeof ts !== 'number' || !Number.isFinite(ts)) return '';
  const date = new Date(ts);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())} ${p(date.getHours())}:${p(date.getMinutes())}:${p(date.getSeconds())}`;
}

function openTrash(): void {
  trashModalEl.hidden = false;
  renderTrash();
  void loadTrash();
}

function closeTrash(): void {
  trashModalEl.hidden = true;
}

async function loadTrash(): Promise<void> {
  let res: ApiResult;
  try {
    res = await call('GET', '/trash');
  } catch (error) {
    showNotice(`读取回收站失败：${describeError(error)}`, 'error');
    return;
  }
  if (!(res.status >= 200 && res.status < 300 && res.json && Array.isArray(res.json.items))) {
    showNotice(`读取回收站失败：${errText((res.json ?? {}) as ErrBody, res.status)}`, 'error');
    return;
  }
  trashItems = res.json.items as BpTrashItem[];
  trashCount = trashItems.length;
  updateTrashButton();
  renderTrash();
}

function renderTrash(): void {
  if (!trashListEl) return;
  trashListEl.replaceChildren();
  if (trashItems.length === 0) {
    trashListEl.append(div('bp-trash-empty', '回收站是空的'));
  } else {
    for (const item of trashItems) trashListEl.append(buildTrashItem(item));
  }
  trashEmptyBtn.disabled = trashBusy || trashItems.length === 0;
  trashDeleteSessionEl.disabled = trashBusy;
}

function buildTrashItem(item: BpTrashItem): HTMLElement {
  const row = div('bp-trash-item');
  row.dataset.trashId = item.id;
  const head = div('bp-trash-item-head');
  const title = span('bp-trash-item-title', item.title);
  title.title = item.title;
  head.append(title);

  const meta = div('bp-trash-item-meta');
  const deleted = span('', `删除时间：${formatTime(item.deletedAt)}`);
  deleted.title = String(item.deletedAt);
  const session = span('', item.sessionId ? '已绑定 OpenCode 会话' : '未绑定会话');
  if (item.sessionId) session.title = item.sessionId;
  meta.append(deleted, session);

  const actions = div('bp-trash-item-actions');
  const restoreBtn = button('恢复', 'bp-btn bp-btn-primary bp-sm');
  restoreBtn.disabled = trashBusy;
  restoreBtn.addEventListener('click', () => void restoreTrashItem(item.id));
  const purgeBtn = button('彻底删除', 'bp-btn bp-btn-danger bp-sm');
  purgeBtn.disabled = trashBusy;
  purgeBtn.addEventListener('click', () => void purgeTrashItem(item.id));
  actions.append(restoreBtn, purgeBtn);

  row.append(head, meta, actions);
  return row;
}

async function restoreTrashItem(id: string): Promise<void> {
  if (trashBusy) return;
  trashBusy = true;
  renderTrash();
  try {
    const res = await call('POST', `/trash/${encodeURIComponent(id)}/restore`);
    if (res.status >= 200 && res.status < 300) {
      await loadTrash();
      void tick();
    } else {
      showNotice(`恢复失败：${errText((res.json ?? {}) as ErrBody, res.status)}`, 'error');
    }
  } catch (error) {
    showNotice(`恢复失败：${describeError(error)}`, 'error');
  } finally {
    trashBusy = false;
    renderTrash();
  }
}

async function purgeTrashItem(id: string): Promise<void> {
  if (trashBusy) return;
  const deleteSession = trashDeleteSessionEl.checked;
  trashBusy = true;
  renderTrash();
  try {
    const res = await call('DELETE', `/trash/${encodeURIComponent(id)}`, { deleteSession });
    if (res.status >= 200 && res.status < 300) {
      const body = (res.json ?? {}) as { sessionDeleteError?: unknown };
      if (typeof body.sessionDeleteError === 'string' && body.sessionDeleteError) {
        showNotice(`节点已彻底删除，但删除 OpenCode 会话失败：${body.sessionDeleteError}`, 'warn', 8000);
      }
      await loadTrash();
      void tick();
    } else {
      showNotice(`彻底删除失败：${errText((res.json ?? {}) as ErrBody, res.status)}`, 'error');
    }
  } catch (error) {
    showNotice(`彻底删除失败：${describeError(error)}`, 'error');
  } finally {
    trashBusy = false;
    renderTrash();
  }
}

async function emptyTrash(): Promise<void> {
  if (trashBusy || trashItems.length === 0) return;
  const deleteSession = trashDeleteSessionEl.checked;
  trashBusy = true;
  renderTrash();
  try {
    const res = await call('POST', '/trash/empty', { deleteSession });
    if (res.status >= 200 && res.status < 300) {
      const body = (res.json ?? {}) as {
        removed?: number;
        sessionsDeleted?: number;
        sessionDeleteErrors?: unknown;
      };
      const errors = Array.isArray(body.sessionDeleteErrors) ? body.sessionDeleteErrors.length : 0;
      if (errors > 0) {
        showNotice(
          `回收站已清空：移除 ${body.removed ?? 0} 个节点，删除 ${body.sessionsDeleted ?? 0} 个会话，${errors} 个会话删除失败`,
          'warn',
          8000,
        );
      }
      await loadTrash();
      void tick();
    } else {
      showNotice(`清空回收站失败：${errText((res.json ?? {}) as ErrBody, res.status)}`, 'error');
    }
  } catch (error) {
    showNotice(`清空回收站失败：${describeError(error)}`, 'error');
  } finally {
    trashBusy = false;
    renderTrash();
  }
}

// ---------------------------------------------------------------------------
// Inbox (GET /inbox, aggregated pendings across visible nodes)
// ---------------------------------------------------------------------------

function updateInboxButton(): void {
  if (!inboxBtn) return;
  inboxBtn.textContent = `收件箱 (${inboxCount})`;
  inboxBtn.title = '打开收件箱（所有节点的待处理项）';
}

function setInboxError(text: string | null): void {
  if (!inboxErrorEl) return;
  inboxErrorEl.textContent = text ?? '';
  inboxErrorEl.hidden = !text;
}

function openInbox(): void {
  setInboxError(null);
  inboxModalEl.hidden = false;
  renderInbox();
  void loadInbox();
}

function closeInbox(): void {
  inboxModalEl.hidden = true;
  setInboxError(null);
}

async function loadInbox(): Promise<void> {
  if (inboxLoading) return;
  inboxLoading = true;
  try {
    let res: ApiResult;
    try {
      res = await call('GET', '/inbox');
    } catch (error) {
      const message = `读取收件箱失败：${describeError(error)}`;
      if (!inboxModalEl.hidden) setInboxError(message);
      else showNotice(message, 'error');
      return;
    }
    if (!(res.status >= 200 && res.status < 300 && res.json && Array.isArray(res.json.items))) {
      const message = `读取收件箱失败：${errText((res.json ?? {}) as ErrBody, res.status)}`;
      if (!inboxModalEl.hidden) setInboxError(message);
      else showNotice(message, 'error');
      return;
    }
    inboxItems = res.json.items as InboxEntry[];
    renderInbox();
  } finally {
    inboxLoading = false;
  }
}

/**
 * Renders the inbox list. The signature check keeps a refresh from rebuilding
 * the DOM while nothing changed, so form input the user is typing is never
 * interrupted (drafts would be restored, but focus would jump away).
 */
function renderInbox(): void {
  if (!inboxListEl) return;
  const signature = JSON.stringify(inboxItems);
  if (signature === inboxSignature) return;
  inboxSignature = signature;
  inboxListEl.replaceChildren();
  if (inboxItems.length === 0) {
    inboxListEl.append(div('bp-inbox-empty', '收件箱是空的'));
    return;
  }
  for (const entry of inboxItems) inboxListEl.append(buildInboxEntry(entry));
}

function buildInboxEntry(entry: InboxEntry): HTMLElement {
  const row = div('bp-inbox-item');
  row.dataset.inboxNodeId = entry.nodeId;
  const head = div('bp-inbox-item-head');
  const title = span('bp-inbox-item-title', entry.nodeTitle || entry.nodeId);
  title.title = entry.nodeTitle || entry.nodeId;
  head.append(title);
  row.append(head);
  row.append(
    entry.kind === 'permission'
      ? buildPermissionCard(entry, entry.nodeId)
      : buildFormCard(entry, entry.nodeId),
  );
  return row;
}


// ---------------------------------------------------------------------------
// Settings (GET/PATCH /settings): default agent/model + prompt templates
//
// The form is rebuilt from the service response every time the modal opens;
// the agent/model catalogues only refresh the selects (never the template
// rows), so typing there survives a late catalogue load. Save sends the whole
// form as one PATCH; a rejected patch keeps the modal open with the error.
// ---------------------------------------------------------------------------

const MAX_TEMPLATES = 20;

function normalizeSettings(raw: unknown): BpSettings {
  const record = (raw && typeof raw === 'object' ? raw : {}) as Partial<BpSettings>;
  const model = record.defaultModel && typeof record.defaultModel === 'object' ? record.defaultModel : null;
  const templates = Array.isArray(record.templates) ? record.templates : [];
  return {
    defaultAgent: typeof record.defaultAgent === 'string' && record.defaultAgent ? record.defaultAgent : DEFAULT_AGENT_ID,
    defaultModel:
      model && typeof model.providerID === 'string' && typeof model.id === 'string'
        ? { providerID: model.providerID, id: model.id, ...(model.variant ? { variant: model.variant } : {}) }
        : null,
    templates: templates
      .filter((item) => item && typeof item.name === 'string' && typeof item.prompt === 'string')
      .map((item) => ({ name: item.name, prompt: item.prompt })),
  };
}

function loadSettings(force = false): Promise<void> {
  if (settingsLoadPromise) return settingsLoadPromise;
  if (settings && !force) return Promise.resolve();
  settingsLoadPromise = (async () => {
    try {
      const res = await call('GET', '/settings');
      if (res.status >= 200 && res.status < 300 && res.json && res.json.settings && typeof res.json.settings === 'object') {
        settings = normalizeSettings(res.json.settings);
      }
    } catch {
      // Keep whatever we had; the settings modal reports when it cannot load.
    } finally {
      settingsLoadPromise = null;
    }
  })();
  return settingsLoadPromise;
}

function renderSettingsError(): void {
  if (!sErrorEl) return;
  sErrorEl.hidden = !settingsError;
  sErrorEl.textContent = settingsError ?? '';
}

function refreshSettingsButtons(): void {
  if (!sTemplatesListEl) return;
  const count = sTemplatesListEl.querySelectorAll('.bp-template-row').length;
  sAddTemplateBtn.disabled = settingsBusy || count >= MAX_TEMPLATES;
  sSaveBtn.disabled = settingsBusy;
  sSaveBtn.textContent = settingsBusy ? '保存中…' : '保存';
  sCloseBtn.disabled = settingsBusy;
  for (const control of sTemplatesListEl.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLButtonElement>('input, textarea, button')) {
    control.disabled = settingsBusy;
  }
  sTemplatesListEl.classList.toggle('bp-pending-busy', settingsBusy);
}

/** Rebuilds the default-agent select, keeping `selected` visible even without a catalogue. */
function fillSettingsAgentSelect(selected: string): void {
  sAgentSelect.replaceChildren();
  const list = Array.isArray(agents) ? agents : null;
  if (list && list.length > 0) {
    sAgentSelect.disabled = false;
    for (const agent of list) {
      const option = document.createElement('option');
      option.value = agent.id;
      option.textContent = agentOptionText(agent);
      option.title = `节点类型（OpenCode agent）：${agent.id}`;
      sAgentSelect.append(option);
    }
  } else {
    sAgentSelect.disabled = true;
  }
  if (!list || !list.some((agent) => agent.id === selected)) {
    const option = document.createElement('option');
    option.value = selected;
    option.textContent = agentsError !== null && !list ? `${selected}（列表加载失败）` : selected;
    sAgentSelect.append(option);
  }
  sAgentSelect.value = selected;
}

/** Rebuilds the default-model select: "follow OpenCode" entry + catalogue (or the stored pick when loading). */
function fillSettingsModelSelect(selected: BpModelRef | null): void {
  sModelSelect.replaceChildren();
  const def = document.createElement('option');
  def.value = '';
  def.textContent = '跟随 OpenCode（不设置）';
  sModelSelect.append(def);
  const list = Array.isArray(models) ? models : null;
  if (list) {
    sModelSelect.disabled = false;
    for (const model of list) {
      const option = document.createElement('option');
      option.value = modelKey(model);
      option.textContent = modelDisplayName(model);
      option.title = `${model.providerID}/${model.id}`;
      sModelSelect.append(option);
    }
  } else {
    sModelSelect.disabled = true;
    def.textContent = modelsError !== null ? '模型列表加载失败' : '加载模型列表中…';
  }
  const wanted = selected ? modelKey(selected) : '';
  if (selected && !findModel(selected)) {
    // Keep the stored default visible even when it is missing from the catalogue.
    const option = document.createElement('option');
    option.value = wanted;
    option.textContent = `${selected.providerID} / ${selected.id}`;
    // Only meaningful once the catalogue is actually loaded (not while it loads).
    if (Array.isArray(models)) option.title = '这个模型不在当前列表里，新建节点时会回落到 OpenCode 默认模型';
    sModelSelect.append(option);
  }
  sModelSelect.value = wanted;
  if (sModelSelect.value !== wanted) sModelSelect.value = '';
  populateSettingsVariants(selected?.variant ?? '');
}

/** Variant options for the model chosen in the settings modal; keeps an unlisted variant visible. */
function populateSettingsVariants(selected = ''): void {
  const ref = parseModelRef(sModelSelect.value);
  const info = findModel(ref);
  const variants = info && Array.isArray(info.variants) ? info.variants : [];
  sVariantSelect.replaceChildren();
  const def = document.createElement('option');
  def.value = '';
  def.textContent = '默认';
  sVariantSelect.append(def);
  for (const variant of variants) {
    const option = document.createElement('option');
    option.value = variant.id;
    option.textContent = variant.id;
    sVariantSelect.append(option);
  }
  if (selected && !variants.some((variant) => variant.id === selected)) {
    const option = document.createElement('option');
    option.value = selected;
    option.textContent = selected;
    sVariantSelect.append(option);
  }
  sVariantSelect.value = selected;
  sVariantSelect.disabled = !ref || !info || (variants.length === 0 && !selected);
}

function currentSettingsModelSelection(): BpModelRef | null {
  const ref = parseModelRef(sModelSelect.value);
  if (!ref) return null;
  const variant = sVariantSelect.value || undefined;
  return variant ? { ...ref, variant } : ref;
}

/** Only the two selects: used when a catalogue finishes loading while the modal is open. */
function refreshSettingsSelects(): void {
  fillSettingsAgentSelect(sAgentSelect.value || configuredDefaultAgent());
  fillSettingsModelSelect(currentSettingsModelSelection());
}

function buildTemplateRow(name = '', prompt = ''): HTMLElement {
  const row = div('bp-template-row');
  const head = div('bp-template-row-head');
  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.className = 'bp-input bp-template-name';
  nameInput.placeholder = '模板名称';
  nameInput.maxLength = 80;
  nameInput.autocomplete = 'off';
  nameInput.value = name;
  nameInput.setAttribute('aria-label', '模板名称');
  const removeBtn = button('删除', 'bp-btn bp-btn-danger bp-sm');
  removeBtn.title = '删除这条模板（保存后生效）';
  removeBtn.addEventListener('click', () => {
    row.remove();
    refreshSettingsButtons();
  });
  head.append(nameInput, removeBtn);
  const promptInput = document.createElement('textarea');
  promptInput.className = 'bp-textarea bp-template-prompt';
  promptInput.rows = 3;
  promptInput.placeholder = '模板内容：选中后原样填入新节点的「任务描述」，仍可修改';
  promptInput.value = prompt;
  promptInput.setAttribute('aria-label', '模板内容');
  row.append(head, promptInput);
  return row;
}

function addTemplateRow(): void {
  sTemplatesListEl.querySelector('.bp-trash-empty')?.remove();
  const row = buildTemplateRow();
  sTemplatesListEl.append(row);
  refreshSettingsButtons();
  row.querySelector<HTMLInputElement>('.bp-template-name')?.focus();
}

/** Rebuilds the whole form from the loaded settings (called when the modal opens). */
function fillSettingsForm(): void {
  const current = settings ?? { defaultAgent: DEFAULT_AGENT_ID, defaultModel: null, templates: [] };
  fillSettingsAgentSelect(current.defaultAgent);
  fillSettingsModelSelect(current.defaultModel);
  sTemplatesListEl.replaceChildren();
  if (current.templates.length === 0) {
    sTemplatesListEl.append(div('bp-trash-empty', '还没有模板。点「添加模板」新建一条。'));
  } else {
    for (const template of current.templates) sTemplatesListEl.append(buildTemplateRow(template.name, template.prompt));
  }
  refreshSettingsButtons();
}

async function openSettings(): Promise<void> {
  settingsError = null;
  renderSettingsError();
  settingsModalEl.hidden = false;
  settingsBusy = true;
  refreshSettingsButtons();
  // Always re-read: another window may have saved since the panel booted.
  await loadSettings(true);
  settingsBusy = false;
  if (settingsModalEl.hidden) return;
  if (!settings) {
    settingsError = '读取设置失败：服务不可用';
    renderSettingsError();
    refreshSettingsButtons();
    return;
  }
  fillSettingsForm();
  if (!modelsLoaded || modelsError !== null) void loadModels(true);
  if (!agentsLoaded || agentsError !== null) void loadAgents(true);
}

function closeSettings(): void {
  if (settingsBusy) return;
  settingsModalEl.hidden = true;
}

function readSettingsForm(): BpSettings {
  const templates: Array<{ name: string; prompt: string }> = [];
  for (const row of sTemplatesListEl.querySelectorAll<HTMLElement>('.bp-template-row')) {
    const name = (row.querySelector<HTMLInputElement>('.bp-template-name')?.value ?? '').trim();
    const prompt = row.querySelector<HTMLTextAreaElement>('.bp-template-prompt')?.value ?? '';
    templates.push({ name, prompt });
  }
  return {
    defaultAgent: sAgentSelect.value || configuredDefaultAgent(),
    defaultModel: currentSettingsModelSelection(),
    templates,
  };
}

async function saveSettings(): Promise<void> {
  if (settingsBusy) return;
  const form = readSettingsForm();
  // Rows the user added but left completely blank are dropped rather than rejected.
  const templates = form.templates.filter((item) => item.name || item.prompt.trim());
  if (templates.length > MAX_TEMPLATES) {
    settingsError = `模板最多 ${MAX_TEMPLATES} 条（当前 ${templates.length} 条）`;
    renderSettingsError();
    return;
  }
  settingsBusy = true;
  settingsError = null;
  renderSettingsError();
  refreshSettingsButtons();
  try {
    const res = await call('PATCH', '/settings', { defaultAgent: form.defaultAgent, defaultModel: form.defaultModel, templates });
    if (res.status >= 200 && res.status < 300 && res.json?.settings && typeof res.json.settings === 'object') {
      settings = normalizeSettings(res.json.settings);
      settingsModalEl.hidden = true;
      showNotice('设置已保存', 'ok', 3000);
      return;
    }
    settingsError = `保存失败：${errText((res.json ?? {}) as ErrBody, res.status)}`;
    renderSettingsError();
  } catch (error) {
    settingsError = `保存失败：${describeError(error)}`;
    renderSettingsError();
  } finally {
    settingsBusy = false;
    refreshSettingsButtons();
  }
}

// ---------------------------------------------------------------------------
// Create-node modal
// ---------------------------------------------------------------------------

/** "No template" + one entry per saved template (value = index; names may repeat). */
function populateTemplateSelect(): void {
  templateSelect.replaceChildren();
  const none = document.createElement('option');
  none.value = '';
  none.textContent = '不使用模板';
  templateSelect.append(none);
  const templates = settings?.templates ?? [];
  for (let index = 0; index < templates.length; index += 1) {
    const option = document.createElement('option');
    option.value = String(index);
    option.textContent = templates[index].name;
    option.title = templates[index].prompt;
    templateSelect.append(option);
  }
  templateSelect.disabled = templates.length === 0;
  templateSelect.value = '';
}

/** Fills the task description with the chosen template; the text stays editable. */
function applyModalTemplate(): void {
  const template = settings?.templates?.[Number(templateSelect.value)];
  if (!template) return;
  promptInput.value = template.prompt;
}

function openModal(): void {
  resetModalError();
  titleInput.value = '';
  promptInput.value = '';
  modalTitleEl.textContent = '新建节点';
  populateModalDirs();
  populateParentSelect();
  // 「+ 新建独立节点」 always defaults to 「无（独立节点）」, even when a node is
  // selected on the canvas; the user can still pick another parent by hand.
  parentSelect.value = '';
  populateTemplateSelect();
  resetModalModel();
  resetModalAgent();
  modalEl.hidden = false;
  window.setTimeout(() => titleInput.focus(), 0);
  // Fetch the model list when it is missing or a previous load failed; the
  // dropdown shows a loading/failed state meanwhile and never blocks creating.
  if (!modelsLoaded || modelsError !== null) void loadModels(true);
  if (!agentsLoaded || agentsError !== null) void loadAgents(true);
  // Settings drive the pre-selected agent/model: load them if the boot fetch has not finished.
  if (!settings) {
    void loadSettings().then(() => {
      if (modalEl.hidden) return;
      // Only where the user has not chosen anything yet.
      if (modalAgentChoice === null) resetModalAgent();
      if (modalModelChoice.key === '' && modalModelChoice.variant === '') resetModalModel();
      if (templateSelect.value === '') populateTemplateSelect();
    });
  }
}

function closeModal(): void {
  modalEl.hidden = true;
}

function resetModalError(): void {
  modalErrorEl.hidden = true;
  modalErrorEl.textContent = '';
}

function showModalError(text: string): void {
  modalErrorEl.hidden = false;
  modalErrorEl.textContent = text;
}

function populateParentSelect(): void {
  const nodes = [...(currentState?.nodes ?? [])].sort((a, b) => a.createdAt - b.createdAt);
  parentSelect.replaceChildren();
  const none = document.createElement('option');
  none.value = '';
  none.textContent = '无（独立节点）';
  parentSelect.append(none);
  const { placed } = computeLayout(nodes);
  for (const node of nodes) {
    const option = document.createElement('option');
    option.value = node.id;
    const depth = placed.get(node.id)?.depth ?? 0;
    option.textContent = `${'  '.repeat(depth)}${depth > 0 ? '↳ ' : ''}${node.title}`;
    parentSelect.append(option);
  }
}

async function submitModal(): Promise<void> {
  if (pending.has('create')) return;
  const title = titleInput.value.trim();
  if (!title) {
    showModalError('请填写节点名称');
    titleInput.focus();
    return;
  }
  resetModalError();
  pending.add('create');
  submitBtn.disabled = true;
  try {
    const payload: Record<string, unknown> = {
      title,
      prompt: promptInput.value.trim(),
      parentId: parentSelect.value || null,
      directory: dirSelect.value || directory || DEFAULT_DIR_FALLBACK,
    };
    // '' = the "default" entry: leave agent out so the service applies settings.defaultAgent.
    const agent = readModalAgent();
    if (agent) payload.agent = agent;
    const chosenModel = readModalModel();
    if (chosenModel) payload.model = chosenModel;
    const res = await call('POST', '/nodes', payload);
    const nodeId = res.json && res.json.node && typeof res.json.node.id === 'string' ? (res.json.node.id as string) : null;
    if (res.status >= 200 && res.status < 300 && nodeId) {
      closeModal();
      // Show the new node right away, then select it; the next tick reconciles.
      const created = res.json.node as BpNode;
      const known = currentState?.nodes ?? [];
      const nodes = known.some((node) => node.id === nodeId)
        ? known
        : [...known, { ...created, status: created.status ?? 'idle' }];
      applyState({ nodes, liveCount: currentState?.liveCount ?? 0 });
      selectNode(nodeId);
      void tick();
    } else {
      showModalError(`创建失败：${errText((res.json ?? {}) as ErrBody, res.status)}`);
    }
  } catch (error) {
    showModalError(`创建失败：${describeError(error)}`);
  } finally {
    pending.delete('create');
    submitBtn.disabled = false;
  }
}

boot();
