/**
 * All styles for the Blueprint page. Injected into a <style> tag so the page
 * depends only on the bundled ./main.js (no external CSS/font/CDN).
 *
 * Theme: when the host ran applyHostReady it set data-oc-theme and the --oc-*
 * variables on <html>; those tokens drive --bp-*. Without them the :root
 * fallbacks below draw a clean dark canvas with blue / teal accents.
 */
import { ORIGINAL_STYLES } from './original-styles.ts';

export const STYLES = `
:root {
  /* Original Blueprint light paper/ink theme: white surfaces, thin hairlines, black ink. */
  --bp-bg: #F6F6F6;
  --bp-panel: #FFFFFF;
  --bp-elevated: #FAFAFA;
  --bp-fg: #171717;
  --bp-muted: #6E6E6E;
  --bp-border: #E2E2E2;
  --bp-hover: rgba(23, 23, 23, 0.06);
  --bp-primary: #171717;
  --bp-primary-fg: #FFFFFF;
  --bp-success: #14A177;
  --bp-error: #D64535;
  --bp-warning: #B98A00;
  --bp-wait: #E9A100;
  --bp-info: #1E6FA8;
  --bp-accent: #0E7C86;
  /* Running / executing accent: lake blue (replaces the old light green). */
  --bp-run: #4DBDD6;
  --bp-grid: #EAEAEA;
  --bp-line: #A6A6A6;
  --bp-bubble-user: #F2F2F2;
  --bp-bubble-assistant: transparent;
  --bp-danger: #D64535;
  --bp-radius: 2px;
  --bp-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace;
  --bp-sans: -apple-system, system-ui, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  color-scheme: light;
}

/* The panel always keeps the original light paper look, regardless of host theme tokens. */
html[data-oc-theme],
html[data-oc-theme="light"],
html[data-oc-theme="dark"] { color-scheme: light; }

* { box-sizing: border-box; }
[hidden] { display: none !important; }

html, body {
  height: 100%;
  margin: 0;
  padding: 0;
}

body {
  font-family: var(--bp-sans);
  color: var(--bp-fg);
  background: transparent;
  overflow: hidden;
  -webkit-font-smoothing: antialiased;
}

#root { height: 100%; width: 100%; }

/* Sidebar panel surface: the frame height comes from host.setHeight, so anchor
   the page to the viewport height instead of an auto (collapsing) 100%. */
html.bp-surface-panel body { height: 100vh; min-height: 420px; }
html.bp-surface-panel #root { height: 100%; }

.bp-root {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  background: var(--bp-bg);
  color: var(--bp-fg);
  font-family: var(--bp-sans);
  font-size: 13px;
  line-height: 1.45;
}

/* ------------------------------------------------------------------ top bar */

.bp-top {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  padding: 9px 14px;
  border-bottom: 1px solid var(--bp-border);
  background: var(--bp-bg);
}

.bp-brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.bp-brand-mark {
  width: 14px;
  height: 14px;
  border-radius: 4px;
  background: linear-gradient(135deg, var(--bp-primary), var(--bp-accent));
  box-shadow: 0 0 10px -2px var(--bp-primary);
  flex: 0 0 auto;
  transform: rotate(45deg);
}

.bp-brand-title {
  font-weight: 700;
  font-size: 1.1rem;
  letter-spacing: 0.2px;
  white-space: nowrap;
}

.bp-actions {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.bp-live {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 9px;
  border-radius: 999px;
  border: 1px solid var(--bp-border);
  background: var(--bp-panel);
  color: var(--bp-muted);
  font-family: var(--bp-mono);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  white-space: nowrap;
}

.bp-live[data-live="true"] {
  color: var(--bp-success);
  border-color: color-mix(in srgb, var(--bp-success) 45%, var(--bp-border));
}

/* top-bar project filter */
.bp-project-select {
  width: auto;
  max-width: 220px;
  min-width: 0;
  flex: 0 1 auto;
  font-size: 12px;
  padding: 5px 8px;
}

.bp-btn {
  appearance: none;
  -webkit-appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  border: 1px solid var(--bp-border);
  background: var(--bp-panel);
  color: var(--bp-fg);
  border-radius: 8px;
  padding: 6px 12px;
  font: inherit;
  font-size: 12.5px;
  line-height: 1.2;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s ease, border-color 0.15s ease, filter 0.15s ease;
}

.bp-btn:hover:not(:disabled) {
  background: var(--bp-hover);
  border-color: color-mix(in srgb, var(--bp-primary) 45%, var(--bp-border));
}

.bp-btn:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--bp-primary) 45%, transparent);
}

.bp-btn:disabled { opacity: 0.5; cursor: not-allowed; }

.bp-btn-primary {
  background: var(--bp-primary);
  border-color: var(--bp-primary);
  color: var(--bp-primary-fg);
  font-weight: 600;
}

.bp-btn-primary:hover:not(:disabled) {
  background: var(--bp-primary);
  filter: brightness(1.08);
  border-color: var(--bp-primary);
}

.bp-btn-danger {
  color: var(--bp-danger);
  border-color: color-mix(in srgb, var(--bp-danger) 40%, var(--bp-border));
}

.bp-btn-danger:hover:not(:disabled) {
  background: color-mix(in srgb, var(--bp-danger) 12%, transparent);
  border-color: var(--bp-danger);
}

.bp-sm { padding: 4px 10px; font-size: 12px; }

.bp-icon-btn {
  appearance: none;
  -webkit-appearance: none;
  flex: 0 0 auto;
  width: 24px;
  height: 24px;
  border-radius: 6px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--bp-muted);
  font: inherit;
  font-size: 16px;
  line-height: 1;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.bp-icon-btn:hover { background: var(--bp-hover); color: var(--bp-fg); }

/* ------------------------------------------------------------------- banner */

.bp-banner {
  flex: 0 0 auto;
  padding: 6px 14px;
  font-size: 12.5px;
  background: color-mix(in srgb, var(--bp-error) 14%, var(--bp-bg));
  color: var(--bp-error);
  border-bottom: 1px solid color-mix(in srgb, var(--bp-error) 30%, var(--bp-border));
  word-break: break-word;
}

.bp-banner[data-kind="warn"] {
  background: color-mix(in srgb, var(--bp-warning) 14%, var(--bp-bg));
  color: var(--bp-warning);
  border-bottom-color: color-mix(in srgb, var(--bp-warning) 30%, var(--bp-border));
}

.bp-banner[data-kind="ok"] {
  background: color-mix(in srgb, var(--bp-success) 14%, var(--bp-bg));
  color: var(--bp-success);
  border-bottom-color: color-mix(in srgb, var(--bp-success) 30%, var(--bp-border));
}

/* --------------------------------------------------------------------- body */

.bp-body {
  position: relative;
  display: flex;
  flex: 1 1 auto;
  min-height: 0;
}

/* ------------------------------------------------------------------ detail */

.bp-detail {
  flex: 0 0 360px;
  width: 360px;
  max-width: 100%;
  display: flex;
  flex-direction: column;
  min-height: 0;
  border-right: 1px solid var(--bp-border);
  background: var(--bp-panel);
}

.bp-detail-head {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 14px 10px;
  border-bottom: 1px solid var(--bp-border);
}

.bp-detail-titlerow {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.bp-detail-title {
  margin: 0;
  flex: 1 1 auto;
  min-width: 0;
  font-size: 14.5px;
  font-weight: 700;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bp-detail-status {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11.5px;
  color: var(--bp-muted);
}

.bp-detail-prompt {
  font-size: 12px;
  color: var(--bp-muted);
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 84px;
  overflow-y: auto;
  padding: 6px 8px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--bp-bg) 70%, transparent);
  border: 1px solid color-mix(in srgb, var(--bp-border) 70%, transparent);
}

.bp-detail-prompt.bp-placeholder { font-style: italic; opacity: 0.75; }

/* project line of the detail panel (small muted text) */
.bp-detail-project {
  font-size: 11px;
  color: var(--bp-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bp-detail-error {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 7px 8px;
  border-radius: 8px;
  border: 1px solid color-mix(in srgb, var(--bp-error) 45%, var(--bp-border));
  background: color-mix(in srgb, var(--bp-error) 10%, transparent);
  color: var(--bp-error);
  font-size: 12px;
}

.bp-detail-error-text {
  flex: 1 1 auto;
  min-width: 0;
  word-break: break-word;
  white-space: pre-wrap;
  max-height: 96px;
  overflow-y: auto;
}

.bp-detail-error .bp-btn {
  flex: 0 0 auto;
}

.bp-detail-model {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 6px 8px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--bp-bg) 70%, transparent);
  border: 1px solid color-mix(in srgb, var(--bp-border) 70%, transparent);
}

.bp-detail-model-text {
  font-size: 11.5px;
  color: var(--bp-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bp-detail-model-row {
  display: flex;
  gap: 6px;
  min-width: 0;
}

.bp-detail-model-row .bp-input {
  min-width: 0;
  font-size: 11.5px;
  padding: 4px 6px;
}

.bp-detail-model-row .bp-model-select { flex: 1 1 auto; }
.bp-detail-model-row .bp-variant-select { flex: 0 0 88px; }

.bp-input:disabled { opacity: 0.55; cursor: default; }

.bp-detail-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding-top: 2px;
}

/* --------------------------------------------------- inline node editing */

.bp-detail-edit {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px;
  border-radius: 8px;
  border: 1px solid color-mix(in srgb, var(--bp-primary) 35%, var(--bp-border));
  background: color-mix(in srgb, var(--bp-primary) 6%, transparent);
}

.bp-detail-edit .bp-input,
.bp-detail-edit .bp-textarea {
  font-size: 12px;
  padding: 5px 8px;
}

.bp-detail-edit .bp-textarea {
  resize: vertical;
  min-height: 56px;
  max-height: 160px;
}

.bp-detail-edit-error {
  font-size: 12px;
  color: var(--bp-error);
  word-break: break-word;
}

/* ------------------------------------------- delete confirmation / checks */

.bp-delete-confirm {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 6px 8px;
  border-radius: 8px;
  border: 1px solid color-mix(in srgb, var(--bp-danger) 35%, var(--bp-border));
  background: color-mix(in srgb, var(--bp-danger) 8%, transparent);
}

.bp-delete-confirm-hint {
  font-size: 11.5px;
  color: var(--bp-muted);
  line-height: 1.4;
}

.bp-check {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--bp-fg);
  cursor: pointer;
}

.bp-check input[type="checkbox"] {
  accent-color: var(--bp-primary);
  cursor: pointer;
}

/* --------------------------------------------------- pending approvals/forms */

.bp-pending {
  flex: 0 0 auto;
  max-height: 46%;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
  border-bottom: 1px solid var(--bp-border);
  background: color-mix(in srgb, var(--bp-wait) 7%, var(--bp-panel));
}

.bp-pending-title {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--bp-wait);
  letter-spacing: 0.02em;
}

.bp-pending-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid color-mix(in srgb, var(--bp-wait) 45%, var(--bp-border));
  background: var(--bp-elevated);
}

.bp-pending-card.bp-pending-busy { opacity: 0.7; }

.bp-pending-head {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.bp-pending-kind {
  flex: 0 0 auto;
  font-size: 10.5px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 999px;
  color: var(--bp-wait);
  border: 1px solid color-mix(in srgb, var(--bp-wait) 50%, transparent);
  background: color-mix(in srgb, var(--bp-wait) 12%, transparent);
}

.bp-pending-action {
  flex: 1 1 auto;
  min-width: 0;
  font-family: var(--bp-mono);
  font-size: 12px;
  font-weight: 600;
  color: var(--bp-fg);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bp-pending-msg {
  font-size: 12px;
  color: var(--bp-fg);
  white-space: pre-wrap;
  word-break: break-word;
}

.bp-pending-resources {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.bp-pending-resource {
  font-family: var(--bp-mono);
  font-size: 11px;
  color: var(--bp-muted);
  background: color-mix(in srgb, var(--bp-bg) 70%, transparent);
  border-radius: 6px;
  padding: 3px 6px;
  word-break: break-all;
  white-space: pre-wrap;
  max-height: 72px;
  overflow-y: auto;
}

.bp-pending-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.bp-form-fields {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.bp-form-field {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.bp-form-label {
  font-size: 11.5px;
  color: var(--bp-muted);
}

.bp-form-desc {
  font-size: 11px;
  color: var(--bp-muted);
  opacity: 0.85;
  white-space: pre-wrap;
  word-break: break-word;
}

.bp-form-check {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  cursor: pointer;
}

.bp-form-link {
  font-size: 11px;
  color: var(--bp-info);
  word-break: break-all;
}

.bp-form-fields .bp-input {
  padding: 5px 8px;
  font-size: 12px;
}

/* -------------------------------------------------------------- live output */

.bp-liveout {
  flex: 0 0 auto;
  max-height: 40%;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 12px 10px;
  border-top: 1px solid color-mix(in srgb, var(--bp-primary) 30%, var(--bp-border));
  background: color-mix(in srgb, var(--bp-primary) 5%, var(--bp-panel));
}

.bp-liveout-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.bp-liveout-title {
  font-size: 11px;
  font-weight: 700;
  color: var(--bp-primary);
  letter-spacing: 0.03em;
}

.bp-liveout-title::before {
  content: "";
  display: inline-block;
  width: 6px;
  height: 6px;
  margin-right: 6px;
  border-radius: 50%;
  background: var(--bp-primary);
  animation: bp-pulse 1.5s ease-in-out infinite;
  vertical-align: middle;
}

.bp-liveout-tools {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.bp-liveout-tool {
  font-family: var(--bp-mono);
  font-size: 11px;
  line-height: 1.5;
  color: var(--bp-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bp-liveout-tool[data-state="success"] { color: var(--bp-success); }
.bp-liveout-tool[data-state="failed"] { color: var(--bp-error); }
.bp-liveout-tool[data-state="called"], .bp-liveout-tool[data-state="progress"] { color: var(--bp-info); }

.bp-liveout-reason {
  font-size: 11px;
  color: var(--bp-muted);
}

.bp-liveout-reason summary {
  cursor: pointer;
  user-select: none;
  color: var(--bp-muted);
  font-style: italic;
}

.bp-liveout-reason-body {
  margin-top: 4px;
  padding: 4px 6px;
  border-left: 2px solid var(--bp-border);
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 120px;
  overflow-y: auto;
  opacity: 0.85;
}

.bp-liveout-text {
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--bp-fg);
  white-space: pre-wrap;
  word-break: break-word;
}

.bp-liveout-text:empty { display: none; }

.bp-liveout-text.bp-placeholder-text {
  color: var(--bp-muted);
  font-style: italic;
  font-size: 12px;
}

/* ---------------------------------------------------------------- messages */

.bp-messages {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.bp-msg { display: flex; flex-direction: column; max-width: 92%; min-width: 0; }
.bp-msg-user { align-self: flex-end; align-items: flex-end; }
.bp-msg-assistant, .bp-msg-other { align-self: flex-start; align-items: flex-start; }

.bp-bubble {
  padding: 8px 10px;
  border-radius: 10px;
  font-size: 12.5px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-word;
  border: 1px solid var(--bp-border);
  background: var(--bp-bubble-assistant);
  max-width: 100%;
}

.bp-msg-user .bp-bubble {
  background: var(--bp-bubble-user);
  border-color: color-mix(in srgb, var(--bp-primary) 35%, transparent);
}

.bp-msg-other .bp-bubble {
  background: transparent;
  border-style: dashed;
  color: var(--bp-muted);
}

.bp-tool {
  font-family: var(--bp-mono);
  font-size: 11px;
  line-height: 1.5;
  color: var(--bp-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.bp-bubble .bp-tool:first-child { margin-top: 0; }
.bp-bubble .bp-tool + .bp-tool { margin-top: 2px; }
.bp-bubble .bp-tool:not(:first-child) { margin-top: 4px; }

.bp-msg-empty {
  color: var(--bp-muted);
  font-size: 12px;
  text-align: center;
  padding: 24px 8px;
}

/* ---------------------------------------------------------------- composer */

.bp-composer {
  flex: 0 0 auto;
  display: flex;
  align-items: flex-end;
  gap: 8px;
  padding: 10px;
  border-top: 1px solid var(--bp-border);
}

.bp-input, .bp-textarea {
  width: 100%;
  font: inherit;
  font-size: 12.5px;
  line-height: 1.45;
  color: var(--bp-fg);
  background: var(--bp-bg);
  border: 1px solid var(--bp-border);
  border-radius: 8px;
  padding: 7px 10px;
  outline: none;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.bp-input::placeholder, .bp-textarea::placeholder { color: var(--bp-muted); opacity: 0.8; }

.bp-input:focus, .bp-textarea:focus {
  border-color: var(--bp-primary);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--bp-primary) 25%, transparent);
}

.bp-textarea { resize: none; }

.bp-composer .bp-textarea {
  flex: 1 1 auto;
  min-height: 38px;
  max-height: 140px;
  min-width: 0;
}

.bp-composer .bp-btn { flex: 0 0 auto; }

select.bp-input { cursor: pointer; }

/* ------------------------------------------------------------------ canvas */

.bp-canvas-wrap {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background-color: var(--bp-bg);
}

/* While a node drag or canvas pan is active: no text selection, grabbing cursor. */
.bp-canvas-wrap.bp-interacting {
  user-select: none;
  -webkit-user-select: none;
}

/* Viewport: panning/zooming happens on .bp-canvas-inner's transform, not on
   native scrolling. */
.bp-canvas {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background-color: var(--bp-bg);
  /* Grid lives on the viewport so it always covers the whole canvas, even when
     there is no content yet; applyViewTransform() keeps position/size in sync
     with pan/zoom so the grid moves and scales with the canvas. */
  background-image:
    linear-gradient(var(--bp-grid) 1px, transparent 1px),
    linear-gradient(90deg, var(--bp-grid) 1px, transparent 1px);
  background-size: 24px 24px;
  background-position: 0 0;
}

.bp-canvas.bp-panning { cursor: grabbing; }

.bp-canvas-inner {
  position: absolute;
  left: 0;
  top: 0;
  transform-origin: 0 0;
  will-change: transform;
}

/* Bottom-right zoom controls (− / percentage / + / fit). */
.bp-zoom {
  position: absolute;
  right: 14px;
  bottom: 14px;
  z-index: 5;
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border-radius: 10px;
  border: 1px solid var(--bp-border);
  background: color-mix(in srgb, var(--bp-panel) 92%, transparent);
  box-shadow: 0 8px 22px -16px rgba(0, 0, 0, 0.6);
}

.bp-zoom-btn {
  appearance: none;
  -webkit-appearance: none;
  font: inherit;
  font-size: 12px;
  line-height: 1;
  min-width: 26px;
  height: 24px;
  padding: 0 6px;
  border-radius: 7px;
  border: none;
  background: transparent;
  color: var(--bp-fg, inherit);
  cursor: pointer;
}

.bp-zoom-btn:hover { background: color-mix(in srgb, var(--bp-border) 45%, transparent); }
.bp-zoom-btn:disabled { opacity: 0.45; cursor: default; }
.bp-zoom-fit { font-weight: 700; }

.bp-zoom-label {
  min-width: 44px;
  text-align: center;
  font-size: 11.5px;
  color: var(--bp-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.bp-edges {
  position: absolute;
  left: 0;
  top: 0;
  pointer-events: none;
  overflow: visible;
}

.bp-edge {
  fill: none;
  stroke: var(--bp-line);
  stroke-width: 1.5;
  stroke-linejoin: round;
  stroke-linecap: round;
}

.bp-edge-live {
  stroke: color-mix(in srgb, var(--bp-success) 70%, var(--bp-line));
  stroke-dasharray: 6 5;
  animation: bp-dash 1.1s linear infinite;
}

@keyframes bp-dash {
  to { stroke-dashoffset: -22; }
}

.bp-nodes { position: absolute; left: 0; top: 0; right: 0; bottom: 0; }

/* status dots used by the top bar / detail panel and legacy proposal cards */
.bp-dot {
  flex: 0 0 auto;
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--bp-muted);
}

.bp-dot[data-status="running"] {
  background: var(--bp-success);
  animation: bp-pulse 1.5s ease-in-out infinite;
}

.bp-dot[data-status="waiting"] {
  background: var(--bp-wait);
  animation: bp-pulse-wait 1.2s ease-in-out infinite;
}

.bp-dot[data-status="error"] { background: var(--bp-error); }
.bp-dot[data-status="unknown"] { background: var(--bp-warning); }

@keyframes bp-pulse {
  0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--bp-success) 60%, transparent); }
  70% { box-shadow: 0 0 0 5px transparent; }
  100% { box-shadow: 0 0 0 0 transparent; }
}

@keyframes bp-pulse-wait {
  0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--bp-wait) 65%, transparent); }
  70% { box-shadow: 0 0 0 5px transparent; }
  100% { box-shadow: 0 0 0 0 transparent; }
}

@media (prefers-reduced-motion: reduce) {
  .bp-dot[data-status="running"], .bp-dot[data-status="waiting"], .bp-edge-live, .bp-liveout-title::before { animation: none; }
}

.bp-wait-badge {
  flex: 0 0 auto;
  font-size: 10px;
  font-weight: 700;
  line-height: 1.4;
  padding: 1px 6px;
  border-radius: 999px;
  color: var(--bp-wait);
  background: color-mix(in srgb, var(--bp-wait) 16%, transparent);
  border: 1px solid color-mix(in srgb, var(--bp-wait) 55%, transparent);
  white-space: nowrap;
}

.bp-agent-badge {
  flex: 0 1 auto;
  min-width: 0;
  max-width: 84px;
  font-size: 10px;
  line-height: 1.4;
  padding: 0 5px;
  border-radius: 999px;
  color: var(--bp-muted);
  background: color-mix(in srgb, var(--bp-border) 28%, transparent);
  border: 1px solid color-mix(in srgb, var(--bp-border) 70%, transparent);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bp-proj-badge {
  flex: 0 1 auto;
  min-width: 0;
  max-width: 72px;
  font-size: 9.5px;
  line-height: 1.5;
  padding: 0 5px;
  border-radius: 999px;
  color: var(--bp-accent);
  background: color-mix(in srgb, var(--bp-accent) 12%, transparent);
  border: 1px solid color-mix(in srgb, var(--bp-accent) 45%, transparent);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* ------------------------------------------------------------------- empty */

.bp-empty {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  z-index: 2;
}

.bp-empty-card {
  pointer-events: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  text-align: center;
  max-width: 320px;
  padding: 26px 24px;
  border-radius: 14px;
  border: 1px dashed var(--bp-border);
  background: color-mix(in srgb, var(--bp-panel) 82%, transparent);
}

.bp-empty-title { font-weight: 700; font-size: 15px; }
.bp-empty-sub { color: var(--bp-muted); font-size: 12.5px; }

/* ------------------------------------------------------------------- modal */

.bp-modal-backdrop {
  position: absolute;
  inset: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(2, 6, 12, 0.55);
  backdrop-filter: blur(2px);
}

.bp-modal {
  width: min(420px, 100%);
  max-height: 100%;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  border-radius: 14px;
  border: 1px solid var(--bp-border);
  background: var(--bp-panel);
  box-shadow: 0 26px 60px -24px rgba(0, 0, 0, 0.65);
}

.bp-modal-title { font-weight: 700; font-size: 15px; }

.bp-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  color: var(--bp-muted);
}

.bp-modal-error {
  font-size: 12px;
  color: var(--bp-error);
  word-break: break-word;
}

.bp-modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

/* -------------------------------------------------------------- recycle bin */

.bp-modal.bp-trash-modal {
  width: min(520px, 100%);
}

.bp-trash-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.bp-trash-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 72px;
  max-height: 52vh;
  overflow-y: auto;
  padding-right: 2px;
}

.bp-trash-empty {
  color: var(--bp-muted);
  font-size: 12.5px;
  text-align: center;
  padding: 22px 6px;
  border: 1px dashed var(--bp-border);
  border-radius: 10px;
}

.bp-trash-item {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid var(--bp-border);
  background: var(--bp-elevated);
}

.bp-trash-item-head {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.bp-trash-item-title {
  flex: 1 1 auto;
  min-width: 0;
  font-weight: 700;
  font-size: 12.5px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bp-trash-item-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  font-size: 11.5px;
  color: var(--bp-muted);
}

.bp-trash-item-actions {
  display: flex;
  gap: 6px;
}

.bp-trash-foot {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-top: 10px;
  border-top: 1px solid var(--bp-border);
}

.bp-trash-foot-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

/* -------------------------------------------------------------------- inbox */

.bp-modal.bp-inbox-modal {
  width: min(560px, 100%);
}

.bp-inbox-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.bp-inbox-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 72px;
  max-height: 56vh;
  overflow-y: auto;
  padding-right: 2px;
}

.bp-inbox-empty {
  color: var(--bp-muted);
  font-size: 12.5px;
  text-align: center;
  padding: 22px 6px;
  border: 1px dashed var(--bp-border);
  border-radius: 10px;
}

.bp-inbox-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid var(--bp-border);
  background: var(--bp-elevated);
}

.bp-inbox-item-head {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.bp-inbox-item-title {
  flex: 1 1 auto;
  min-width: 0;
  font-weight: 700;
  font-size: 12.5px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Project badge on pending items when 「全部项目」 is selected (paper/ink tone). */
.bp-project-badge {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  max-width: 112px;
  padding: 1px 5px;
  border: 1px solid #d6d6d6;
  border-radius: 2px;
  background: #f7f7f7;
  color: var(--ink-2, #626262);
  font: 600 10px/1.35 var(--font-ui);
  letter-spacing: 0.02em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bp-rail-main .bp-project-badge {
  max-width: 82px;
  font-size: 9.5px;
  padding: 0 4px;
}

.bp-inbox-item .bp-pending-card {
  background: var(--bp-panel);
}


/* ---------------------------------------------------------------- settings */

.bp-modal.bp-settings-modal {
  width: min(560px, 100%);
}

.bp-settings-subtitle { font-size: 13.5px; }

.bp-settings-templates {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 10px;
  border-top: 1px solid var(--bp-border);
}

.bp-settings-template-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 40vh;
  overflow-y: auto;
  padding-right: 2px;
}

.bp-template-row {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid var(--bp-border);
  background: var(--bp-elevated);
}

.bp-template-row-head {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.bp-template-row-head .bp-input { flex: 1 1 auto; min-width: 0; }
.bp-template-row-head .bp-btn { flex: 0 0 auto; }

.bp-template-row .bp-textarea {
  resize: vertical;
  min-height: 56px;
  max-height: 220px;
  font-size: 12px;
}

.bp-settings-modal .bp-detail-model-row .bp-input { font-size: 12.5px; padding: 6px 10px; }
.bp-settings-modal .bp-detail-model-row .bp-variant-select { flex: 0 0 112px; }

.bp-icon-btn:disabled { opacity: 0.5; cursor: not-allowed; }


/* ------------------------------------------------- detail meta / desc / 近况 */

.bp-detail-meta {
  font-size: 11px;
  color: var(--bp-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.bp-detail-desc,
.bp-detail-lastnote {
  font-size: 11.5px;
  color: var(--bp-muted);
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 52px;
  overflow-y: auto;
}

.bp-detail-desc {
  color: var(--bp-fg);
  opacity: 0.85;
}

/* ------------------------------------------- pending proposals: ghost cards */

.bp-node.bp-proposal-ghost {
  cursor: pointer;
  border-style: dashed;
  border-color: color-mix(in srgb, var(--bp-muted) 65%, var(--bp-border));
  background: color-mix(in srgb, var(--bp-panel) 60%, transparent);
  opacity: 0.78;
  box-shadow: none;
}

.bp-node.bp-proposal-ghost:hover {
  opacity: 1;
  border-color: color-mix(in srgb, var(--bp-primary) 55%, var(--bp-border));
}

.bp-node.bp-proposal-ghost .bp-node-head { cursor: pointer; }

.bp-proposal-badge {
  flex: 0 0 auto;
  font-size: 10px;
  font-weight: 700;
  line-height: 1.4;
  padding: 1px 6px;
  border-radius: 999px;
  color: var(--bp-muted);
  background: color-mix(in srgb, var(--bp-muted) 16%, transparent);
  border: 1px dashed color-mix(in srgb, var(--bp-muted) 55%, transparent);
  white-space: nowrap;
}

.bp-proposal-label {
  font-size: 10.5px;
  font-family: var(--bp-mono);
  font-weight: 700;
  color: var(--bp-info);
}

.bp-proposal-parent {
  font-size: 10.5px;
  color: var(--bp-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bp-receipt-badge {
  flex: 0 0 auto;
  font-size: 10px;
  font-weight: 700;
  line-height: 1.4;
  padding: 1px 6px;
  border-radius: 999px;
  color: var(--bp-info);
  background: color-mix(in srgb, var(--bp-info) 16%, transparent);
  border: 1px solid color-mix(in srgb, var(--bp-info) 55%, transparent);
  white-space: nowrap;
}

/* ------------------------------------------ detail: pending receipts section */

.bp-detail-receipts.bp-receipts-section {
  flex: 0 0 auto;
  max-height: 42%;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
  border-top: none;
  border-bottom: 1px solid var(--bp-border);
  background: color-mix(in srgb, var(--bp-wait) 7%, var(--bp-panel));
}
.bp-detail-receipts .bp-receipts-list { max-height: none; overflow: visible; }
.bp-detail-receipts .bp-receipt-item { background: var(--bp-elevated); }
.bp-detail-receipts-error { color: var(--bp-error); font-size: 12px; line-height: 1.4; }
.bp-node .node-tree-status.is-clickable { cursor: pointer; text-decoration: underline dotted; }

/* ----------------------------------------------- inbox: node receipts section */

.bp-receipts-section {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-top: 10px;
  border-top: 1px solid var(--bp-border);
}

.bp-inbox-section-title {
  font-size: 12px;
  font-weight: 700;
  color: var(--bp-muted);
}

.bp-receipts-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 40vh;
  overflow-y: auto;
  padding-right: 2px;
}

.bp-receipt-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid var(--bp-border);
  background: var(--bp-elevated);
}

.bp-receipt-tag {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 700;
  border: 1px solid var(--bp-border);
  color: var(--bp-muted);
  background: color-mix(in srgb, var(--bp-border) 28%, transparent);
}

.bp-receipt-item[data-kind="answer"] .bp-receipt-tag {
  color: var(--bp-info);
  border-color: color-mix(in srgb, var(--bp-info) 55%, transparent);
  background: color-mix(in srgb, var(--bp-info) 14%, transparent);
}

.bp-receipt-item[data-kind="confirm"] .bp-receipt-tag {
  color: var(--bp-muted);
}

.bp-receipt-text {
  font-size: 12.5px;
  color: var(--bp-fg);
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 96px;
  overflow-y: auto;
}

.bp-receipt-actions {
  display: flex;
  align-items: flex-end;
  gap: 6px;
}

.bp-receipt-input {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 30px;
  max-height: 90px;
  resize: vertical;
  font-size: 12.5px;
  padding: 5px 8px;
}

.bp-receipt-actions .bp-btn { flex: 0 0 auto; }

/* 「答」 receipt as a question card: left accent bar + bubble, full text shown */
.bp-receipt-item[data-kind="answer"] {
  border-left: 3px solid color-mix(in srgb, var(--bp-info) 70%, var(--bp-border));
}

.bp-receipt-question {
  padding: 7px 10px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--bp-info) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--bp-info) 30%, var(--bp-border));
  font-size: 13px;
  line-height: 1.5;
  max-height: none;
  overflow: visible;
  white-space: pre-wrap;
  word-break: break-word;
}

.bp-receipt-quick {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.bp-receipt-quick-btn {
  padding: 3px 9px;
  font-size: 12px;
  line-height: 1.35;
  border-radius: 999px;
  color: var(--bp-info);
  border-color: color-mix(in srgb, var(--bp-info) 45%, var(--bp-border));
}

.bp-receipt-quick-btn:hover:not(:disabled) {
  background: color-mix(in srgb, var(--bp-info) 16%, transparent);
}

/* ------------------------------------------------------- project brief modal */

.bp-modal.bp-brief-modal {
  width: min(620px, 100%);
}

.bp-brief-textarea {
  min-height: 180px;
  max-height: 48vh;
  resize: vertical;
  font-size: 12.5px;
  line-height: 1.5;
}

.bp-brief-status {
  font-size: 12px;
  color: var(--bp-muted);
  word-break: break-word;
}

.bp-brief-status[data-kind="ok"] { color: var(--bp-success); }
.bp-brief-status[data-kind="error"] { color: var(--bp-error); }

.bp-new-brief {
  min-height: 44px;
  max-height: 160px;
  resize: vertical;
  font-size: 12.5px;
}

/* ---------------------------------------------------- proposals modal */

.bp-modal.bp-proposals-modal {
  width: min(620px, 100%);
}

.bp-proposals-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-height: 72px;
  max-height: 60vh;
  overflow-y: auto;
  padding-right: 2px;
}

.bp-proposal-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px;
  border-radius: 10px;
  border: 1px solid var(--bp-border);
  background: var(--bp-elevated);
}

.bp-proposal-head {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.bp-proposal-title {
  flex: 1 1 auto;
  min-width: 0;
  font-weight: 700;
  font-size: 13px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bp-proposal-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.bp-proposal-items {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.bp-proposal-item {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 6px 8px;
  border-radius: 8px;
  border: 1px solid color-mix(in srgb, var(--bp-border) 70%, transparent);
  background: color-mix(in srgb, var(--bp-panel) 70%, transparent);
}

.bp-proposal-item-main {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
}

.bp-proposal-kind {
  flex: 0 0 auto;
  font-size: 10.5px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 999px;
  color: var(--bp-info);
  background: color-mix(in srgb, var(--bp-info) 12%, transparent);
  border: 1px solid color-mix(in srgb, var(--bp-info) 40%, transparent);
}

.bp-proposal-item[data-kind="delete"] .bp-proposal-kind,
.bp-proposal-edit-item[data-kind="delete"] .bp-proposal-kind {
  color: var(--bp-danger);
  background: color-mix(in srgb, var(--bp-danger) 12%, transparent);
  border-color: color-mix(in srgb, var(--bp-danger) 40%, transparent);
}

.bp-proposal-item-name {
  font-size: 12.5px;
  font-weight: 600;
  min-width: 0;
  overflow-wrap: anywhere;
}

.bp-proposal-item-key {
  font-family: var(--bp-mono);
  font-size: 11px;
  color: var(--bp-muted);
}

.bp-proposal-item-sub {
  font-size: 11.5px;
  color: var(--bp-muted);
  overflow-wrap: anywhere;
}

.bp-proposal-editor {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.bp-proposal-editor-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.bp-proposal-hint {
  flex: 1 1 220px;
  min-width: 0;
  font-size: 11.5px;
  color: var(--bp-muted);
}

.bp-proposal-edit-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px;
  border-radius: 8px;
  border: 1px solid var(--bp-border);
  background: color-mix(in srgb, var(--bp-panel) 80%, transparent);
}

.bp-proposal-edit-item .bp-proposal-item-main .bp-btn {
  margin-left: auto;
}

.bp-proposal-edit-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px 8px;
}

.bp-proposal-edit-grid .bp-input {
  font-size: 12px;
  padding: 5px 8px;
  min-width: 0;
}

.bp-proposal-error {
  font-size: 12px;
  color: var(--bp-error);
  white-space: pre-wrap;
  word-break: break-word;
}

.bp-proposal-dirty {
  font-size: 11.5px;
  color: var(--bp-warning);
}

@media (max-width: 520px) {
  .bp-proposal-edit-grid { grid-template-columns: minmax(0, 1fr); }
}

/* --------------------------------------------------------------- narrow UX */

@media (max-width: 640px) {
  .bp-detail {
    position: absolute;
    inset: 0;
    width: auto;
    flex: none;
    z-index: 20;
    border-right: none;
  }
  .bp-brand-title { font-size: 1rem; }
}

/* ====================================================================== */
/* UI rework: original Blueprint light paper/ink look                     */
/* ====================================================================== */

/* ---------------------------------------------------------- project sidebar */
.bp-sidebar {
  flex: 0 0 272px;
  width: 272px;
  max-width: 82%;
  height: 100%;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  background: var(--surface, #fff);
  border-right: 1px solid var(--hairline, #e6e6e6);
  color: var(--ink, #171717);
  font-family: var(--font-ui);
  z-index: 14;
}
.bp-root.bp-sidebar-collapsed .bp-sidebar { display: none; }
.bp-sidebar-head {
  position: sticky;
  top: 0;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 12px 10px 10px 14px;
  background: var(--surface, #fff);
  border-bottom: 1px solid var(--hairline, #e6e6e6);
}
.bp-sidebar-title {
  font: 700 13px/1.2 var(--font-ui);
  letter-spacing: 0.08em;
  color: var(--ink, #171717);
}
.bp-sidebar-section {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 10px 8px;
}
.bp-sidebar-templates-section { border-top: 1px solid var(--hairline, #e6e6e6); margin-top: 6px; }
.bp-sidebar-section-title {
  font-size: 11px;
  font-weight: 700;
  color: var(--ink-3, #707070);
  letter-spacing: 0.06em;
  padding: 0 4px;
}
.bp-sidebar-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-width: 0;
}
.bp-sidebar-open-btn {
  appearance: none;
  -webkit-appearance: none;
  flex: 0 1 auto;
  min-width: 0;
  max-width: 70%;
  padding: 2px 6px;
  border: 1px dashed var(--line, #cfcfcf);
  border-radius: 2px;
  background: transparent;
  color: var(--ink-3, #707070);
  font: 600 10.5px/1.4 var(--font-ui);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  cursor: pointer;
}
.bp-sidebar-open-btn:hover {
  color: var(--ink, #171717);
  border-color: var(--ink, #171717);
  background: var(--chip, #f5f5f5);
}
.bp-open-project-candidates {
  display: flex;
  flex-direction: column;
  gap: 4px;
  max-height: 160px;
  overflow-y: auto;
}
.bp-open-project-candidate {
  appearance: none;
  -webkit-appearance: none;
  text-align: left;
  padding: 5px 7px;
  border: 1px solid var(--hairline, #e6e6e6);
  border-radius: 2px;
  background: #fff;
  color: var(--ink, #171717);
  font: 400 11.5px/1.35 var(--font-mono);
  overflow-wrap: anywhere;
  cursor: pointer;
}
.bp-open-project-candidate:hover {
  border-color: var(--ink, #171717);
  background: var(--chip, #f5f5f5);
}
.bp-sidebar-list { display: flex; flex-direction: column; gap: 5px; }
.bp-sidebar-item {
  display: flex;
  align-items: stretch;
  gap: 2px;
  background: var(--surface, #fff);
  border: 1px solid transparent;
  border-radius: 0;
  min-width: 0;
}
.bp-sidebar-item:hover { background: var(--chip, #f5f5f5); }
.bp-sidebar-item.is-active {
  border-color: var(--ink, #171717);
  box-shadow: inset 3px 0 0 var(--ink, #171717);
  background: var(--surface, #fff);
}
.bp-sidebar-item-main {
  appearance: none;
  -webkit-appearance: none;
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 7px 6px 7px 10px;
  border: 0;
  background: transparent;
  color: var(--ink, #171717);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.bp-sidebar-item-name {
  max-width: 100%;
  font: 700 12.5px/1.3 var(--font-ui);
  color: var(--ink, #171717);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bp-sidebar-item-sub {
  max-width: 100%;
  font: 400 10.5px/1.35 var(--font-mono);
  color: var(--ink-3, #707070);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bp-sidebar-item-ops {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 0;
  padding-right: 3px;
  opacity: 0.62;
}
.bp-sidebar-item:hover .bp-sidebar-item-ops,
.bp-template-card:hover .bp-sidebar-item-ops,
.bp-sidebar-item.is-active .bp-sidebar-item-ops { opacity: 1; }
.bp-side-op {
  appearance: none;
  -webkit-appearance: none;
  width: 22px;
  height: 22px;
  padding: 0;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: var(--ink-2, #626262);
  cursor: pointer;
}
.bp-side-op .node-icon { width: 12px; height: 12px; display: block; }
.bp-side-op:hover { background: var(--chip, #f5f5f5); color: var(--ink, #171717); }
.bp-side-op-danger:hover { color: var(--bp-danger, #d64535); }
.bp-side-star.is-on { color: var(--ink, #171717); }
.bp-sidebar-more {
  appearance: none;
  -webkit-appearance: none;
  width: 100%;
  margin-top: 2px;
  padding: 5px 8px;
  border: 1px dashed var(--line-strong, #cfcfcf);
  border-radius: 0;
  background: var(--surface, #fff);
  color: var(--ink-2, #626262);
  font: 500 11.5px/1.3 var(--font-ui);
  cursor: pointer;
}
.bp-sidebar-more:hover { border-color: var(--ink, #171717); color: var(--ink, #171717); }
.bp-sidebar-empty {
  padding: 6px 6px;
  font-size: 11.5px;
  color: var(--ink-3, #707070);
}
.bp-template-card {
  display: flex;
  align-items: stretch;
  gap: 2px;
  border: 1px solid var(--hairline, #e6e6e6);
  border-radius: 0;
  background: var(--surface, #fff);
  min-width: 0;
}
.bp-template-card:hover { border-color: var(--line-strong, #cfcfcf); }
.bp-template-card-main {
  appearance: none;
  -webkit-appearance: none;
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 7px 6px 7px 9px;
  border: 0;
  background: transparent;
  color: var(--ink, #171717);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.bp-template-card-name {
  max-width: 100%;
  font: 700 12px/1.3 var(--font-ui);
  color: var(--ink, #171717);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bp-template-card-sub {
  max-width: 100%;
  font: 400 10.5px/1.35 var(--font-ui);
  color: var(--ink-3, #707070);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bp-template-card.bp-template-add {
  appearance: none;
  -webkit-appearance: none;
  width: 100%;
  align-items: center;
  justify-content: flex-start;
  gap: 5px;
  padding: 7px 9px;
  border-style: dashed;
  border-color: var(--line-strong, #cfcfcf);
  background: var(--surface, #fff);
  color: var(--ink-2, #626262);
  font: 600 12px/1.3 var(--font-ui);
  cursor: pointer;
}
.bp-template-card.bp-template-add:hover { border-color: var(--ink, #171717); color: var(--ink, #171717); }
.bp-template-add-plus { font-size: 13px; line-height: 1; }

/* -------------------------------------------------- floating canvas toolbar */
.bp-float-top {
  position: absolute;
  left: 12px;
  right: 12px;
  top: 12px;
  z-index: 13;
  display: flex;
  align-items: flex-start;
  gap: 8px;
  flex-wrap: wrap;
  max-width: calc(100% - 24px);
  padding: 0;
  border: 0;
  background: transparent;
  pointer-events: none;
}
.bp-float-top > * { pointer-events: auto; }
.bp-banner { font-size: 12px; }
.bp-logo {
  appearance: none;
  -webkit-appearance: none;
  flex: 0 0 auto;
  width: 34px;
  height: 34px;
  padding: 0;
  display: grid;
  place-items: center;
  border: 1px solid var(--ink, #171717);
  border-radius: 2px;
  background: #171717;
  color: #fff;
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.12);
}
.bp-logo:hover { background: #000; }
.bp-logo-b { font: 800 17px/1 var(--font-mono); letter-spacing: 0; }
.bp-float-btn {
  appearance: none;
  -webkit-appearance: none;
  flex: 0 0 auto;
  height: 34px;
  padding: 0 10px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 1px solid var(--line-strong, #cfcfcf);
  border-radius: 2px;
  background: #fff;
  color: var(--ink, #171717);
  font: 600 12px/1 var(--font-ui);
  cursor: pointer;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
  white-space: nowrap;
}
.bp-float-btn:hover { border-color: var(--ink, #171717); }
.bp-float-top .bp-actions {
  margin-left: 0;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 2px;
  max-width: 100%;
  padding: 3px;
  background: #fff;
  border: 1px solid #dadada;
  border-radius: 2px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.07);
}
.bp-ic { display: inline-flex; align-items: center; justify-content: center; width: 14px; height: 14px; flex: 0 0 auto; }
.bp-ic .node-icon { display: block; width: 14px; height: 14px; }
.bp-float-top .bp-btn,
.bp-float-top .bp-btn-primary {
  height: 26px;
  padding: 0 7px;
  gap: 5px;
  border: 1px solid transparent;
  border-radius: 2px;
  background: transparent;
  color: var(--ink, #171717);
  font: 500 12px/1 var(--font-ui);
  box-shadow: none;
}
.bp-float-top .bp-btn:hover:not(:disabled) { background: var(--chip, #f5f5f5); border-color: #dadada; }
.bp-float-top .bp-btn:focus-visible { outline: 1px solid var(--ink, #171717); box-shadow: none; }
.bp-float-top .bp-btn:disabled { opacity: 0.38; cursor: default; }
.bp-float-top .bp-live {
  height: 24px;
  margin: 0 3px;
  padding: 0 8px;
  border-radius: 2px;
  border-color: var(--line-strong, #cfcfcf);
  background: #fff;
  color: var(--ink-2, #626262);
  box-shadow: none;
}
.bp-float-top .bp-live[data-live="true"] {
  color: #1E8AA3;
  border-color: color-mix(in srgb, var(--bp-run, #4dbdd6) 65%, #cfcfcf);
}

/* ------------------------------------------------------------- zoom controls */
.bp-zoom {
  right: 12px;
  bottom: 12px;
  z-index: 12;
  gap: 1px;
  padding: 3px;
  border-radius: 2px;
  border: 1px solid #dadada;
  background: #fff;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.07);
}
.bp-zoom-btn {
  border-radius: 2px;
  min-width: 24px;
  height: 24px;
  padding: 0 6px;
  font-size: 13px;
  color: var(--ink, #171717);
}
.bp-zoom-btn:hover { background: var(--chip, #f5f5f5); }
.bp-zoom-fit { font-size: 11.5px; font-weight: 600; border-left: 1px solid var(--hairline, #e6e6e6); margin-left: 2px; }
.bp-zoom-label { min-width: 42px; color: var(--ink, #171717); font-size: 11.5px; cursor: pointer; user-select: none; }

/* --------------------------------------------------------------- confirm rail */
.bp-rail {
  position: absolute;
  left: 12px;
  top: 62px;
  z-index: 11;
  width: 264px;
  max-width: calc(100% - 24px);
  display: flex;
  flex-direction: column;
  background: #fff;
  border: 1px solid #d6d6d6;
  border-radius: 2px;
  box-shadow: 0 3px 12px rgba(0, 0, 0, 0.09);
  color: var(--ink, #171717);
  font-family: var(--font-ui);
}
.bp-rail-head {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 8px 10px 6px;
  border-bottom: 1px solid var(--hairline, #e6e6e6);
}
.bp-rail-title { font-size: 12px; font-weight: 700; color: var(--ink, #171717); white-space: nowrap; }
.bp-rail-confirm { color: var(--ink-2, #626262); font-weight: 600; }
.bp-rail-list { display: flex; flex-direction: column; max-height: 250px; overflow-y: auto; }
.bp-rail-row {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 7px 4px 9px;
  border-bottom: 1px solid #f2f2f2;
  min-width: 0;
}
.bp-rail-row:last-child { border-bottom: 0; }
.bp-rail-box { width: 10px; height: 10px; border: 1px solid var(--ink-2, #626262); flex: 0 0 auto; }
.bp-rail-main {
  appearance: none;
  -webkit-appearance: none;
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 3px 0;
  border: 0;
  background: transparent;
  color: var(--ink, #171717);
  font: 400 12px/1.35 var(--font-ui);
  text-align: left;
  cursor: pointer;
}
.bp-rail-main:hover .bp-rail-label { text-decoration: underline; }
.bp-rail-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bp-rail-arrow { color: var(--ink-3, #707070); flex: 0 0 auto; }
.bp-rail-x {
  appearance: none;
  -webkit-appearance: none;
  flex: 0 0 auto;
  width: 20px;
  height: 20px;
  padding: 0;
  border: 0;
  border-radius: 2px;
  background: transparent;
  color: var(--ink-2, #626262);
  font: 400 15px/1 var(--font-ui);
  cursor: pointer;
}
.bp-rail-x:hover { background: var(--chip, #f5f5f5); color: var(--ink, #171717); }

/* ------------------------------------------------------------- detail panel */
.bp-detail {
  flex: 0 0 380px;
  width: 380px;
  background: #fff;
  border-right: 1px solid var(--hairline, #e6e6e6);
  color: var(--ink, #171717);
}
.bp-detail-head {
  gap: 7px;
  padding: 11px 14px 10px;
  border-bottom: 1px solid var(--hairline, #e6e6e6);
  background: #fff;
}
.bp-detail-titlerow { gap: 6px; }
.bp-detail-num {
  flex: 0 0 auto;
  padding: 3px 5px;
  border: 1px solid var(--ink, #171717);
  font: 700 11px/1 var(--font-mono);
  color: var(--ink, #171717);
  background: #fff;
}
.bp-detail-title {
  font: 700 15px/1.3 var(--font-ui);
  color: var(--ink, #171717);
}
.bp-detail-edit-btn, .bp-detail-close { color: var(--ink-2, #626262); }
.bp-detail-edit-btn .node-icon, .bp-detail-close .node-icon { width: 13px; height: 13px; }
.bp-detail-statusrow {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex-wrap: wrap;
}
.bp-detail-status { font-size: 11.5px; color: var(--ink-2, #626262); }
.bp-detail-statusrow .bp-detail-meta { flex: 1 1 auto; text-align: right; }
.bp-detail-meta { font-size: 11px; color: var(--ink-3, #707070); }
.bp-detail-desc, .bp-detail-lastnote { font-size: 12px; color: var(--ink-2, #626262); max-height: 62px; }
.bp-detail-desc { color: var(--ink, #171717); opacity: 0.9; }
.bp-detail-project { font-size: 10.5px; color: var(--ink-3, #707070); }
.bp-detail-actions { gap: 6px; }
.bp-detail-actions .bp-btn { border-radius: 2px; }
.bp-detail-error { border-radius: 2px; }
.bp-detail-prompt {
  margin: 0;
  padding: 6px 8px;
  border-radius: 2px;
  border: 1px solid var(--hairline, #e6e6e6);
  background: #fafafa;
  color: var(--ink-2, #626262);
  font-size: 12px;
}
.bp-detail-info {
  border: 1px solid var(--hairline, #e6e6e6);
  border-radius: 2px;
  background: #fafafa;
  padding: 5px 8px;
}
.bp-detail-info > summary {
  cursor: pointer;
  font: 600 11.5px/1.4 var(--font-ui);
  color: var(--ink-2, #626262);
  list-style: none;
  user-select: none;
}
.bp-detail-info > summary::-webkit-details-marker { display: none; }
.bp-detail-info > summary::before { content: "▸ "; color: var(--ink-3, #707070); }
.bp-detail-info[open] > summary::before { content: "▾ "; }
.bp-detail-info .bp-detail-prompt { margin-top: 6px; }
.bp-detail-info .bp-detail-model {
  margin-top: 6px;
  padding: 5px 6px;
  border-radius: 2px;
  border: 1px solid var(--hairline, #e6e6e6);
  background: #fff;
}
.bp-detail-edit, .bp-delete-confirm { border-radius: 2px; }
.bp-detail-receipts.bp-receipts-section {
  background: #fffdf5;
  border-bottom: 1px solid var(--hairline, #e6e6e6);
}
.bp-pending { background: #fffdf5; border-bottom: 1px solid var(--hairline, #e6e6e6); }

/* ---------------------------------------------------------------- messages */
.bp-messages {
  background: #fff;
  color: var(--ink, #171717);
  padding: 14px 16px;
  gap: 14px;
}
.bp-msg { max-width: 100%; }
.bp-msg-user { align-self: flex-end; max-width: 92%; }
.bp-bubble {
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: var(--ink, #171717);
  font-size: 13px;
  line-height: 1.6;
}
.bp-msg-user .bp-bubble {
  padding: 7px 10px;
  border: 1px solid var(--hairline, #e6e6e6);
  border-radius: 2px;
  background: #f5f5f5;
}
.bp-msg-other .bp-bubble {
  padding-left: 9px;
  border: 0;
  border-left: 2px solid var(--line-strong, #cfcfcf);
  background: transparent;
  color: var(--ink-2, #626262);
}
.bp-tool { font-size: 11px; color: var(--ink-3, #707070); }
.bp-msg-empty { color: var(--ink-3, #707070); }

/* ---------------------------------------------------------------- composer */
.bp-composer {
  align-items: stretch;
  gap: 8px;
  padding: 10px 12px;
  border-top: 1px solid var(--hairline, #e6e6e6);
  background: #fff;
}
.bp-composer .bp-textarea {
  flex: 1 1 auto;
  min-height: 38px;
  height: 38px;
  max-height: 120px;
  min-width: 0;
  padding: 9px 10px;
  border: 1px solid var(--line-strong, #cfcfcf);
  border-radius: 2px;
  background: #fff;
  color: var(--ink, #171717);
  font-size: 13px;
  line-height: 1.4;
  resize: none;
}
.bp-composer .bp-textarea:focus {
  border-color: var(--ink, #171717);
  box-shadow: none;
}
.bp-composer .bp-send {
  flex: 0 0 auto;
  height: 38px;
  min-width: 76px;
  padding: 0 14px;
  gap: 6px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 2px;
  font: 600 13px/1 var(--font-ui);
}
.bp-composer .bp-send .node-icon { width: 14px; height: 14px; }

/* ----------------------------------------------------------- inputs / modals */
.bp-input, .bp-textarea {
  border: 1px solid var(--line-strong, #cfcfcf);
  border-radius: 2px;
  background: #fff;
  color: var(--ink, #171717);
}
.bp-input:focus, .bp-textarea:focus {
  border-color: var(--ink, #171717);
  box-shadow: none;
}
.bp-btn { border-radius: 2px; background: #fff; color: var(--ink, #171717); border-color: var(--line-strong, #cfcfcf); }
.bp-btn:hover:not(:disabled) { background: var(--chip, #f5f5f5); border-color: var(--ink, #171717); }
.bp-btn-primary { background: #171717; border-color: #171717; color: #fff; }
.bp-btn-primary:hover:not(:disabled) { background: #171717; border-color: #171717; filter: brightness(1.15); }
.bp-modal-backdrop { background: rgba(23, 23, 23, 0.30); backdrop-filter: none; }
.bp-modal {
  border-radius: 2px;
  border: 1px solid #d6d6d6;
  background: #fff;
  color: var(--ink, #171717);
  box-shadow: 0 18px 48px -22px rgba(0, 0, 0, 0.35);
}
.bp-modal-title { color: var(--ink, #171717); }
.bp-field { color: var(--ink-2, #626262); }
.bp-trash-item, .bp-inbox-item, .bp-receipt-item, .bp-proposal-card, .bp-proposal-item,
.bp-template-row, .bp-pending-card, .bp-proposal-edit-item {
  border-radius: 2px;
  border-color: var(--hairline, #e6e6e6);
}
.bp-inbox-empty, .bp-trash-empty { border-radius: 2px; }
.bp-receipt-question { border-radius: 2px; }
.bp-modal.bp-confirm-modal { width: min(430px, 100%); }
.bp-confirm-text { font-size: 12.5px; line-height: 1.55; color: var(--ink, #171717); white-space: pre-wrap; }
.bp-modal.bp-project-modal, .bp-modal.bp-template-modal { width: min(460px, 100%); }

/* ------------------------------------------------- executing = lake blue dots */
.bp-dot[data-status="running"] {
  background: var(--bp-run, #4dbdd6);
  animation: bp-pulse-run 1.5s ease-in-out infinite;
}
@keyframes bp-pulse-run {
  0% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--bp-run, #4dbdd6) 60%, transparent); }
  70% { box-shadow: 0 0 0 5px transparent; }
  100% { box-shadow: 0 0 0 0 transparent; }
}
.bp-edge-live { stroke: color-mix(in srgb, var(--bp-run, #4dbdd6) 80%, var(--bp-line, #a6a6a6)); }
.bp-liveout {
  border-top-color: color-mix(in srgb, var(--bp-run, #4dbdd6) 45%, var(--hairline, #e6e6e6));
  background: #f7fcfe;
}
.bp-liveout-title { color: #1e8aa3; }
.bp-liveout-title::before { background: var(--bp-run, #4dbdd6); }
@media (prefers-reduced-motion: reduce) {
  .bp-dot[data-status="running"] { animation: none; }
}

@media (max-width: 760px) {
  .bp-sidebar {
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    z-index: 45;
    width: min(280px, 86vw);
    max-width: none;
    box-shadow: 6px 0 22px rgba(0, 0, 0, 0.16);
  }
  .bp-detail { flex-basis: 340px; width: 340px; }
}

/* ------------------------------------------------------------ flow view (流程图) */
.bp-float-top .bp-btn.bp-flow-toggle[aria-pressed="true"] {
  background: var(--chip, #f5f5f5);
  border-color: #dadada;
  font-weight: 700;
}
/* Flow view cards can be dragged (in-memory offsets only, never saved as position). */

/* Route switcher bar (bottom-left, mirroring the zoom controls' paper style). */
.bp-flow-bar {
  position: absolute;
  left: 12px;
  bottom: 12px;
  z-index: 12;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 2px;
  max-width: calc(100% - 220px);
  padding: 3px;
  border-radius: 2px;
  border: 1px solid #dadada;
  background: #fff;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.07);
  color: var(--ink, #171717);
  font: 500 12px/1 var(--font-ui);
}
.bp-flow-bar-title {
  padding: 0 6px;
  color: var(--ink-2, #626262);
  font-size: 11.5px;
  white-space: nowrap;
}
.bp-flow-type {
  appearance: none;
  -webkit-appearance: none;
  height: 24px;
  padding: 0 9px;
  border: 1px solid transparent;
  border-radius: 2px;
  background: transparent;
  color: var(--ink, #171717);
  font: 500 12px/1 var(--font-ui);
  cursor: pointer;
  white-space: nowrap;
}
.bp-flow-type:hover { background: var(--chip, #f5f5f5); border-color: #dadada; }
.bp-flow-type:focus-visible { outline: 1px solid var(--ink, #171717); outline-offset: 1px; }
.bp-flow-type.is-active { background: #171717; border-color: #171717; color: #fff; }
.bp-flow-bar-hint {
  padding: 0 6px;
  color: var(--muted, #8a8a8a);
  font-size: 11px;
  white-space: nowrap;
}

/* Native BFNOMAD control plane status line (second row of the top toolbar). */
.bp-flow-state {
  flex: 1 0 auto;
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  max-width: 100%;
  padding: 4px 8px;
  border: 1px solid #dadada;
  border-radius: 2px;
  background: #fff;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.07);
  color: var(--ink, #171717);
  font: 500 12px/1.2 var(--font-ui);
}
.bp-flow-state-line { white-space: nowrap; }
.bp-flow-state-msg {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--ink-2, #626262);
}

/* Virtual flow elements (column titles, end card, cross-row labels): read-only. */
.bp-flow-virtual {
  position: absolute;
  pointer-events: none;
  user-select: none;
  -webkit-user-select: none;
  font-family: var(--font-ui, var(--bp-sans));
}
.bp-flow-end {
  display: grid;
  place-items: center;
  border: 1px dashed var(--line-strong, #cfcfcf);
  border-radius: 2px;
  background: color-mix(in srgb, #fff 62%, transparent);
  color: var(--ink-2, #626262);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
}
.bp-flow-label {
  font-size: 11px;
  font-weight: 600;
  line-height: 16px;
  color: var(--ink-2, #626262);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bp-flow-label.is-skipped { color: var(--muted, #8a8a8a); opacity: 0.75; }
.bp-flow-label-cross-title { color: var(--muted, #8a8a8a); font-weight: 500; letter-spacing: 0.06em; }
.bp-flow-label-cross-label { color: var(--muted, #8a8a8a); font-weight: 500; font-size: 10.5px; }

/* Phases skipped by the current route: grayed, dashed card + corner badge.
   The badge sits under the card's left edge (clear of the centered + button). */
.bp-node.bp-flow-skipped { opacity: 0.48; }
.bp-node.bp-flow-skipped:hover { opacity: 0.72; }
.bp-node.bp-flow-skipped .nbrick { border-style: dashed; }
.bp-node.bp-flow-skipped::after {
  content: '本路线跳过';
  position: absolute;
  left: 0;
  bottom: -17px;
  padding: 1px 5px;
  border: 1px dashed color-mix(in srgb, var(--muted, #8a8a8a) 60%, transparent);
  border-radius: 2px;
  background: #fff;
  color: var(--muted, #8a8a8a);
  font: 500 9.5px/1.35 var(--font-ui, var(--bp-sans));
  white-space: nowrap;
  pointer-events: none;
}

/* Skipped-route edges: light dashed line. */
.bp-edge.bp-flow-edge-skipped {
  stroke-dasharray: 4 4;
  stroke: color-mix(in srgb, var(--bp-line, #a6a6a6) 65%, transparent);
  opacity: 0.6;
}

/* --------------------------------------------- flow config modal (配置流程图) */
.bp-modal.bp-flow-config-modal {
  width: min(760px, 100%);
  max-width: 100%;
}
.bp-flow-config-body {
  display: flex;
  flex-direction: column;
  gap: 14px;
  max-height: 64vh;
  overflow-y: auto;
  padding-right: 4px;
  min-width: 0;
}
.bp-flow-config-loading { color: var(--bp-muted); font-size: 12.5px; padding: 18px 0; text-align: center; }
.bp-flow-config-note {
  font-size: 12px;
  line-height: 1.5;
  padding: 7px 9px;
  border: 1px dashed var(--line-strong, #cfcfcf);
  border-radius: 2px;
  background: var(--bp-elevated, #fafafa);
  color: var(--ink-2, #626262);
}
.bp-flow-config-section { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.bp-flow-config-section-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.bp-flow-config-section-title { font-size: 12.5px; font-weight: 700; color: var(--ink, #171717); }
.bp-flow-config-subhead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
  color: var(--ink-2, #626262);
}
.bp-flow-config-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 8px; }
.bp-flow-config-field {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 11.5px;
  color: var(--ink-2, #626262);
  min-width: 0;
}
.bp-flow-config-field .bp-input {
  width: 100%;
  min-width: 0;
  height: 28px;
  padding: 0 7px;
  font-size: 12px;
}
.bp-flow-config-select { overflow: hidden; text-overflow: ellipsis; }
.bp-flow-config-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 9px 10px;
  border: 1px solid var(--hairline, #e6e6e6);
  border-radius: 2px;
  background: var(--bp-panel, #fff);
  min-width: 0;
}
.bp-flow-config-item-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.bp-flow-config-item-order { font-size: 11.5px; font-weight: 700; color: var(--ink-2, #626262); }
.bp-flow-config-item-ops { display: inline-flex; align-items: center; gap: 2px; flex: 0 0 auto; }
.bp-flow-config-mini {
  appearance: none;
  -webkit-appearance: none;
  height: 22px;
  min-width: 22px;
  padding: 0 6px;
  border: 1px solid var(--line-strong, #cfcfcf);
  border-radius: 2px;
  background: #fff;
  color: var(--ink, #171717);
  font: 500 11px/1 var(--font-ui);
  cursor: pointer;
  white-space: nowrap;
}
.bp-flow-config-mini:hover { background: var(--chip, #f5f5f5); border-color: var(--ink, #171717); }
.bp-flow-config-mini:focus-visible { outline: 1px solid var(--ink, #171717); outline-offset: 1px; }
.bp-flow-config-mini.is-danger:hover { color: var(--bp-danger, #d64535); border-color: var(--bp-danger, #d64535); }
.bp-flow-config-extras { display: flex; flex-direction: column; gap: 6px; padding-top: 2px; }
.bp-flow-config-extra-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr) auto;
  align-items: end;
  gap: 8px;
}
.bp-flow-config-extra-row.bp-flow-config-review-row {
  grid-template-columns: minmax(0, 1fr) minmax(0, 0.9fr) minmax(0, 1.3fr) auto;
}
.bp-flow-config-checks { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 12px; min-width: 0; }
.bp-flow-config-checks-title { font-size: 11.5px; font-weight: 600; color: var(--ink-2, #626262); flex: 0 0 auto; }
.bp-flow-config-check {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--ink, #171717);
  white-space: nowrap;
  cursor: pointer;
}
.bp-flow-config-empty { font-size: 12px; color: var(--bp-muted); }
@media (max-width: 560px) {
  .bp-flow-config-extra-row,
  .bp-flow-config-extra-row.bp-flow-config-review-row { grid-template-columns: minmax(0, 1fr); }
  .bp-modal.bp-flow-config-modal { width: 100%; }
}
${ORIGINAL_STYLES}
`;
