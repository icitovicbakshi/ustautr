// Styles shared by the on-page panel (inside a shadow root) and the toolbar popup (a normal page): one set of theme
// colors and one set of components, so both look and behave the same. Each view adds only its own layout.

/** Light and dark theme colors, declared on `selector` (`:host` in a shadow root, `:root` on a page). */
export function themeTokens(selector: ':host' | ':root'): string {
  return `
${selector} {
  --bg: #ffffff;
  --fg: #1f2328;
  --muted: #5d6670;
  --border: #dde2e8;
  --subtle: #f5f7f9;
  --hover: #eef2f6;
  --accent: #1f6feb;
  --accent-hover: #1a5fd0;
  --accent-fg: #ffffff;
  --focus: #1f6feb;
  --shadow: 0 1px 2px rgba(15, 23, 42, 0.06), 0 12px 32px rgba(15, 23, 42, 0.16);
  --skeleton: #e9edf1;
  --skeleton-shine: #f6f8fa;
}
@media (prefers-color-scheme: dark) {
  ${selector} {
    --bg: #1c2128;
    --fg: #e6edf3;
    --muted: #9ba5b0;
    --border: #353c45;
    --subtle: #22272e;
    --hover: #2a313a;
    --accent: #4493f8;
    --accent-hover: #5a9ff9;
    --accent-fg: #0d1117;
    --focus: #6cb0ff;
    --shadow: 0 1px 2px rgba(0, 0, 0, 0.3), 0 12px 32px rgba(0, 0, 0, 0.5);
    --skeleton: #2a313a;
    --skeleton-shine: #353c45;
  }
}
`;
}

/** Components: header, text styles, player rows, ratings, buttons, inputs, loading states. */
export const COMPONENT_STYLES = `
* { box-sizing: border-box; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
p { margin: 0; }
button, a { font: inherit; cursor: pointer; text-decoration: none; }
:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }

.header { display: flex; align-items: center; justify-content: space-between; padding: 10px 10px 10px 14px; border-bottom: 1px solid var(--border); }
.brand { display: inline-flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 600; color: var(--muted); letter-spacing: 0.01em; }
.brand-mark { display: inline-block; flex: none; width: 22px; height: 22px; }
.brand-mark svg { display: block; width: 100%; height: 100%; }
.header-actions { display: inline-flex; align-items: center; gap: 2px; }
.icon-button { display: inline-grid; place-items: center; width: 28px; height: 28px; border: none; border-radius: 8px; background: none; color: var(--muted); }
.icon-button:hover { background: var(--hover); color: var(--fg); }
.ui-icon { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.inline-icon { width: 14px; height: 14px; flex: none; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }

.eyebrow { display: flex; align-items: center; gap: 8px; font-size: 11px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); }
.muted { color: var(--muted); font-size: 12px; }

.player { display: flex; align-items: center; gap: 12px; }
.lines { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
.player-name { font-weight: 600; font-size: 15px; overflow-wrap: anywhere; }
.choice .player-name { font-size: 13px; }
.lines .muted { overflow-wrap: anywhere; }
.lines .rating { align-self: flex-start; margin-top: 4px; }

.rating {
  flex: none; padding: 2px 8px; border-radius: 999px; font-size: 12px; font-weight: 700; font-variant-numeric: tabular-nums;
  color: var(--accent); background: var(--subtle); border: 1px solid var(--border); white-space: nowrap;
}
.choice .rating { font-size: 11px; padding: 1px 7px; }
.rating.muted-rating { color: var(--muted); font-weight: 600; cursor: help; }

.avatar {
  display: inline-grid; place-items: center; flex: none; width: 44px; height: 44px; border-radius: 50%;
  font-size: 15px; font-weight: 700; letter-spacing: 0.02em;
}
.avatar.small { width: 32px; height: 32px; font-size: 12px; }
.avatar.icon-avatar { background: var(--subtle); color: var(--accent); border: 1px solid var(--border); }
.avatar[data-tone="0"] { background: #dbeafe; color: #1e40af; }
.avatar[data-tone="1"] { background: #dcfce7; color: #166534; }
.avatar[data-tone="2"] { background: #fef3c7; color: #92400e; }
.avatar[data-tone="3"] { background: #fce7f3; color: #9d174d; }
.avatar[data-tone="4"] { background: #ede9fe; color: #5b21b6; }
.avatar[data-tone="5"] { background: #ccfbf1; color: #115e59; }
@media (prefers-color-scheme: dark) {
  .avatar[data-tone="0"] { background: #1e3a5f; color: #bfdbfe; }
  .avatar[data-tone="1"] { background: #1c3d2a; color: #bbf7d0; }
  .avatar[data-tone="2"] { background: #45351a; color: #fde68a; }
  .avatar[data-tone="3"] { background: #4a2338; color: #fbcfe8; }
  .avatar[data-tone="4"] { background: #352a55; color: #ddd6fe; }
  .avatar[data-tone="5"] { background: #163f3c; color: #99f6e4; }
}

.skeleton .avatar, .skeleton .line {
  background: linear-gradient(90deg, var(--skeleton) 25%, var(--skeleton-shine) 50%, var(--skeleton) 75%);
  background-size: 200% 100%; animation: shimmer 1.2s linear infinite;
}
.skeleton .line { display: block; height: 10px; width: 55%; border-radius: 5px; margin: 3px 0; }
.skeleton .line.wide { width: 80%; height: 12px; }
@keyframes shimmer { from { background-position: 200% 0; } to { background-position: -200% 0; } }
.spinner { width: 10px; height: 10px; border-radius: 50%; border: 2px solid var(--border); border-top-color: var(--accent); animation: spin 0.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 9px 14px;
  border-radius: 9px; border: 1px solid transparent; font-weight: 600; font-size: 13px; line-height: 1.2;
  transition: background-color 120ms ease, border-color 120ms ease;
}
.btn.block { width: 100%; }
.btn:disabled { opacity: 0.55; cursor: default; }
.primary { background: var(--accent); color: var(--accent-fg); }
.primary:hover:not(:disabled) { background: var(--accent-hover); }
.secondary { background: var(--subtle); color: var(--fg); border-color: var(--border); }
.secondary:hover { background: var(--hover); }
.new-tab { display: flex; flex-direction: column; gap: 6px; }
.caption { color: var(--muted); font-size: 11px; text-align: center; }
.text-button { align-self: center; border: none; background: none; padding: 2px 4px; color: var(--muted); font-size: 12px; text-decoration: underline; text-underline-offset: 3px; }
.text-button:hover { color: var(--fg); }

.choices { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; max-height: 248px; overflow-y: auto; }
.choice {
  display: flex; align-items: flex-start; gap: 10px; padding: 8px 10px; border: 1px solid var(--border); border-radius: 10px;
  color: inherit; transition: background-color 120ms ease, border-color 120ms ease;
}
.choice:hover { background: var(--subtle); border-color: var(--accent); }
.choice .inline-icon { color: var(--muted); margin-top: 2px; }
.choice:hover .inline-icon { color: var(--accent); }
.choice .icon-avatar .inline-icon { margin: 0; color: var(--accent); }

.field { display: flex; flex-direction: column; gap: 6px; }
label { font-size: 12px; font-weight: 600; color: var(--muted); }
.input-row { display: flex; gap: 8px; }
input {
  flex: 1; min-width: 0; padding: 8px 10px; font: inherit; font-size: 13px; color: var(--fg); background: var(--bg);
  border: 1px solid var(--border); border-radius: 9px;
}
input:focus-visible { outline: 2px solid var(--focus); outline-offset: 0; border-color: transparent; }

.divider { display: flex; align-items: center; gap: 10px; color: var(--muted); font-size: 11px; }
.divider::before, .divider::after { content: ""; flex: 1; border-top: 1px solid var(--border); }

.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

@media (prefers-reduced-motion: reduce) {
  .skeleton .avatar, .skeleton .line, .spinner { animation: none; }
  .btn, .choice { transition: none; }
}
`;
