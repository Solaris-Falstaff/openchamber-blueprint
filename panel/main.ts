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

/** One session version of a node (`/state` / `GET /nodes/:id/versions`). */
type BpVersion = {
  number: number;
  sessionId?: string | null;
  createdAt?: number | string;
  lastActiveAt?: number | string;
  title?: string;
  current?: boolean;
  /** Optional background-run hint (original 版本叠 shows `在后台跑`). */
  running?: boolean;
};

type BpNode = {
  id: string;
  /** Per-directory node number and its display label (`N<number>`). */
  number?: number;
  numberLabel?: string;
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
  /** One-line description (card / 分工表). */
  description?: string;
  /** Last short summary from the last turn end (近况). */
  lastNote?: string;
  /** Number of pending receipts (待回答/待确认) for this node. */
  receiptCount?: number;
  /** Kind of the newest pending receipt, or null when none. */
  receiptKind?: 'answer' | 'confirm' | null;
  /** Small card flag: 0 = none, 1 = yellow, 2 = red. */
  flag?: 0 | 1 | 2;
  /** First start already happened (开工 vs 继续). */
  hasRun?: boolean;
  /** Session versions (ascending) + counters; absent until the service exposes them. */
  versions?: BpVersion[];
  versionCount?: number;
  currentVersion?: number;
};

type BpState = {
  nodes: BpNode[];
  liveCount: number;
  trashCount?: number;
  inboxCount?: number;
  /** Pending node receipts (答/定) across all visible nodes. */
  receiptCount?: number;
};

/** One item of a pending proposal from `GET /proposals`. */
type BpProposalItem = {
  key: string;
  kind: 'new' | 'edit' | 'delete';
  nodeNumber?: number;
  numberLabel?: string;
  nodeId?: string;
  delete?: boolean;
  name?: string;
  type?: string;
  description?: string;
  /** Item key of the same proposal or an existing node's number (`N3`). */
  after?: string;
  /** Existing node title for edit/delete items. */
  targetTitle?: string;
};

type BpProposal = {
  id: string;
  number: number;
  label?: string;
  status: string;
  proposerNodeId: string;
  proposerNumber?: number;
  proposerTitle?: string;
  directory?: string;
  createdAt?: number;
  items: BpProposalItem[];
};

/** Pending node receipt from `GET /receipts` (答 = needs reply, 定 = just acknowledge). */
type BpReceipt = {
  id: string;
  nodeId: string;
  nodeTitle?: string;
  nodeNumber?: number;
  number?: number;
  numberLabel?: string;
  kind: 'answer' | 'confirm';
  text: string;
  createdAt?: number;
};

/** Trimmed entry from the service's `GET /projects`. */
type BpProject = {
  directory: string;
  name: string;
  displayName?: string;
  description?: string;
  starred?: boolean;
  nodeCount: number;
  lastOpenedAt?: number;
};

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
/** Max characters accepted by the project brief (`PUT /project-memory`). */
const BRIEF_MAX = 20000;
/** Quick-reply phrases for a 「答」 receipt card: fill the reply box, never send directly. */
const RECEIPT_QUICK_REPLIES = ['可以，继续', '先别做', '收到'];
/** Original Blueprint 2.0 tree card (compact Dock): 200×88 incl. border. */
const CARD_W = 200;
const CARD_H = 88;
const COL_STEP = 280; // 200 card + 80 gap (original COL_GAP)
const ROW_STEP = 160;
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

// Original Blueprint 2.0 icons (blueprint-canvas/client.js, AGPL-3.0-only).
const ICON_START =
  '<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M5 3.5 12 8 5 12.5Z" fill="currentColor"/></svg>';
const ICON_STOP =
  '<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><rect x="4" y="4" width="8" height="8" fill="currentColor"/></svg>';
const ICON_BUSY =
  '<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><g fill="currentColor"><circle cx="3" cy="8" r="1"/><circle cx="8" cy="8" r="1"/><circle cx="13" cy="8" r="1"/></g></svg>';
const ICON_ADD =
  '<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>';
const ICON_REMOVE =
  '<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 8h10" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>';
const ICON_DELETE =
  '<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 4.5h10M6.5 4.5V2.8h3v1.7M4.5 4.5l.6 8.7h5.8l.6-8.7M7 7v4M9 7v4" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="square"/></svg>';
const ICON_SWAP =
  '<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2.5 5.5h10M10 3l2.5 2.5L10 8M13.5 10.5h-10M6 8l-2.5 2.5L6 13" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="square" stroke-linejoin="miter"/></svg>';
const ICON_MARK =
  '<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 14V2.5M4 3h8l-2 3 2 3H4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square" stroke-linejoin="miter"/></svg>';
const ICON_MARKED =
  '<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 14V2.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="square"/><path d="M4 3h8l-2 3 2 3H4Z" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="miter"/></svg>';

// Toolbar / sidebar / detail icons (thin black line icons, original Blueprint look).
const ICON_PROJECTS =
  '<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2 4h4l1.3 1.5H14v7.5H2Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/><path d="M2 6.2h12" fill="none" stroke="currentColor" stroke-width="1.1"/></svg>';
const ICON_DIRECTION_H =
  '<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M1.5 6.5h4v3h-4zM10.5 2.5h4v3h-4zM10.5 10.5h4v3h-4zM5.5 8H8V4h2.5M8 8v4h2.5" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>';
const ICON_DIRECTION_V =
  '<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M6 1.5h4v3H6zM1.5 11.5h4v3h-4zM10.5 11.5h4v3h-4zM8 4.5V8H3.5v3.5M8 8h4.5v3.5" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>';
const ICON_FLOW =
  '<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M1.5 4.5h3v3h-3zM11.5 1.5h3v3h-3zM11.5 8.5h3v3h-3zM4.5 6h2.5V3h4.5M7 6v4h4.5" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>';
const ICON_INBOX =
  '<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2 9.5 4 3h8l2 6.5V13H2Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/><path d="M2 9.5h3.5l.8 1.7h3.4l.8-1.7H14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/></svg>';
const ICON_PROPOSAL =
  '<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 2.5h9v11h-9Z" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M5.5 5.5h5M5.5 8h5M5.5 10.5h3" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>';
const ICON_BRIEF =
  '<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 2.5h6l2.5 2.5v8.5H4Z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/><path d="M10 2.5V5h2.5M6 8h4M6 10.5h4" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>';
const ICON_GEAR =
  '<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="2.2" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M8 1.8v1.6M8 12.6v1.6M1.8 8h1.6M12.6 8h1.6M3.6 3.6l1.1 1.1M11.3 11.3l1.1 1.1M12.4 3.6l-1.1 1.1M4.7 11.3l-1.1 1.1" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="square"/></svg>';
const ICON_EDIT =
  '<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3 13l.5-2.7L10.8 3l2.2 2.2-7.3 7.3L3 13ZM9.8 4l2.2 2.2" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="miter"/></svg>';
const ICON_STAR =
  '<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 2.2l1.8 3.7 4.1.6-3 2.9.7 4.1L8 11.6l-3.6 1.9.7-4.1-3-2.9 4.1-.6Z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="miter"/></svg>';
const ICON_STAR_ON =
  '<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 2.2l1.8 3.7 4.1.6-3 2.9.7 4.1L8 11.6l-3.6 1.9.7-4.1-3-2.9 4.1-.6Z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="miter"/></svg>';
const ICON_SEND =
  '<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 13V3M4 7l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="square" stroke-linejoin="miter"/></svg>';
const ICON_CLOSE =
  '<svg class="node-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>';

// Version stack geometry (ported from original 版本叠.js).
const VS_REVEAL = 3;
const VS_STRIP_HEIGHT = 54;
const VS_OVERLAP = 8;
const VS_GAP = 8;
const VS_SCALE_STEP = 0.035;
const VS_FADE_STEP = 0.2;
const VS_SWITCH_DELAY_MS = 650;

type CardState = 'idle' | 'run' | 'done' | 'ask';
type CardVisual = { state: CardState; word: string; glyph: string; confirm?: boolean; title?: string };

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
let projectSelectSig = ''; // kept as the sidebar render signature
let sidebarOpen = true;
let sidebarExpanded = false;
let sidebarSignature = '';
const SIDEBAR_PROJECT_LIMIT = 5;
const SIDEBAR_OPEN_KEY = 'bp-sidebar-open';

// Canvas layout direction: original Blueprint stores it per machine in the same
// localStorage key; only '横' means left-to-right, anything else is vertical.
type LayoutDirection = '横' | '竖';
const DIRECTION_KEY = 'blueprint.canvas.direction';
function readLayoutDirection(): LayoutDirection {
  try {
    return localStorage.getItem(DIRECTION_KEY) === '横' ? '横' : '竖';
  } catch {
    return '竖';
  }
}
function rememberLayoutDirection(dir: LayoutDirection): void {
  try {
    localStorage.setItem(DIRECTION_KEY, dir === '横' ? '横' : '竖');
  } catch {
    /* storage unavailable */
  }
}
let layoutDirection: LayoutDirection = readLayoutDirection();

// ---------------------------------------------------------------------------
// Flow view (GET/PUT /flow?directory=): a left-to-right stage chain driven by the
// project's flow definition. Canonical file: `<dir>/.blueprint/流程图.json`
// (public format); legacy fallback: `<dir>/.blueprint-flow/config.json` nodeRoles
// (Blueprint Flow V2), converted server-side into the same canonical shape.
// View-only for project data: switching routes writes nothing; drag positions
// live only in `flowLocalPositions` (never sent as PATCH position).
// ---------------------------------------------------------------------------
type FlowExtraGateDef = { id: string; label: string; node: string };
type FlowStageDef = { id: string; label: string; node: string; gate?: string; extraGates?: FlowExtraGateDef[] };
type FlowReviewDef = { node: string; label?: string; hint?: string };
type FlowRouteDef = { id: string; label: string; stages: string[]; gates?: string[] };
type FlowDefinition = {
  version: number;
  start?: string;
  triage?: string;
  stages: FlowStageDef[];
  reviews: FlowReviewDef[];
  routes: FlowRouteDef[];
};
type FlowInfo = {
  available: boolean;
  directory: string;
  source?: 'file' | 'blueprint-flow';
  flow?: FlowDefinition;
};
let flowInfo: FlowInfo | null = null;
/** projectFilter that `flowInfo` was requested for (dedupe + stale-response guard). */
let flowRequestDir = '';
let flowLoading = false;
let flowViewActive = false;
/** Active route id; '' = no routes (single implicit route: every stage/gate active). */
let flowTaskType = '';
let flowBarSig = '';
/** Native BFNOMAD control plane summary from `GET /flow-state?directory=` (panel status line). */
type FlowStateSummary = {
  enabled?: boolean;
  directory?: string;
  active?: {
    runId?: string;
    taskId?: string;
    title?: string;
    taskType?: string;
    riskTier?: string;
    status?: string;
    current?: string | null;
    currentLabel?: string | null;
    reworkCount?: number;
    maxReworks?: number;
    gate?: { nodeId?: string; stage?: string; gate?: string; presenting?: boolean } | null;
    archived?: boolean;
  } | null;
  triage?: { title?: string; raw?: string } | null;
  lastMessage?: { at?: string; text?: string } | null;
  lastError?: { at?: string; where?: string; message?: string } | null;
};
let flowStateInfo: FlowStateSummary | null = null;
let flowStateSig = '';
let flowStateRequestDir = '';
/** In-memory flow-view-only card offsets (never PATCHed as `position`). */
const flowLocalPositions = new Map<string, { x: number; y: number }>();
const FLOW_GAP_Y = 36;

// Pending confirmation rail (left floating card on the canvas).
const RAIL_DISMISS_KEY = 'bp-rail-dismissed';
const dismissedRail = new Set<string>();
let railSignature = '';

// Sidebar modals: project meta edit, new prompt template, shared confirm dialog.
let projectEditDir = '';
let projectEditError: string | null = null;
let templateModalError: string | null = null;
let templateModalBusy = false;
let confirmAction: (() => Promise<void>) | null = null;
let confirmBusy = false;
let confirmError: string | null = null;
let modalTemplateIndex: number | null = null;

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
let inboxRequestSeq = 0;

// Node receipts (答/定) shown in the inbox modal's 「节点收件」 section + counted in the badge.
let receiptCount = 0;
let receiptsList: BpReceipt[] = [];
let receiptsSignature = '';
/** Unsaved reply drafts of 「答」 receipts, keyed by receipt id (survive the 1.5s poll). */
const receiptDrafts = new Map<string, string>();
let receiptsLoading = false;
/** Signature guard for the detail panel's pending-receipts block (keeps typed drafts/focus). */
let detailReceiptsSignature = '';
let detailReceiptsError: string | null = null;

// Pending proposals (Blueprint 2.0): ghost cards on the canvas + the 「方案」 modal.
let proposalsList: BpProposal[] = [];
let proposalsSignature = '';
let proposalsLoading = false;
/**
 * Unsaved per-proposal edit drafts (keyed by proposal id). While a draft exists
 * the poll never resets the editor's inputs; structural actions re-render from
 * this state instead of from the DOM.
 */
type ProposalDraftItem = {
  key: string;
  kind: 'new' | 'edit' | 'delete';
  nodeId?: string;
  nodeNumber?: number;
  name: string;
  type: string;
  description: string;
  after: string;
};
type ProposalDraft = { items: ProposalDraftItem[]; error: string | null; busy: boolean };
const proposalDrafts = new Map<string, ProposalDraft>();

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

// Catalogue auto-retry: a boot-time failure (service still starting) or a cold-directory
// empty result must recover without the user having to open the create modal first.
const CATALOG_RETRY_MS = 1500;
const CATALOG_RETRY_MAX_MS = 15000;
let modelsRetryTimer: number | null = null;
let modelsRetryDelay = CATALOG_RETRY_MS;
let agentsRetryTimer: number | null = null;
let agentsRetryDelay = CATALOG_RETRY_MS;

// Project brief (`.blueprint/项目记忆.md`): top-bar 「项目 brief」 modal.
let briefBusy = false;
let briefDirectory = '';
/**
 * Unsaved brief draft (null = clean). The 1.5s tick never rebuilds this modal,
 * and an in-flight GET /project-memory never overwrites the textarea once
 * `briefDraft` is non-null, so typing is never wiped.
 */
let briefDraft: string | null = null;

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

// Card agent-switch menu (outside nodesEl so the 1.5s poll never destroys it).
let agentMenu: { nodeId: string; el: HTMLDivElement } | null = null;

// Version stack overlay over a card (original 版本叠.js).
type VersionOverlayCard = {
  number: number;
  sessionId?: string | null;
  createdAt?: number | string;
  lastActiveAt?: number | string;
  title?: string;
  current?: boolean;
  fresh?: boolean;
  running?: boolean;
};

type VersionOverlay = {
  nodeId: string;
  nodeTitle: string;
  root: HTMLDivElement;
  stack: HTMLDivElement;
  rail: HTMLDivElement;
  msgEl: HTMLParagraphElement | null;
  versions: VersionOverlayCard[];
  focus: number;
  opened: boolean;
  closing: boolean;
  msg: string;
  used: number | null;
  creating: boolean;
  wheelAcc: number;
  wheelAt: number;
  switchTimer: number;
  switchChain: Promise<void>;
  cardEls: Array<{ el: HTMLDivElement; card: VersionOverlayCard; index: number }>;
  metaEls: Map<number, HTMLParagraphElement | null>;
};

let versionOverlay: VersionOverlay | null = null;
let softNoteEl: HTMLDivElement | null = null;
let softNoteTimer = 0;

// DOM references, filled by buildShell().
let shellEl!: HTMLDivElement;
let liveEl!: HTMLSpanElement;
let liveDot!: HTMLSpanElement;
let liveCountEl!: HTMLSpanElement;
let bannerEl!: HTMLDivElement;
let newBtn!: HTMLButtonElement;
let startAllBtn!: HTMLButtonElement;
let stopAllBtn!: HTMLButtonElement;
let layoutBtn!: HTMLButtonElement;
let flowBtn!: HTMLButtonElement;
let flowBarEl!: HTMLDivElement;
let flowStateEl!: HTMLDivElement;
let trashBtn!: HTMLButtonElement;
let sidebarEl!: HTMLDivElement;
let sidebarListEl!: HTMLDivElement;
let sidebarTemplatesEl!: HTMLDivElement;
let sidebarMoreEl!: HTMLButtonElement;
let logoBtn!: HTMLButtonElement;
let projectToggleBtn!: HTMLButtonElement;
let railEl!: HTMLDivElement;
let railYourEl!: HTMLSpanElement;
let railConfirmEl!: HTMLSpanElement;
let railListEl!: HTMLDivElement;
let projectEditModalEl!: HTMLDivElement;
let projectEditTitleEl!: HTMLDivElement;
let projectEditNameInput!: HTMLInputElement;
let projectEditDescInput!: HTMLTextAreaElement;
let projectEditErrEl!: HTMLDivElement;
let projectEditSaveBtn!: HTMLButtonElement;
let projectEditCancelBtn!: HTMLButtonElement;
let openProjectModalEl!: HTMLDivElement;
let openProjectInput!: HTMLInputElement;
let openProjectErrEl!: HTMLDivElement;
let openProjectCandidatesEl!: HTMLDivElement;
let openProjectOpenBtn!: HTMLButtonElement;
let openProjectCancelBtn!: HTMLButtonElement;
let openProjectBusy = false;
let openProjectError: string | null = null;
let templateModalEl!: HTMLDivElement;
let templateNameInput!: HTMLInputElement;
let templatePromptInput!: HTMLTextAreaElement;
let templateErrEl!: HTMLDivElement;
let templateSaveBtn!: HTMLButtonElement;
let templateCancelBtn!: HTMLButtonElement;
let confirmModalEl!: HTMLDivElement;
let confirmTitleEl!: HTMLDivElement;
let confirmTextEl!: HTMLDivElement;
let confirmErrEl!: HTMLDivElement;
let confirmOkBtn!: HTMLButtonElement;
let confirmCancelBtn!: HTMLButtonElement;

// Flow config modal (sidebar per-project 「配置流程图」 button).
let flowConfigModalEl!: HTMLDivElement;
let flowConfigTitleEl!: HTMLDivElement;
let flowConfigBodyEl!: HTMLDivElement;
let flowConfigErrEl!: HTMLDivElement;
let flowConfigSaveBtn!: HTMLButtonElement;
let flowConfigCancelBtn!: HTMLButtonElement;
type FlowConfigExtraGate = { id: string; label: string; node: string };
type FlowConfigStage = { id: string; label: string; node: string; gate: string; extraGates: FlowConfigExtraGate[] };
type FlowConfigRoute = { id: string; label: string; stages: Set<string>; gates: Set<string> };
type FlowConfigDraft = {
  start: string;
  triage: string;
  stages: FlowConfigStage[];
  reviews: Array<{ node: string; label: string; hint: string }>;
  routes: FlowConfigRoute[];
};
let flowConfigDir = '';
let flowConfigSource: 'file' | 'blueprint-flow' | '' = '';
let flowConfigDraft: FlowConfigDraft | null = null;
let flowConfigBusy = false;
let flowConfigError: string | null = null;
let flowConfigSeq = 0;
let detailEl!: HTMLElement;
let dDot!: HTMLSpanElement;
let dNum!: HTMLSpanElement;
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
let dParentBox!: HTMLDivElement;
let dParentText!: HTMLDivElement;
let dParentRow!: HTMLDivElement;
let dParentSelect!: HTMLSelectElement;
let dParentErrEl!: HTMLDivElement;
let detailParentSig = '';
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
let detailReceiptsEl!: HTMLDivElement;
let detailReceiptsTitleEl!: HTMLDivElement;
let detailReceiptsErrorEl!: HTMLDivElement;
let detailReceiptsListEl!: HTMLDivElement;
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
let modalParentHint!: HTMLDivElement;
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
let receiptsSectionEl!: HTMLDivElement;
let receiptsTitleEl!: HTMLDivElement;
let receiptsListEl!: HTMLDivElement;
let proposalsBtn!: HTMLButtonElement;
let proposalsModalEl!: HTMLDivElement;
let proposalsListEl!: HTMLDivElement;
let proposalsErrorEl!: HTMLDivElement;
let proposalsCloseBtn!: HTMLButtonElement;
let dMetaEl!: HTMLDivElement;
let dDescEl!: HTMLDivElement;
let dLastNoteEl!: HTMLDivElement;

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
/** Optional project brief field of the create modal (written only when the directory has no memory yet). */
let newBriefInput!: HTMLTextAreaElement;

// Project brief modal (top-bar 「项目 brief」 button).
let briefBtn!: HTMLButtonElement;
let briefModalEl!: HTMLDivElement;
let briefDirSelect!: HTMLSelectElement;
let briefInput!: HTMLTextAreaElement;
let briefStatusEl!: HTMLDivElement;
let briefSaveBtn!: HTMLButtonElement;
let briefCloseBtn!: HTMLButtonElement;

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

function iconLabelButton(iconHtml: string, label: string, className: string): HTMLButtonElement {
  const btn = button('', className);
  btn.innerHTML = `<span class="bp-ic" aria-hidden="true">${iconHtml}</span><span class="bp-btn-label"></span>`;
  const labelEl = btn.querySelector<HTMLElement>('.bp-btn-label');
  if (labelEl) labelEl.textContent = label;
  return btn;
}

/** Updates the text of a button built by iconLabelButton() without losing its icon. */
function setBtnLabel(btn: HTMLButtonElement, label: string): void {
  const labelEl = btn.querySelector<HTMLElement>('.bp-btn-label');
  if (labelEl) labelEl.textContent = label;
  else btn.textContent = label;
}

/** Swaps the inline SVG icon of a button built by iconLabelButton(). */
function setBtnIcon(btn: HTMLButtonElement, iconHtml: string): void {
  const iconEl = btn.querySelector<HTMLElement>('.bp-ic');
  if (iconEl) iconEl.innerHTML = iconHtml;
}

/** Reflects `layoutDirection` on the toolbar direction toggle (icon, text, title, aria). */
function syncLayoutButton(): void {
  if (!layoutBtn) return;
  const horizontal = layoutDirection === '横';
  setBtnLabel(layoutBtn, horizontal ? '横排' : '竖排');
  setBtnIcon(layoutBtn, horizontal ? ICON_DIRECTION_H : ICON_DIRECTION_V);
  layoutBtn.title = horizontal
    ? '现在从左往右排，点一下改成从上往下'
    : '现在从上往下排，点一下改成从左往右';
  layoutBtn.setAttribute('aria-label', horizontal ? '改成从上往下排' : '改成从左往右排');
  layoutBtn.setAttribute('aria-pressed', horizontal ? 'true' : 'false');
}

/** Direction toggle: swap horizontal/vertical auto layout, persist, re-render and fit. */
function toggleLayoutDirection(): void {
  layoutDirection = layoutDirection === '横' ? '竖' : '横';
  rememberLayoutDirection(layoutDirection);
  syncLayoutButton();
  nodesSignature = '';
  if (currentState) applyState(currentState);
  else renderCanvas(visibleNodes());
  fitView();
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
  loadDismissedRail();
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

async function call(method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', path: string, body?: unknown): Promise<ApiResult> {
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

  // --- floating canvas toolbar (white icon+label buttons over the canvas)
  const top = div('bp-top bp-float-top');
  logoBtn = button('', 'bp-logo');
  logoBtn.innerHTML = '<span class="bp-logo-b">B</span>';
  logoBtn.title = '展开 / 收起项目侧栏';
  logoBtn.setAttribute('aria-label', '展开或收起项目侧栏');
  projectToggleBtn = iconLabelButton(ICON_PROJECTS, '项目列表', 'bp-float-btn bp-project-toggle');
  projectToggleBtn.title = '展开 / 收起项目侧栏';
  const actions = div('bp-actions');
  newBtn = iconLabelButton(ICON_ADD, '新建独立节点', 'bp-btn bp-btn-primary bp-tool');
  newBtn.title = '新建独立节点';
  briefBtn = iconLabelButton(ICON_BRIEF, '项目 brief', 'bp-btn bp-tool');
  briefBtn.title = '编辑项目的目标、成果和规则（写入 .blueprint/项目记忆.md，节点开场会自动带上）';
  briefBtn.setAttribute('aria-label', '项目 brief');
  startAllBtn = iconLabelButton(ICON_START, '全部启动', 'bp-btn bp-tool');
  startAllBtn.title = '启动当前可见的全部节点';
  stopAllBtn = iconLabelButton(ICON_STOP, '全部停止', 'bp-btn bp-tool');
  stopAllBtn.title = '停止当前可见的全部节点';
  layoutBtn = iconLabelButton(ICON_DIRECTION_H, '横排', 'bp-btn bp-tool');
  syncLayoutButton();
  layoutBtn.addEventListener('click', toggleLayoutDirection);
  flowBtn = iconLabelButton(ICON_FLOW, '流程图', 'bp-btn bp-tool bp-flow-toggle');
  flowBtn.title = '流程图视图：按任务类型与阶段路线查看项目节点（项目有 .blueprint-flow/config.json 流程定义时可用）';
  flowBtn.hidden = true;
  flowBtn.setAttribute('aria-pressed', 'false');
  flowBtn.addEventListener('click', toggleFlowView);
  trashBtn = iconLabelButton(ICON_DELETE, '回收站 (0)', 'bp-btn bp-tool');
  trashBtn.title = '打开回收站';
  proposalsBtn = iconLabelButton(ICON_PROPOSAL, '方案 (0)', 'bp-btn bp-tool');
  proposalsBtn.title = '打开待确认方案（提案节点提出的新建 / 修改 / 删除）';
  inboxBtn = iconLabelButton(ICON_INBOX, '收件箱 (0)', 'bp-btn bp-tool');
  inboxBtn.title = '打开收件箱（待处理的权限/表单与节点收件）';
  settingsBtn = iconLabelButton(ICON_GEAR, '设置', 'bp-btn bp-tool');
  settingsBtn.title = '默认节点类型、默认模型与 prompt 模板';
  settingsBtn.setAttribute('aria-label', '设置');
  liveEl = span('bp-live');
  liveEl.dataset.live = 'false';
  liveDot = span('bp-dot');
  liveDot.dataset.status = 'idle';
  liveCountEl = span('bp-live-count', '0');
  liveEl.append(liveDot, span('bp-live-label', 'LIVE'), liveCountEl);
  actions.append(newBtn, startAllBtn, stopAllBtn, flowBtn, layoutBtn, proposalsBtn, trashBtn, inboxBtn, briefBtn, settingsBtn, liveEl);
  // Native BFNOMAD control plane status line (second row of the top toolbar, only when enabled).
  flowStateEl = div('bp-flow-state');
  flowStateEl.hidden = true;
  top.append(logoBtn, projectToggleBtn, actions, flowStateEl);

  bannerEl = div('bp-banner');
  bannerEl.hidden = true;

  // --- body: project sidebar | detail panel | full-screen canvas
  const body = div('bp-body');
  try {
    if (localStorage.getItem(SIDEBAR_OPEN_KEY) === '0') sidebarOpen = false;
  } catch {
    /* storage unavailable */
  }
  shellEl.classList.toggle('bp-sidebar-collapsed', !sidebarOpen);

  sidebarEl = div('bp-sidebar');
  const sbHead = div('bp-sidebar-head');
  sbHead.append(span('bp-sidebar-title', '项目'));
  const sbClose = iconButton('bp-icon-btn bp-sidebar-close', ICON_CLOSE, '收起项目侧栏', '收起项目侧栏');
  sbClose.addEventListener('click', () => setSidebarOpen(false));
  sbHead.append(sbClose);
  const sbRecent = div('bp-sidebar-section');
  const sbRecentHead = div('bp-sidebar-section-head');
  sbRecentHead.append(div('bp-sidebar-section-title', '最近'));
  const openProjectBtn = button('打开已有项目…', 'bp-sidebar-open-btn');
  openProjectBtn.title = '打开已有项目：输入包含 系统文档\\信息.db 的项目文件夹路径（支持 DSH / 原版 Blueprint 项目）';
  openProjectBtn.setAttribute('aria-label', '打开已有项目');
  openProjectBtn.addEventListener('click', openOpenProjectModal);
  sbRecentHead.append(openProjectBtn);
  sbRecent.append(sbRecentHead);
  sidebarListEl = div('bp-sidebar-list');
  sidebarMoreEl = button('', 'bp-sidebar-more');
  sidebarMoreEl.hidden = true;
  sbRecent.append(sidebarListEl, sidebarMoreEl);
  const sbTemplates = div('bp-sidebar-section bp-sidebar-templates-section');
  sbTemplates.append(div('bp-sidebar-section-title', '模板'));
  sidebarTemplatesEl = div('bp-sidebar-list');
  sbTemplates.append(sidebarTemplatesEl);
  sidebarEl.append(sbHead, sbRecent, sbTemplates);

  detailEl = document.createElement('aside');
  detailEl.className = 'bp-detail';
  detailEl.hidden = true;

  const dHead = div('bp-detail-head');
  const dTitleRow = div('bp-detail-titlerow');
  dNum = span('bp-detail-num', 'N?');
  dTitle = document.createElement('h2');
  dTitle.className = 'bp-detail-title';
  dEdit = iconButton('bp-icon-btn bp-detail-edit-btn', ICON_EDIT, '编辑节点名称与任务描述', '编辑节点');
  dClose = iconButton('bp-icon-btn bp-detail-close', ICON_CLOSE, '关闭详情', '关闭详情');
  dTitleRow.append(dNum, dTitle, dEdit, dClose);
  const dStatusRow = div('bp-detail-statusrow');
  dDot = span('bp-dot');
  dDot.dataset.status = 'idle';
  dStatus = div('bp-detail-status');
  // Number + type line, then the optional description / 近况 lines.
  dMetaEl = div('bp-detail-meta');
  dStatusRow.append(dDot, dStatus, dMetaEl);
  dDescEl = div('bp-detail-desc');
  dDescEl.hidden = true;
  dLastNoteEl = div('bp-detail-lastnote');
  dLastNoteEl.hidden = true;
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

  // Parent-node picker: attach this existing node under another node (or make it a root).
  dParentBox = div('bp-detail-model bp-detail-parent');
  dParentText = div('bp-detail-model-text', '接在谁后面：无（独立节点）');
  dParentRow = div('bp-detail-model-row');
  dParentSelect = document.createElement('select');
  dParentSelect.className = 'bp-input bp-model-select';
  dParentSelect.setAttribute('aria-label', '父节点（接在谁后面）');
  dParentRow.append(dParentSelect);
  dParentErrEl = div('bp-detail-edit-error');
  dParentErrEl.hidden = true;
  dParentBox.append(dParentText, dParentRow, dParentErrEl);
  dParentSelect.addEventListener('change', () => {
    void applyDetailParent();
  });

  const dActions = div('bp-detail-actions');
  dRun = button('运行', 'bp-btn bp-btn-primary bp-sm');
  dStop = button('停止', 'bp-btn bp-sm');
  dDelete = button('删除节点', 'bp-btn bp-btn-danger bp-sm');
  dActions.append(dRun, dStop, dDelete);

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

  // Compact collapsible node-info group (prompt, model, type, parent) keeps
  // the top of the detail panel clean like the original layout.
  const dInfoEl = document.createElement('details');
  dInfoEl.className = 'bp-detail-info';
  const dInfoSummary = document.createElement('summary');
  dInfoSummary.textContent = '节点信息（任务描述 / 模型 / 类型 / 父节点）';
  dInfoEl.append(dInfoSummary, dPrompt, dModelBox, dAgentBox, dParentBox);

  dHead.append(dTitleRow, dStatusRow, dDescEl, dLastNoteEl, dProjectText, dActions, dErrorBar, editBoxEl, deleteConfirmEl, dInfoEl);

  detailReceiptsEl = div('bp-detail-receipts bp-receipts-section');
  detailReceiptsEl.hidden = true;
  detailReceiptsTitleEl = div('bp-inbox-section-title', '待它回话 / 待处理');
  detailReceiptsErrorEl = div('bp-detail-receipts-error');
  detailReceiptsErrorEl.hidden = true;
  detailReceiptsListEl = div('bp-receipts-list');
  detailReceiptsEl.append(detailReceiptsTitleEl, detailReceiptsErrorEl, detailReceiptsListEl);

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
  sendBtn = iconLabelButton(ICON_SEND, '发送', 'bp-btn bp-btn-primary bp-send');
  sendBtn.title = '发送（Ctrl+Enter）';
  composer.append(inputEl, sendBtn);

  detailEl.append(dHead, detailReceiptsEl, pendingEl, messagesEl, liveOutEl, composer);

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

  // Floating confirm rail: 「待你 N · 待确认 K」 + rows, only while something is pending.
  railEl = div('bp-rail');
  railEl.hidden = true;
  const railHead = div('bp-rail-head');
  railYourEl = span('bp-rail-title', '待你 0');
  railConfirmEl = span('bp-rail-title bp-rail-confirm', '待确认 0');
  railHead.append(railYourEl, railConfirmEl);
  railListEl = div('bp-rail-list');
  railEl.append(railHead, railListEl);

  // Zoom controls, bottom-right corner: ＋ 100% － 适应
  zoomEl = div('bp-zoom');
  zoomInBtn = button('+', 'bp-zoom-btn');
  zoomInBtn.title = '放大';
  zoomInBtn.setAttribute('aria-label', '放大画布');
  zoomLabel = span('bp-zoom-label', '100%');
  zoomLabel.title = '双击适应画布';
  zoomOutBtn = button('−', 'bp-zoom-btn');
  zoomOutBtn.title = '缩小';
  zoomOutBtn.setAttribute('aria-label', '缩小画布');
  zoomFitBtn = button('适应', 'bp-zoom-btn bp-zoom-fit');
  zoomFitBtn.title = '缩放到能看全所有节点（已能看全时重置 100%）';
  zoomEl.append(zoomInBtn, zoomLabel, zoomOutBtn, zoomFitBtn);

  // Flow view route switcher (bottom-left while the flow view is active).
  flowBarEl = div('bp-flow-bar');
  flowBarEl.hidden = true;

  emptyEl = div('bp-empty');
  emptyEl.hidden = true;
  const emptyCard = div('bp-empty-card');
  const emptyNew = button('新建独立节点', 'bp-btn bp-btn-primary');
  emptyTitleEl = div('bp-empty-title', '画布还是空的');
  emptySubEl = div('bp-empty-sub', '新建一个节点，把一句话交给一个 agent，让它开始工作。');
  emptyCard.append(emptyTitleEl, emptySubEl, emptyNew);
  emptyEl.append(emptyCard);
  canvasWrap.append(canvasEl, top, railEl, flowBarEl, zoomEl, emptyEl);

  body.append(sidebarEl, detailEl, canvasWrap);

  // --- modal
  modalEl = div('bp-modal-backdrop');
  modalEl.hidden = true;
  const modal = div('bp-modal');
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modalTitleEl = div('bp-modal-title', '新建节点');
  modalTitleEl.id = 'bp-modal-title';
  modalParentHint = div('bp-modal-parent-hint');
  modalParentHint.hidden = true;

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

  newBriefInput = document.createElement('textarea');
  newBriefInput.className = 'bp-textarea bp-new-brief';
  newBriefInput.rows = 2;
  newBriefInput.maxLength = BRIEF_MAX;
  newBriefInput.placeholder = '可选：项目的目标、要交付的成果和规则。仅当所选目录还没有项目记忆时写入，已有内容不会被覆盖。';
  newBriefInput.setAttribute('aria-label', '项目目标 / 规则（brief，可选）');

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
    modalParentHint,
    labeledField('名称', titleInput),
    labeledField('模板', templateSelect),
    labeledField('任务描述', promptInput),
    labeledField('项目目录', dirSelect),
    labeledField('项目目标 / 规则（brief，可选）', newBriefInput),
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
  // 「节点收件」section: pending receipts (答 = reply, 定 = acknowledge).
  receiptsSectionEl = div('bp-receipts-section');
  receiptsTitleEl = div('bp-inbox-section-title', '节点收件（0）');
  receiptsListEl = div('bp-receipts-list');
  receiptsSectionEl.append(receiptsTitleEl, receiptsListEl);
  inboxModal.append(inboxHead, inboxErrorEl, inboxListEl, receiptsSectionEl);
  inboxModalEl.append(inboxModal);

  // --- proposals modal (pending proposals from propose_nodes)
  proposalsModalEl = div('bp-modal-backdrop');
  proposalsModalEl.hidden = true;
  const proposalsModal = div('bp-modal bp-proposals-modal');
  proposalsModal.setAttribute('role', 'dialog');
  proposalsModal.setAttribute('aria-modal', 'true');
  const proposalsHead = div('bp-inbox-head');
  proposalsHead.append(div('bp-modal-title', '待确认方案'));
  proposalsCloseBtn = button('×', 'bp-icon-btn');
  proposalsCloseBtn.title = '关闭待确认方案';
  proposalsCloseBtn.setAttribute('aria-label', '关闭待确认方案');
  proposalsHead.append(proposalsCloseBtn);
  proposalsErrorEl = div('bp-modal-error');
  proposalsErrorEl.hidden = true;
  proposalsListEl = div('bp-proposals-list');
  proposalsModal.append(proposalsHead, proposalsErrorEl, proposalsListEl);
  proposalsModalEl.append(proposalsModal);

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

  // --- project brief modal ('.blueprint/项目记忆.md' editor)
  briefModalEl = div('bp-modal-backdrop');
  briefModalEl.hidden = true;
  const briefModal = div('bp-modal bp-brief-modal');
  briefModal.setAttribute('role', 'dialog');
  briefModal.setAttribute('aria-modal', 'true');
  const briefHead = div('bp-trash-head');
  briefHead.append(div('bp-modal-title', '项目 brief（项目记忆）'));
  briefCloseBtn = button('×', 'bp-icon-btn');
  briefCloseBtn.title = '关闭项目 brief';
  briefCloseBtn.setAttribute('aria-label', '关闭项目 brief');
  briefHead.append(briefCloseBtn);
  briefDirSelect = document.createElement('select');
  briefDirSelect.className = 'bp-input';
  briefDirSelect.setAttribute('aria-label', '选择项目');
  briefInput = document.createElement('textarea');
  briefInput.className = 'bp-textarea bp-brief-textarea';
  briefInput.rows = 10;
  briefInput.maxLength = BRIEF_MAX;
  briefInput.placeholder = '写这个项目的目标、要交付的成果、必须遵守的规则…\n每个节点第一次启动的【开场】会自动带上这份内容。';
  briefInput.setAttribute('aria-label', '项目 brief 内容');
  briefStatusEl = div('bp-brief-status');
  briefStatusEl.hidden = true;
  const briefActions = div('bp-modal-actions');
  briefSaveBtn = button('保存', 'bp-btn bp-btn-primary');
  briefActions.append(briefSaveBtn);
  briefModal.append(
    briefHead,
    labeledField('项目', briefDirSelect),
    div('bp-delete-confirm-hint', '每个节点第一次启动的【开场】会自动带上这份目标、成果和规则；内容保存在所选目录的 .blueprint/项目记忆.md。'),
    labeledField('项目 brief 内容', briefInput),
    briefStatusEl,
    briefActions,
  );
  briefModalEl.append(briefModal);

  // --- project meta edit modal (sidebar ✎)
  projectEditModalEl = div('bp-modal-backdrop');
  projectEditModalEl.hidden = true;
  const projectEditModal = div('bp-modal bp-project-modal');
  projectEditModal.setAttribute('role', 'dialog');
  projectEditModal.setAttribute('aria-modal', 'true');
  const peHead = div('bp-trash-head');
  projectEditTitleEl = div('bp-modal-title', '编辑项目');
  projectEditCancelBtn = iconButton('bp-icon-btn', ICON_CLOSE, '关闭', '关闭编辑项目');
  peHead.append(projectEditTitleEl, projectEditCancelBtn);
  projectEditNameInput = document.createElement('input');
  projectEditNameInput.type = 'text';
  projectEditNameInput.className = 'bp-input';
  projectEditNameInput.maxLength = 80;
  projectEditNameInput.autocomplete = 'off';
  projectEditNameInput.placeholder = '显示名称（留空则用目录名）';
  projectEditDescInput = document.createElement('textarea');
  projectEditDescInput.className = 'bp-textarea';
  projectEditDescInput.rows = 3;
  projectEditDescInput.maxLength = 200;
  projectEditDescInput.placeholder = '项目简介 / 备注（可选，最多 200 字）';
  projectEditErrEl = div('bp-modal-error');
  projectEditErrEl.hidden = true;
  const peActions = div('bp-modal-actions');
  projectEditSaveBtn = button('保存', 'bp-btn bp-btn-primary');
  peActions.append(projectEditSaveBtn);
  projectEditModal.append(
    peHead,
    labeledField('显示名称', projectEditNameInput),
    labeledField('描述', projectEditDescInput),
    projectEditErrEl,
    peActions,
  );
  projectEditModalEl.append(projectEditModal);

  // --- open existing project modal (sidebar 「打开已有项目…」)
  openProjectModalEl = div('bp-modal-backdrop');
  openProjectModalEl.hidden = true;
  const openProjectModal = div('bp-modal bp-project-modal');
  openProjectModal.setAttribute('role', 'dialog');
  openProjectModal.setAttribute('aria-modal', 'true');
  const opHead = div('bp-trash-head');
  opHead.append(div('bp-modal-title', '打开已有项目'));
  openProjectCancelBtn = iconButton('bp-icon-btn', ICON_CLOSE, '关闭', '关闭打开项目');
  opHead.append(openProjectCancelBtn);
  openProjectInput = document.createElement('input');
  openProjectInput.type = 'text';
  openProjectInput.className = 'bp-input';
  openProjectInput.maxLength = 500;
  openProjectInput.autocomplete = 'off';
  openProjectInput.spellcheck = false;
  openProjectInput.placeholder = '项目文件夹绝对路径（例如 D:\\…\\projects\\Blueprint Flow V2）';
  openProjectInput.setAttribute('aria-label', '项目文件夹路径');
  openProjectCandidatesEl = div('bp-open-project-candidates');
  openProjectCandidatesEl.hidden = true;
  openProjectErrEl = div('bp-modal-error');
  openProjectErrEl.hidden = true;
  const opActions = div('bp-modal-actions');
  openProjectOpenBtn = button('打开', 'bp-btn bp-btn-primary');
  opActions.append(openProjectOpenBtn);
  openProjectModal.append(
    opHead,
    labeledField('项目文件夹路径', openProjectInput),
    div('bp-delete-confirm-hint', '选择包含 系统文档\\信息.db 的项目根目录（DSH / 原版 Blueprint 项目也可直接打开）。打开只登记项目，不会自动启动会话或改动已有节点数据。'),
    openProjectCandidatesEl,
    openProjectErrEl,
    opActions,
  );
  openProjectModalEl.append(openProjectModal);

  // --- new prompt template modal (sidebar 「+ 新建模板」)
  templateModalEl = div('bp-modal-backdrop');
  templateModalEl.hidden = true;
  const templateModal = div('bp-modal bp-template-modal');
  templateModal.setAttribute('role', 'dialog');
  templateModal.setAttribute('aria-modal', 'true');
  const tplHead = div('bp-trash-head');
  tplHead.append(div('bp-modal-title', '新建模板'));
  templateCancelBtn = iconButton('bp-icon-btn', ICON_CLOSE, '关闭', '关闭新建模板');
  tplHead.append(templateCancelBtn);
  templateNameInput = document.createElement('input');
  templateNameInput.type = 'text';
  templateNameInput.className = 'bp-input';
  templateNameInput.maxLength = 80;
  templateNameInput.autocomplete = 'off';
  templateNameInput.placeholder = '模板名称';
  templatePromptInput = document.createElement('textarea');
  templatePromptInput.className = 'bp-textarea';
  templatePromptInput.rows = 5;
  templatePromptInput.placeholder = '模板内容：新建节点选中后会原样填入「任务描述」，仍可修改';
  templateErrEl = div('bp-modal-error');
  templateErrEl.hidden = true;
  const tplActions = div('bp-modal-actions');
  templateSaveBtn = button('保存', 'bp-btn bp-btn-primary');
  tplActions.append(templateSaveBtn);
  templateModal.append(
    tplHead,
    labeledField('模板名称', templateNameInput),
    labeledField('模板内容', templatePromptInput),
    templateErrEl,
    tplActions,
  );
  templateModalEl.append(templateModal);

  // --- shared confirm dialog (delete project / delete template)
  confirmModalEl = div('bp-modal-backdrop');
  confirmModalEl.hidden = true;
  const confirmModal = div('bp-modal bp-confirm-modal');
  confirmModal.setAttribute('role', 'dialog');
  confirmModal.setAttribute('aria-modal', 'true');
  const cfHead = div('bp-trash-head');
  confirmTitleEl = div('bp-modal-title', '确认');
  confirmCancelBtn = iconButton('bp-icon-btn', ICON_CLOSE, '关闭', '取消');
  cfHead.append(confirmTitleEl, confirmCancelBtn);
  confirmTextEl = div('bp-confirm-text');
  confirmErrEl = div('bp-modal-error');
  confirmErrEl.hidden = true;
  const cfActions = div('bp-modal-actions');
  confirmOkBtn = button('确认', 'bp-btn bp-btn-danger');
  cfActions.append(confirmOkBtn);
  confirmModal.append(cfHead, confirmTextEl, confirmErrEl, cfActions);
  confirmModalEl.append(confirmModal);

  // --- flow config modal (sidebar per-project 「配置流程图」 button)
  flowConfigModalEl = div('bp-modal-backdrop');
  flowConfigModalEl.hidden = true;
  const flowConfigModal = div('bp-modal bp-flow-config-modal');
  flowConfigModal.setAttribute('role', 'dialog');
  flowConfigModal.setAttribute('aria-modal', 'true');
  const fcHead = div('bp-trash-head');
  flowConfigTitleEl = div('bp-modal-title', '配置流程图');
  flowConfigCancelBtn = iconButton('bp-icon-btn', ICON_CLOSE, '关闭', '关闭流程图配置');
  fcHead.append(flowConfigTitleEl, flowConfigCancelBtn);
  flowConfigBodyEl = div('bp-flow-config-body');
  flowConfigErrEl = div('bp-modal-error');
  flowConfigErrEl.hidden = true;
  const fcActions = div('bp-modal-actions');
  flowConfigSaveBtn = button('保存', 'bp-btn bp-btn-primary');
  fcActions.append(flowConfigSaveBtn);
  flowConfigModal.append(fcHead, flowConfigBodyEl, flowConfigErrEl, fcActions);
  flowConfigModalEl.append(flowConfigModal);

  shellEl.append(
    bannerEl,
    body,
    modalEl,
    trashModalEl,
    inboxModalEl,
    proposalsModalEl,
    settingsModalEl,
    briefModalEl,
    projectEditModalEl,
    openProjectModalEl,
    templateModalEl,
    confirmModalEl,
    flowConfigModalEl,
  );
  root.replaceChildren(shellEl);

  bindEvents(emptyNew);
  applyViewTransform();
}

function bindEvents(emptyNew: HTMLButtonElement): void {
  newBtn.addEventListener('click', () => openModal());
  emptyNew.addEventListener('click', () => openModal());
  logoBtn.addEventListener('click', () => setSidebarOpen(!sidebarOpen));
  projectToggleBtn.addEventListener('click', () => setSidebarOpen(!sidebarOpen));
  sidebarMoreEl.addEventListener('click', () => {
    sidebarExpanded = !sidebarExpanded;
    sidebarSignature = '';
    renderSidebar();
  });
  startAllBtn.addEventListener('click', () => void bulkAction('start-all'));
  stopAllBtn.addEventListener('click', () => void bulkAction('stop-all'));

  // project edit modal
  projectEditCancelBtn.addEventListener('click', closeProjectEdit);
  projectEditSaveBtn.addEventListener('click', () => void saveProjectEdit());
  projectEditModalEl.addEventListener('mousedown', (event) => {
    if (event.target === projectEditModalEl && !pending.has('project-meta')) closeProjectEdit();
  });
  projectEditNameInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      void saveProjectEdit();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeProjectEdit();
    }
  });
  projectEditDescInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      void saveProjectEdit();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeProjectEdit();
    }
  });

  // open existing project modal
  openProjectCancelBtn.addEventListener('click', () => closeOpenProjectModal());
  openProjectOpenBtn.addEventListener('click', () => void submitOpenProject());
  openProjectModalEl.addEventListener('mousedown', (event) => {
    if (event.target === openProjectModalEl && !openProjectBusy) closeOpenProjectModal();
  });
  openProjectInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      void submitOpenProject();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeOpenProjectModal();
    }
  });

  // new template modal
  templateCancelBtn.addEventListener('click', closeTemplateModal);
  templateModalEl.addEventListener('mousedown', (event) => {
    if (event.target === templateModalEl && !templateModalBusy) closeTemplateModal();
  });
  templateSaveBtn.addEventListener('click', () => void saveNewTemplate());
  templateNameInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      void saveNewTemplate();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeTemplateModal();
    }
  });
  templatePromptInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      void saveNewTemplate();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeTemplateModal();
    }
  });

  // flow config modal (per-project flow definition editor)
  flowConfigCancelBtn.addEventListener('click', closeFlowConfig);
  flowConfigSaveBtn.addEventListener('click', () => void saveFlowConfig());
  flowConfigModalEl.addEventListener('mousedown', (event) => {
    if (event.target === flowConfigModalEl && !flowConfigBusy) closeFlowConfig();
  });

  // shared confirm dialog
  confirmCancelBtn.addEventListener('click', closeConfirm);
  confirmModalEl.addEventListener('mousedown', (event) => {
    if (event.target === confirmModalEl && !confirmBusy) closeConfirm();
  });
  confirmOkBtn.addEventListener('click', () => void runConfirmAction());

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
  proposalsBtn.addEventListener('click', openProposals);
  proposalsCloseBtn.addEventListener('click', closeProposals);
  proposalsModalEl.addEventListener('mousedown', (event) => {
    if (event.target === proposalsModalEl) closeProposals();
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
    // Ghost cards of pending proposals (no data-node-id: never selectable/draggable)
    // just open the proposals modal.
    const ghost = target.closest<HTMLElement>('[data-proposal-id]');
    if (ghost && !target.closest('[data-node-id]')) {
      openProposals();
      return;
    }
    const card = target.closest<HTMLElement>('[data-node-id]');
    const nodeId = card?.dataset.nodeId;
    if (!nodeId) return;
    const actionBtn = target.closest<HTMLElement>('[data-action]');
    if (actionBtn) {
      const action = actionBtn.dataset.action;
      const node = currentState?.nodes.find((item) => item.id === nodeId);
      if (action === 'run') void nodeAction(nodeId, 'run');
      else if (action === 'stop') void nodeAction(nodeId, 'stop');
      else if (action === 'flag') void cycleNodeFlag(nodeId);
      else if (action === 'delete') void doDelete(nodeId, false);
      else if (action === 'switch-agent') openAgentMenu(nodeId, actionBtn);
      else if (action === 'versions') openVersionOverlay(nodeId);
      else if (action === 'add-child') openModal({ parentId: nodeId, directory: node?.directory ?? null });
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
  zoomLabel.addEventListener('dblclick', () => fitView());
  window.addEventListener('resize', () => positionConfirmRail());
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
  // --- project brief modal
  briefBtn.addEventListener('click', () => void openBrief());
  briefCloseBtn.addEventListener('click', closeBrief);
  briefSaveBtn.addEventListener('click', () => void saveBrief());
  briefDirSelect.addEventListener('change', () => void selectBriefDirectory(briefDirSelect.value));
  briefInput.addEventListener('input', () => {
    briefDraft = briefInput.value;
    setBriefStatus(null);
  });
  briefModalEl.addEventListener('mousedown', (event) => {
    if (event.target === briefModalEl) closeBrief();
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
    } else if (event.key === 'Escape' && !proposalsModalEl.hidden) {
      event.preventDefault();
      closeProposals();
    } else if (event.key === 'Escape' && !settingsModalEl.hidden) {
      event.preventDefault();
      closeSettings();
    } else if (event.key === 'Escape' && !briefModalEl.hidden) {
      event.preventDefault();
      closeBrief();
    } else if (event.key === 'Escape' && !projectEditModalEl.hidden) {
      event.preventDefault();
      if (!pending.has('project-meta')) closeProjectEdit();
    } else if (event.key === 'Escape' && !openProjectModalEl.hidden) {
      event.preventDefault();
      if (!openProjectBusy) closeOpenProjectModal();
    } else if (event.key === 'Escape' && !templateModalEl.hidden) {
      event.preventDefault();
      if (!templateModalBusy) closeTemplateModal();
    } else if (event.key === 'Escape' && !confirmModalEl.hidden) {
      event.preventDefault();
      if (!confirmBusy) closeConfirm();
    } else if (event.key === 'Escape' && !flowConfigModalEl.hidden) {
      event.preventDefault();
      if (!flowConfigBusy) closeFlowConfig();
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
        ...(typeof res.json.inboxCount === 'number' ? { inboxCount: res.json.inboxCount as number } : {}),
        ...(typeof res.json.receiptCount === 'number' ? { receiptCount: res.json.receiptCount as number } : {}),
      });
    } else {
      const errBody = (res.json ?? {}) as ErrBody;
      setStateError(`读取状态失败：${errText(errBody, res.status)}`);
      if (Array.isArray(errBody.nodes)) {
        applyState({
          nodes: errBody.nodes as BpNode[],
          liveCount: typeof errBody.liveCount === 'number' ? errBody.liveCount : 0,
          ...(typeof (res.json ?? {}).trashCount === 'number' ? { trashCount: res.json.trashCount as number } : {}),
          ...(typeof (res.json ?? {}).inboxCount === 'number' ? { inboxCount: res.json.inboxCount as number } : {}),
          ...(typeof (res.json ?? {}).receiptCount === 'number' ? { receiptCount: res.json.receiptCount as number } : {}),
        });
      }
    }
    if (selectedId) {
      await refreshMessages(selectedId);
      const selNode = currentState?.nodes.find((node) => node.id === selectedId);
      if (selNode && (selNode.pendingCount ?? 0) > 0) await refreshPending(selectedId);
      else clearPendingItems();
      await refreshReceipts();
    }
    // Inbox + receipts refresh every tick: the floating confirm rail and the
    // inbox badge both need the full pending lists even without a selection.
    void loadInbox();
    // Pending proposals (cheap local endpoint; signature-guarded inside applyProposals).
    void loadProposals();
    // Project list for the sidebar and the create modal (cheap local endpoint;
    // re-render is signature-guarded inside loadProjects).
    void loadProjects(true);
    // Native BFNOMAD control plane summary for the current project (signature-guarded).
    void loadFlowState();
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
  if (typeof state.inboxCount === 'number') inboxCount = state.inboxCount;
  if (typeof state.receiptCount === 'number') receiptCount = state.receiptCount;
  updateInboxButton();

  // Rebuild the sidebar list first: it may reset a filter whose project no
  // longer exists, and the canvas below must render with that.
  renderSidebar();
  // Keep the flow definition in sync with the project filter (deduped; also
  // falls back to the canvas when the new project has no flow definition).
  const leftFlow = syncFlowForProject();
  const filtered = visibleNodes();
  if (agentMenu && !filtered.some((node) => node.id === agentMenu!.nodeId)) closeAgentMenu();
  if (versionOverlay && !filtered.some((node) => node.id === versionOverlay!.nodeId)) {
    void closeVersionOverlay(true);
  }

  if (selectedId && !state.nodes.some((node) => node.id === selectedId)) {
    clearSelection();
  } else if (selectedId && !filtered.some((node) => node.id === selectedId)) {
    // Selected node exists but is hidden by the project filter: drop the
    // selection so the detail panel never shows a node outside the view.
    clearSelection();
  }

  const hasNodes = filtered.length > 0 || flowMode();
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
  renderConfirmRail();
  // Fell back from the flow view to the canvas (project switch): re-fit it.
  if (leftFlow) fitView();
}

/** Nodes visible on the canvas after the top-bar project filter. */
function visibleNodes(): BpNode[] {
  const nodes = currentState?.nodes ?? [];
  if (!projectFilter) return nodes;
  // Legacy nodes without a stored directory were created in the default one.
  return nodes.filter((node) => (node.directory ?? DEFAULT_DIR_FALLBACK) === projectFilter);
}

// ---------------------------------------------------------------------------
// Project sidebar (image 1 style): recent projects + templates
// ---------------------------------------------------------------------------

function setSidebarOpen(open: boolean): void {
  sidebarOpen = open;
  if (shellEl) shellEl.classList.toggle('bp-sidebar-collapsed', !open);
  try {
    localStorage.setItem(SIDEBAR_OPEN_KEY, open ? '1' : '0');
  } catch {
    /* storage unavailable */
  }
  sidebarSignature = '';
  renderSidebar();
}

function projectDisplayName(project: BpProject): string {
  return (project.displayName || project.name || directoryBasename(project.directory)).trim();
}

function projectSubtitle(project: BpProject): string {
  const desc = (project.description ?? '').trim();
  if (desc) return desc;
  return project.directory;
}

function sidebarProjectList(): BpProject[] {
  const list = Array.isArray(projects) ? [...projects] : [];
  if (directory && !list.some((project) => project.directory === directory)) {
    list.push({ directory, name: directoryBasename(directory), displayName: directoryBasename(directory), description: '', starred: false, nodeCount: 0 });
  }
  return list;
}

function selectProjectFilter(dir: string): void {
  projectFilter = dir;
  projectSelectSig = '';
  sidebarSignature = '';
  clearPendingListsForFilterChange();
  if (currentState) applyState(currentState);
  else {
    renderSidebar();
    syncFlowForProject();
  }
  void loadInbox();
  if (dir) {
    void call('PATCH', '/projects', { directory: dir, touch: true })
      .then(() => loadProjects(true))
      .catch(() => undefined);
  }
  if (typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 760px)').matches) {
    setSidebarOpen(false);
  }
}

function templateFirstLine(prompt: string): string {
  const line = String(prompt ?? '')
    .split(/\r?\n/)
    .map((part) => part.trim())
    .find(Boolean) ?? '';
  return line.length > 48 ? `${line.slice(0, 48)}…` : line || '（空模板）';
}

/**
 * Rebuilds the sidebar from `GET /projects` + `settings.templates`, guarded by
 * a signature so the 1.5s poll never rebuilds unchanged DOM. A filter whose
 * project disappeared resets to 「全部项目」.
 */
function renderSidebar(): void {
  if (!sidebarListEl || !sidebarEl) return;
  const list = sidebarProjectList();
  if (projectFilter && !list.some((project) => project.directory === projectFilter)) {
    projectFilter = '';
  }
  const templates = settings?.templates ?? [];
  const totalNodesForSig = (currentState?.nodes ?? []).length;
  const sig = JSON.stringify([list, directory, projectFilter, sidebarExpanded, templates, totalNodesForSig]);
  if (sig === sidebarSignature) return;
  sidebarSignature = sig;

  // --- recent projects
  sidebarListEl.replaceChildren();
  const allRow = div('bp-sidebar-item bp-sidebar-all' + (projectFilter === '' ? ' is-active' : ''));
  const allMain = button('', 'bp-sidebar-item-main');
  allMain.append(span('bp-sidebar-item-name', '全部项目'));
  const totalNodes = (currentState?.nodes ?? []).length;
  allMain.append(span('bp-sidebar-item-sub', `${totalNodes} 个节点`));
  allMain.addEventListener('click', () => selectProjectFilter(''));
  allRow.append(allMain);

  const limit = SIDEBAR_PROJECT_LIMIT;
  const shown = sidebarExpanded ? list : list.slice(0, limit);
  if (list.length > 0) sidebarListEl.append(allRow);
  else sidebarListEl.append(allRow);

  for (const project of shown) {
    const display = projectDisplayName(project);
    const row = div('bp-sidebar-item' + (projectFilter === project.directory ? ' is-active' : ''));
    row.title = project.directory;
    const main = button('', 'bp-sidebar-item-main');
    const nameEl = span('bp-sidebar-item-name', display);
    const subEl = span('bp-sidebar-item-sub', `${projectSubtitle(project)}${project.nodeCount > 0 ? ` · ${project.nodeCount}` : ''}`);
    main.append(nameEl, subEl);
    main.addEventListener('click', () => selectProjectFilter(project.directory));
    const ops = div('bp-sidebar-item-ops');
    const editBtn = iconButton('bp-side-op', ICON_EDIT, `编辑项目「${display}」`, `编辑项目 ${display}`);
    editBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      openProjectEdit(project);
    });
    const starred = project.starred === true;
    const starBtn = iconButton(
      'bp-side-op bp-side-star' + (starred ? ' is-on' : ''),
      starred ? ICON_STAR_ON : ICON_STAR,
      starred ? `取消星标「${display}」` : `给「${display}」加星标`,
      starred ? '取消星标' : '设为星标',
    );
    starBtn.setAttribute('aria-pressed', starred ? 'true' : 'false');
    starBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      void toggleProjectStar(project);
    });
    const delBtn = iconButton('bp-side-op bp-side-op-danger', ICON_DELETE, `删除项目「${display}」`, `删除项目 ${display}`);
    delBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      askDeleteProject(project);
    });
    const flowCfgBtn = iconButton('bp-side-op', ICON_FLOW, `配置流程图「${display}」`, `配置流程图 ${display}`);
    flowCfgBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      void openFlowConfig(project.directory);
    });
    ops.append(flowCfgBtn, editBtn, starBtn, delBtn);
    row.append(main, ops);
    sidebarListEl.append(row);
  }

  if (list.length > limit) {
    sidebarMoreEl.hidden = false;
    sidebarMoreEl.textContent = sidebarExpanded ? '收起' : `还有 ${list.length - limit} 个`;
    sidebarMoreEl.title = sidebarExpanded ? '收起项目列表' : `展开其余 ${list.length - limit} 个项目`;
  } else {
    sidebarMoreEl.hidden = true;
    sidebarMoreEl.textContent = '';
  }

  // --- templates
  sidebarTemplatesEl.replaceChildren();
  const addCard = button('', 'bp-template-card bp-template-add');
  addCard.innerHTML = '<span class="bp-template-add-plus">＋</span><span>新建模板</span>';
  addCard.title = '新建一个 prompt 模板（保存在设置里）';
  addCard.addEventListener('click', openTemplateModal);
  sidebarTemplatesEl.append(addCard);
  if (templates.length === 0) {
    sidebarTemplatesEl.append(div('bp-sidebar-empty', '还没有模板'));
  } else {
    templates.forEach((template, index) => {
      const card = div('bp-template-card');
      const main = button('', 'bp-template-card-main');
      main.append(span('bp-template-card-name', template.name), span('bp-template-card-sub', templateFirstLine(template.prompt)));
      main.title = `${template.name}\n— 点击用这个模板新建独立节点`;
      main.addEventListener('click', () => {
        openModal({ directory: projectFilter || null, templateIndex: index });
      });
      const ops = div('bp-sidebar-item-ops');
      const editBtn = iconButton('bp-side-op', ICON_EDIT, `编辑模板「${template.name}」（打开设置）`, `编辑模板 ${template.name}`);
      editBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        void openSettings();
      });
      const delBtn = iconButton('bp-side-op bp-side-op-danger', ICON_DELETE, `删除模板「${template.name}」`, `删除模板 ${template.name}`);
      delBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        askDeleteTemplate(index, template.name);
      });
      ops.append(editBtn, delBtn);
      card.append(main, ops);
      sidebarTemplatesEl.append(card);
    });
  }
}

function openProjectEdit(project: BpProject): void {
  projectEditDir = project.directory;
  projectEditError = null;
  projectEditTitleEl.textContent = `编辑项目 · ${project.name}`;
  projectEditNameInput.value = project.displayName && project.displayName !== project.name ? project.displayName : (project.displayName || project.name);
  projectEditDescInput.value = project.description ?? '';
  projectEditErrEl.hidden = true;
  projectEditErrEl.textContent = '';
  projectEditModalEl.hidden = false;
  window.setTimeout(() => projectEditNameInput.focus(), 0);
}

function closeProjectEdit(): void {
  if (pending.has('project-meta')) return;
  projectEditModalEl.hidden = true;
  projectEditError = null;
  projectEditErrEl.hidden = true;
}

async function saveProjectEdit(): Promise<void> {
  if (pending.has('project-meta') || !projectEditDir) return;
  const name = projectEditNameInput.value.trim();
  const desc = projectEditDescInput.value.trim();
  if (name.length > 80) {
    projectEditError = '显示名称不能超过 80 字';
  } else if (desc.length > 200) {
    projectEditError = '描述不能超过 200 字';
  } else {
    projectEditError = null;
  }
  if (projectEditError) {
    projectEditErrEl.textContent = projectEditError;
    projectEditErrEl.hidden = false;
    return;
  }
  const dir = projectEditDir;
  pending.add('project-meta');
  projectEditSaveBtn.disabled = true;
  projectEditSaveBtn.textContent = '保存中…';
  try {
    const res = await call('PATCH', '/projects', { directory: dir, displayName: name || null, description: desc || null });
    if (res.status >= 200 && res.status < 300) {
      pending.delete('project-meta');
      projectEditModalEl.hidden = true;
      await loadProjects(true);
      sidebarSignature = '';
      renderSidebar();
      showNotice('项目信息已保存', 'ok', 3000);
      return;
    }
    projectEditError = `保存失败：${errText((res.json ?? {}) as ErrBody, res.status)}`;
  } catch (error) {
    projectEditError = `保存失败：${describeError(error)}`;
  } finally {
    pending.delete('project-meta');
    projectEditSaveBtn.disabled = false;
    projectEditSaveBtn.textContent = '保存';
  }
  projectEditErrEl.textContent = projectEditError ?? '';
  projectEditErrEl.hidden = !projectEditError;
}

async function toggleProjectStar(project: BpProject): Promise<void> {
  const next = !(project.starred === true);
  try {
    const res = await call('PATCH', '/projects', { directory: project.directory, starred: next });
    if (res.status >= 200 && res.status < 300) {
      await loadProjects(true);
      sidebarSignature = '';
      renderSidebar();
    } else {
      showNotice(`星标失败：${errText((res.json ?? {}) as ErrBody, res.status)}`, 'error');
    }
  } catch (error) {
    showNotice(`星标失败：${describeError(error)}`, 'error');
  }
}

// --- open existing project modal -------------------------------------------

function setOpenProjectError(text: string | null): void {
  openProjectError = text;
  if (!openProjectErrEl) return;
  openProjectErrEl.textContent = text ?? '';
  openProjectErrEl.hidden = !text;
}

function openOpenProjectModal(): void {
  openProjectBusy = false;
  setOpenProjectError(null);
  openProjectInput.value = '';
  openProjectCandidatesEl.hidden = true;
  openProjectCandidatesEl.replaceChildren();
  openProjectOpenBtn.disabled = false;
  openProjectOpenBtn.textContent = '打开';
  openProjectModalEl.hidden = false;
  window.setTimeout(() => openProjectInput.focus(), 0);
  void loadDshProjectCandidates();
}

function closeOpenProjectModal(): void {
  if (openProjectBusy) return;
  openProjectModalEl.hidden = true;
  setOpenProjectError(null);
}

/** Optional: candidates discovered from ~/.dsh/blueprint/项目存储.json (read-only, best effort). */
async function loadDshProjectCandidates(): Promise<void> {
  try {
    const res = await call('GET', '/projects/dsh');
    if (!openProjectModalEl || openProjectModalEl.hidden) return;
    const candidates = res.status >= 200 && res.status < 300 && Array.isArray(res.json?.candidates)
      ? (res.json.candidates as Array<{ directory?: unknown; name?: unknown; registered?: unknown }>)
      : [];
    openProjectCandidatesEl.replaceChildren();
    if (candidates.length === 0) {
      openProjectCandidatesEl.hidden = true;
      return;
    }
    openProjectCandidatesEl.hidden = false;
    openProjectCandidatesEl.append(div('bp-delete-confirm-hint', '在 DSH 项目存储里找到的项目（点击填入路径）：'));
    for (const candidate of candidates) {
      const dir = typeof candidate.directory === 'string' ? candidate.directory : '';
      if (!dir) continue;
      const name = typeof candidate.name === 'string' && candidate.name ? candidate.name : directoryBasename(dir);
      const item = button(`${name} — ${dir}`, 'bp-open-project-candidate');
      item.title = candidate.registered === true ? `已登记的项目：${dir}` : `填入路径：${dir}`;
      item.addEventListener('click', () => {
        openProjectInput.value = dir;
        openProjectInput.focus();
      });
      openProjectCandidatesEl.append(item);
    }
  } catch {
    /* discovery is optional; the plain path input still works */
  }
}

async function submitOpenProject(): Promise<void> {
  if (openProjectBusy) return;
  const dir = openProjectInput.value.trim();
  if (!dir) {
    setOpenProjectError('请输入项目文件夹路径');
    return;
  }
  openProjectBusy = true;
  openProjectOpenBtn.disabled = true;
  openProjectOpenBtn.textContent = '打开中…';
  setOpenProjectError(null);
  try {
    const res = await call('POST', '/projects/open', { directory: dir });
    if (res.status >= 200 && res.status < 300 && res.json?.ok === true && res.json?.project) {
      const opened = res.json.project as BpProject;
      await loadProjects(true);
      const listed = Array.isArray(projects) && projects.some((project) => project.directory === opened.directory);
      projectFilter = listed ? opened.directory : '';
      projectSelectSig = '';
      sidebarSignature = '';
      clearPendingListsForFilterChange();
      void loadInbox();
      openProjectBusy = false;
      openProjectModalEl.hidden = true;
      setOpenProjectError(null);
      if (currentState) applyState(currentState);
      else renderSidebar();
      void tick();
      showNotice(`已打开项目「${projectDisplayName(opened)}」`, 'ok', 3000);
      return;
    }
    setOpenProjectError(`打开失败：${errText((res.json ?? {}) as ErrBody, res.status)}`);
  } catch (error) {
    setOpenProjectError(`打开失败：${describeError(error)}`);
  } finally {
    openProjectBusy = false;
    openProjectOpenBtn.disabled = false;
    openProjectOpenBtn.textContent = '打开';
  }
}

function askDeleteProject(project: BpProject): void {
  const display = projectDisplayName(project);
  const dir = project.directory;
  openConfirm({
    title: '删除项目',
    text: `删除项目「${display}」会把项目下 ${project.nodeCount} 个节点移入回收站，并同时删除该项目的 OpenCode 会话（节点会话与项目父会话）；不删除磁盘文件。回收站里的节点可恢复，但恢复后需要重新开始会话（会新建项目父会话与节点会话）。`,
    confirmLabel: '删除项目与会话',
    danger: true,
    action: async () => {
      const res = await call('DELETE', '/projects', { directory: dir });
      if (!(res.status >= 200 && res.status < 300)) {
        throw new Error(errText((res.json ?? {}) as ErrBody, res.status));
      }
      if (projectFilter === dir) {
        projectFilter = '';
        clearPendingListsForFilterChange();
        void loadInbox();
      }
      await loadProjects(true);
      sidebarSignature = '';
      renderSidebar();
      void tick();
      showNotice(`已移除 ${res.json?.removed ?? 0} 个节点到回收站`, 'ok', 4000);
    },
  });
}

// --- template modal ---------------------------------------------------------

function openTemplateModal(): void {
  templateModalError = null;
  templateModalBusy = false;
  templateNameInput.value = '';
  templatePromptInput.value = '';
  templateErrEl.hidden = true;
  templateErrEl.textContent = '';
  templateSaveBtn.disabled = false;
  templateSaveBtn.textContent = '保存';
  templateCancelBtn.disabled = false;
  templateModalEl.hidden = false;
  window.setTimeout(() => templateNameInput.focus(), 0);
}

function closeTemplateModal(): void {
  if (templateModalBusy) return;
  templateModalEl.hidden = true;
  templateModalError = null;
}

async function saveNewTemplate(): Promise<void> {
  if (templateModalBusy) return;
  const name = templateNameInput.value.trim();
  const prompt = templatePromptInput.value.trim();
  const fail = (text: string): void => {
    templateModalError = text;
    templateErrEl.textContent = text;
    templateErrEl.hidden = false;
  };
  if (!name) return fail('模板名称不能为空');
  if (name.length > 80) return fail('模板名称不能超过 80 字');
  if (!prompt) return fail('模板内容不能为空');
  templateModalBusy = true;
  templateSaveBtn.disabled = true;
  templateCancelBtn.disabled = true;
  templateErrEl.hidden = true;
  try {
    if (!settings) await loadSettings(true);
    const current = settings?.templates ?? [];
    if (current.length >= MAX_TEMPLATES) {
      templateModalBusy = false;
      templateSaveBtn.disabled = false;
      templateCancelBtn.disabled = false;
      return fail(`模板最多 ${MAX_TEMPLATES} 条`);
    }
    const next = [...current.map((item) => ({ ...item })), { name, prompt }];
    const res = await call('PATCH', '/settings', { templates: next });
    if (res.status >= 200 && res.status < 300 && res.json?.settings && typeof res.json.settings === 'object') {
      settings = normalizeSettings(res.json.settings);
      templateModalBusy = false;
      templateModalEl.hidden = true;
      sidebarSignature = '';
      renderSidebar();
      showNotice('模板已保存', 'ok', 3000);
      return;
    }
    fail(`保存失败：${errText((res.json ?? {}) as ErrBody, res.status)}`);
  } catch (error) {
    fail(`保存失败：${describeError(error)}`);
  } finally {
    templateModalBusy = false;
    templateSaveBtn.disabled = false;
    templateSaveBtn.textContent = '保存';
    templateCancelBtn.disabled = false;
  }
}

function askDeleteTemplate(index: number, name: string): void {
  openConfirm({
    title: '删除模板',
    text: `确定删除模板「${name}」吗？删除后新建节点时将不再能选择这个模板。`,
    confirmLabel: '删除模板',
    danger: true,
    action: async () => {
      const current = settings?.templates ?? [];
      const next = current.filter((_, i) => i !== index).map((item) => ({ ...item }));
      const res = await call('PATCH', '/settings', { templates: next });
      if (!(res.status >= 200 && res.status < 300 && res.json?.settings && typeof res.json.settings === 'object')) {
        throw new Error(errText((res.json ?? {}) as ErrBody, res.status));
      }
      settings = normalizeSettings(res.json.settings);
      sidebarSignature = '';
      renderSidebar();
      showNotice(`模板「${name}」已删除`, 'ok', 3000);
    },
  });
}

// --- shared confirm dialog --------------------------------------------------

function openConfirm(options: { title: string; text: string; confirmLabel?: string; danger?: boolean; action: () => Promise<void> }): void {
  confirmAction = options.action;
  confirmBusy = false;
  confirmError = null;
  confirmTitleEl.textContent = options.title;
  confirmTextEl.textContent = options.text;
  confirmOkBtn.textContent = options.confirmLabel ?? '确认';
  confirmOkBtn.className = options.danger === false ? 'bp-btn bp-btn-primary' : 'bp-btn bp-btn-danger';
  confirmOkBtn.disabled = false;
  confirmCancelBtn.disabled = false;
  confirmErrEl.hidden = true;
  confirmErrEl.textContent = '';
  confirmModalEl.hidden = false;
}

function closeConfirm(): void {
  if (confirmBusy) return;
  confirmAction = null;
  confirmModalEl.hidden = true;
}

async function runConfirmAction(): Promise<void> {
  if (confirmBusy || !confirmAction) return;
  const action = confirmAction;
  confirmBusy = true;
  confirmOkBtn.disabled = true;
  confirmCancelBtn.disabled = true;
  confirmErrEl.hidden = true;
  const label = confirmOkBtn.textContent ?? '确认';
  confirmOkBtn.textContent = '处理中…';
  try {
    await action();
    confirmBusy = false;
    confirmAction = null;
    confirmModalEl.hidden = true;
  } catch (error) {
    confirmError = error instanceof Error ? error.message : String(error);
    confirmErrEl.textContent = confirmError;
    confirmErrEl.hidden = false;
  } finally {
    confirmBusy = false;
    confirmOkBtn.disabled = false;
    confirmCancelBtn.disabled = false;
    confirmOkBtn.textContent = label;
  }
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

/**
 * Node number for layout ordering: `number` (N0 → 0) first, then a parsed
 * `numberLabel` (`N3`/`n3`/`3`), else Infinity (numberless nodes sort last and
 * fall back to createdAt / id).
 */
function layoutNodeNumber(node: BpNode): number {
  if (typeof node.number === 'number' && Number.isFinite(node.number) && node.number >= 0) return node.number;
  const match = /^[Nn]?(\d+)$/.exec(String(node.numberLabel ?? '').trim());
  if (match) {
    const value = Number(match[1]);
    if (Number.isInteger(value) && value >= 0) return value;
  }
  return Number.POSITIVE_INFINITY;
}

/**
 * Deterministic layout order shared by 横排 and 竖排: node number ascending
 * (N0, N1, N2, ...), then createdAt, then id. DSH imports often share one
 * createdAt, so the number is the primary key and the id breaks any tie.
 */
function compareNodesForLayout(a: BpNode, b: BpNode): number {
  const na = layoutNodeNumber(a);
  const nb = layoutNodeNumber(b);
  if (na !== nb) return na < nb ? -1 : 1;
  const ca = Number.isFinite(a.createdAt) ? a.createdAt : 0;
  const cb = Number.isFinite(b.createdAt) ? b.createdAt : 0;
  if (ca !== cb) return ca - cb;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/**
 * Left-to-right layered flowchart layout (横排):
 * - depth = column (x = PAD + depth * COL_STEP), flow grows to the right;
 * - rows are assigned to leaves in DFS post-order (`rowCursor++`), non-leaf
 *   nodes are vertically centered over their first/last child range
 *   ((firstY + lastY) / 2), so parents sit in the middle of their children;
 * - visited/visiting guards keep malformed shared/cyclic parent links finite;
 *   nodes not reachable from a root are laid out as extra roots.
 */
function computeHorizontalLayout(
  ordered: BpNode[],
  byId: Map<string, BpNode>,
): { placed: Map<string, Position>; width: number; height: number } {
  const children = new Map<string, BpNode[]>();
  const roots: BpNode[] = [];
  for (const node of ordered) {
    const parent = node.parentId && node.parentId !== node.id ? byId.get(node.parentId) : undefined;
    if (parent) {
      const list = children.get(parent.id);
      if (list) list.push(node);
      else children.set(parent.id, [node]);
    } else {
      roots.push(node);
    }
  }

  const placed = new Map<string, Position>();
  const state = new Map<string, 'visiting' | 'done'>();
  const yById = new Map<string, number>();
  let rowCursor = 0;
  let maxX = 0;
  let maxY = 0;

  const visit = (node: BpNode, depth: number): void => {
    const status = state.get(node.id);
    if (status === 'visiting' || status === 'done') return;
    state.set(node.id, 'visiting');
    const childYs: number[] = [];
    for (const child of children.get(node.id) ?? []) {
      if (child.id === node.id) continue;
      const childState = state.get(child.id);
      if (childState === 'visiting') continue;
      if (childState === 'done') {
        const y = yById.get(child.id);
        if (y !== undefined) childYs.push(y);
        continue;
      }
      visit(child, depth + 1);
      const placedY = yById.get(child.id);
      if (placedY !== undefined) childYs.push(placedY);
    }
    const y = childYs.length === 0
      ? PAD + rowCursor++ * ROW_STEP
      : (childYs[0] + childYs[childYs.length - 1]) / 2;
    const x = PAD + depth * COL_STEP;
    placed.set(node.id, { x, y, depth });
    yById.set(node.id, y);
    maxX = Math.max(maxX, x + CARD_W);
    maxY = Math.max(maxY, y + CARD_H);
    state.set(node.id, 'done');
  };

  for (const root of roots) visit(root, 0);
  for (const node of ordered) visit(node, 0);
  return { placed, width: maxX ? maxX + PAD : 0, height: maxY ? maxY + PAD : 0 };
}

/**
 * Top-to-bottom tidy tree layout (竖排, the default) — symmetric to
 * computeHorizontalLayout:
 * - depth = row (y = PAD + depth * ROW_STEP), the tree grows downward;
 * - columns are assigned to leaves in DFS post-order (`colCursor++`, children
 *   in layout order); non-leaf nodes are horizontally centered over their
 *   first/last child range ((firstX + lastX) / 2), so every parent sits above
 *   the middle of its children and no subtree column is interleaved with
 *   another parent's;
 * - visited/visiting guards keep malformed cyclic parent links finite; nodes
 *   not reachable from a root are laid out as extra roots; isolated nodes are
 *   leaves.
 */
function computeVerticalLayout(
  ordered: BpNode[],
  byId: Map<string, BpNode>,
): { placed: Map<string, Position>; width: number; height: number } {
  const children = new Map<string, BpNode[]>();
  const roots: BpNode[] = [];
  for (const node of ordered) {
    const parent = node.parentId && node.parentId !== node.id ? byId.get(node.parentId) : undefined;
    if (parent) {
      const list = children.get(parent.id);
      if (list) list.push(node);
      else children.set(parent.id, [node]);
    } else {
      roots.push(node);
    }
  }

  const placed = new Map<string, Position>();
  const state = new Map<string, 'visiting' | 'done'>();
  const xById = new Map<string, number>();
  let colCursor = 0;
  let maxX = 0;
  let maxY = 0;

  const visit = (node: BpNode, depth: number): void => {
    const status = state.get(node.id);
    if (status === 'visiting' || status === 'done') return;
    state.set(node.id, 'visiting');
    const childXs: number[] = [];
    for (const child of children.get(node.id) ?? []) {
      if (child.id === node.id) continue;
      const childState = state.get(child.id);
      if (childState === 'visiting') continue;
      if (childState === 'done') {
        const x = xById.get(child.id);
        if (x !== undefined) childXs.push(x);
        continue;
      }
      visit(child, depth + 1);
      const placedX = xById.get(child.id);
      if (placedX !== undefined) childXs.push(placedX);
    }
    // Leaves take the next free column; parents center over first..last child.
    const x = childXs.length === 0
      ? PAD + colCursor++ * COL_STEP
      : (childXs[0] + childXs[childXs.length - 1]) / 2;
    const y = PAD + depth * ROW_STEP;
    placed.set(node.id, { x, y, depth });
    xById.set(node.id, x);
    maxX = Math.max(maxX, x + CARD_W);
    maxY = Math.max(maxY, y + CARD_H);
    state.set(node.id, 'done');
  };

  for (const root of roots) visit(root, 0);
  for (const node of ordered) visit(node, 0);
  return { placed, width: maxX ? maxX + PAD : 0, height: maxY ? maxY + PAD : 0 };
}

// ---------------------------------------------------------------------------
// Flow view: request/sync, layout (left-to-right role chain), rendering
// ---------------------------------------------------------------------------

/** True when the current project filter has a usable flow definition. */
function curFlowAvailable(): boolean {
  return (
    !!projectFilter &&
    !!flowInfo &&
    flowInfo.available === true &&
    flowRequestDir === projectFilter &&
    !!flowInfo.flow &&
    Array.isArray(flowInfo.flow.stages) &&
    flowInfo.flow.stages.length > 0
  );
}

function curFlow(): FlowDefinition | null {
  return curFlowAvailable() ? flowInfo!.flow! : null;
}

/** Flow view rendering is active (view toggled on + definition still valid). */
function flowMode(): boolean {
  return flowViewActive && curFlowAvailable();
}

function flowRoutesOf(flow: FlowDefinition | null): FlowRouteDef[] {
  return flow && Array.isArray(flow.routes) ? flow.routes : [];
}

/** Current route, or null when the flow has no routes (implicit route = every stage/gate active). */
function flowRouteDef(): FlowRouteDef | null {
  const routes = flowRoutesOf(curFlow());
  if (routes.length === 0) return null;
  return routes.find((route) => route.id === flowTaskType) ?? routes[0] ?? null;
}

/** Keeps flowTaskType valid for the current definition (falls back to the first route). */
function ensureFlowTaskType(): void {
  const routes = flowRoutesOf(curFlow());
  if (routes.length === 0) {
    flowTaskType = '';
    return;
  }
  if (!routes.some((route) => route.id === flowTaskType)) flowTaskType = routes[0].id;
}

function flowStageLabel(flow: FlowDefinition | null, id: string): string {
  const stage = flow?.stages.find((item) => item.id === id);
  return stage?.label || id;
}

/** Updates the toolbar 「流程图」 button + hides canvas-only controls in flow view. */
function updateFlowButton(): void {
  if (!flowBtn) return;
  const show = curFlowAvailable();
  flowBtn.hidden = !show;
  flowBtn.disabled = !show;
  const active = flowMode();
  flowBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
  flowBtn.title = active
    ? '流程图视图（点击回到画布视图：树 / 横竖排布局）'
    : '流程图视图：按任务类型与阶段路线查看项目节点（项目有 .blueprint/流程图.json 或 .blueprint-flow/config.json 流程定义时可用）';
  syncFlowChrome();
  renderFlowBar();
}

/** Flow view hides the canvas-only toolbar buttons; layoutDirection is kept. */
function syncFlowChrome(): void {
  const on = flowMode();
  if (layoutBtn) layoutBtn.hidden = on;
  if (newBtn) newBtn.hidden = on;
  if (canvasWrap) canvasWrap.classList.toggle('bp-flow-mode', on);
}

/** One-line summary for the control-plane bar ('' when the project has no enabled flow config). */
function flowStateLineOf(st: FlowStateSummary | null): string {
  if (!st || st.enabled !== true) return '';
  const active = st.active;
  if (active) {
    const statusMap: Record<string, string> = {
      working: '执行中', awaiting_gate: '等待核验', awaiting_review: '等待评审',
      awaiting_judge: '等待裁决', done: '已完成', blocked: '已阻塞',
    };
    const parts: string[] = [`流程控制面：${active.taskId || active.runId || ''}`];
    const typeAndRisk = [active.taskType, active.riskTier].filter(Boolean).join('/');
    if (typeAndRisk) parts.push(typeAndRisk);
    const status = active.status ? (statusMap[active.status] || active.status) : '';
    const stage = active.currentLabel || active.current || '';
    if (active.status === 'awaiting_gate' && active.gate?.nodeId) {
      parts.push(`${status} · ${stage} · 核验台 ${active.gate.nodeId}`);
    } else if (status || stage) {
      parts.push(status && stage ? `${status} · ${stage}` : (status || stage));
    }
    if (Number(active.reworkCount ?? 0) > 0) parts.push(`返工 ${active.reworkCount}/${active.maxReworks ?? '?'}`);
    if (active.archived) parts.push('已归档');
    return parts.filter(Boolean).join(' · ');
  }
  if (st.triage) {
    const hint = String(st.triage.title || st.triage.raw || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    return `流程控制面：分诊中…${hint ? `（${hint}）` : ''}`;
  }
  return '流程控制面：空闲';
}

/** Poll `GET /flow-state?directory=` for the current project (stale-response guarded, deduped on render). */
async function loadFlowState(): Promise<void> {
  const dir = projectFilter;
  if (!dir) {
    if (flowStateRequestDir !== '' || flowStateInfo !== null) {
      flowStateRequestDir = '';
      flowStateInfo = null;
      flowStateSig = '';
      renderFlowStateBar();
    }
    return;
  }
  if (flowStateRequestDir !== dir) {
    flowStateRequestDir = dir;
    flowStateInfo = null;
    flowStateSig = '';
    renderFlowStateBar();
  }
  let res: ApiResult;
  try {
    res = await call('GET', `/flow-state?directory=${encodeURIComponent(dir)}`);
  } catch {
    return;
  }
  if (flowStateRequestDir !== dir || projectFilter !== dir) return;
  const body = res.json as FlowStateSummary | null;
  flowStateInfo = res.status >= 200 && res.status < 300 && body && typeof body === 'object' ? body : null;
  renderFlowStateBar();
}

function renderFlowStateBar(): void {
  if (!flowStateEl) return;
  const st = flowStateInfo;
  const line = flowStateLineOf(st);
  if (!line) {
    if (!flowStateEl.hidden) flowStateEl.hidden = true;
    flowStateSig = '';
    return;
  }
  const message = st?.lastMessage?.text ? String(st.lastMessage.text) : '';
  const error = st?.lastError?.message ? String(st.lastError.message) : '';
  const sig = JSON.stringify([line, message, error]);
  if (sig === flowStateSig && !flowStateEl.hidden) return;
  flowStateSig = sig;
  flowStateEl.hidden = false;
  flowStateEl.replaceChildren();
  flowStateEl.append(span('bp-flow-state-line', line));
  const first = message.split('\n').map((x) => x.trim()).filter(Boolean)[0] || '';
  if (first) {
    const msgEl = span('bp-flow-state-msg', first.length > 90 ? `${first.slice(0, 90)}…` : first);
    msgEl.title = message;
    flowStateEl.append(msgEl);
  }
  flowStateEl.title = [line, message, error ? `最近错误：${error}` : ''].filter(Boolean).join('\n');
}

/** Route switcher bar (bottom-left): one button per route from the flow definition. */
function renderFlowBar(): void {
  if (!flowBarEl) return;
  // Route switcher shows only inside the flow view (not on the canvas view).
  const flow = curFlow();
  const routes = flowRoutesOf(flow);
  if (!flowMode() || routes.length === 0) {
    // Canvas view, or a single implicit route (no routes defined): hide the bar.
    flowBarEl.hidden = true;
    flowBarSig = '';
    return;
  }
  flowBarEl.hidden = false;
  ensureFlowTaskType();
  const sig = JSON.stringify([
    flowRequestDir,
    flowTaskType,
    routes.map((route) => [route.id, route.label, route.stages, route.gates ?? []]),
    flow?.stages.map((stage) => [stage.id, stage.label]),
  ]);
  if (sig === flowBarSig) return;
  flowBarSig = sig;
  flowBarEl.replaceChildren();
  flowBarEl.append(span('bp-flow-bar-title', '任务类型'));
  for (const route of routes) {
    const btn = button(route.label || route.id, 'bp-flow-type' + (route.id === flowTaskType ? ' is-active' : ''));
    btn.dataset.flowType = route.id;
    btn.title = `${route.label || route.id} 路线阶段：${route.stages.map((id) => flowStageLabel(flow, id)).join(' → ') || '（无）'}`;
    btn.setAttribute('aria-pressed', route.id === flowTaskType ? 'true' : 'false');
    btn.addEventListener('click', () => selectFlowTaskType(route.id));
    flowBarEl.append(btn);
  }
  flowBarEl.append(span('bp-flow-bar-hint', '灰显 = 本路线跳过'));
}

/** Switching the route only changes the view (never writes project data). */
function selectFlowTaskType(id: string): void {
  const routes = flowRoutesOf(curFlow());
  if (!flowMode() || flowTaskType === id) return;
  if (!routes.some((route) => route.id === id)) return;
  flowTaskType = id;
  // Route switch = auto layout: drop in-memory drag offsets.
  flowLocalPositions.clear();
  nodesSignature = '';
  renderFlowBar();
  if (currentState) applyState(currentState);
  else renderCanvas(visibleNodes());
  fitView();
}

/** Enters/leaves the flow view; leaving restores the canvas layout (direction kept). */
function setFlowView(active: boolean): void {
  const next = active && curFlowAvailable();
  if (nodeDrag) {
    try {
      nodeDrag.card.classList.remove('bp-dragging');
    } catch {
      /* ignore */
    }
    nodeDrag = null;
    endCanvasInteraction();
  }
  const changed = flowViewActive !== next;
  flowViewActive = next;
  // Entering/leaving always re-runs the flow auto layout (drag offsets dropped).
  flowLocalPositions.clear();
  if (next) ensureFlowTaskType();
  if (changed) nodesSignature = '';
  updateFlowButton();
  if (changed) {
    if (currentState) applyState(currentState);
    else renderCanvas(visibleNodes());
  }
  fitView();
}

function toggleFlowView(): void {
  if (flowViewActive) setFlowView(false);
  else if (curFlowAvailable()) setFlowView(true);
}

/** Lenient client-side parse of the canonical flow definition returned by GET /flow. */
function normalizeFlowFromServer(raw: unknown): FlowDefinition | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const input = raw as Record<string, any>;
  if (!Array.isArray(input.stages) || input.stages.length === 0) return null;
  const stages: FlowStageDef[] = [];
  for (const item of input.stages) {
    if (!item || typeof item !== 'object') continue;
    const id = typeof item.id === 'string' ? item.id.trim() : '';
    const node = typeof item.node === 'string' ? item.node.trim() : '';
    if (!id || !node) continue;
    const stage: FlowStageDef = {
      id,
      label: typeof item.label === 'string' && item.label.trim() ? item.label.trim() : id,
      node,
    };
    if (typeof item.gate === 'string' && item.gate.trim()) stage.gate = item.gate.trim();
    if (Array.isArray(item.extraGates)) {
      const extras: FlowExtraGateDef[] = [];
      for (const gate of item.extraGates) {
        if (!gate || typeof gate !== 'object') continue;
        const gid = typeof gate.id === 'string' ? gate.id.trim() : '';
        const gnode = typeof gate.node === 'string' ? gate.node.trim() : '';
        if (!gid || !gnode) continue;
        extras.push({
          id: gid,
          label: typeof gate.label === 'string' && gate.label.trim() ? gate.label.trim() : gid,
          node: gnode,
        });
      }
      if (extras.length > 0) stage.extraGates = extras;
    }
    stages.push(stage);
  }
  if (stages.length === 0) return null;
  const reviews: FlowReviewDef[] = [];
  if (Array.isArray(input.reviews)) {
    for (const item of input.reviews) {
      if (!item || typeof item !== 'object') continue;
      const node = typeof item.node === 'string' ? item.node.trim() : '';
      if (!node) continue;
      const review: FlowReviewDef = { node };
      if (typeof item.label === 'string' && item.label.trim()) review.label = item.label.trim();
      if (typeof item.hint === 'string' && item.hint.trim()) review.hint = item.hint.trim();
      reviews.push(review);
    }
  }
  const stageIds = new Set(stages.map((stage) => stage.id));
  const routes: FlowRouteDef[] = [];
  if (Array.isArray(input.routes)) {
    for (const item of input.routes) {
      if (!item || typeof item !== 'object') continue;
      const id = typeof item.id === 'string' ? item.id.trim() : '';
      if (!id) continue;
      const route: FlowRouteDef = {
        id,
        label: typeof item.label === 'string' && item.label.trim() ? item.label.trim() : id,
        stages: Array.isArray(item.stages)
          ? item.stages.filter((s: unknown): s is string => typeof s === 'string' && stageIds.has(s))
          : [],
      };
      if (Array.isArray(item.gates)) {
        const gates = item.gates.filter((g: unknown): g is string => typeof g === 'string');
        if (gates.length > 0) route.gates = gates;
      }
      routes.push(route);
    }
  }
  const flow: FlowDefinition = { version: 1, stages, reviews, routes };
  const start = typeof input.start === 'string' ? input.start.trim() : '';
  const triage = typeof input.triage === 'string' ? input.triage.trim() : '';
  if (start) flow.start = start;
  if (triage) flow.triage = triage;
  return flow;
}

async function requestFlow(dir: string): Promise<void> {
  const prevFlowJson = JSON.stringify(flowInfo?.flow ?? null);
  let next: FlowInfo;
  try {
    const res = await call('GET', `/flow?directory=${encodeURIComponent(dir)}`);
    if (flowRequestDir !== dir || projectFilter !== dir) return;
    const body = res.json as any;
    const directory = body && typeof body.directory === 'string' ? body.directory : dir;
    if (res.status >= 200 && res.status < 300 && body && typeof body === 'object' && body.available === true) {
      const flow = normalizeFlowFromServer(body.flow);
      next = flow
        ? {
            available: true,
            directory,
            source: body.source === 'blueprint-flow' ? 'blueprint-flow' : 'file',
            flow,
          }
        : { available: false, directory };
    } else {
      next = { available: false, directory };
    }
  } catch {
    if (flowRequestDir !== dir || projectFilter !== dir) return;
    next = { available: false, directory: dir };
  }
  if (flowRequestDir !== dir || projectFilter !== dir) return;
  flowInfo = next;
  flowLoading = false;
  const flowChanged = prevFlowJson !== JSON.stringify(flowInfo.flow ?? null);
  if (flowChanged) {
    // New/changed definition: drop drag offsets so the view re-runs auto layout.
    flowLocalPositions.clear();
    nodesSignature = '';
  }
  ensureFlowTaskType();
  let leftFlow = false;
  if (flowViewActive && !curFlowAvailable()) {
    // No flow definition for this project: fall back to the canvas view.
    flowViewActive = false;
    nodesSignature = '';
    leftFlow = true;
  }
  updateFlowButton();
  if (currentState) applyState(currentState);
  else renderCanvas(visibleNodes());
  if (leftFlow || (flowViewActive && flowChanged)) fitView();
}

/** Re-reads the current project's flow definition without leaving the flow view. */
function refreshFlowForProject(): void {
  const dir = projectFilter;
  if (!dir) return;
  flowRequestDir = dir;
  flowLoading = true;
  void requestFlow(dir);
}

/**
 * Keeps the flow definition in sync with the project filter: a new project
 * (re)requests `/flow?directory=`; 「全部项目」 clears it and leaves the flow
 * view. Safe to call on every tick (deduped by `flowRequestDir`).
 */
function syncFlowForProject(): boolean {
  const dir = projectFilter;
  let leftFlow = false;
  if (!dir) {
    if (flowViewActive) leftFlow = true;
    flowRequestDir = '';
    flowLoading = false;
    flowInfo = null;
    flowViewActive = false;
    flowLocalPositions.clear();
    if (leftFlow) nodesSignature = '';
    updateFlowButton();
    return leftFlow;
  }
  if (flowRequestDir !== dir) {
    flowRequestDir = dir;
    flowInfo = null;
    flowLoading = true;
    flowLocalPositions.clear();
    if (flowViewActive) {
      flowViewActive = false;
      nodesSignature = '';
      leftFlow = true;
    }
    void requestFlow(dir);
  }
  updateFlowButton();
  return leftFlow;
}

// --- flow config modal (per-project flow definition editor) -----------------

const FLOW_CONFIG_TEXT_MAX = 60;

/** Nodes of the edited project, sorted by node number (never the global filtered list). */
function flowConfigNodes(dir: string): BpNode[] {
  return (currentState?.nodes ?? [])
    .filter((node) => (node.directory ?? DEFAULT_DIR_FALLBACK) === dir)
    .sort((a, b) => (a.number ?? 0) - (b.number ?? 0) || (a.title < b.title ? -1 : a.title > b.title ? 1 : 0));
}

/** Next free auto id for stages / extra gates / routes (`prefix-N`). */
function flowConfigNextId(prefix: string, used: Set<string>): string {
  let index = used.size + 1;
  let id = `${prefix}-${index}`;
  while (used.has(id)) {
    index += 1;
    id = `${prefix}-${index}`;
  }
  used.add(id);
  return id;
}

function flowConfigDraftFromFlow(flow: FlowDefinition | null): FlowConfigDraft {
  if (!flow) return { start: '', triage: '', stages: [], reviews: [], routes: [] };
  return {
    start: flow.start ?? '',
    triage: flow.triage ?? '',
    stages: flow.stages.map((stage) => ({
      id: stage.id,
      label: stage.label || stage.id,
      node: stage.node ?? '',
      gate: stage.gate ?? '',
      extraGates: (stage.extraGates ?? []).map((gate) => ({
        id: gate.id,
        label: gate.label || gate.id,
        node: gate.node ?? '',
      })),
    })),
    reviews: (flow.reviews ?? []).map((review) => ({
      node: review.node ?? '',
      label: review.label ?? '',
      hint: review.hint ?? '',
    })),
    routes: (flow.routes ?? []).map((route) => ({
      id: route.id,
      label: route.label || route.id,
      stages: new Set(route.stages),
      gates: new Set(route.gates ?? []),
    })),
  };
}

async function openFlowConfig(dir: string): Promise<void> {
  if (!dir) return;
  const seq = ++flowConfigSeq;
  flowConfigDir = dir;
  flowConfigSource = '';
  flowConfigDraft = null;
  flowConfigError = null;
  flowConfigBusy = false;
  flowConfigTitleEl.textContent = `配置流程图 · ${directoryBasename(dir)}`;
  flowConfigErrEl.hidden = true;
  flowConfigErrEl.textContent = '';
  flowConfigBodyEl.replaceChildren(div('bp-flow-config-loading', '加载中…'));
  flowConfigSaveBtn.disabled = true;
  flowConfigSaveBtn.textContent = '保存';
  flowConfigModalEl.hidden = false;
  let flow: FlowDefinition | null = null;
  let source: 'file' | 'blueprint-flow' | '' = '';
  try {
    const res = await call('GET', `/flow?directory=${encodeURIComponent(dir)}`);
    if (seq !== flowConfigSeq) return;
    if (res.status >= 200 && res.status < 300 && res.json && res.json.available === true) {
      flow = normalizeFlowFromServer(res.json.flow);
      source = res.json.source === 'blueprint-flow' ? 'blueprint-flow' : 'file';
    }
  } catch {
    /* empty form: the user can still define a flow from scratch */
  }
  if (seq !== flowConfigSeq) return;
  flowConfigSource = source;
  flowConfigDraft = flowConfigDraftFromFlow(flow);
  flowConfigSaveBtn.disabled = false;
  renderFlowConfigBody();
}

function closeFlowConfig(): void {
  if (flowConfigBusy) return;
  flowConfigSeq += 1;
  flowConfigModalEl.hidden = true;
  flowConfigDraft = null;
  flowConfigError = null;
  flowConfigErrEl.hidden = true;
  flowConfigErrEl.textContent = '';
}

function flowConfigSetError(text: string | null): void {
  flowConfigError = text;
  flowConfigErrEl.textContent = text ?? '';
  flowConfigErrEl.hidden = !text;
}

/** Rebuilds the modal body after a structural change (add / remove / move). */
function rerenderFlowConfig(): void {
  flowConfigSetError(null);
  renderFlowConfigBody();
}

function flowConfigNodeSelect(value: string, placeholder: string, onChange: (next: string) => void): HTMLSelectElement {
  const select = document.createElement('select');
  select.className = 'bp-input bp-flow-config-select';
  const empty = document.createElement('option');
  empty.value = '';
  empty.textContent = placeholder;
  select.append(empty);
  const labels = new Set<string>();
  for (const node of flowConfigNodes(flowConfigDir)) {
    const label = nodeNumberLabel(node);
    if (!label || labels.has(label)) continue;
    labels.add(label);
    const option = document.createElement('option');
    option.value = label;
    option.textContent = `${label}「${node.title}」`;
    select.append(option);
  }
  if (value && !labels.has(value)) {
    const missing = document.createElement('option');
    missing.value = value;
    missing.textContent = `${value}（节点不存在）`;
    select.append(missing);
  }
  select.value = value || '';
  select.addEventListener('change', () => onChange(select.value));
  return select;
}

function flowConfigInput(value: string, placeholder: string, onInput: (next: string) => void): HTMLInputElement {
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'bp-input bp-flow-config-input';
  input.value = value;
  input.placeholder = placeholder;
  input.maxLength = FLOW_CONFIG_TEXT_MAX;
  input.autocomplete = 'off';
  input.addEventListener('input', () => onInput(input.value));
  return input;
}

function flowConfigMiniButton(label: string, title: string, onClick: () => void, danger = false): HTMLButtonElement {
  const btn = button(label, 'bp-flow-config-mini' + (danger ? ' is-danger' : ''));
  btn.title = title;
  btn.setAttribute('aria-label', title);
  btn.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    onClick();
  });
  return btn;
}

function flowConfigField(label: string, control: HTMLElement): HTMLLabelElement {
  const field = document.createElement('label');
  field.className = 'bp-flow-config-field';
  field.append(span('', label), control);
  return field;
}

function renderFlowConfigBody(): void {
  const draft = flowConfigDraft;
  if (!draft) return;
  flowConfigBodyEl.replaceChildren();

  if (flowConfigSource === 'blueprint-flow') {
    flowConfigBodyEl.append(
      div(
        'bp-flow-config-note',
        '当前读取的是 .blueprint-flow\\config.json（Blueprint Flow 旧格式，只读）。下面是它的转换结果；保存后会写入 .blueprint\\流程图.json，以后以新文件为准。',
      ),
    );
  }

  // --- start / triage
  const startSec = div('bp-flow-config-section');
  startSec.append(div('bp-flow-config-section-title', '起点与分诊'));
  const startRow = div('bp-flow-config-grid');
  startRow.append(
    flowConfigField('开始节点', flowConfigNodeSelect(draft.start, '（无）', (v) => { draft.start = v; })),
    flowConfigField('分诊节点', flowConfigNodeSelect(draft.triage, '（无）', (v) => { draft.triage = v; })),
  );
  startSec.append(startRow);
  flowConfigBodyEl.append(startSec);

  // --- stages
  const stagesSec = div('bp-flow-config-section');
  const stagesHead = div('bp-flow-config-section-head');
  stagesHead.append(div('bp-flow-config-section-title', '阶段（按列从左到右）'));
  stagesHead.append(
    flowConfigMiniButton('＋ 添加阶段', '在末尾添加一个阶段', () => {
      const used = new Set(draft.stages.map((stage) => stage.id));
      draft.stages.push({ id: flowConfigNextId('stage', used), label: '', node: '', gate: '', extraGates: [] });
      rerenderFlowConfig();
    }),
  );
  stagesSec.append(stagesHead);
  if (draft.stages.length === 0) {
    stagesSec.append(div('bp-flow-config-empty', '还没有阶段；至少添加 1 个阶段才能保存。'));
  }
  draft.stages.forEach((stage, index) => {
    const card = div('bp-flow-config-item');
    const head = div('bp-flow-config-item-head');
    head.append(span('bp-flow-config-item-order', `阶段 ${index + 1}`));
    const ops = span('bp-flow-config-item-ops');
    ops.append(
      flowConfigMiniButton('↑', '上移', () => {
        if (index === 0) return;
        const list = draft.stages;
        [list[index - 1], list[index]] = [list[index], list[index - 1]];
        rerenderFlowConfig();
      }),
      flowConfigMiniButton('↓', '下移', () => {
        if (index === draft.stages.length - 1) return;
        const list = draft.stages;
        [list[index + 1], list[index]] = [list[index], list[index + 1]];
        rerenderFlowConfig();
      }),
      flowConfigMiniButton(
        '✕',
        '删除阶段',
        () => {
          const removed = draft.stages.splice(index, 1)[0];
          if (removed) {
            for (const route of draft.routes) {
              route.stages.delete(removed.id);
              for (const gate of removed.extraGates) route.gates.delete(gate.id);
            }
          }
          rerenderFlowConfig();
        },
        true,
      ),
    );
    head.append(ops);
    const row = div('bp-flow-config-grid');
    row.append(
      flowConfigField('阶段名称', flowConfigInput(stage.label, '例如：需求', (v) => { stage.label = v; })),
      flowConfigField('工程师节点（必填）', flowConfigNodeSelect(stage.node, '（未选）', (v) => { stage.node = v; })),
      flowConfigField('核验台节点（可选）', flowConfigNodeSelect(stage.gate, '（无）', (v) => { stage.gate = v; })),
    );
    card.append(head, row);

    const extras = div('bp-flow-config-extras');
    const extrasHead = div('bp-flow-config-subhead');
    extrasHead.append(span('', '额外门禁'));
    extrasHead.append(
      flowConfigMiniButton('＋ 添加额外门禁', '在此阶段下添加一个额外门禁', () => {
        const used = new Set<string>();
        for (const item of draft.stages) for (const gate of item.extraGates) used.add(gate.id);
        stage.extraGates.push({ id: flowConfigNextId('extra', used), label: '', node: '' });
        rerenderFlowConfig();
      }),
    );
    extras.append(extrasHead);
    stage.extraGates.forEach((gate, gateIndex) => {
      const gateRow = div('bp-flow-config-extra-row');
      gateRow.append(
        flowConfigField('门禁名称', flowConfigInput(gate.label, '例如：数据变更核验', (v) => { gate.label = v; })),
        flowConfigField('门禁节点（必填）', flowConfigNodeSelect(gate.node, '（未选）', (v) => { gate.node = v; })),
        flowConfigMiniButton(
          '✕',
          '删除额外门禁',
          () => {
            stage.extraGates.splice(gateIndex, 1);
            for (const route of draft.routes) route.gates.delete(gate.id);
            rerenderFlowConfig();
          },
          true,
        ),
      );
      extras.append(gateRow);
    });
    card.append(extras);
    stagesSec.append(card);
  });
  flowConfigBodyEl.append(stagesSec);

  // --- routes
  const routesSec = div('bp-flow-config-section');
  const routesHead = div('bp-flow-config-section-head');
  routesHead.append(div('bp-flow-config-section-title', '任务类型路线（可选；不添加则走全部阶段）'));
  routesHead.append(
    flowConfigMiniButton('＋ 添加路线', '添加一条任务类型路线', () => {
      const used = new Set(draft.routes.map((route) => route.id));
      draft.routes.push({
        id: flowConfigNextId('route', used),
        label: '',
        stages: new Set(draft.stages.map((stage) => stage.id)),
        gates: new Set<string>(),
      });
      rerenderFlowConfig();
    }),
  );
  routesSec.append(routesHead);
  if (draft.routes.length === 0) {
    routesSec.append(
      div(
        'bp-flow-config-empty',
        '没有路线：只有一条默认路线，全部阶段和额外门禁都激活（流程图视图不显示任务类型切换条）。',
      ),
    );
  }
  const allGates: Array<{ gate: FlowConfigExtraGate; display: string }> = [];
  for (const stage of draft.stages) {
    for (const gate of stage.extraGates) {
      allGates.push({ gate, display: `${stage.label || stage.id} · ${gate.label || gate.id}` });
    }
  }
  draft.routes.forEach((route, index) => {
    const card = div('bp-flow-config-item');
    const head = div('bp-flow-config-item-head');
    head.append(span('bp-flow-config-item-order', `路线 ${index + 1}`));
    const ops = span('bp-flow-config-item-ops');
    ops.append(
      flowConfigMiniButton('↑', '上移', () => {
        if (index === 0) return;
        const list = draft.routes;
        [list[index - 1], list[index]] = [list[index], list[index - 1]];
        rerenderFlowConfig();
      }),
      flowConfigMiniButton('↓', '下移', () => {
        if (index === draft.routes.length - 1) return;
        const list = draft.routes;
        [list[index + 1], list[index]] = [list[index], list[index + 1]];
        rerenderFlowConfig();
      }),
      flowConfigMiniButton(
        '✕',
        '删除路线',
        () => {
          draft.routes.splice(index, 1);
          rerenderFlowConfig();
        },
        true,
      ),
    );
    head.append(ops);
    card.append(head, flowConfigField('路线名称', flowConfigInput(route.label, '例如：需求 / 新功能', (v) => { route.label = v; })));

    const stagesRow = div('bp-flow-config-checks');
    stagesRow.append(span('bp-flow-config-checks-title', '包含阶段'));
    if (draft.stages.length === 0) stagesRow.append(span('bp-flow-config-empty', '（先添加阶段）'));
    for (const stage of draft.stages) {
      const check = document.createElement('label');
      check.className = 'bp-flow-config-check';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = route.stages.has(stage.id);
      input.addEventListener('change', () => {
        if (input.checked) route.stages.add(stage.id);
        else route.stages.delete(stage.id);
      });
      check.append(input, document.createTextNode(stage.label || stage.id));
      stagesRow.append(check);
    }
    card.append(stagesRow);

    if (allGates.length > 0) {
      const gatesRow = div('bp-flow-config-checks');
      gatesRow.append(span('bp-flow-config-checks-title', '启用额外门禁'));
      for (const { gate, display } of allGates) {
        const check = document.createElement('label');
        check.className = 'bp-flow-config-check';
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.checked = route.gates.has(gate.id);
        input.addEventListener('change', () => {
          if (input.checked) route.gates.add(gate.id);
          else route.gates.delete(gate.id);
        });
        check.append(input, document.createTextNode(display));
        gatesRow.append(check);
      }
      card.append(gatesRow);
    }
    routesSec.append(card);
  });
  flowConfigBodyEl.append(routesSec);

  // --- cross-cutting reviews
  const reviewsSec = div('bp-flow-config-section');
  const reviewsHead = div('bp-flow-config-section-head');
  reviewsHead.append(div('bp-flow-config-section-title', '横切评审（底部一行，不连主链）'));
  reviewsHead.append(
    flowConfigMiniButton('＋ 添加评审', '添加一个横切评审节点', () => {
      draft.reviews.push({ node: '', label: '', hint: '' });
      rerenderFlowConfig();
    }),
  );
  reviewsSec.append(reviewsHead);
  if (draft.reviews.length === 0) reviewsSec.append(div('bp-flow-config-empty', '没有横切评审。'));
  draft.reviews.forEach((review, index) => {
    const row = div('bp-flow-config-extra-row bp-flow-config-review-row');
    row.append(
      flowConfigField('评审名称', flowConfigInput(review.label, '例如：独立评审 · Critic', (v) => { review.label = v; })),
      flowConfigField('提示（可空）', flowConfigInput(review.hint, '例如：L1/L2 启用', (v) => { review.hint = v; })),
      flowConfigField('节点（必填）', flowConfigNodeSelect(review.node, '（未选）', (v) => { review.node = v; })),
      flowConfigMiniButton(
        '✕',
        '删除评审',
        () => {
          draft.reviews.splice(index, 1);
          rerenderFlowConfig();
        },
        true,
      ),
    );
    reviewsSec.append(row);
  });
  flowConfigBodyEl.append(reviewsSec);
}

async function saveFlowConfig(): Promise<void> {
  if (flowConfigBusy || !flowConfigDraft || !flowConfigDir) return;
  const draft = flowConfigDraft;
  if (draft.stages.length === 0) {
    flowConfigSetError('至少需要 1 个阶段');
    return;
  }
  for (let i = 0; i < draft.stages.length; i += 1) {
    const stage = draft.stages[i];
    const label = stage.label.trim();
    if (!label) {
      flowConfigSetError(`阶段 ${i + 1} 还没填名称`);
      return;
    }
    if (!stage.node) {
      flowConfigSetError(`阶段「${label}」还没选工程师节点`);
      return;
    }
    if (stage.extraGates.some((gate) => !gate.node)) {
      flowConfigSetError(`阶段「${label}」的额外门禁还没选节点（或删掉它）`);
      return;
    }
  }
  for (let i = 0; i < draft.routes.length; i += 1) {
    if (!draft.routes[i].label.trim()) {
      flowConfigSetError(`路线 ${i + 1} 还没填名称`);
      return;
    }
  }
  if (draft.reviews.some((review) => !review.node)) {
    flowConfigSetError('横切评审里有一项还没选节点（或删掉它）');
    return;
  }
  const allGateIds = new Set<string>();
  for (const stage of draft.stages) for (const gate of stage.extraGates) allGateIds.add(gate.id);
  const body: Record<string, unknown> = {
    version: 1,
    stages: draft.stages.map((stage) => {
      const out: Record<string, unknown> = { id: stage.id, label: stage.label.trim(), node: stage.node };
      if (stage.gate) out.gate = stage.gate;
      if (stage.extraGates.length > 0) {
        out.extraGates = stage.extraGates.map((gate) => ({
          id: gate.id,
          label: gate.label.trim() || gate.id,
          node: gate.node,
        }));
      }
      return out;
    }),
    reviews: draft.reviews.map((review) => {
      const out: Record<string, unknown> = { node: review.node };
      if (review.label.trim()) out.label = review.label.trim();
      if (review.hint.trim()) out.hint = review.hint.trim();
      return out;
    }),
    routes: draft.routes.map((route) => {
      const out: Record<string, unknown> = {
        id: route.id,
        label: route.label.trim() || route.id,
        stages: draft.stages.filter((stage) => route.stages.has(stage.id)).map((stage) => stage.id),
      };
      const gates = Array.from(route.gates).filter((id) => allGateIds.has(id));
      if (gates.length > 0) out.gates = gates;
      return out;
    }),
  };
  if (draft.start) body.start = draft.start;
  if (draft.triage) body.triage = draft.triage;

  const dir = flowConfigDir;
  flowConfigBusy = true;
  flowConfigSaveBtn.disabled = true;
  flowConfigSaveBtn.textContent = '保存中…';
  flowConfigSetError(null);
  try {
    const res = await call('PUT', `/flow?directory=${encodeURIComponent(dir)}`, body);
    if (res.status >= 200 && res.status < 300 && res.json?.ok === true) {
      flowConfigBusy = false;
      flowConfigModalEl.hidden = true;
      flowConfigDraft = null;
      flowConfigError = null;
      flowConfigErrEl.hidden = true;
      flowConfigErrEl.textContent = '';
      showNotice('流程图配置已保存（.blueprint\\流程图.json）', 'ok', 4000);
      if (projectFilter === dir) refreshFlowForProject();
      return;
    }
    flowConfigSetError(`保存失败：${errText((res.json ?? {}) as ErrBody, res.status)}`);
  } catch (error) {
    flowConfigSetError(`保存失败：${describeError(error)}`);
  } finally {
    flowConfigBusy = false;
    flowConfigSaveBtn.disabled = false;
    flowConfigSaveBtn.textContent = '保存';
  }
}

// --- flow layout ------------------------------------------------------------

type FlowEdgeSpec = {
  /** 'h' horizontal bezier (right edge → left edge), 'v' vertical bezier (bottom → top). */
  kind: 'h' | 'v';
  fromId?: string;
  toId?: string;
  fromPos: { x: number; y: number };
  toPos: { x: number; y: number };
  skipped?: boolean;
};
type FlowNodeItem = {
  kind: 'node';
  node: BpNode;
  /** Auto layout position (before `flowLocalPositions` offsets are applied). */
  x: number;
  y: number;
  role: string;
  skipped: boolean;
};
type FlowVirtualItem = {
  kind: 'virtual';
  variant: 'end' | 'col-title' | 'cross-title' | 'cross-label';
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
  skipped?: boolean;
};
type FlowItem = FlowNodeItem | FlowVirtualItem;
type FlowLayout = {
  items: FlowItem[];
  /** Auto positions of real node cards (node id → {x,y}). */
  placed: Map<string, { x: number; y: number }>;
  edges: FlowEdgeSpec[];
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
};

/**
 * Left-to-right flow layout (columns × rows), driven by the canonical flow
 * definition (`flow` from GET /flow):
 *   col 0 start, col 1 triage,
 *   cols 2..2+N-1 stages in order (stage.node top, stage.gate below, then each
 *     extraGate on its own row),
 *   last col virtual 「结束 · 归档」 card,
 *   reviews (cross-cutting) on a bottom row, not connected to the main chain.
 * Route-active stages/gates render normally; others keep their column/row but
 * render grayed-out (`skipped`). Missing nodes (deleted) are simply not drawn.
 * `flowLocalPositions` is NOT applied here: it is overlaid at render time.
 */
function computeFlowLayout(nodes: BpNode[]): FlowLayout {
  const items: FlowItem[] = [];
  const edges: FlowEdgeSpec[] = [];
  const placed = new Map<string, { x: number; y: number }>();
  const emptyBounds = { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  const flow = curFlow();
  if (!flow || flow.stages.length === 0) return { items, placed, edges, bounds: emptyBounds };

  const route = flowRouteDef();
  const stageIds = flow.stages.map((stage) => stage.id);
  const allExtraGateIds: string[] = [];
  for (const stage of flow.stages) {
    for (const gate of stage.extraGates ?? []) {
      if (!allExtraGateIds.includes(gate.id)) allExtraGateIds.push(gate.id);
    }
  }
  // route === null → single implicit route: every stage/extra gate is active.
  const activeStageIds = new Set<string>(route ? route.stages.filter((id) => stageIds.includes(id)) : stageIds);
  const activeGateIds = new Set<string>(
    route ? (route.gates ?? []).filter((id) => allExtraGateIds.includes(id)) : allExtraGateIds,
  );

  // numberLabel ('N2') -> node (current project visible nodes only)
  const byLabel = new Map<string, BpNode>();
  for (const node of nodes) {
    const label = nodeNumberLabel(node).trim();
    if (label && !byLabel.has(label)) byLabel.set(label, node);
  }
  const resolve = (ref: string | undefined): BpNode | undefined => {
    if (typeof ref !== 'string') return undefined;
    const key = ref.trim();
    return key ? byLabel.get(key) : undefined;
  };

  const colX = (col: number): number => PAD + col * COL_STEP;
  const mainY = PAD;
  const gateY = mainY + CARD_H + FLOW_GAP_Y;
  const extraY = (row: number): number => gateY + (row + 1) * (CARD_H + FLOW_GAP_Y);
  let extraRowCount = 0;
  for (const stage of flow.stages) extraRowCount = Math.max(extraRowCount, (stage.extraGates ?? []).length);

  const addNode = (node: BpNode | undefined, role: string, col: number, y: number, skipped: boolean): FlowNodeItem | null => {
    if (!node) return null;
    const item: FlowNodeItem = { kind: 'node', node, x: colX(col), y, role, skipped };
    placed.set(node.id, { x: item.x, y: item.y });
    items.push(item);
    return item;
  };
  const posOf = (item: FlowNodeItem | FlowVirtualItem): { x: number; y: number } => ({ x: item.x, y: item.y });
  const addEdge = (
    kind: 'h' | 'v',
    from: { item?: FlowNodeItem | FlowVirtualItem | null; pos?: { x: number; y: number }; id?: string },
    to: { item?: FlowNodeItem | FlowVirtualItem | null; pos?: { x: number; y: number }; id?: string },
    skipped?: boolean,
  ): void => {
    const fromPos = from.item ? posOf(from.item) : from.pos;
    const toPos = to.item ? posOf(to.item) : to.pos;
    if (!fromPos || !toPos) return;
    const edge: FlowEdgeSpec = { kind, fromPos, toPos };
    if (from.id) edge.fromId = from.id;
    if (to.id) edge.toId = to.id;
    if (skipped === true) edge.skipped = true;
    edges.push(edge);
  };

  // --- start (col 0) → triage (col 1)
  const startItem = addNode(resolve(flow.start), 'start', 0, mainY, false);
  const triageItem = addNode(resolve(flow.triage), 'triage', 1, mainY, false);
  if (startItem && triageItem) {
    addEdge('h', { item: startItem, id: startItem.node.id }, { item: triageItem, id: triageItem.node.id });
  }
  const chainStart: FlowNodeItem | null = triageItem ?? startItem;

  // --- stage columns (cols 2 .. 2+N-1)
  type FlowColumn = { active: boolean; entry: FlowNodeItem | null; exit: FlowNodeItem | null };
  const columns: FlowColumn[] = [];
  flow.stages.forEach((stage, index) => {
    const col = 2 + index;
    const active = activeStageIds.has(stage.id);
    const nodeItem = addNode(resolve(stage.node), `stage:${stage.id}`, col, mainY, !active);
    const gateItem = addNode(stage.gate ? resolve(stage.gate) : undefined, `gate:${stage.id}`, col, gateY, !active);
    if (nodeItem && gateItem) {
      addEdge('v', { item: nodeItem, id: nodeItem.node.id }, { item: gateItem, id: gateItem.node.id }, !active);
    }
    let prev: FlowNodeItem | null = gateItem ?? nodeItem;
    let entry: FlowNodeItem | null = nodeItem ?? gateItem;
    let exit: FlowNodeItem | null = gateItem ?? nodeItem;
    (stage.extraGates ?? []).forEach((gate, extraIndex) => {
      const extraActive = active && activeGateIds.has(gate.id);
      const extraItem = addNode(resolve(gate.node), `gate:${gate.id}`, col, extraY(extraIndex), !extraActive);
      if (!extraItem) return;
      if (!entry && extraActive) entry = extraItem;
      if (prev) addEdge('v', { item: prev, id: prev.node.id }, { item: extraItem, id: extraItem.node.id }, !extraActive);
      prev = extraItem;
      if (extraActive) exit = extraItem;
    });
    columns.push({ active, entry, exit });
  });

  // --- stage column titles (skipped columns are labeled)
  flow.stages.forEach((stage, index) => {
    const active = activeStageIds.has(stage.id);
    items.push({
      kind: 'virtual',
      variant: 'col-title',
      text: `${stage.label || stage.id}${active ? '' : ' · 本路线跳过'}`,
      x: colX(2 + index),
      y: 6,
      w: CARD_W,
      h: 16,
      skipped: !active,
    });
  });

  // --- end card (virtual, last col) + main chain across active columns
  const endCol = 2 + flow.stages.length;
  const endItem: FlowVirtualItem = {
    kind: 'virtual',
    variant: 'end',
    text: '结束 · 归档',
    x: colX(endCol),
    y: mainY,
    w: CARD_W,
    h: CARD_H,
  };
  items.push(endItem);
  let prevExit: FlowNodeItem | null = chainStart;
  for (const column of columns) {
    if (!column.active || !column.entry || !column.exit) continue;
    if (prevExit) addEdge('h', { item: prevExit, id: prevExit.node.id }, { item: column.entry, id: column.entry.node.id });
    prevExit = column.exit;
  }
  if (prevExit) addEdge('h', { item: prevExit, id: prevExit.node.id }, { pos: { x: endItem.x, y: endItem.y } });

  // --- cross-cutting reviews: bottom row, not part of the main chain
  const lastMainRowY = extraRowCount > 0 ? extraY(extraRowCount - 1) : gateY;
  const crossY = lastMainRowY + CARD_H + 56;
  const reviewItems: Array<{ review: FlowReviewDef; item: FlowNodeItem }> = [];
  (flow.reviews ?? []).forEach((review, index) => {
    const item = addNode(resolve(review.node), `review:${index}`, 2 + index, crossY, false);
    if (item) reviewItems.push({ review, item });
  });
  if (reviewItems.length > 0) {
    items.push({
      kind: 'virtual',
      variant: 'cross-title',
      text: '横切评审',
      x: colX(0),
      y: crossY + CARD_H / 2 - 8,
      w: CARD_W,
      h: 16,
    });
    for (const { review, item } of reviewItems) {
      const label = (review.label ?? '').trim();
      const hint = (review.hint ?? '').trim();
      const text = label && hint ? `${label}（${hint}）` : label || hint;
      if (!text) continue;
      items.push({
        kind: 'virtual',
        variant: 'cross-label',
        text,
        x: item.x,
        y: crossY + CARD_H + 6,
        w: CARD_W,
        h: 16,
      });
    }
  }

  if (items.length === 0) return { items, placed, edges, bounds: emptyBounds };
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const item of items) {
    const w = item.kind === 'node' ? CARD_W : item.w;
    const h = item.kind === 'node' ? CARD_H : item.h;
    minX = Math.min(minX, item.x);
    minY = Math.min(minY, item.y);
    maxX = Math.max(maxX, item.x + w);
    maxY = Math.max(maxY, item.y + h);
  }
  return { items, placed, edges, bounds: { minX, minY, maxX, maxY } };
}

/** Flow-view coordinates: in-memory drag offsets win over the auto layout. */
function flowRenderPositions(layout: FlowLayout): Map<string, { x: number; y: number }> {
  const positions = new Map<string, { x: number; y: number }>();
  for (const [id, auto] of layout.placed) {
    const local = flowLocalPositions.get(id);
    positions.set(id, local ? { x: local.x, y: local.y } : auto);
  }
  return positions;
}

/** Bezier path for a flow edge using the current render coordinates of both endpoints. */
function flowEdgePath(edge: FlowEdgeSpec, positions: Map<string, { x: number; y: number }>): string {
  const from = (edge.fromId ? positions.get(edge.fromId) : null) ?? edge.fromPos;
  const to = (edge.toId ? positions.get(edge.toId) : null) ?? edge.toPos;
  if (edge.kind === 'v') {
    const x1 = from.x + CARD_W / 2;
    const y1 = from.y + CARD_H;
    const x2 = to.x + CARD_W / 2;
    const y2 = to.y;
    const midY = (y1 + y2) / 2;
    return `M ${x1} ${y1} C ${x1} ${midY} ${x2} ${midY} ${x2} ${y2}`;
  }
  const x1 = from.x + CARD_W;
  const y1 = from.y + CARD_H / 2;
  const x2 = to.x;
  const y2 = to.y + CARD_H / 2;
  const dx = Math.max(40, Math.abs(x2 - x1));
  return `M ${x1} ${y1} C ${x1 + dx * 0.5} ${y1} ${x2 - dx * 0.5} ${y2} ${x2} ${y2}`;
}

function buildFlowVirtual(item: FlowVirtualItem): HTMLElement {
  if (item.variant === 'end') {
    const el = div('bp-flow-virtual bp-flow-end', item.text);
    el.style.left = `${item.x}px`;
    el.style.top = `${item.y}px`;
    el.style.width = `${item.w}px`;
    el.style.height = `${item.h}px`;
    return el;
  }
  const el = div(
    `bp-flow-virtual bp-flow-label bp-flow-label-${item.variant}` + (item.skipped === true ? ' is-skipped' : ''),
    item.text,
  );
  el.title = item.text;
  el.style.left = `${item.x}px`;
  el.style.top = `${item.y}px`;
  el.style.width = `${item.w}px`;
  el.style.height = `${item.h}px`;
  return el;
}

/** Flow edges: chain connections (never parentId). Endpoints follow dragged cards. */
function renderFlowEdges(layout: FlowLayout, nodes: BpNode[]): void {
  const svgNs = 'http://www.w3.org/2000/svg';
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const positions = renderedPositions;
  const parts: SVGPathElement[] = [];
  for (const edge of layout.edges) {
    const path = document.createElementNS(svgNs, 'path');
    path.setAttribute('d', flowEdgePath(edge, positions));
    const live =
      (edge.fromId ? byId.get(edge.fromId)?.status === 'running' : false) ||
      (edge.toId ? byId.get(edge.toId)?.status === 'running' : false);
    const classes = ['bp-edge'];
    if (live && edge.skipped !== true) classes.push('bp-edge-live');
    if (edge.skipped === true) classes.push('bp-flow-edge-skipped');
    path.setAttribute('class', classes.join(' '));
    parts.push(path);
  }
  edgesEl.replaceChildren(...parts);
}

function renderFlowCanvas(nodes: BpNode[], showProjectBadges: boolean): void {
  const layout = computeFlowLayout(nodes);
  renderedPositions = flowRenderPositions(layout);
  const signature = JSON.stringify([
    'flow',
    flowTaskType,
    showProjectBadges,
    Array.isArray(agents) ? agents.map((agent) => [agent.id, agent.name]) : null,
    nodeSignatureEntries(nodes, renderedPositions),
    layout.items.map((item) => {
      if (item.kind === 'node') {
        const pos = renderedPositions.get(item.node.id) ?? { x: item.x, y: item.y };
        return ['n', item.node.id, item.role, item.skipped, Math.round(pos.x), Math.round(pos.y)];
      }
      return ['v', item.variant, item.text, item.skipped === true, Math.round(item.x), Math.round(item.y)];
    }),
    layout.edges.map((edge) => [
      edge.kind,
      edge.fromId ?? '',
      edge.toId ?? '',
      Math.round(edge.fromPos.x),
      Math.round(edge.fromPos.y),
      Math.round(edge.toPos.x),
      Math.round(edge.toPos.y),
      edge.skipped === true,
    ]),
  ]);
  if (signature === nodesSignature) return;
  nodesSignature = signature;

  const { bounds } = layout;
  const w = Math.max(bounds.maxX + PAD, 1);
  const h = Math.max(bounds.maxY + PAD, 1);
  canvasInner.style.width = `${w}px`;
  canvasInner.style.height = `${h}px`;
  edgesEl.setAttribute('width', String(w));
  edgesEl.setAttribute('height', String(h));
  edgesEl.setAttribute('viewBox', `0 0 ${w} ${h}`);
  edgesEl.style.display = layout.items.length > 0 ? '' : 'none';

  renderFlowEdges(layout, nodes);

  nodesEl.replaceChildren();
  for (const item of layout.items) {
    if (item.kind === 'node') {
      const pos = renderedPositions.get(item.node.id) ?? { x: item.x, y: item.y };
      const card = buildCard(item.node, pos.x, pos.y, showProjectBadges);
      card.classList.add('bp-flow-card');
      card.dataset.flowRole = item.role;
      card.dataset.flowSkipped = item.skipped ? 'true' : 'false';
      if (item.skipped) card.classList.add('bp-flow-skipped');
      nodesEl.append(card);
    } else {
      nodesEl.append(buildFlowVirtual(item));
    }
  }
  repositionAgentMenu();
}

/** Per-node visual fields included in the canvas render signature (both views). */
function nodeSignatureEntries(nodes: BpNode[], positions: Map<string, { x: number; y: number }>): unknown[] {
  return nodes.map((n) => {
    const pos = positions.get(n.id) ?? { x: PAD, y: PAD };
    return [
      n.id,
      n.numberLabel ?? null,
      n.title,
      n.prompt,
      n.parentId,
      n.status,
      n.pendingCount ?? 0,
      n.waitingReason ?? null,
      n.agent ?? DEFAULT_AGENT_ID,
      n.error ?? null,
      n.directory ?? null,
      n.description ?? '',
      n.lastNote ?? '',
      n.receiptCount ?? 0,
      n.receiptKind ?? null,
      n.flag ?? 0,
      n.hasRun === true,
      nodeVersionCount(n),
      nodeCurrentVersion(n),
      Array.isArray(n.versions)
        ? n.versions.map((v) => [v.number, v.current === true, v.title ?? '', v.lastActiveAt ?? '', v.running === true])
        : null,
      Math.round(pos.x),
      Math.round(pos.y),
    ];
  });
}

function computeLayout(nodes: BpNode[]): { placed: Map<string, Position>; width: number; height: number } {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  // Same deterministic order for both directions: node number ↑, createdAt ↑, id.
  const ordered = [...nodes].sort(compareNodesForLayout);
  // 横排 grows left→right (tidy rows); 竖排 grows top→bottom (tidy columns).
  if (layoutDirection === '横') return computeHorizontalLayout(ordered, byId);
  return computeVerticalLayout(ordered, byId);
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

/** A ghost card drawn for a `new` item of a pending proposal. */
type GhostCard = { proposal: BpProposal; item: BpProposalItem; x: number; y: number; parentLabel: string };

/** `N3` / `n3` / `3` → 3; anything else → null (mirrors the service's parseNodeNumber). */
function parseNodeNumberRef(raw: string | undefined): number | null {
  const match = /^[Nn]?(\d+)$/.exec(String(raw ?? '').trim());
  if (!match) return null;
  const value = Number(match[1]);
  return Number.isInteger(value) && value > 0 ? value : null;
}

/**
 * Ghost cards for pending proposals' `new` items: placed below their `after`
 * target (another item of the same proposal, or an existing node) or below the
 * proposer node, siblings staggered to the right. Ghosts never enter
 * `renderedPositions`, so dragging/selecting/persisting positions is untouched.
 */
function pendingGhosts(nodes: BpNode[]): GhostCard[] {
  const ghosts: GhostCard[] = [];
  const slotByBase = new Map<string, number>();
  for (const proposal of proposalsList) {
    if (projectFilter && (proposal.directory ?? DEFAULT_DIR_FALLBACK) !== projectFilter) continue;
    const newItems = (proposal.items ?? []).filter((item) => item.kind === 'new');
    if (newItems.length === 0) continue;
    const byKey = new Map(newItems.map((item) => [item.key, item]));
    const placed = new Map<string, { x: number; y: number; parentLabel: string }>();
    const proposer = nodes.find((node) => node.id === proposal.proposerNodeId);
    const proposerLabel = proposer
      ? `${proposer.numberLabel ?? `N${proposer.number ?? 0}`}「${proposer.title}」`
      : '提案节点';

    const place = (item: BpProposalItem, seen: Set<string>): { x: number; y: number; parentLabel: string } => {
      const cached = placed.get(item.key);
      if (cached) return cached;
      let base: { x: number; y: number } | null = null;
      let parentLabel = proposerLabel;
      const refPos = (target: BpNode | undefined): { x: number; y: number } | null => {
        const pos = target ? renderedPositions.get(target.id) : undefined;
        return pos ? { x: pos.x, y: pos.y } : null;
      };
      if (item.after) {
        const keyItem = (proposal.items ?? []).find((entry) => entry.key === item.after);
        if (keyItem && keyItem.kind === 'new' && byKey.has(keyItem.key)) {
          parentLabel = `方案项 ${keyItem.key}${keyItem.name ? `「${keyItem.name}」` : ''}`;
          if (!seen.has(item.key)) {
            seen.add(item.key);
            const parentPos = place(byKey.get(keyItem.key)!, seen);
            base = { x: parentPos.x, y: parentPos.y };
          }
        } else if (keyItem) {
          const target = keyItem.nodeId ? nodes.find((node) => node.id === keyItem.nodeId) : undefined;
          base = refPos(target);
          if (target) parentLabel = `${target.numberLabel ?? `N${target.number ?? 0}`}「${target.title}」`;
        } else {
          const num = parseNodeNumberRef(item.after);
          const target = num !== null ? nodes.find((node) => node.number === num) : nodes.find((node) => node.id === item.after);
          base = refPos(target);
          if (target) parentLabel = `${target.numberLabel ?? `N${target.number ?? 0}`}「${target.title}」`;
        }
      }
      if (!base) {
        base = refPos(proposer);
        if (base) parentLabel = proposerLabel;
      }
      if (!base) base = { x: PAD, y: PAD };
      const baseKey = `${Math.round(base.x)},${Math.round(base.y)}`;
      const slot = slotByBase.get(baseKey) ?? 0;
      slotByBase.set(baseKey, slot + 1);
      const result = layoutDirection === '横'
        ? { x: base.x + COL_STEP, y: base.y + slot * ROW_STEP, parentLabel }
        : { x: base.x + slot * (CARD_W + 24), y: base.y + ROW_STEP, parentLabel };
      placed.set(item.key, result);
      return result;
    };

    for (const item of newItems) {
      const pos = place(item, new Set<string>());
      ghosts.push({ proposal, item, x: pos.x, y: pos.y, parentLabel: pos.parentLabel });
    }
  }
  return ghosts;
}

/** Ghost card for one pending-proposal `new` item (dashed, semi-transparent, not draggable). */
function buildGhostCard(ghost: GhostCard): HTMLElement {
  const { proposal, item } = ghost;
  const card = div('bp-node bp-proposal-ghost');
  card.dataset.proposalId = proposal.id;
  card.style.left = `${ghost.x}px`;
  card.style.top = `${ghost.y}px`;
  card.title = `方案 ${proposal.label ?? `F${proposal.number}`} 待确认：点击查看或编辑`;
  const head = div('bp-node-head');
  const num = item.numberLabel ?? (item.nodeNumber !== undefined ? `N${item.nodeNumber}` : '');
  const fullTitle = `${num} ${item.name ?? item.key}`.trim();
  const title = span('bp-node-title', fullTitle);
  title.title = fullTitle;
  const badge = span('bp-proposal-badge', '方案待确认');
  head.append(title, badge);
  const meta = div('bp-node-status');
  meta.append(
    span('bp-proposal-label', proposal.label ?? `F${proposal.number}`),
    span('bp-agent-badge', `[${item.type ?? DEFAULT_AGENT_ID}]`),
  );
  const desc = div('bp-node-prompt', (item.description ?? '').trim() || '（无描述）');
  const parent = div('bp-proposal-parent', `接在 ${ghost.parentLabel}`);
  card.append(head, meta, desc, parent);
  return card;
}

function renderCanvas(nodes: BpNode[]): void {
  // While a node drag is active a poll re-render would rebuild the DOM under
  // the pointer and break the drag; the drag end re-renders synchronously.
  if (nodeDrag) return;

  // Project badges on cards only make sense with more than one project.
  const showProjectBadges = (Array.isArray(projects) ? projects.length : 0) > 1;

  // Flow view: its own left-to-right role layout; no drag positions, no ghosts.
  if (flowMode()) {
    renderFlowCanvas(nodes, showProjectBadges);
    return;
  }

  const { placed } = computeLayout(nodes);
  renderedPositions = new Map(nodes.map((node) => [node.id, nodeRenderPosition(node, placed)]));
  const ghosts = pendingGhosts(nodes);

  // The signature includes the final render coordinates so a moved node (drag,
  // saved position, another client) rebuilds the canvas exactly once.
  const signature = JSON.stringify([
    showProjectBadges,
    Array.isArray(agents) ? agents.map((agent) => [agent.id, agent.name]) : null,
    nodeSignatureEntries(nodes, renderedPositions),
    ghosts.map((g) => [
      g.proposal.id,
      g.proposal.label ?? `F${g.proposal.number}`,
      g.item.key,
      g.item.numberLabel ?? null,
      g.item.name ?? '',
      g.item.type ?? '',
      g.item.description ?? '',
      g.parentLabel,
      Math.round(g.x),
      Math.round(g.y),
    ]),
  ]);
  if (signature === nodesSignature) return;
  nodesSignature = signature;

  let maxX = 0;
  let maxY = 0;
  for (const pos of [...renderedPositions.values(), ...ghosts]) {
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
  for (const ghost of ghosts) nodesEl.append(buildGhostCard(ghost));
  repositionAgentMenu();
}

/** Rebuilds every edge from the given card coordinates (also used while dragging). */
function renderEdges(nodes: BpNode[], coords: Map<string, { x: number; y: number }>): void {
  if (flowMode()) {
    // Flow view uses its own role-chain edges, never parentId.
    const visible = visibleNodes();
    renderFlowEdges(computeFlowLayout(visible), visible);
    return;
  }
  const svgNs = 'http://www.w3.org/2000/svg';
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const parts: SVGPathElement[] = [];
  const horizontal = layoutDirection === '横';
  for (const node of nodes) {
    if (!node.parentId) continue;
    const parentPos = coords.get(node.parentId);
    const childPos = coords.get(node.id);
    if (!parentPos || !childPos) continue;
    let d: string;
    if (horizontal) {
      // Right edge midpoint of the parent -> left edge midpoint of the child.
      const x1 = parentPos.x + CARD_W;
      const y1 = parentPos.y + CARD_H / 2;
      const x2 = childPos.x;
      const y2 = childPos.y + CARD_H / 2;
      const dx = Math.max(40, Math.abs(x2 - x1));
      const c1x = x1 + dx * 0.5;
      const c2x = x2 - dx * 0.5;
      d = `M ${x1} ${y1} C ${c1x} ${y1} ${c2x} ${y2} ${x2} ${y2}`;
    } else {
      const x1 = parentPos.x + CARD_W / 2;
      const y1 = parentPos.y + CARD_H;
      const x2 = childPos.x + CARD_W / 2;
      const y2 = childPos.y;
      const midY = y1 + (y2 - y1) / 2;
      d = `M ${x1} ${y1} V ${midY} H ${x2} V ${y2}`;
    }
    const path = document.createElementNS(svgNs, 'path');
    path.setAttribute('d', d);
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
  if (flowMode()) {
    // Flow view: fit the whole flow layout (real cards + virtual end/labels).
    const layout = computeFlowLayout(visibleNodes());
    if (layout.items.length === 0) {
      viewX = 0;
      viewY = 0;
      zoom = 1;
      applyViewTransform();
      void saveView();
      return;
    }
    const { minX, minY, maxX, maxY } = layout.bounds;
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
    return;
  }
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
      // Only the six-dot handle outside the card's top-left starts a drag;
      // presses elsewhere on the card fall through to the click-to-select path.
      // In the flow view the drag only updates the in-memory `flowLocalPositions`
      // (view-only offset, never saved as the canvas `position`).
      if (target.closest('.bp-node-drag') && card.dataset.nodeId) {
        event.preventDefault();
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
      if (flowMode()) flowLocalPositions.set(nodeDrag.id, pos);
      else localPositions.set(nodeDrag.id, pos);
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
        if (flowMode()) {
          // Flow view drag is local to the view: re-draw edges, never PATCH position.
          if (currentState) renderEdges(currentState.nodes, renderedPositions);
        } else {
          const pos = localPositions.get(drag.id);
          if (pos && currentState) {
            renderEdges(currentState.nodes, renderedPositions);
            void saveNodePosition(drag.id, pos);
          }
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

function nodeFlagValue(node: BpNode): 0 | 1 | 2 {
  return node.flag === 1 || node.flag === 2 ? node.flag : 0;
}

/** Agent display name in uppercase for the card's top row (`ORCHESTRATOR N3`). */
function agentCardLabel(id: string): string {
  const info = Array.isArray(agents) ? agents.find((item) => item.id === id) : null;
  const name = (info?.name || id || DEFAULT_AGENT_ID).trim();
  return name.toUpperCase();
}

function nodeNumberLabel(node: BpNode): string {
  if (node.numberLabel) return node.numberLabel;
  return typeof node.number === 'number' && node.number > 0 ? `N${node.number}` : '';
}

function nodeVersionCount(node: BpNode): number {
  if (typeof node.versionCount === 'number' && Number.isFinite(node.versionCount) && node.versionCount >= 0) {
    return Math.floor(node.versionCount);
  }
  if (Array.isArray(node.versions)) return node.versions.length;
  return node.hasRun === true || node.sessionId ? 1 : 1;
}

function nodeCurrentVersion(node: BpNode): number {
  if (typeof node.currentVersion === 'number' && Number.isFinite(node.currentVersion) && node.currentVersion >= 0) {
    return Math.floor(node.currentVersion);
  }
  const cur = Array.isArray(node.versions) ? node.versions.find((version) => version && version.current === true) : null;
  if (cur && typeof cur.number === 'number') return cur.number;
  return nodeVersionCount(node) || 1;
}

/** Original semantics: the version entry appears only when there is something to switch to. */
function showVersionEntry(node: BpNode): boolean {
  const count = nodeVersionCount(node);
  const current = nodeCurrentVersion(node);
  return count > 1 || (count > 0 && current > count);
}

/**
 * Card rail colour / glyph / status word.
 * Maps our service statuses onto the original Blueprint state vocabulary:
 *   idle → s-idle (−), run → s-run (three-bar wave), done → s-done (✓),
 *   waiting/error → s-ask (!), receipt answer → s-ask (?),
 *   receipt confirm → s-ask.is-confirm (!, wait tokens).
 */
function cardStateInfo(node: BpNode): CardVisual {
  if (node.status === 'running') return { state: 'run', word: '执行中', glyph: '' };
  if (node.status === 'waiting') {
    return {
      state: 'ask',
      word: '待批准',
      glyph: '!',
      title: node.waitingReason ? `等待：${node.waitingReason}` : '等待批准或表单答复',
    };
  }
  if (node.status === 'error') {
    return { state: 'ask', word: '失败', glyph: '!', title: node.error ?? undefined };
  }
  if (node.status === 'idle') {
    if (node.hasRun !== true) return { state: 'idle', word: '等待指令', glyph: '−' };
    if (node.receiptKind === 'answer') return { state: 'ask', word: '待回答', glyph: '?' };
    if (node.receiptKind === 'confirm') return { state: 'ask', word: '待确认', glyph: '!', confirm: true };
    return { state: 'done', word: '完成', glyph: '✓' };
  }
  return { state: 'idle', word: '空闲', glyph: '−' };
}

function iconButton(className: string, iconHtml: string, title: string, ariaLabel: string): HTMLButtonElement {
  const btn = button('', className);
  btn.innerHTML = iconHtml;
  btn.title = title;
  btn.setAttribute('aria-label', ariaLabel);
  return btn;
}

function buildCard(node: BpNode, x: number, y: number, _showProjectBadge: boolean): HTMLElement {
  const agentId = node.agent || DEFAULT_AGENT_ID;
  const info = cardStateInfo(node);
  const flag = nodeFlagValue(node);
  const isRunning = node.status === 'running';
  const isWaiting = node.status === 'waiting';
  const currentVersion = nodeCurrentVersion(node);
  const numLabel = nodeNumberLabel(node);

  const card = div('bp-node');
  card.dataset.nodeId = node.id;
  card.dataset.status = node.status;
  card.dataset.tone = info.state;
  card.dataset.flag = String(flag);
  card.style.left = `${x}px`;
  card.style.top = `${y}px`;
  card.tabIndex = 0;
  if (node.id === selectedId) card.classList.add('bp-selected');

  // Original node brick: o-<state> + compact Dock tree card + mark ring.
  const brickClasses = ['nbrick', `o-${info.state}`, 'ncompact', 'ntree', 'ndock'];
  if (info.state === 'ask' && !info.confirm) brickClasses.push('live');
  if (info.confirm) brickClasses.push('is-confirm');
  if (flag > 0) brickClasses.push('is-marked');
  if (flag === 2) brickClasses.push('is-marked-red');
  if (node.id === selectedId) brickClasses.push('sel');
  const brick = div(brickClasses.join(' '));

  // --- top row + name row (original .bhead grid: num/tools row 1, name/actions row 2)
  const bhead = div('bhead');
  const num = document.createElement('i');
  num.className = 'num';
  const kindEl = span('node-role-kind', agentCardLabel(agentId));
  kindEl.title = `节点类型：${agentLabel(agentId)}`;
  const numberEl = span('node-role-number', numLabel);
  numberEl.title = numLabel;
  num.append(kindEl, numberEl);

  const tools = span('node-tools');
  tools.setAttribute('role', 'group');
  tools.setAttribute('aria-label', '节点管理');
  const switchBtn = iconButton('node-switch', ICON_SWAP, '换类型', '切换节点类型');
  switchBtn.dataset.action = 'switch-agent';
  const delBtn = iconButton('node-delete', ICON_DELETE, '删除节点', '删除节点');
  delBtn.dataset.action = 'delete';
  tools.append(switchBtn, delBtn);

  const nameEl = span('bname', node.title);
  nameEl.title = node.title;

  const actions = span('node-actions');
  actions.setAttribute('role', 'group');
  actions.setAttribute('aria-label', '节点操作');
  const flagTitle = flag === 0 ? '标为黄色' : flag === 1 ? '标为红色' : '取消标记';
  const flagBtn = iconButton('node-mark' + (flag > 0 ? ' is-on' : ''), flag > 0 ? ICON_MARKED : ICON_MARK, flagTitle, '标记节点');
  flagBtn.dataset.action = 'flag';
  flagBtn.setAttribute('aria-pressed', flag > 0 ? 'true' : 'false');
  actions.append(flagBtn);
  if (showVersionEntry(node)) {
    const versionBtn = button(`v${currentVersion}`, 'node-versions');
    versionBtn.dataset.action = 'versions';
    versionBtn.title = '版本';
    versionBtn.setAttribute('aria-label', '切换节点版本');
    actions.append(versionBtn);
  }
  const playBtn = iconButton(
    'node-toggle',
    isRunning ? ICON_STOP : ICON_START,
    isRunning ? '停止节点' : isWaiting ? WAIT_RUN_HINT : node.status === 'error' && node.error ? node.error : '启动节点',
    isRunning ? '停止节点' : '启动节点',
  );
  playBtn.dataset.action = isRunning ? 'stop' : 'run';
  actions.append(playBtn);

  bhead.append(num, tools, nameEl, actions);

  // --- single state band: full-height rail + two-line summary with status word
  const band = div(`band s-${info.state}`);
  const rail = div('cell rail node-status-mark');
  rail.title = info.title || info.word;
  if (info.state === 'run') {
    rail.innerHTML = '<i class="ld ld-wave"><b></b><b></b><b></b></i>';
  } else {
    const glyph = document.createElement('i');
    glyph.textContent = info.glyph;
    rail.append(glyph);
  }
  const txt = div('cell txt');
  const description = (node.description ?? '').trim();
  const summaryText =
    (node.lastNote ?? '').trim() ||
    description ||
    node.prompt.replace(/\s+/g, ' ').trim() ||
    '（无任务描述）';
  const r1 = div('r1 r1-two');
  r1.title = summaryText;
  const gap = span('r1-gap');
  gap.setAttribute('aria-hidden', 'true');
  const statusWord = span('node-tree-status', info.word);
  const receiptPending = node.receiptKind === 'answer' || node.receiptKind === 'confirm';
  if (receiptPending) {
    statusWord.classList.add('is-clickable');
    statusWord.setAttribute('role', 'button');
    statusWord.tabIndex = 0;
    statusWord.title = `${info.title ? info.title + '；' : ''}点击去收件箱处理`;
    statusWord.addEventListener('click', (event) => {
      event.stopPropagation();
      openInbox();
    });
    statusWord.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        event.stopPropagation();
        openInbox();
      }
    });
  } else if (info.title) {
    statusWord.title = info.title;
  }
  r1.append(gap, statusWord, document.createTextNode(summaryText));
  txt.append(r1);
  band.append(rail, txt);
  brick.append(bhead, band);

  // six-dot drag handle outside top-left (only this handle drags the card)
  const drag = button('', 'bp-node-drag');
  drag.title = '按住拖动节点';
  drag.setAttribute('aria-label', '拖动节点');
  for (let i = 0; i < 6; i += 1) drag.append(span('bp-node-drag-dot'));

  // outer controls: + and - right column, + centered below the card
  const side = div('bp-card-side');
  const addSide = iconButton('bp-card-side-btn', ICON_ADD, '在它后面新建子节点', '在它后面新建子节点');
  addSide.dataset.action = 'add-child';
  const delSide = iconButton('bp-card-side-btn', ICON_REMOVE, '删除节点（移入回收站）', '删除节点');
  delSide.dataset.action = 'delete';
  side.append(addSide, delSide);
  const addBottom = iconButton('bp-card-bottom-add', ICON_ADD, '在它后面新建子节点', '在它后面新建子节点');
  addBottom.dataset.action = 'add-child';

  card.append(drag, brick, side, addBottom);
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
    if (!node) continue;
    const running = node.status === 'running';
    const waiting = node.status === 'waiting';
    const playBtn = card.querySelector<HTMLButtonElement>('.bp-card-play, .node-toggle');
    if (playBtn) {
      playBtn.innerHTML = running ? ICON_STOP : ICON_START;
      playBtn.dataset.action = running ? 'stop' : 'run';
      playBtn.disabled = running ? pending.has(`stop:${id}`) : pending.has(`run:${id}`);
      playBtn.title = running
        ? '停止节点'
        : waiting
          ? WAIT_RUN_HINT
          : node.status === 'error' && node.error
            ? node.error
            : '启动节点';
      playBtn.setAttribute('aria-label', running ? '停止节点' : '启动节点');
    }
    const flagBtn = card.querySelector<HTMLButtonElement>('.node-mark');
    if (flagBtn) {
      const flag = nodeFlagValue(node);
      flagBtn.disabled = pending.has(`flag:${id}`);
      flagBtn.classList.toggle('is-on', flag > 0);
      flagBtn.dataset.flag = String(flag);
      flagBtn.setAttribute('aria-pressed', flag > 0 ? 'true' : 'false');
    }
    const switchBtn = card.querySelector<HTMLButtonElement>('.node-switch');
    if (switchBtn) switchBtn.disabled = pending.has(`agent:${id}`);
    for (const delBtn of card.querySelectorAll<HTMLButtonElement>('.node-delete, .bp-card-side-btn[data-action="delete"]')) {
      delBtn.disabled = pending.has(`del:${id}`);
    }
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
  if (layoutBtn) layoutBtn.disabled = bulkBusy;
}

function renderSelectionHighlight(): void {
  for (const card of nodesEl.querySelectorAll<HTMLElement>('.bp-node')) {
    const on = card.dataset.nodeId === selectedId;
    card.classList.toggle('bp-selected', on);
    // The black selection ring is styled on the inner original brick (`.nbrick.sel`);
    // keep the incremental toggle in sync with buildCard's initial classes.
    const brick = card.querySelector<HTMLElement>('.nbrick');
    if (brick) brick.classList.toggle('sel', on);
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
  detailParentSig = '';
  detailReceiptsSignature = '';
  detailReceiptsError = null;
  dParentErrEl.hidden = true;
  dParentErrEl.textContent = '';
  detailEl.hidden = false;
  messagesEl.replaceChildren(div('bp-msg-empty', '加载消息中…'));
  renderSelectionHighlight();
  updateDetail();
  refreshButtons();
  // Detail dropdowns share the boot-loaded catalogues; if that boot fetch failed or came back
  // empty, reload now (and auto-retry keeps trying) instead of leaving the selects disabled.
  if (!modelsLoaded || modelsError !== null) void loadModels(true);
  if (!agentsLoaded || agentsError !== null) void loadAgents(true);
  void refreshMessages(id);
  void refreshReceipts();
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
  const numberText = node.numberLabel ?? (typeof node.number === 'number' ? `N${node.number}` : '');
  dNum.textContent = numberText || 'N?';
  dNum.hidden = !numberText;
  dTitle.textContent = node.title;
  dTitle.title = numberText ? `${numberText} ${node.title}` : node.title;
  dStatus.textContent = statusLabel(node);
  const typeText = agentLabel(node.agent || DEFAULT_AGENT_ID);
  dMetaEl.textContent = [numberText ? `编号 ${numberText}` : '', `类型 ${typeText}`].filter(Boolean).join(' · ');
  const description = (node.description ?? '').trim();
  dDescEl.hidden = !description;
  dDescEl.textContent = description ? `简介：${description}` : '';
  dDescEl.title = description;
  const lastNote = (node.lastNote ?? '').trim();
  dLastNoteEl.hidden = !lastNote;
  dLastNoteEl.textContent = lastNote ? `近况：${lastNote}` : '';
  dLastNoteEl.title = lastNote;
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
  renderDetailParent(node);
  renderDetailReceipts(node);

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

function clearModelsRetry(): void {
  if (modelsRetryTimer !== null) {
    window.clearTimeout(modelsRetryTimer);
    modelsRetryTimer = null;
  }
  modelsRetryDelay = CATALOG_RETRY_MS;
}

function scheduleModelsRetry(): void {
  if (modelsRetryTimer !== null) return;
  const delay = modelsRetryDelay;
  modelsRetryTimer = window.setTimeout(() => {
    modelsRetryTimer = null;
    if (modelsLoaded) return;
    void loadModels(true);
  }, delay);
  modelsRetryDelay = Math.min(CATALOG_RETRY_MAX_MS, modelsRetryDelay * 2);
}

async function loadModels(force = false): Promise<void> {
  if (modelsLoading) return;
  if (modelsLoaded && !force) return;
  if (modelsRetryTimer !== null) {
    window.clearTimeout(modelsRetryTimer);
    modelsRetryTimer = null;
  }
  modelsLoading = true;
  try {
    const res = await call('GET', '/models');
    if (res.status >= 200 && res.status < 300 && res.json && Array.isArray(res.json.models)) {
      const list = res.json.models as BpModelOption[];
      models = list;
      modelsError = null;
      if (list.length > 0) {
        modelsLoaded = true;
        clearModelsRetry();
      } else {
        // Cold directory / empty result: keep retrying instead of treating it as a hard failure.
        modelsLoaded = false;
        scheduleModelsRetry();
      }
    } else {
      models = null;
      modelsLoaded = false;
      modelsError = errText((res.json ?? {}) as ErrBody, res.status);
      scheduleModelsRetry();
    }
  } catch (error) {
    models = null;
    modelsLoaded = false;
    modelsError = describeError(error);
    scheduleModelsRetry();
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
    // The sidebar re-renders signature-guarded; the modal (when open)
    // keeps whatever directory the user already picked.
    renderSidebar();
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

function clearAgentsRetry(): void {
  if (agentsRetryTimer !== null) {
    window.clearTimeout(agentsRetryTimer);
    agentsRetryTimer = null;
  }
  agentsRetryDelay = CATALOG_RETRY_MS;
}

function scheduleAgentsRetry(): void {
  if (agentsRetryTimer !== null) return;
  const delay = agentsRetryDelay;
  agentsRetryTimer = window.setTimeout(() => {
    agentsRetryTimer = null;
    if (agentsLoaded) return;
    void loadAgents(true);
  }, delay);
  agentsRetryDelay = Math.min(CATALOG_RETRY_MAX_MS, agentsRetryDelay * 2);
}

async function loadAgents(force = false): Promise<void> {
  if (agentsLoading) return;
  if (agentsLoaded && !force) return;
  if (agentsRetryTimer !== null) {
    window.clearTimeout(agentsRetryTimer);
    agentsRetryTimer = null;
  }
  agentsLoading = true;
  try {
    const res = await call('GET', '/agents');
    if (res.status >= 200 && res.status < 300 && res.json && Array.isArray(res.json.agents)) {
      const list = res.json.agents as BpAgentOption[];
      agents = list;
      agentsError = null;
      if (list.length > 0) {
        agentsLoaded = true;
        clearAgentsRetry();
      } else {
        // Cold directory / empty result: retry shortly rather than showing a permanent failure.
        agentsLoaded = false;
        scheduleAgentsRetry();
      }
    } else {
      agents = null;
      agentsLoaded = false;
      agentsError = errText((res.json ?? {}) as ErrBody, res.status);
      scheduleAgentsRetry();
    }
  } catch (error) {
    agents = null;
    agentsLoaded = false;
    agentsError = describeError(error);
    scheduleAgentsRetry();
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

// --- parent node (PATCH /nodes/:id { parentId }) -----------------------------

/** ids of `nodeId` itself plus all descendants in the current state's parentId tree. */
function descendantIdsOf(nodeId: string, nodes: BpNode[]): Set<string> {
  const out = new Set<string>([nodeId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const item of nodes) {
      const parentId = item.parentId ?? null;
      if (parentId && out.has(parentId) && !out.has(item.id)) {
        out.add(item.id);
        changed = true;
      }
    }
  }
  return out;
}

/** Candidate parents: every node in state except this node and its descendants. */
function parentOptionsFor(node: BpNode): BpNode[] {
  const nodes = currentState?.nodes ?? [];
  const excluded = descendantIdsOf(node.id, nodes);
  return nodes
    .filter((item) => !excluded.has(item.id))
    .slice()
    .sort((a, b) => {
      const an = typeof a.number === 'number' ? a.number : Number.MAX_SAFE_INTEGER;
      const bn = typeof b.number === 'number' ? b.number : Number.MAX_SAFE_INTEGER;
      return an - bn || a.createdAt - b.createdAt;
    });
}

function detailParentSignature(node: BpNode, options: BpNode[]): string {
  return JSON.stringify([
    node.id,
    node.parentId ?? null,
    options.map((item) => [item.id, nodeNumberLabel(item), item.title, item.directory ?? null]),
  ]);
}

function renderDetailParent(node: BpNode): void {
  if (!dParentSelect) return;
  const current = node.parentId ?? '';
  const parentNode = current ? currentState?.nodes.find((item) => item.id === current) ?? null : null;
  dParentText.textContent = parentNode
    ? `接在谁后面：${nodeNumberLabel(parentNode)}「${parentNode.title}」`
    : '接在谁后面：无（独立节点）';
  dParentText.title = parentNode ? `${nodeNumberLabel(parentNode)}「${parentNode.title}」` : '独立根节点';
  const busy = pending.has(`parent:${node.id}`);
  dParentSelect.disabled = busy;
  if (busy) return; // keep the user's newly chosen option visible while the PATCH is in flight

  const options = parentOptionsFor(node);
  const sig = detailParentSignature(node, options);
  if (sig !== detailParentSig) {
    detailParentSig = sig;
    dParentSelect.replaceChildren();
    const rootOption = document.createElement('option');
    rootOption.value = '';
    rootOption.textContent = '无（独立节点）';
    dParentSelect.append(rootOption);
    for (const item of options) {
      const option = document.createElement('option');
      option.value = item.id;
      const num = nodeNumberLabel(item);
      option.textContent = num ? `${num}「${item.title}」` : `「${item.title}」`;
      option.title = `${num ? num + ' ' : ''}${item.title}${item.directory ? ` — ${item.directory}` : ''}`;
      dParentSelect.append(option);
    }
    if (current && !options.some((item) => item.id === current)) {
      const fallback = document.createElement('option');
      fallback.value = current;
      fallback.textContent = parentNode ? `${nodeNumberLabel(parentNode)}「${parentNode.title}」` : current;
      dParentSelect.append(fallback);
    }
    dParentSelect.value = current;
    if (dParentSelect.value !== current) dParentSelect.value = '';
  }
}

async function applyDetailParent(): Promise<void> {
  const id = selectedId;
  if (!id) return;
  const key = `parent:${id}`;
  if (pending.has(key)) return;
  const node = currentState?.nodes.find((item) => item.id === id);
  if (!node) return;
  const value = dParentSelect.value || null;
  if ((node.parentId ?? null) === value) return;
  pending.add(key);
  dParentErrEl.hidden = true;
  dParentErrEl.textContent = '';
  dParentSelect.disabled = true;
  refreshButtons();
  try {
    const res = await call('PATCH', `/nodes/${encodeURIComponent(id)}`, { parentId: value });
    if (res.status >= 200 && res.status < 300) {
      const updated = res.json?.node as BpNode | undefined;
      if (updated && updated.id === id && currentState) {
        const nodes = currentState.nodes.map((item) =>
          item.id === id ? { ...item, parentId: updated.parentId ?? null } : item,
        );
        detailParentSig = '';
        applyState({ ...currentState, nodes, liveCount: currentState.liveCount });
      }
      void tick();
    } else {
      dParentErrEl.textContent = `修改父节点失败：${errText((res.json ?? {}) as ErrBody, res.status)}`;
      dParentErrEl.hidden = false;
      dParentSelect.value = node.parentId ?? '';
    }
  } catch (error) {
    dParentErrEl.textContent = `修改父节点失败：${describeError(error)}`;
    dParentErrEl.hidden = false;
    dParentSelect.value = node.parentId ?? '';
  } finally {
    pending.delete(key);
    detailParentSig = '';
    updateDetail();
    refreshButtons();
  }
}

// ---------------------------------------------------------------------------
// Card actions: flag, agent menu, version stack, soft note
// ---------------------------------------------------------------------------

function findCardById(id: string): HTMLElement | null {
  for (const el of nodesEl.querySelectorAll<HTMLElement>('[data-node-id]')) {
    if (el.dataset.nodeId === id) return el;
  }
  return null;
}

async function cycleNodeFlag(id: string): Promise<void> {
  const key = `flag:${id}`;
  if (pending.has(key)) return;
  const node = currentState?.nodes.find((item) => item.id === id);
  if (!node) return;
  const current = nodeFlagValue(node);
  const next = ((current + 1) % 3) as 0 | 1 | 2;
  pending.add(key);
  if (currentState) {
    const nodes = currentState.nodes.map((item) => (item.id === id ? { ...item, flag: next } : item));
    applyState({ ...currentState, nodes });
  }
  refreshButtons();
  try {
    const res = await call('PATCH', `/nodes/${encodeURIComponent(id)}`, { flag: next });
    if (res.status >= 200 && res.status < 300) {
      const updated = res.json?.node as BpNode | undefined;
      if (updated && currentState) {
        const nodes = currentState.nodes.map((item) =>
          item.id === id ? { ...item, flag: nodeFlagValue(updated) } : item,
        );
        applyState({ ...currentState, nodes });
      }
      void tick();
    } else {
      showNotice(`标记失败：${errText((res.json ?? {}) as ErrBody, res.status)}`, 'error');
      if (currentState) {
        const nodes = currentState.nodes.map((item) => (item.id === id ? { ...item, flag: current } : item));
        applyState({ ...currentState, nodes });
      }
    }
  } catch (error) {
    showNotice(`标记失败：${describeError(error)}`, 'error');
    if (currentState) {
      const nodes = currentState.nodes.map((item) => (item.id === id ? { ...item, flag: current } : item));
      applyState({ ...currentState, nodes });
    }
  } finally {
    pending.delete(key);
    refreshButtons();
  }
}

function agentMenuAnchor(): HTMLElement | null {
  if (!agentMenu) return null;
  const card = findCardById(agentMenu.nodeId);
  return card?.querySelector<HTMLElement>('[data-action="switch-agent"]') ?? null;
}

function positionAgentMenu(menu: HTMLDivElement, anchor: HTMLElement): void {
  const wrapRect = canvasWrap.getBoundingClientRect();
  const btnRect = anchor.getBoundingClientRect();
  menu.style.visibility = 'hidden';
  const menuRect = menu.getBoundingClientRect();
  let left = btnRect.left - wrapRect.left;
  left = Math.max(4, Math.min(left, Math.max(4, wrapRect.width - menuRect.width - 4)));
  let top = btnRect.top - wrapRect.top - menuRect.height - 4;
  if (top < 4) top = btnRect.bottom - wrapRect.top + 4;
  menu.style.left = `${left}px`;
  menu.style.top = `${top}px`;
  menu.style.visibility = '';
}

function repositionAgentMenu(): void {
  if (!agentMenu) return;
  const anchor = agentMenuAnchor();
  if (!anchor) {
    closeAgentMenu();
    return;
  }
  positionAgentMenu(agentMenu.el, anchor);
}

function onAgentMenuDocDown(event: PointerEvent): void {
  if (!agentMenu) return;
  const target = event.target as Node | null;
  if (target && (agentMenu.el.contains(target) || agentMenuAnchor()?.contains(target))) return;
  closeAgentMenu();
}

function onAgentMenuDocKey(event: KeyboardEvent): void {
  if (event.key !== 'Escape') return;
  event.preventDefault();
  closeAgentMenu();
}

function closeAgentMenu(): void {
  if (!agentMenu) return;
  agentMenu.el.remove();
  document.removeEventListener('pointerdown', onAgentMenuDocDown, true);
  document.removeEventListener('keydown', onAgentMenuDocKey, true);
  agentMenu = null;
}

function openAgentMenu(nodeId: string, anchor: HTMLElement): void {
  const same = agentMenu?.nodeId === nodeId;
  closeAgentMenu();
  if (same) return;
  const node = currentState?.nodes.find((item) => item.id === nodeId);
  if (!node) return;
  const menu = div('bp-agent-menu');
  menu.setAttribute('role', 'menu');
  const current = node.agent || DEFAULT_AGENT_ID;
  if (!Array.isArray(agents) || agents.length === 0) {
    menu.append(div('bp-agent-menu-empty', agentsError ? '类型列表加载失败' : '加载类型列表中…'));
    if (!agentsLoaded || agentsError !== null) {
      void loadAgents(true).then(() => {
        if (agentMenu && agentMenu.nodeId === nodeId) {
          const refreshed =
            findCardById(nodeId)?.querySelector<HTMLElement>('[data-action="switch-agent"]') ?? null;
          closeAgentMenu();
          if (refreshed) openAgentMenu(nodeId, refreshed);
        }
      });
    }
  } else {
    for (const agent of agents) {
      const item = button('', 'bp-agent-menu-item');
      item.setAttribute('role', 'menuitem');
      item.dataset.agent = agent.id;
      item.textContent = agentOptionText(agent);
      if (agent.id === current) item.classList.add('bp-active');
      item.disabled = pending.has(`agent:${nodeId}`);
      item.addEventListener('click', (event) => {
        event.stopPropagation();
        closeAgentMenu();
        void setNodeAgent(nodeId, agent.id);
      });
      menu.append(item);
    }
  }
  canvasWrap.append(menu);
  agentMenu = { nodeId, el: menu };
  positionAgentMenu(menu, anchor);
  document.addEventListener('pointerdown', onAgentMenuDocDown, true);
  document.addEventListener('keydown', onAgentMenuDocKey, true);
}

async function setNodeAgent(id: string, agent: string): Promise<void> {
  const key = `agent:${id}`;
  if (pending.has(key)) return;
  const node = currentState?.nodes.find((item) => item.id === id);
  if (!node) return;
  if ((node.agent || DEFAULT_AGENT_ID) === agent) return;
  pending.add(key);
  refreshButtons();
  try {
    const res = await call('POST', `/nodes/${encodeURIComponent(id)}/agent`, { agent });
    if (res.status >= 200 && res.status < 300) {
      const updated = res.json?.node as BpNode | undefined;
      if (updated && updated.id === id && currentState) {
        const nodes = currentState.nodes.map((item) =>
          item.id === id ? { ...item, agent: updated.agent ?? agent } : item,
        );
        applyState({ ...currentState, nodes });
      }
      void tick();
    } else {
      showNotice(`切换节点类型失败：${errText((res.json ?? {}) as ErrBody, res.status)}`, 'error');
    }
  } catch (error) {
    showNotice(`切换节点类型失败：${describeError(error)}`, 'error');
  } finally {
    pending.delete(key);
    if (selectedId === id) updateDetail();
    refreshButtons();
  }
}

function showSoftNote(text: string): void {
  if (!text) return;
  window.clearTimeout(softNoteTimer);
  if (softNoteEl) softNoteEl.remove();
  const el = div('bp-soft-note', text);
  softNoteEl = el;
  canvasWrap.append(el);
  softNoteTimer = window.setTimeout(() => {
    if (softNoteEl === el) softNoteEl = null;
    el.remove();
  }, 4300);
}

// --- version stack (ported from original 版本叠.js) --------------------------

function versionTimeText(value: number | string | undefined): string {
  if (value === undefined || value === null || value === '') return '';
  const date = typeof value === 'number' ? new Date(value) : new Date(String(value));
  if (Number.isNaN(date.getTime())) return '';
  const p = (n: number) => String(n).padStart(2, '0');
  const year = date.getFullYear() === new Date().getFullYear() ? '' : `${date.getFullYear()}-`;
  return `${year}${p(date.getMonth() + 1)}-${p(date.getDate())} ${p(date.getHours())}:${p(date.getMinutes())}`;
}

function versionAgoText(value: number | string | undefined, now = Date.now()): string {
  if (value === undefined || value === null || value === '') return '';
  const t = typeof value === 'number' ? value : new Date(String(value)).getTime();
  if (!t || Number.isNaN(t)) return '';
  const mins = Math.round((now - t) / 60000);
  if (mins < 2) return '刚才';
  if (mins < 60) return `${mins} 分钟前`;
  if (mins < 24 * 60) return `${Math.round(mins / 60)} 小时前`;
  return versionTimeText(t);
}

function normalizeVersion(raw: unknown): VersionOverlayCard | null {
  if (!raw || typeof raw !== 'object') return null;
  const record = raw as Record<string, unknown>;
  const number = Number(record.number);
  if (!Number.isFinite(number) || number <= 0) return null;
  return {
    number: Math.floor(number),
    sessionId: typeof record.sessionId === 'string' ? record.sessionId : null,
    createdAt: record.createdAt as number | string | undefined,
    lastActiveAt: record.lastActiveAt as number | string | undefined,
    title: typeof record.title === 'string' ? record.title : undefined,
    current: record.current === true,
    running: record.running === true || record.inBackground === true,
  };
}

function fallbackVersionsFromNode(node: BpNode): VersionOverlayCard[] {
  const raw = Array.isArray(node.versions)
    ? node.versions.map(normalizeVersion).filter((v): v is VersionOverlayCard => v !== null)
    : [];
  const list = [...raw].sort((a, b) => a.number - b.number);
  if (list.length === 0) {
    return [
      {
        number: 1,
        sessionId: node.sessionId,
        createdAt: node.createdAt,
        title: node.title,
        current: true,
      },
    ];
  }
  if (!list.some((v) => v.current)) {
    const currentNum = nodeCurrentVersion(node);
    const match = list.find((v) => v.number === currentNum);
    if (match) match.current = true;
    else {
      const freshNum = currentNum > list.length ? currentNum : list.length + 1;
      list.push({ number: freshNum, title: node.title, current: true, fresh: true });
    }
  }
  return list;
}

function versionsFromList(rawList: unknown[], currentVersion: number | undefined, node?: BpNode): VersionOverlayCard[] {
  const list = rawList
    .map(normalizeVersion)
    .filter((v): v is VersionOverlayCard => v !== null)
    .sort((a, b) => a.number - b.number);
  if (list.length === 0) return node ? fallbackVersionsFromNode(node) : [];
  if (!list.some((v) => v.current)) {
    const target = typeof currentVersion === 'number' && currentVersion > 0 ? Math.floor(currentVersion) : list.length;
    const match = list.find((v) => v.number === target);
    if (match) match.current = true;
    else {
      const freshNum = target > list.length ? target : list.length + 1;
      list.push({ number: freshNum, title: node?.title, current: true, fresh: true });
    }
  }
  return list;
}

function versionCardPosition(index: number, focus: number, height: number): { top: number; height: number; scale: number; opacity: number; z: number; at: string } {
  const d = index - focus;
  const k = Math.min(Math.abs(d), VS_REVEAL + 1);
  if (d === 0) return { top: 0, height, scale: 1, opacity: 1, z: 20, at: 'mid' };
  const step = VS_STRIP_HEIGHT - VS_OVERLAP;
  const scale = 1 - k * VS_SCALE_STEP;
  const opacity = Math.abs(d) > VS_REVEAL ? 0 : 1 - (k - 1) * VS_FADE_STEP;
  if (d < 0) {
    return { top: -VS_GAP - VS_OVERLAP - k * step, height: VS_STRIP_HEIGHT, scale, opacity, z: 20 - k, at: 'up' };
  }
  return { top: height + VS_GAP + (k - 1) * step, height: VS_STRIP_HEIGHT, scale, opacity, z: 20 - k, at: 'down' };
}

function renderVersionMsg(st: VersionOverlay): void {
  if (!st.msg) {
    if (st.msgEl) {
      st.msgEl.remove();
      st.msgEl = null;
    }
    return;
  }
  if (!st.msgEl) {
    st.msgEl = document.createElement('p');
    st.msgEl.className = 'bp-vs-msg';
    st.msgEl.setAttribute('role', 'alert');
    st.stack.append(st.msgEl);
  }
  st.msgEl.textContent = st.msg;
  st.msgEl.style.top = `${Math.max(84, CARD_H) + 8}px`;
}

function updateVersionOverlay(st: VersionOverlay): void {
  const H = Math.max(84, CARD_H);
  const focus = Math.max(0, Math.min(st.versions.length - 1, st.focus));
  st.focus = focus;
  st.cardEls.forEach(({ el, card, index }) => {
    const pos =
      st.opened && !st.closing
        ? versionCardPosition(index, focus, H)
        : { top: 0, height: H, scale: 1, opacity: index === focus ? 1 : 0, z: index === focus ? 20 : 10, at: index === focus ? 'mid' : 'up' };
    const d = index - focus;
    el.dataset.at = pos.at;
    el.style.top = `${pos.top}px`;
    el.style.height = `${pos.height}px`;
    el.style.transform = `scale(${pos.scale})`;
    el.style.opacity = String(pos.opacity);
    el.style.zIndex = String(pos.z);
    el.style.transitionDelay = st.opened && !st.closing ? '0s' : `${Math.min(Math.abs(d), 3) * 0.03}s`;
    el.style.pointerEvents = pos.opacity ? 'auto' : 'none';
    const focused = index === focus;
    const meta = st.metaEls.get(index);
    if (meta) {
      meta.hidden = !focused;
      if (focused) {
        const ago = card.fresh ? '' : card.lastActiveAt ? `最后动 ${versionAgoText(card.lastActiveAt)}` : '';
        const hint = card.current ? '图上现在用的就是这一版' : card.fresh ? '' : '停在这里一会儿就切到这一版';
        meta.textContent = [ago, hint].filter(Boolean).join(' · ');
      }
    }
  });
  const buttons = st.rail.querySelectorAll<HTMLButtonElement>('button');
  if (buttons[0]) buttons[0].disabled = focus <= 0;
  if (buttons[1]) buttons[1].disabled = focus >= st.versions.length - 1;
  const counter = st.rail.querySelector<HTMLElement>('b');
  if (counter) counter.textContent = `${focus + 1} / ${st.versions.length}`;
  const dots = st.rail.querySelectorAll<HTMLElement>('.bp-vs-dots > i');
  dots.forEach((dot, i) => {
    if (i === focus) dot.setAttribute('data-on', '');
    else dot.removeAttribute('data-on');
  });
  renderVersionMsg(st);
}

function buildVersionRail(st: VersionOverlay): void {
  st.rail.replaceChildren();
  const up = button('↑', '');
  up.type = 'button';
  up.title = '上一张';
  up.setAttribute('aria-label', '上一张');
  up.addEventListener('click', (event) => {
    event.stopPropagation();
    moveVersionFocus(st, -1);
  });
  const counter = document.createElement('b');
  const down = button('↓', '');
  down.type = 'button';
  down.title = '下一张';
  down.setAttribute('aria-label', '下一张');
  down.addEventListener('click', (event) => {
    event.stopPropagation();
    moveVersionFocus(st, 1);
  });
  const dots = span('bp-vs-dots');
  dots.setAttribute('aria-hidden', 'true');
  st.versions.forEach((_, index) => {
    const dot = document.createElement('i');
    if (index === st.focus) dot.setAttribute('data-on', '');
    dot.addEventListener('click', (event) => {
      event.stopPropagation();
      setVersionOverlayFocus(st, index);
    });
    dots.append(dot);
  });
  const small = document.createElement('small');
  small.append(span('', '滚轮或 ↑↓ 翻'), span('', 'Esc 收起'));
  st.rail.append(up, counter, down, dots, small);
}

function buildVersionOverlayCards(st: VersionOverlay): void {
  for (const entry of st.cardEls) entry.el.remove();
  st.cardEls = [];
  st.metaEls.clear();
  st.versions.forEach((card, index) => {
    const el = div('bp-vs-card' + (card.current ? ' is-current' : '') + (card.fresh ? ' is-fresh' : ''));
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', `第 ${card.number} 版`);
    if (card.current) el.setAttribute('aria-current', 'true');
    const head = div('bp-vs-head');
    const num = document.createElement('i');
    num.textContent = `v${card.number}`;
    const time = span('', card.fresh ? '当前会话尚未开始' : versionTimeText(card.createdAt ?? card.lastActiveAt));
    time.title = time.textContent ?? '';
    head.append(num, time);
    if (card.current) {
      const em = document.createElement('em');
      em.textContent = '正在用';
      head.append(em);
    } else if (card.running) {
      const em = document.createElement('em');
      em.className = 'is-run';
      em.textContent = '在后台跑';
      head.append(em);
    }
    const title = document.createElement('b');
    title.className = 'bp-vs-title';
    title.textContent = card.fresh ? st.nodeTitle || `第 ${card.number} 版` : card.title || `第 ${card.number} 版的对话`;
    title.title = title.textContent;
    const meta = document.createElement('p');
    meta.className = 'bp-vs-meta';
    meta.hidden = true;
    el.append(head, title, meta);
    el.addEventListener('click', (event) => {
      event.stopPropagation();
      if (st.focus !== index) setVersionOverlayFocus(st, index);
      else if (card.fresh) void createVersionFromOverlay(st);
    });
    st.cardEls.push({ el, card, index });
    st.metaEls.set(index, meta);
    st.stack.insertBefore(el, st.rail);
  });
  buildVersionRail(st);
  updateVersionOverlay(st);
}

function scheduleVersionSwitch(st: VersionOverlay): void {
  window.clearTimeout(st.switchTimer);
  if (!st.opened || st.closing) return;
  const card = st.versions[st.focus];
  if (!card || card.fresh) return;
  if (card.current || st.used === card.number) return;
  st.switchTimer = window.setTimeout(() => {
    if (versionOverlay !== st || st.closing) return;
    void applyVersionSwitch(st, card);
  }, VS_SWITCH_DELAY_MS);
}

function setVersionOverlayFocus(st: VersionOverlay, index: number): void {
  const clamped = Math.max(0, Math.min(st.versions.length - 1, index));
  if (clamped === st.focus) {
    const card = st.versions[st.focus];
    if (card && card.fresh) void createVersionFromOverlay(st);
    else scheduleVersionSwitch(st);
    return;
  }
  st.focus = clamped;
  updateVersionOverlay(st);
  const card = st.versions[st.focus];
  if (card && card.fresh) void createVersionFromOverlay(st);
  else scheduleVersionSwitch(st);
}

function moveVersionFocus(st: VersionOverlay, delta: number): void {
  setVersionOverlayFocus(st, st.focus + delta);
}

function applyVersionSwitch(st: VersionOverlay, card: VersionOverlayCard): Promise<void> {
  const req = st.switchChain.catch(() => undefined).then(async () => {
    if (versionOverlay !== st) return;
    if (st.used === card.number) return;
    st.msg = '';
    renderVersionMsg(st);
    try {
      const res = await call('POST', `/nodes/${encodeURIComponent(st.nodeId)}/versions/switch`, { number: card.number });
      if (versionOverlay !== st) return;
      if (res.status >= 200 && res.status < 300) {
        st.used = card.number;
        st.versions = st.versions.map((v) => ({
          ...v,
          current: v.number === card.number,
          fresh: v.number === card.number ? false : v.fresh,
        }));
        const idx = st.versions.findIndex((v) => v.number === card.number);
        if (idx >= 0) st.focus = idx;
        if (currentState) {
          const nodes = currentState.nodes.map((item) =>
            item.id === st.nodeId
              ? {
                  ...item,
                  currentVersion: card.number,
                  sessionId: card.sessionId ?? item.sessionId,
                  versions: st.versions.map((v) => ({ ...v })),
                }
              : item,
          );
          applyState({ ...currentState, nodes });
        }
        showSoftNote(`${st.nodeTitle} 换成了第 ${card.number} 版`);
        buildVersionOverlayCards(st);
        void tick();
      } else {
        st.msg = `切换版本失败：${errText((res.json ?? {}) as ErrBody, res.status)}`;
        renderVersionMsg(st);
      }
    } catch (error) {
      st.msg = `切换版本失败：${describeError(error)}`;
      renderVersionMsg(st);
    }
  });
  st.switchChain = req.catch(() => undefined);
  return req;
}

async function createVersionFromOverlay(st: VersionOverlay): Promise<void> {
  if (st.creating || st.closing) return;
  const card = st.versions[st.focus];
  if (!card || !card.fresh) return;
  st.creating = true;
  window.clearTimeout(st.switchTimer);
  try {
    const res = await call('POST', `/nodes/${encodeURIComponent(st.nodeId)}/versions`, {});
    if (versionOverlay !== st) return;
    if (res.status >= 200 && res.status < 300) {
      const node = currentState?.nodes.find((item) => item.id === st.nodeId);
      const body = (res.json ?? {}) as any;
      let list: VersionOverlayCard[] | null = null;
      let currentVersion: number | undefined;
      if (Array.isArray(body.versions)) {
        currentVersion = typeof body.currentVersion === 'number' ? body.currentVersion : undefined;
        list = versionsFromList(body.versions, currentVersion, node);
      } else if (body.node && Array.isArray(body.node.versions)) {
        currentVersion = typeof body.node.currentVersion === 'number' ? body.node.currentVersion : undefined;
        list = versionsFromList(body.node.versions, currentVersion, node);
      }
      if (!list) {
        const read = await call('GET', `/nodes/${encodeURIComponent(st.nodeId)}/versions`);
        if (read.status >= 200 && read.status < 300 && read.json && Array.isArray(read.json.versions)) {
          currentVersion = typeof read.json.currentVersion === 'number' ? read.json.currentVersion : currentVersion;
          list = versionsFromList(read.json.versions, currentVersion, node);
        }
      }
      if (list && list.length > 0) {
        st.versions = list;
        const cur = list.find((v) => v.current);
        st.used = cur?.number ?? null;
        const idx = list.findIndex((v) => v.current === true);
        st.focus = idx >= 0 ? idx : Math.max(0, list.findIndex((v) => v.number === card.number));
      } else {
        st.versions = st.versions.map((v) =>
          v.number === card.number
            ? { ...v, fresh: false, current: true }
            : { ...v, current: false, fresh: v.fresh },
        );
        const idx = st.versions.findIndex((v) => v.number === card.number);
        st.focus = idx >= 0 ? idx : st.focus;
        st.used = card.number;
      }
      st.msg = '';
      buildVersionOverlayCards(st);
      void tick();
    } else {
      st.msg = `新建版本失败：${errText((res.json ?? {}) as ErrBody, res.status)}`;
      renderVersionMsg(st);
    }
  } catch (error) {
    st.msg = `新建版本失败：${describeError(error)}`;
    renderVersionMsg(st);
  } finally {
    st.creating = false;
  }
}

function destroyVersionOverlay(st: VersionOverlay): void {
  window.clearTimeout(st.switchTimer);
  document.removeEventListener('keydown', onVersionOverlayKey, true);
  st.root.remove();
  if (versionOverlay === st) versionOverlay = null;
}

function onVersionOverlayKey(event: KeyboardEvent): void {
  const st = versionOverlay;
  if (!st) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    void closeVersionOverlay();
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    event.stopPropagation();
    moveVersionFocus(st, -1);
  } else if (event.key === 'ArrowDown') {
    event.preventDefault();
    event.stopPropagation();
    moveVersionFocus(st, 1);
  }
}

function closeVersionOverlay(immediate = false): Promise<void> {
  const st = versionOverlay;
  if (!st) return Promise.resolve();
  if (st.closing) return st.switchChain.catch(() => undefined);
  st.closing = true;
  window.clearTimeout(st.switchTimer);
  const finish = (): void => {
    st.root.dataset.closing = '';
    delete st.root.dataset.open;
    const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.setTimeout(() => {
      if (versionOverlay === st) destroyVersionOverlay(st);
    }, immediate || reduced ? 0 : 260);
  };
  if (immediate) {
    finish();
    return Promise.resolve();
  }
  const card = st.versions[st.focus];
  if (card && !card.fresh && !card.current) {
    return applyVersionSwitch(st, card).finally(finish);
  }
  return st.switchChain.catch(() => undefined).finally(finish);
}

async function fetchNodeVersions(st: VersionOverlay): Promise<void> {
  try {
    const res = await call('GET', `/nodes/${encodeURIComponent(st.nodeId)}/versions`);
    if (versionOverlay !== st || st.closing) return;
    if (res.status >= 200 && res.status < 300 && res.json && Array.isArray(res.json.versions)) {
      const node = currentState?.nodes.find((item) => item.id === st.nodeId);
      const currentVersion = typeof res.json.currentVersion === 'number' ? res.json.currentVersion : undefined;
      const list = versionsFromList(res.json.versions, currentVersion, node);
      if (list.length > 0) {
        st.versions = list;
        const cur = list.find((v) => v.current);
        st.used = cur && !cur.fresh ? cur.number : null;
        const idx = list.findIndex((v) => v.current === true);
        st.focus = idx >= 0 ? idx : 0;
        if (!st.closing) {
          buildVersionOverlayCards(st);
          scheduleVersionSwitch(st);
        }
      }
    }
  } catch {
    /* keep the local fallback version list */
  }
}

function openVersionOverlay(nodeId: string): void {
  if (versionOverlay && versionOverlay.nodeId === nodeId) {
    void closeVersionOverlay();
    return;
  }
  if (versionOverlay) destroyVersionOverlay(versionOverlay);
  const node = currentState?.nodes.find((item) => item.id === nodeId);
  const pos = renderedPositions.get(nodeId);
  if (!node || !pos) return;
  closeAgentMenu();
  const H = Math.max(84, CARD_H);
  const root = div('bp-vs');
  const dim = div('bp-vs-dim');
  dim.addEventListener('pointerdown', (event) => {
    event.stopPropagation();
    void closeVersionOverlay();
  });
  const stack = div('bp-vs-stack');
  stack.tabIndex = -1;
  stack.setAttribute('role', 'dialog');
  stack.setAttribute('aria-modal', 'true');
  stack.setAttribute('aria-label', `${node.title} 的版本`);
  stack.style.left = `${pos.x}px`;
  stack.style.top = `${pos.y}px`;
  stack.style.width = `${CARD_W}px`;
  stack.style.height = `${H}px`;
  stack.addEventListener('pointerdown', (event) => event.stopPropagation());
  stack.addEventListener('click', (event) => event.stopPropagation());
  const rail = div('bp-vs-rail');
  rail.style.left = `${CARD_W + 12}px`;
  const versions = fallbackVersionsFromNode(node);
  const currentIdx = Math.max(0, versions.findIndex((v) => v.current === true));
  const st: VersionOverlay = {
    nodeId,
    nodeTitle: node.title,
    root,
    stack,
    rail,
    msgEl: null,
    versions,
    focus: currentIdx,
    opened: false,
    closing: false,
    msg: '',
    used: versions[currentIdx] && !versions[currentIdx].fresh ? versions[currentIdx].number : null,
    creating: false,
    wheelAcc: 0,
    wheelAt: 0,
    switchTimer: 0,
    switchChain: Promise.resolve(),
    cardEls: [],
    metaEls: new Map(),
  };
  versionOverlay = st;
  stack.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      event.stopPropagation();
      const now = performance.now();
      if (now - st.wheelAt < 140) return;
      st.wheelAcc += event.deltaY;
      if (Math.abs(st.wheelAcc) >= 40) {
        moveVersionFocus(st, st.wheelAcc > 0 ? 1 : -1);
        st.wheelAcc = 0;
        st.wheelAt = now;
      }
    },
    { passive: false },
  );
  root.append(dim, stack);
  root.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      event.stopPropagation();
    },
    { passive: false },
  );
  stack.append(rail);
  canvasInner.append(root);
  buildVersionOverlayCards(st);
  document.addEventListener('keydown', onVersionOverlayKey, true);
  try {
    stack.focus({ preventScroll: true });
  } catch {
    stack.focus();
  }
  const raf =
    typeof requestAnimationFrame === 'function'
      ? requestAnimationFrame
      : (cb: FrameRequestCallback) => window.setTimeout(() => cb(Date.now()), 16);
  raf(() =>
    raf(() => {
      if (versionOverlay !== st) return;
      st.opened = true;
      root.dataset.open = '';
      root.removeAttribute('data-closing');
      updateVersionOverlay(st);
      scheduleVersionSwitch(st);
    }),
  );
  void fetchNodeVersions(st);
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
  } else if (res.status === 400 && (res.json as ErrBody | null)?.error === 'no-session') {
    // No current session (e.g. a fresh version slot not started yet) is a normal waiting state.
    renderMessages(id, []);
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
  const action = kind === 'stop' ? 'stop' : 'start';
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
      // Native BFNOMAD control plane: intake commands / gate replies come back with a receipt message.
      const flowReply = (res.json as any)?.flow;
      if (flowReply && typeof flowReply.message === 'string' && flowReply.message.trim()) {
        const warn = flowReply.kind === 'gate'
          ? !(flowReply.decision === 'approve' || flowReply.decision === 'reject')
          : ['usage', 'busy', 'error', 'triage-busy'].includes(String(flowReply.command ?? ''));
        const text = flowReply.message.trim();
        showNotice(text.length > 600 ? `${text.slice(0, 600)}…` : text, warn ? 'warn' : 'ok', 8000);
      }
      await refreshMessages(id);
      void tick();
      void loadFlowState();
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
  setBtnLabel(trashBtn, `回收站 (${trashCount})`);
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

function pendingQueryForDirectory(dir: string): string {
  return dir ? `?directory=${encodeURIComponent(dir)}` : '';
}

function projectLabelForDirectory(dir: string | null | undefined): string {
  const text = String(dir ?? '').trim();
  if (!text) return '';
  const project = (Array.isArray(projects) ? projects : []).find((item) => item.directory === text);
  if (project) {
    const label = (project.displayName || project.name || directoryBasename(project.directory)).trim();
    if (label) return label;
  }
  return directoryBasename(text);
}

/** Project badge label for a node's pending item; only shown in 「全部项目」. */
function projectBadgeForNodeId(nodeId: string | null | undefined): string {
  if (projectFilter || !nodeId) return '';
  const node = currentState?.nodes.find((item) => item.id === nodeId);
  if (!node) return '';
  const dir = node.directory ?? DEFAULT_DIR_FALLBACK;
  return projectLabelForDirectory(dir);
}

function pendingTotalsForButton(): { inbox: number; receipts: number } {
  if (!projectFilter) return { inbox: inboxCount, receipts: receiptCount };
  let inbox = 0;
  let receipts = 0;
  for (const node of currentState?.nodes ?? []) {
    if (node.directory !== projectFilter) continue;
    inbox += Number(node.pendingCount ?? 0);
    receipts += Number(node.receiptCount ?? 0);
  }
  return { inbox, receipts };
}

function updateInboxButton(): void {
  if (!inboxBtn) return;
  const totals = pendingTotalsForButton();
  setBtnLabel(inboxBtn, `收件箱 (${totals.inbox + totals.receipts})`);
  inboxBtn.title = projectFilter ? '打开收件箱（当前项目的待处理权限/表单与节点收件）' : '打开收件箱（待处理的权限/表单与节点收件）';
}

/**
 * Clears the pending lists when the project filter changes so entries from the
 * previous selection are never shown while the freshly filtered request runs.
 */
function clearPendingListsForFilterChange(): void {
  inboxItems = [];
  receiptsList = [];
  inboxSignature = '';
  receiptsSignature = '';
  railSignature = '';
  detailReceiptsSignature = '';
  renderInbox();
  renderReceipts();
  renderDetailReceiptsForSelected();
  renderConfirmRail();
  updateInboxButton();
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
  renderReceipts();
  void loadInbox();
}

function closeInbox(): void {
  inboxModalEl.hidden = true;
  setInboxError(null);
}

async function loadInbox(): Promise<void> {
  const seq = ++inboxRequestSeq;
  const filterAtRequest = projectFilter;
  const query = pendingQueryForDirectory(filterAtRequest);
  const [inboxResult, receiptsResult] = await Promise.allSettled([call('GET', `/inbox${query}`), call('GET', `/receipts${query}`)]);
  if (seq !== inboxRequestSeq || filterAtRequest !== projectFilter) return;
  const modalOpen = !inboxModalEl.hidden;
  // --- pending permissions / forms (also feeds the floating confirm rail)
  let inboxOk = false;
  if (inboxResult.status === 'rejected') {
    if (modalOpen) setInboxError(`读取收件箱失败：${describeError(inboxResult.reason)}`);
  } else {
    const res = inboxResult.value;
    if (res.status >= 200 && res.status < 300 && res.json && Array.isArray(res.json.items)) {
      inboxItems = res.json.items as InboxEntry[];
      renderInbox();
      inboxOk = true;
    } else if (modalOpen) {
      setInboxError(`读取收件箱失败：${errText((res.json ?? {}) as ErrBody, res.status)}`);
    }
  }
  // --- node receipts (答/定)
  if (receiptsResult.status === 'rejected') {
    if (modalOpen) setInboxError(`读取节点收件失败：${describeError(receiptsResult.reason)}`);
  } else {
    const res = receiptsResult.value;
    if (res.status >= 200 && res.status < 300 && res.json && Array.isArray(res.json.receipts)) {
      receiptsList = res.json.receipts as BpReceipt[];
      renderReceipts();
      renderDetailReceiptsForSelected();
    } else if (inboxOk && modalOpen) {
      setInboxError(`读取节点收件失败：${errText((res.json ?? {}) as ErrBody, res.status)}`);
    }
  }
  renderConfirmRail();
  updateInboxButton();
}

// ---------------------------------------------------------------------------
// Floating confirm rail (image 2): pending receipts + permission/form items
// ---------------------------------------------------------------------------

type RailItem = {
  key: string;
  label: string;
  receipt?: BpReceipt;
  entry?: InboxEntry;
};

function loadDismissedRail(): void {
  try {
    const raw = sessionStorage.getItem(RAIL_DISMISS_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      for (const item of parsed) if (typeof item === 'string' && item) dismissedRail.add(item);
    }
  } catch {
    /* storage unavailable */
  }
}

function saveDismissedRail(): void {
  try {
    sessionStorage.setItem(RAIL_DISMISS_KEY, JSON.stringify([...dismissedRail]));
  } catch {
    /* storage unavailable */
  }
}

function currentRailItems(): RailItem[] {
  const items: RailItem[] = [];
  for (const receipt of receiptsList) {
    items.push({ key: `r:${receipt.id}`, label: receiptLabel(receipt), receipt });
  }
  for (const entry of inboxItems) {
    const num = typeof entry.nodeNumber === 'number' && entry.nodeNumber > 0 ? `N${entry.nodeNumber}` : '';
    const title = entry.nodeTitle || entry.nodeId;
    const kindText = entry.kind === 'permission' ? '待批准' : entry.kind === 'form' ? '待填表' : '';
    items.push({
      key: `p:${entry.nodeId}:${entry.kind}:${entry.id}`,
      label: `${num ? `${num} ` : ''}${title}${kindText ? ` · ${kindText}` : ''}`,
      entry,
    });
  }
  return items;
}

function jumpToRailItem(item: RailItem): void {
  const nodeId = item.receipt?.nodeId ?? item.entry?.nodeId ?? '';
  if (!nodeId) return;
  const node = currentState?.nodes.find((n) => n.id === nodeId);
  if (!node) {
    showNotice('这条提醒对应的节点不存在或已删除', 'warn', 4000);
    return;
  }
  const nodeDir = node.directory ?? DEFAULT_DIR_FALLBACK;
  if (projectFilter && projectFilter !== nodeDir) {
    projectFilter = nodeDir;
    projectSelectSig = '';
    sidebarSignature = '';
    clearPendingListsForFilterChange();
    if (currentState) applyState(currentState);
    void loadInbox();
  }
  selectNode(nodeId);
  if ((node.pendingCount ?? 0) > 0) void refreshPending(nodeId);
}

function positionConfirmRail(): void {
  if (!railEl || !canvasWrap) return;
  const topEl = canvasWrap.querySelector<HTMLElement>('.bp-float-top');
  if (!topEl) return;
  railEl.style.top = `${topEl.offsetTop + topEl.offsetHeight + 10}px`;
}

function renderConfirmRail(): void {
  if (!railEl) return;
  positionConfirmRail();
  const all = currentRailItems();
  const badgeOf = (item: RailItem): string => projectBadgeForNodeId(item.receipt?.nodeId ?? item.entry?.nodeId);
  const visible = all.filter((item) => !dismissedRail.has(item.key));
  const sig = JSON.stringify([
    projectFilter,
    visible.map((item) => [item.key, item.label, badgeOf(item)]),
    all.map((item) => item.key),
  ]);
  if (sig === railSignature) return;
  railSignature = sig;
  if (visible.length === 0) {
    railEl.hidden = true;
    railListEl.replaceChildren();
    return;
  }
  railEl.hidden = false;
  const confirmCount = visible.filter((item) => item.receipt && item.receipt.kind === 'confirm').length;
  railYourEl.textContent = `待你 ${visible.length}`;
  railConfirmEl.textContent = `待确认 ${confirmCount}`;
  railConfirmEl.hidden = confirmCount === 0;
  railListEl.replaceChildren();
  for (const item of visible) {
    const row = div('bp-rail-row');
    row.dataset.railKey = item.key;
    const box = span('bp-rail-box');
    box.setAttribute('aria-hidden', 'true');
    const main = button('', 'bp-rail-main');
    const badgeText = badgeOf(item);
    if (badgeText) {
      const badge = span('bp-project-badge', badgeText);
      badge.title = badgeText;
      main.append(badge);
    }
    const label = span('bp-rail-label', item.label);
    label.title = item.label;
    main.append(label, span('bp-rail-arrow', '→'));
    main.title = badgeText ? `${badgeText} · 打开 ${item.label}` : `打开 ${item.label}`;
    main.addEventListener('click', () => jumpToRailItem(item));
    const dismiss = button('×', 'bp-rail-x');
    dismiss.title = '忽略这条提醒（收件箱里仍在）';
    dismiss.setAttribute('aria-label', `忽略提醒 ${item.label}`);
    dismiss.addEventListener('click', (event) => {
      event.stopPropagation();
      dismissedRail.add(item.key);
      saveDismissedRail();
      renderConfirmRail();
    });
    row.append(box, main, dismiss);
    railListEl.append(row);
  }
}

/**
 * Renders the inbox list. The signature check keeps a refresh from rebuilding
 * the DOM while nothing changed, so form input the user is typing is never
 * interrupted (drafts would be restored, but focus would jump away).
 */
function renderInbox(): void {
  if (!inboxListEl) return;
  const badges = inboxItems.map((entry) => projectBadgeForNodeId(entry.nodeId));
  const signature = JSON.stringify([projectFilter, inboxItems, badges]);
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
  const badgeText = projectBadgeForNodeId(entry.nodeId);
  if (badgeText) {
    const badge = span('bp-project-badge', badgeText);
    badge.title = badgeText;
    head.append(badge);
  }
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
// Node receipts (GET /receipts, answer/confirm): inbox modal 「节点收件」 section
// ---------------------------------------------------------------------------

function receiptLabel(receipt: BpReceipt): string {
  const num = receipt.numberLabel ?? (typeof receipt.nodeNumber === 'number' && receipt.nodeNumber > 0 ? `N${receipt.nodeNumber}` : '');
  const title = receipt.nodeTitle ? `「${receipt.nodeTitle}」` : '';
  return `${num}${title}`.trim() || receipt.nodeId;
}

/**
 * Renders the receipts section. Same signature guard as the inbox: the DOM is
 * only rebuilt when the list changed, and 「答」 reply drafts live in
 * `receiptDrafts` keyed by receipt id, so the 1.5s refresh never wipes typing.
 */
function renderReceipts(): void {
  if (!receiptsListEl) return;
  const badges = receiptsList.map((receipt) => projectBadgeForNodeId(receipt.nodeId));
  const signature = JSON.stringify([projectFilter, receiptsList, badges]);
  if (signature === receiptsSignature) return;
  receiptsSignature = signature;
  if (receiptsTitleEl) receiptsTitleEl.textContent = `节点收件（${receiptsList.length}）`;
  receiptsListEl.replaceChildren();
  if (receiptsList.length === 0) {
    receiptsListEl.append(div('bp-inbox-empty', '没有待收件的节点消息'));
    return;
  }
  const showBadge = projectFilter === '';
  for (const receipt of receiptsList) receiptsListEl.append(buildReceiptItem(receipt, setInboxError, showBadge));
}

function buildReceiptItem(
  receipt: BpReceipt,
  onError: (text: string | null) => void = setInboxError,
  showProjectBadge = false,
): HTMLElement {
  const row = div('bp-receipt-item');
  row.dataset.receiptId = receipt.id;
  row.dataset.kind = receipt.kind;
  const head = div('bp-inbox-item-head');
  const label = receiptLabel(receipt);
  const tag = span('bp-receipt-tag', receipt.kind === 'answer' ? '答' : '定');
  tag.title = receipt.kind === 'answer' ? '它在问你，等你回复' : '它在等你知晓/确认';
  const badgeText = showProjectBadge ? projectBadgeForNodeId(receipt.nodeId) : '';
  if (badgeText) {
    const badge = span('bp-project-badge', badgeText);
    badge.title = badgeText;
    head.append(badge);
  }
  const title = span('bp-inbox-item-title', label);
  title.title = label;
  head.append(tag, title);
  const text = div('bp-receipt-text', receipt.text || '（没有文本）');
  if (receipt.kind === 'answer') text.classList.add('bp-receipt-question');
  text.title = receipt.text || '';
  row.append(head, text);
  const busy = pending.has(`receipt:${receipt.id}`);
  if (receipt.kind === 'answer') {
    const actions = div('bp-receipt-actions');
    const input = document.createElement('textarea');
    input.className = 'bp-textarea bp-receipt-input';
    input.rows = 1;
    input.placeholder = '回复它…（Ctrl+Enter 发送）';
    input.setAttribute('aria-label', `回复 ${label}`);
    input.value = receiptDrafts.get(receipt.id) ?? '';
    const replyBtn = button('回复', 'bp-btn bp-btn-primary bp-sm');
    const sync = (): void => {
      replyBtn.disabled = !input.value.trim() || pending.has(`receipt:${receipt.id}`);
    };
    input.addEventListener('input', () => {
      receiptDrafts.set(receipt.id, input.value);
      sync();
    });
    const submit = (): void => {
      if (replyBtn.disabled) return;
      void submitReceiptReply(receipt, input, replyBtn, onError);
    };
    replyBtn.addEventListener('click', submit);
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        submit();
      }
    });
    // Quick replies only fill the input (and the draft map) — never send; the
    // user can edit then press 回复. Stored in receiptDrafts so a tick rebuild
    // keeps the filled text.
    const quickRow = div('bp-receipt-quick');
    for (const phrase of RECEIPT_QUICK_REPLIES) {
      const quick = button(phrase, 'bp-btn bp-sm bp-receipt-quick-btn');
      quick.title = `把「${phrase}」填入回复框，可修改后再点「回复」`;
      quick.addEventListener('click', () => {
        input.value = phrase;
        receiptDrafts.set(receipt.id, phrase);
        input.focus();
        const end = input.value.length;
        try {
          input.setSelectionRange(end, end);
        } catch {
          /* ignore */
        }
        sync();
      });
      quickRow.append(quick);
    }
    sync();
    actions.append(input, replyBtn);
    row.append(quickRow, actions);
  } else {
    const actions = div('bp-receipt-actions');
    const ackBtn = button('知道了', 'bp-btn bp-sm');
    ackBtn.title = '看过即完成（待确认收件）';
    ackBtn.disabled = busy;
    ackBtn.addEventListener('click', () => void ackReceipt(receipt, ackBtn, onError));
    actions.append(ackBtn);
    row.append(actions);
  }
  return row;
}

function removeReceiptLocally(receiptId: string): void {
  receiptsList = receiptsList.filter((item) => item.id !== receiptId);
  receiptDrafts.delete(receiptId);
  renderReceipts();
  renderDetailReceiptsForSelected();
  renderConfirmRail();
}

async function submitReceiptReply(
  receipt: BpReceipt,
  input: HTMLTextAreaElement,
  btn: HTMLButtonElement,
  onError: (text: string | null) => void = setInboxError,
): Promise<void> {
  const text = input.value.trim();
  if (!text) return;
  const key = `receipt:${receipt.id}`;
  if (pending.has(key)) return;
  pending.add(key);
  btn.disabled = true;
  try {
    const res = await call('POST', `/nodes/${encodeURIComponent(receipt.nodeId)}/receipts/reply`, { text });
    if (res.status >= 200 && res.status < 300) {
      removeReceiptLocally(receipt.id);
      onError(null);
      // Native BFNOMAD control plane: a gate receipt reply is consumed directly and returns the receipt message.
      const flowReply = (res.json as any)?.flow;
      if (flowReply && typeof flowReply.message === 'string' && flowReply.message.trim()) {
        const warn = flowReply.kind === 'gate'
          ? !(flowReply.decision === 'approve' || flowReply.decision === 'reject')
          : ['usage', 'busy', 'error', 'triage-busy'].includes(String(flowReply.command ?? ''));
        const text = flowReply.message.trim();
        showNotice(text.length > 600 ? `${text.slice(0, 600)}…` : text, warn ? 'warn' : 'ok', 8000);
      }
      void tick();
      void loadFlowState();
    } else {
      onError(`回复失败：${errText((res.json ?? {}) as ErrBody, res.status)}`);
      btn.disabled = false;
    }
  } catch (error) {
    onError(`回复失败：${describeError(error)}`);
    btn.disabled = false;
  } finally {
    pending.delete(key);
  }
}

async function ackReceipt(
  receipt: BpReceipt,
  btn: HTMLButtonElement,
  onError: (text: string | null) => void = setInboxError,
): Promise<void> {
  const key = `receipt:${receipt.id}`;
  if (pending.has(key)) return;
  pending.add(key);
  btn.disabled = true;
  try {
    const res = await call('POST', `/nodes/${encodeURIComponent(receipt.nodeId)}/receipts/ack`);
    if (res.status >= 200 && res.status < 300) {
      removeReceiptLocally(receipt.id);
      onError(null);
      void tick();
    } else {
      onError(`确认失败：${errText((res.json ?? {}) as ErrBody, res.status)}`);
      btn.disabled = false;
    }
  } catch (error) {
    onError(`确认失败：${describeError(error)}`);
    btn.disabled = false;
  } finally {
    pending.delete(key);
  }
}

// --- detail panel pending-receipts block ------------------------------------

function setDetailReceiptsError(text: string | null): void {
  detailReceiptsError = text;
  if (!detailReceiptsErrorEl) return;
  detailReceiptsErrorEl.textContent = text ?? '';
  detailReceiptsErrorEl.hidden = !text;
}

/**
 * Shows the selected node's pending receipts inline in the detail panel
 * (`答` = reply, `定` = acknowledge / 看过即完成). Signature-guarded against
 * the 1.5s poll so typing in a reply box is never interrupted; drafts live in
 * `receiptDrafts` keyed by receipt id.
 */
function renderDetailReceipts(node: BpNode): void {
  if (!detailReceiptsEl) return;
  const mine = receiptsList.filter((receipt) => receipt.nodeId === node.id);
  const sig = JSON.stringify([node.id, mine]);
  if (sig !== detailReceiptsSignature) {
    detailReceiptsSignature = sig;
    setDetailReceiptsError(null);
    detailReceiptsEl.hidden = mine.length === 0;
    detailReceiptsTitleEl.textContent =
      mine.length === 1
        ? mine[0].kind === 'answer'
          ? '待它回话（1）'
          : '待确认 / 待处理（1）'
        : `待它回话 / 待处理（${mine.length}）`;
    detailReceiptsListEl.replaceChildren();
    for (const receipt of mine) {
      detailReceiptsListEl.append(buildReceiptItem(receipt, setDetailReceiptsError));
    }
  } else {
    detailReceiptsEl.hidden = mine.length === 0;
  }
  if (mine.length === 0) setDetailReceiptsError(null);
}

function renderDetailReceiptsForSelected(): void {
  if (!selectedId) return;
  const node = currentState?.nodes.find((item) => item.id === selectedId);
  if (node) renderDetailReceipts(node);
}

/** Polls GET /receipts for the detail panel block (and keeps the inbox list warm). */
async function refreshReceipts(): Promise<void> {
  if (receiptsLoading) return;
  receiptsLoading = true;
  const filterAtRequest = projectFilter;
  try {
    const res = await call('GET', `/receipts${pendingQueryForDirectory(filterAtRequest)}`);
    if (filterAtRequest !== projectFilter) return;
    if (res.status >= 200 && res.status < 300 && res.json && Array.isArray(res.json.receipts)) {
      receiptsList = res.json.receipts as BpReceipt[];
      renderReceipts();
      renderDetailReceiptsForSelected();
      renderConfirmRail();
      updateInboxButton();
    }
  } catch {
    /* transient; next tick retries */
  } finally {
    receiptsLoading = false;
  }
}

// ---------------------------------------------------------------------------
// Pending proposals (GET /proposals, confirm/reject, PATCH items = 改/加/撤)
// ---------------------------------------------------------------------------

function proposalLabelOf(proposal: BpProposal): string {
  return proposal.label ?? `F${proposal.number}`;
}

function updateProposalsButton(): void {
  if (!proposalsBtn) return;
  setBtnLabel(proposalsBtn, `方案 (${proposalsList.length})`);
  proposalsBtn.title = '打开待确认方案（提案节点提出的新建 / 修改 / 删除）';
}

function setProposalsError(text: string | null): void {
  if (!proposalsErrorEl) return;
  proposalsErrorEl.textContent = text ?? '';
  proposalsErrorEl.hidden = !text;
}

function openProposals(): void {
  setProposalsError(null);
  proposalsModalEl.hidden = false;
  renderProposals();
  void loadProposals(true);
}

function closeProposals(): void {
  proposalsModalEl.hidden = true;
  setProposalsError(null);
}

async function loadProposals(force = false): Promise<void> {
  if (proposalsLoading) return;
  proposalsLoading = true;
  try {
    const res = await call('GET', '/proposals');
    if (res.status >= 200 && res.status < 300 && res.json && Array.isArray(res.json.proposals)) {
      applyProposals(res.json.proposals as BpProposal[]);
    } else if (!proposalsModalEl.hidden) {
      setProposalsError(`读取方案失败：${errText((res.json ?? {}) as ErrBody, res.status)}`);
    }
  } catch (error) {
    if (!proposalsModalEl.hidden) setProposalsError(`读取方案失败：${describeError(error)}`);
  } finally {
    proposalsLoading = false;
  }
}

/** Applies a fresh pending-proposal list; rebuilds DOM only when it changed (drafts survive). */
function applyProposals(list: BpProposal[]): void {
  const ids = new Set(list.map((proposal) => proposal.id));
  for (const id of [...proposalDrafts.keys()]) {
    if (!ids.has(id)) proposalDrafts.delete(id);
  }
  const signature = JSON.stringify(list);
  if (signature === proposalsSignature) return;
  proposalsSignature = signature;
  proposalsList = list;
  updateProposalsButton();
  if (proposalsModalEl && !proposalsModalEl.hidden) renderProposals();
  if (currentState) renderCanvas(visibleNodes());
}

function renderProposals(): void {
  if (!proposalsListEl) return;
  proposalsListEl.replaceChildren();
  if (proposalsList.length === 0) {
    proposalsListEl.append(div('bp-inbox-empty', '没有待确认的方案'));
    return;
  }
  for (const proposal of proposalsList) proposalsListEl.append(buildProposalCard(proposal));
}

function proposalItemAfterText(proposal: BpProposal, after: string | undefined): string {
  if (!after) return '';
  const keyItem = proposal.items.find((item) => item.key === after);
  if (keyItem) return `${keyItem.kind === 'new' ? '方案项' : '节点'} ${keyItem.key}${keyItem.name ? `「${keyItem.name}」` : ''}`;
  const num = parseNodeNumberRef(after);
  const node = num !== null ? (currentState?.nodes ?? []).find((n) => n.number === num) : undefined;
  return node ? `${node.numberLabel ?? `N${node.number ?? 0}`}「${node.title}」` : after;
}

function proposalItemLabel(item: BpProposalItem): string {
  const num = item.numberLabel ?? (item.nodeNumber !== undefined ? `N${item.nodeNumber}` : '');
  return `${num}「${item.name ?? item.targetTitle ?? ''}」`.trim();
}

function buildProposalItemsView(proposal: BpProposal): HTMLElement {
  const list = div('bp-proposal-items');
  for (const item of proposal.items ?? []) {
    const row = div('bp-proposal-item');
    row.dataset.kind = item.kind;
    const main = div('bp-proposal-item-main');
    if (item.kind === 'new') {
      const after = item.after ? ` · 接在 ${proposalItemAfterText(proposal, item.after)}` : ' · 接在提案节点下';
      main.append(
        span('bp-proposal-kind', '新建'),
        span('bp-proposal-item-name', proposalItemLabel(item)),
        span('bp-agent-badge', `[${item.type ?? DEFAULT_AGENT_ID}]`),
      );
      row.append(main, div('bp-proposal-item-sub', `${(item.description ?? '').trim() || '（无描述）'}${after}`));
    } else if (item.kind === 'edit') {
      const target = item.targetTitle ?? item.name ?? '';
      const after = item.after ? ` · 改接在 ${proposalItemAfterText(proposal, item.after)}` : '';
      main.append(span('bp-proposal-kind', '修改'), span('bp-proposal-item-name', `${item.numberLabel ?? ''}「${target}」 →「${item.name ?? ''}」`), span('bp-agent-badge', `[${item.type ?? DEFAULT_AGENT_ID}]`));
      row.append(main, div('bp-proposal-item-sub', `${(item.description ?? '').trim() || '（无描述）'}${after}`));
    } else {
      main.append(span('bp-proposal-kind', '删除'), span('bp-proposal-item-name', proposalItemLabel({ ...item, name: item.targetTitle ?? item.name })));
      row.append(main);
    }
    list.append(row);
  }
  return list;
}

function buildProposalCard(proposal: BpProposal): HTMLElement {
  const card = div('bp-proposal-card');
  card.dataset.proposalId = proposal.id;
  const head = div('bp-proposal-head');
  const proposer =
    proposal.proposerNumber !== undefined
      ? `N${proposal.proposerNumber}「${proposal.proposerTitle ?? ''}」`
      : proposal.proposerTitle ?? proposal.proposerNodeId;
  const title = div('bp-proposal-title', `方案 ${proposalLabelOf(proposal)} · 由 ${proposer} 提出`);
  title.title = title.textContent ?? '';
  head.append(title);
  card.append(head);

  const draft = proposalDrafts.get(proposal.id);
  if (draft) {
    card.append(buildProposalEditor(proposal, draft));
    if (draft.error) card.append(div('bp-proposal-error', draft.error));
    return card;
  }

  const actions = div('bp-proposal-actions');
  const busy = pending.has(`proposal:${proposal.id}`);
  const editBtn = button('编辑', 'bp-btn bp-sm');
  editBtn.disabled = busy;
  editBtn.title = '改名字/简介/类型/接在谁后面，撤掉某项，或添加新节点';
  editBtn.addEventListener('click', () => startProposalEdit(proposal));
  const confirmBtn = button('确认', 'bp-btn bp-btn-primary bp-sm');
  confirmBtn.disabled = busy;
  confirmBtn.addEventListener('click', () => void decideProposal(proposal, 'confirm'));
  const rejectBtn = button('拒绝', 'bp-btn bp-btn-danger bp-sm');
  rejectBtn.disabled = busy;
  rejectBtn.addEventListener('click', () => void decideProposal(proposal, 'reject'));
  actions.append(editBtn, confirmBtn, rejectBtn);
  card.append(actions);
  card.append(buildProposalItemsView(proposal));
  return card;
}

function startProposalEdit(proposal: BpProposal): void {
  const draft: ProposalDraft = {
    items: (proposal.items ?? []).map((item) => ({
      key: item.key,
      kind: item.kind,
      ...(item.nodeId ? { nodeId: item.nodeId } : {}),
      ...(item.nodeNumber !== undefined ? { nodeNumber: item.nodeNumber } : {}),
      name: item.kind === 'delete' ? item.targetTitle ?? item.name ?? '' : item.name ?? '',
      type: item.type ?? '',
      description: item.description ?? '',
      after: item.after ?? '',
    })),
    error: null,
    busy: false,
  };
  proposalDrafts.set(proposal.id, draft);
  setProposalsError(null);
  renderProposals();
}

function cancelProposalEdit(proposalId: string): void {
  proposalDrafts.delete(proposalId);
  setProposalsError(null);
  renderProposals();
}

/** A fresh draft key (`n1`, `n2`, …) not used by any item of the draft. */
function nextDraftKey(items: ProposalDraftItem[]): string {
  const used = new Set(items.map((item) => item.key));
  for (let index = 1; ; index += 1) {
    const key = `n${index}`;
    if (!used.has(key)) return key;
  }
}

function addDraftItem(proposalId: string): void {
  const draft = proposalDrafts.get(proposalId);
  if (!draft || draft.busy) return;
  const type = Array.isArray(agents) && agents.length > 0 ? agents[0].id : DEFAULT_AGENT_ID;
  draft.items.push({ key: nextDraftKey(draft.items), kind: 'new', name: '', type, description: '', after: '' });
  draft.error = null;
  renderProposals();
}

function removeDraftItem(proposalId: string, index: number): void {
  const draft = proposalDrafts.get(proposalId);
  if (!draft || draft.busy) return;
  const [removed] = draft.items.splice(index, 1);
  if (removed && removed.kind === 'new') {
    // Clear `after` references pointing at the removed item so the select stays valid.
    for (const other of draft.items) {
      if (other.after === removed.key) other.after = '';
    }
  }
  draft.error = null;
  renderProposals();
}

function buildProposalEditor(proposal: BpProposal, draft: ProposalDraft): HTMLElement {
  const box = div('bp-proposal-editor');
  const items = draft.items;
  const newKeys = items.filter((item) => item.kind === 'new').map((item) => item.key);
  const dirNodes = (currentState?.nodes ?? []).filter(
    (node) => !proposal.directory || (node.directory ?? DEFAULT_DIR_FALLBACK) === proposal.directory,
  );
  const dirty = draft.items.length !== (proposal.items ?? []).length;

  const head = div('bp-proposal-editor-head');
  head.append(div('bp-proposal-hint', '可改名字、简介、类型、接在谁后面；「撤除」删掉这一项；保存后生效（方案仍待确认）。'));
  const headActions = div('bp-proposal-actions');
  const saveBtn = button(draft.busy ? '保存中…' : '保存方案', 'bp-btn bp-btn-primary bp-sm');
  saveBtn.disabled = draft.busy;
  saveBtn.addEventListener('click', () => void saveProposalEdit(proposal, draft));
  const cancelBtn = button('取消', 'bp-btn bp-sm');
  cancelBtn.disabled = draft.busy;
  cancelBtn.addEventListener('click', () => cancelProposalEdit(proposal.id));
  headActions.append(saveBtn, cancelBtn);
  head.append(headActions);
  box.append(head);

  if (items.length === 0) {
    box.append(div('bp-inbox-empty', '方案里没有项了，添加一个或取消编辑'));
  }

  items.forEach((item, index) => {
    const row = div('bp-proposal-edit-item');
    row.dataset.kind = item.kind;
    const rowHead = div('bp-proposal-item-main');
    const kindTag = item.kind === 'new' ? '新建' : item.kind === 'edit' ? '修改' : '删除';
    rowHead.append(span('bp-proposal-kind', kindTag));
    if (item.kind === 'delete') {
      rowHead.append(span('bp-proposal-item-name', `${item.nodeNumber !== undefined ? `N${item.nodeNumber} ` : ''}「${item.name}」`));
      const removeBtn = button('撤除', 'bp-btn bp-btn-danger bp-sm');
      removeBtn.disabled = draft.busy;
      removeBtn.addEventListener('click', () => removeDraftItem(proposal.id, index));
      rowHead.append(removeBtn);
      row.append(rowHead);
      box.append(row);
      return;
    }
    if (item.kind === 'edit' && item.nodeNumber !== undefined) {
      rowHead.append(span('bp-proposal-item-name', `N${item.nodeNumber}`));
    } else if (item.kind === 'new' && item.key) {
      rowHead.append(span('bp-proposal-item-key', `方案项 ${item.key}`));
    }
    const removeBtn = button('撤除', 'bp-btn bp-btn-danger bp-sm');
    removeBtn.disabled = draft.busy;
    removeBtn.title = '从方案里撤掉这一项';
    removeBtn.addEventListener('click', () => removeDraftItem(proposal.id, index));
    rowHead.append(removeBtn);
    row.append(rowHead);

    const grid = div('bp-proposal-edit-grid');
    // Name
    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'bp-input';
    nameInput.placeholder = '名字';
    nameInput.value = item.name;
    nameInput.disabled = draft.busy;
    nameInput.setAttribute('aria-label', '名字');
    nameInput.addEventListener('input', () => {
      item.name = nameInput.value;
    });
    grid.append(labeledField('名字', nameInput));
    // Type
    const typeSelect = document.createElement('select');
    typeSelect.className = 'bp-input';
    typeSelect.disabled = draft.busy;
    typeSelect.setAttribute('aria-label', '类型');
    const agentList: BpAgentOption[] = Array.isArray(agents) ? agents : [];
    const typeOptions = [...agentList];
    if (item.type && !typeOptions.some((agent) => agent.id === item.type)) typeOptions.unshift({ id: item.type, name: item.type });
    if (typeOptions.length === 0) typeOptions.push({ id: item.type || DEFAULT_AGENT_ID, name: item.type || DEFAULT_AGENT_ID });
    for (const agent of typeOptions) {
      const option = document.createElement('option');
      option.value = agent.id;
      option.textContent = agentOptionText(agent);
      typeSelect.append(option);
    }
    typeSelect.value = item.type || typeOptions[0].id;
    item.type = typeSelect.value;
    typeSelect.addEventListener('change', () => {
      item.type = typeSelect.value;
    });
    grid.append(labeledField('类型', typeSelect));
    // Description
    const descInput = document.createElement('input');
    descInput.type = 'text';
    descInput.className = 'bp-input';
    descInput.placeholder = '简介（不超过 25 字）';
    descInput.value = item.description;
    descInput.disabled = draft.busy;
    descInput.setAttribute('aria-label', '简介');
    descInput.addEventListener('input', () => {
      item.description = descInput.value;
    });
    grid.append(labeledField('简介', descInput));
    // After
    const afterSelect = document.createElement('select');
    afterSelect.className = 'bp-input';
    afterSelect.disabled = draft.busy;
    afterSelect.setAttribute('aria-label', '接在谁后面');
    const deferOption = document.createElement('option');
    deferOption.value = '';
    deferOption.textContent = item.kind === 'edit' ? '不改父节点' : '接在提案节点下（默认）';
    afterSelect.append(deferOption);
    for (const key of newKeys) {
      if (key === item.key) continue;
      const target = items.find((entry) => entry.key === key);
      const option = document.createElement('option');
      option.value = key;
      option.textContent = `方案项 ${key}${target?.name ? `「${target.name}」` : ''}`;
      afterSelect.append(option);
    }
    for (const node of dirNodes) {
      if (item.kind === 'edit' && node.id === item.nodeId) continue;
      const value = node.numberLabel ?? (typeof node.number === 'number' ? `N${node.number}` : node.id);
      const option = document.createElement('option');
      option.value = value;
      option.textContent = `${value}「${node.title}」`;
      afterSelect.append(option);
    }
    // Keep a stored reference visible even when its target is not in the lists.
    if (item.after && ![...afterSelect.options].some((option) => option.value === item.after)) {
      const option = document.createElement('option');
      option.value = item.after;
      const num = parseNodeNumberRef(item.after);
      const target = num !== null ? dirNodes.find((node) => node.number === num) : dirNodes.find((node) => node.id === item.after);
      option.textContent = target
        ? `${target.numberLabel ?? `N${target.number ?? 0}`}「${target.title}」`
        : item.after;
      afterSelect.append(option);
    }
    afterSelect.value = item.after;
    afterSelect.addEventListener('change', () => {
      item.after = afterSelect.value;
    });
    grid.append(labeledField(item.kind === 'edit' ? '改接在' : '接在', afterSelect));
    row.append(grid);
    box.append(row);
  });

  const addBtn = button('+ 添加节点项', 'bp-btn bp-sm');
  addBtn.disabled = draft.busy;
  addBtn.addEventListener('click', () => addDraftItem(proposal.id));
  const foot = div('bp-proposal-actions');
  foot.append(addBtn);
  if (dirty) foot.append(span('bp-proposal-dirty', '有改动未保存'));
  box.append(foot);
  return box;
}

function draftItemsPayload(draft: ProposalDraft): Array<Record<string, unknown>> {
  return draft.items.map((item) => {
    const base: Record<string, unknown> = { key: item.key, kind: item.kind };
    if (item.nodeId) base.nodeId = item.nodeId;
    if (item.nodeNumber !== undefined) base.nodeNumber = item.nodeNumber;
    if (item.kind === 'delete') return base;
    base.name = item.name.trim();
    base.type = item.type;
    base.description = item.description.trim();
    if (item.after) base.after = item.after;
    return base;
  });
}

async function saveProposalEdit(proposal: BpProposal, draft: ProposalDraft): Promise<void> {
  if (draft.busy) return;
  draft.busy = true;
  draft.error = null;
  renderProposals();
  try {
    const res = await call('PATCH', `/proposals/${encodeURIComponent(proposal.id)}`, { items: draftItemsPayload(draft) });
    if (res.status >= 200 && res.status < 300 && res.json?.ok === true && res.json.proposal) {
      proposalDrafts.delete(proposal.id);
      const updated = res.json.proposal as BpProposal;
      proposalsSignature = '';
      applyProposals(proposalsList.map((item) => (item.id === proposal.id ? updated : item)));
      showNotice(`方案 ${proposalLabelOf(updated)} 已保存`, 'ok', 3000);
      void loadProposals(true);
      void tick();
    } else {
      draft.busy = false;
      draft.error = `保存失败：${errText((res.json ?? {}) as ErrBody, res.status)}`;
      renderProposals();
    }
  } catch (error) {
    draft.busy = false;
    draft.error = `保存失败：${describeError(error)}`;
    renderProposals();
  }
}

async function decideProposal(proposal: BpProposal, action: 'confirm' | 'reject'): Promise<void> {
  const key = `proposal:${proposal.id}`;
  if (pending.has(key)) return;
  pending.add(key);
  proposalDrafts.delete(proposal.id);
  setProposalsError(null);
  renderProposals();
  const verb = action === 'confirm' ? '确认' : '拒绝';
  try {
    const res = await call('POST', `/proposals/${encodeURIComponent(proposal.id)}/${action}`);
    if (res.status >= 200 && res.status < 300 && res.json?.ok === true) {
      const created = Array.isArray(res.json.created) ? res.json.created.length : 0;
      const updated = Array.isArray(res.json.updated) ? res.json.updated.length : 0;
      const deleted = Array.isArray(res.json.deleted) ? res.json.deleted.length : 0;
      const detail = action === 'confirm' ? `（新建 ${created} · 修改 ${updated} · 删除 ${deleted}）` : '';
      showNotice(`方案 ${proposalLabelOf(proposal)} 已${verb}${detail}`, 'ok', 5000);
      proposalsList = proposalsList.filter((item) => item.id !== proposal.id);
      proposalsSignature = '';
      updateProposalsButton();
      if (!proposalsModalEl.hidden) renderProposals();
      if (currentState) renderCanvas(visibleNodes());
      void loadProposals(true);
      void loadProjects(true);
      void tick();
    } else {
      setProposalsError(`${verb}失败：${errText((res.json ?? {}) as ErrBody, res.status)}`);
    }
  } catch (error) {
    setProposalsError(`${verb}失败：${describeError(error)}`);
  } finally {
    pending.delete(key);
    if (!proposalsModalEl.hidden) renderProposals();
  }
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
        sidebarSignature = '';
        renderSidebar();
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
      sidebarSignature = '';
      renderSidebar();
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
// Project brief ('.blueprint/项目记忆.md'): top-bar modal + create-modal field
// ---------------------------------------------------------------------------

/** Directories offered by the brief modal: known projects + node directories + host/current directory. */
function briefProjectDirs(): string[] {
  const dirs: string[] = [];
  for (const project of Array.isArray(projects) ? projects : []) {
    if (project.directory && !dirs.includes(project.directory)) dirs.push(project.directory);
  }
  for (const node of currentState?.nodes ?? []) {
    const dir = node.directory ?? DEFAULT_DIR_FALLBACK;
    if (dir && !dirs.includes(dir)) dirs.push(dir);
  }
  const current = directory || DEFAULT_DIR_FALLBACK;
  if (!dirs.includes(current)) dirs.push(current);
  if (projectFilter && !dirs.includes(projectFilter)) dirs.push(projectFilter);
  return dirs;
}

function populateBriefDirs(): void {
  const dirs = briefProjectDirs();
  briefDirSelect.replaceChildren();
  for (const dir of dirs) {
    const option = document.createElement('option');
    option.value = dir;
    option.textContent = `${directoryBasename(dir)} — ${dir}`;
    option.title = dir;
    briefDirSelect.append(option);
  }
  const wanted = defaultModalDir(dirs);
  briefDirSelect.value = wanted;
  if (briefDirSelect.value !== wanted) briefDirSelect.value = dirs[0] ?? '';
  briefDirectory = briefDirSelect.value;
}

function setBriefStatus(text: string | null, kind: 'ok' | 'error' = 'ok'): void {
  if (!briefStatusEl) return;
  briefStatusEl.hidden = !text;
  briefStatusEl.textContent = text ?? '';
  if (text) briefStatusEl.dataset.kind = kind;
  else delete briefStatusEl.dataset.kind;
}

function setBriefBusy(busy: boolean): void {
  briefBusy = busy;
  briefDirSelect.disabled = busy;
  briefInput.disabled = busy;
  briefSaveBtn.disabled = busy;
  briefCloseBtn.disabled = busy;
  briefSaveBtn.textContent = busy ? '保存中…' : '保存';
}

/**
 * Loads `<dir>/.blueprint/项目记忆.md` into the textarea. Clears the draft and
 * the textarea first; if the user starts typing while the GET is in flight
 * (`briefDraft !== null`) the response never overwrites their text.
 */
async function loadBriefContent(dir: string): Promise<void> {
  briefDirectory = dir;
  briefDraft = null;
  briefInput.value = '';
  setBriefStatus(null);
  let res: ApiResult;
  try {
    res = await call('GET', `/project-memory?directory=${encodeURIComponent(dir)}`);
  } catch (error) {
    if (briefDirectory === dir) setBriefStatus(`读取失败：${describeError(error)}`, 'error');
    return;
  }
  if (briefModalEl.hidden || briefDirectory !== dir || briefDraft !== null) return;
  if (res.status >= 200 && res.status < 300 && res.json && typeof res.json.content === 'string') {
    briefInput.value = res.json.content as string;
    if (res.json.exists !== true) {
      setBriefStatus('该项目还没有项目记忆；写好内容后点「保存」即可创建。', 'ok');
    }
  } else {
    setBriefStatus(`读取失败：${errText((res.json ?? {}) as ErrBody, res.status)}`, 'error');
  }
}

async function openBrief(): Promise<void> {
  if (briefModalEl.hidden === false) return;
  briefModalEl.hidden = false;
  briefDirectory = '';
  populateBriefDirs();
  setBriefBusy(true);
  await loadBriefContent(briefDirSelect.value);
  if (!briefModalEl.hidden) {
    setBriefBusy(false);
    window.setTimeout(() => briefInput.focus(), 0);
  }
  void loadProjects(true);
}

async function selectBriefDirectory(dir: string): Promise<void> {
  if (!dir || dir === briefDirectory || briefBusy) return;
  setBriefBusy(true);
  try {
    await loadBriefContent(dir);
  } finally {
    if (!briefModalEl.hidden) setBriefBusy(false);
  }
}

async function saveBrief(): Promise<void> {
  if (briefBusy) return;
  const dir = briefDirSelect.value || briefDirectory;
  if (!dir) {
    setBriefStatus('没有可保存的项目目录', 'error');
    return;
  }
  const content = briefInput.value;
  setBriefBusy(true);
  setBriefStatus(null);
  try {
    const res = await call('PUT', '/project-memory', { directory: dir, content });
    if (res.status >= 200 && res.status < 300 && res.json?.ok === true) {
      briefDraft = null;
      briefDirectory = dir;
      setBriefStatus('已保存（节点下次开场会自动带上）', 'ok');
    } else {
      setBriefStatus(`保存失败：${errText((res.json ?? {}) as ErrBody, res.status)}`, 'error');
    }
  } catch (error) {
    setBriefStatus(`保存失败：${describeError(error)}`, 'error');
  } finally {
    setBriefBusy(false);
  }
}

function closeBrief(): void {
  if (briefBusy) return;
  briefModalEl.hidden = true;
  briefDraft = null;
}

/**
 * Create-modal brief: written to `dir` only when that directory has no project
 * memory yet (missing or blank). Existing content is never overwritten; the
 * node is already created either way, so failures only show a notice.
 */
async function writeBriefAfterCreate(dir: string, brief: string): Promise<void> {
  try {
    const check = await call('GET', `/project-memory?directory=${encodeURIComponent(dir)}`);
    if (check.status < 200 || check.status >= 300 || !check.json || typeof check.json.content !== 'string') {
      showNotice(`节点已创建；项目 brief 读取失败：${errText((check.json ?? {}) as ErrBody, check.status)}`, 'warn', 6000);
      return;
    }
    if (check.json.exists === true && String(check.json.content).trim() !== '') {
      showNotice('节点已创建；该项目已有项目记忆，brief 未覆盖（可在「项目 brief」里编辑）', 'warn', 6000);
      return;
    }
    const put = await call('PUT', '/project-memory', { directory: dir, content: brief });
    if (put.status >= 200 && put.status < 300 && put.json?.ok === true) {
      showNotice('节点已创建，项目 brief 已写入', 'ok', 4000);
    } else {
      showNotice(`节点已创建；项目 brief 写入失败：${errText((put.json ?? {}) as ErrBody, put.status)}`, 'warn', 6000);
    }
  } catch (error) {
    showNotice(`节点已创建；项目 brief 写入失败：${describeError(error)}`, 'warn', 6000);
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

type OpenModalOptions = { parentId?: string | null; directory?: string | null; templateIndex?: number };

function ensureModalDirOption(dir: string): void {
  if (!dir) return;
  if (![...dirSelect.options].some((option) => option.value === dir)) {
    const option = document.createElement('option');
    option.value = dir;
    option.textContent = `${directoryBasename(dir)} — ${dir}`;
    option.title = dir;
    dirSelect.append(option);
  }
  dirSelect.value = dir;
}

function openModal(options: OpenModalOptions = {}): void {
  resetModalError();
  titleInput.value = '';
  promptInput.value = '';
  newBriefInput.value = '';
  modalTitleEl.textContent = '新建节点';
  modalParentHint.hidden = true;
  modalParentHint.textContent = '';
  populateModalDirs();
  const forcedParentId = typeof options.parentId === 'string' && options.parentId ? options.parentId : '';
  const parentNode = forcedParentId ? currentState?.nodes.find((node) => node.id === forcedParentId) : undefined;
  if (parentNode) {
    const dir = parentNode.directory ?? DEFAULT_DIR_FALLBACK;
    ensureModalDirOption(dir);
    const label = `${nodeNumberLabel(parentNode)}「${parentNode.title}」`;
    modalTitleEl.textContent = `新建节点 · 接在 ${label} 后面`;
    modalParentHint.textContent = `接在 ${label} 后面`;
    modalParentHint.hidden = false;
  } else if (options.directory) {
    ensureModalDirOption(options.directory);
  }
  populateParentSelect();
  // 「+ 新建独立节点」 always defaults to 「无（独立节点）」; card + buttons
  // pre-select the node they were opened from (and its project directory).
  parentSelect.value = parentNode ? parentNode.id : '';
  if (parentSelect.value !== (parentNode ? parentNode.id : '')) parentSelect.value = '';
  populateTemplateSelect();
  modalTemplateIndex = typeof options.templateIndex === 'number' && options.templateIndex >= 0 ? options.templateIndex : null;
  if (modalTemplateIndex !== null && settings?.templates?.[modalTemplateIndex]) {
    templateSelect.value = String(modalTemplateIndex);
    applyModalTemplate();
  }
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
      if (templateSelect.value === '') {
        populateTemplateSelect();
        if (modalTemplateIndex !== null && settings?.templates?.[modalTemplateIndex]) {
          templateSelect.value = String(modalTemplateIndex);
          applyModalTemplate();
        }
      }
    });
  }
}

function closeModal(): void {
  modalEl.hidden = true;
  modalTemplateIndex = null;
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
    const brief = newBriefInput.value.trim();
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
      if (brief) void writeBriefAfterCreate(String(payload.directory ?? ''), brief);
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
