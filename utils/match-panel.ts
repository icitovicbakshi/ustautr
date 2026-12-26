// The small floating panel shown on profile pages: the same player on the other site, one click away.
// Rendered inside a shadow root so the host site's styles can't affect it and ours can't leak out.
// Pure view: state comes in, user intents go out.

import { diag } from './diagnostics';
import type { Candidate } from './matching';
import { handoffUrl, otherSite, profileUrl, searchUrl, siteLabels, type Site } from './sites';
import { brandMark, el, icon, spinner } from './ui/dom';
import { avatar, candidateRow, newTabButton, playerSummary, skeletonRow } from './ui/player';
import { COMPONENT_STYLES, themeTokens } from './ui/styles';

export type PanelView =
  | { kind: 'reading' }
  | { kind: 'ready' }
  | { kind: 'looking' }
  | { kind: 'match'; candidate: Candidate }
  | { kind: 'choose'; candidates: readonly Candidate[] }
  | { kind: 'retry'; problem?: 'no-results' | 'failed' | 'refused' }
  /** The extension was reloaded or updated since this page opened. */
  | { kind: 'reload' }
  | { kind: 'manual' };

export interface PanelModel {
  site: Site;
  name: string;
  view: PanelView;
  collapsed: boolean;
  /** Open profiles in this tab: the page exists only to find this player. */
  sameTab?: boolean;
}

export interface PanelActions {
  onNameInput(name: string): void;
  onFind(): void;
  onNotRight(): void;
  onToggleCollapsed(): void;
  /** Copies a troubleshooting report to the clipboard; resolves to whether it worked. */
  onCopyDiagnostics(): Promise<boolean>;
}

export interface MatchPanel {
  render(model: PanelModel): void;
  remove(): void;
}

/** Stop re-adding the panel after this many removals by the page, rather than fight it forever. */
const MAX_REATTACHES = 20;

export function createMatchPanel(actions: PanelActions, { keepAttached = false } = {}): MatchPanel {
  const host = document.createElement('ustautr-panel');
  const root = host.attachShadow({ mode: 'open' });
  document.body.append(host);
  let wasCollapsed: boolean | undefined;

  // Single-page apps (UTR is React/Next.js) can re-render <body> and drop elements they didn't create, the panel
  // included. Put it back, and log it so diagnostics show the page did this.
  let reattaches = 0;
  const watcher = keepAttached
    ? new MutationObserver(() => {
        if (host.isConnected) return;
        if (++reattaches > MAX_REATTACHES) {
          diag('The page keeps removing the panel; giving up', { reattaches: MAX_REATTACHES });
          watcher?.disconnect();
          return;
        }
        diag('The page removed the panel; adding it back', { reattaches });
        document.body.append(host);
      })
    : null;
  watcher?.observe(document.documentElement, { childList: true, subtree: true });

  return {
    render(model) {
      // Animate only when the panel appears or expands, not on every state change.
      const animate = wasCollapsed !== false && !model.collapsed;
      wasCollapsed = model.collapsed;
      root.replaceChildren(el('style', { textContent: STYLES }), renderPanel(model, actions, animate));
    },
    remove() {
      watcher?.disconnect();
      host.remove();
    },
  };
}

function renderPanel(model: PanelModel, actions: PanelActions, animate: boolean): HTMLElement {
  const target = siteLabels[otherSite(model.site)];

  if (model.collapsed) {
    return el(
      'button',
      { className: 'pill', title: `Show ${target} lookup`, onclick: actions.onToggleCollapsed },
      brandMark(),
      el('span', {}, target),
    );
  }

  const header = el(
    'header',
    { className: 'header' },
    el(
      'span',
      { className: 'brand' },
      brandMark(),
      el('span', {}, `${siteLabels[model.site]} → ${target}`),
    ),
    el(
      'span',
      { className: 'header-actions' },
      diagnosticsButton(actions),
      el(
        'button',
        { className: 'icon-button', title: 'Minimize (Esc)', ariaLabel: 'Minimize', onclick: actions.onToggleCollapsed },
        icon('minimize', 'ui-icon'),
      ),
    ),
  );

  return el(
    'section',
    {
      className: animate ? 'card enter' : 'card',
      ariaLabel: `${siteLabels[model.site]} to ${target}`,
      onkeydown: (event: KeyboardEvent) => {
        if (event.key === 'Escape') actions.onToggleCollapsed();
      },
    },
    header,
    el('div', { className: 'body', ariaLive: 'polite' }, handoffContext(model), ...renderBody(model, actions)),
  );
}

/** On a page opened just to find a player from the other site, say whose lookup this is. */
function handoffContext(model: PanelModel): HTMLElement | string {
  const name = model.name.trim();
  if (!model.sameTab || !name) return '';
  return el('p', { className: 'context' }, 'Finding ', el('strong', {}, name), ` from ${siteLabels[model.site]}`);
}

function renderBody(model: PanelModel, actions: PanelActions): (Node | string)[] {
  const other = otherSite(model.site);
  const target = siteLabels[other];
  const { view } = model;
  const playerName = model.name.trim();
  /** The other site's own search page, where it shows results on arrival (USTA); null otherwise (UTR). */
  const searchPage = (variant: 'primary' | 'secondary') => {
    const href = searchUrl(other, playerName);
    return href
      ? newTabButton({ href, label: `Search on ${target}`, variant, caption: `Opens ${target}'s player search in a new tab` })
      : null;
  };
  const profileLink = (candidate: Candidate) =>
    model.sameTab
      ? el('a', { className: 'btn primary block', href: profileUrl(candidate.player.site, candidate.player.id) }, `Open on ${target}`)
      : newTabButton({ href: profileUrl(candidate.player.site, candidate.player.id), label: `Open on ${target}`, variant: 'primary' });

  switch (view.kind) {
    case 'reading':
      return [
        el('p', { className: 'eyebrow' }, spinner(), `Find on ${target}`),
        el('p', { className: 'muted' }, 'Reading the player’s name…'),
      ];

    case 'ready':
      return [
        el('p', { className: 'eyebrow' }, `Find on ${target}`),
        el(
          'div',
          { className: 'player' },
          avatar(playerName),
          el('span', { className: 'lines' }, el('span', { className: 'player-name' }, playerName), el('span', { className: 'muted' }, `On this ${siteLabels[model.site]} page`)),
        ),
        el(
          'button',
          { className: 'btn primary block', title: `Search ${target} for ${playerName}`, onclick: actions.onFind },
          icon('search'),
          `Find on ${target}`,
        ),
      ];

    case 'looking':
      return [
        el('p', { className: 'eyebrow' }, spinner(), `Searching ${target}`),
        skeletonRow(),
        el('p', { className: 'muted' }, playerName ? `Finding ${playerName}…` : 'Reading the player’s name…'),
      ];

    case 'match': {
      const { candidate } = view;
      return [
        el('p', { className: 'eyebrow' }, `Found on ${target}`),
        playerSummary(candidate),
        profileLink(candidate),
        el('button', { className: 'text-button', onclick: actions.onNotRight }, 'Not the right player?'),
      ];
    }

    case 'choose':
      return [
        el('p', { className: 'eyebrow' }, `${view.candidates.length} possible players on ${target}`),
        el('p', {}, playerName ? `Which one is ${playerName}?` : 'Which one is this player?'),
        el('ul', { className: 'choices' }, ...view.candidates.map((c) => el('li', {}, candidateRow(c, { newTab: !model.sameTab })))),
        el('div', { className: 'divider' }, 'None of these?'),
        nameSearch(model, actions, target, 'Search a different name'),
        searchPage('secondary') ?? '',
      ];

    case 'reload':
      return [
        el('p', { className: 'eyebrow' }, 'Page needs a refresh'),
        el('p', {}, `The extension was updated since this page opened. Refresh the page to search ${target} again.`),
        el('button', { className: 'btn primary block', onclick: () => location.reload() }, 'Refresh page'),
      ];

    case 'retry': {
      if (view.problem === 'refused') {
        const page = searchPage('primary');
        return [
          el('p', { className: 'eyebrow' }, 'Automatic search unavailable'),
          el(
            'p',
            {},
            page
              ? `${target} didn't allow an automatic search from here. Its own search page works, already filled in` +
                  (playerName ? ` with ${playerName}.` : '.')
              : `${target} didn't allow an automatic search from here.`,
          ),
          page ?? '',
          page ? el('p', { className: 'muted' }, `If ${target} asks you to sign in, do that first; its search needs an account.`) : '',
        ];
      }
      const message =
        view.problem === 'no-results'
          ? `No one named ${playerName || 'that'} turned up on ${target}. Check the spelling, or try a shorter name.`
          : view.problem === 'failed'
            ? `${target} didn't respond. Try again in a moment.`
            : `Couldn't read the player's name from this page. Type it to find them on ${target}.`;
      const page = searchPage('secondary');
      return [
        el('p', { className: 'eyebrow' }, view.problem === 'failed' ? `${target} unavailable` : `Not found on ${target}`),
        el('p', {}, message),
        nameSearch(model, actions, target, 'Player name'),
        page ? el('div', { className: 'divider' }, 'or') : '',
        page ?? '',
      ];
    }

    case 'manual': {
      const handoff = handoffUrl(other, playerName);
      if (!playerName) {
        return [
          el('p', { className: 'eyebrow' }, spinner(), `Find on ${target}`),
          el('p', { className: 'muted' }, 'Reading the player’s name…'),
        ];
      }
      return [
        el('p', { className: 'eyebrow' }, `Find on ${target}`),
        el('p', {}, `Find ${playerName} on ${target}.`),
        handoff
          ? newTabButton({
              href: handoff,
              label: `Find on ${target}`,
              variant: 'primary',
              caption: `Opens ${target} in a new tab and finds the player there`,
            })
          : (searchPage('primary') ?? ''),
      ];
    }
  }
}

/** The panel's own search: a name field and Find. Results show right here in the panel. */
function nameSearch(model: PanelModel, actions: PanelActions, target: string, label: string): HTMLElement {
  const input = el('input', {
    id: 'ustautr-name',
    type: 'text',
    value: model.name,
    placeholder: 'First and last name',
    autocomplete: 'off',
    oninput: () => actions.onNameInput(input.value),
    onkeydown: (event: KeyboardEvent) => {
      if (event.key === 'Enter') actions.onFind();
    },
  });
  return el(
    'div',
    { className: 'field' },
    el('label', { htmlFor: 'ustautr-name' }, label),
    el(
      'div',
      { className: 'input-row' },
      input,
      el('button', { className: 'btn primary', title: `Search ${target} for this name`, onclick: actions.onFind }, 'Find'),
    ),
  );
}

/** A small header button that copies a troubleshooting report, and confirms it did. */
function diagnosticsButton(actions: PanelActions): HTMLElement {
  const label = 'Copy diagnostics: a short report of what the extension tried, to share when something isn’t working';
  const button = el(
    'button',
    {
      className: 'icon-button',
      title: label,
      ariaLabel: 'Copy diagnostics',
      onclick: async () => {
        const copied = await actions.onCopyDiagnostics();
        button.replaceChildren(copied ? icon('check', 'ui-icon') : icon('diagnostics', 'ui-icon'));
        button.title = copied ? 'Diagnostics copied to the clipboard' : 'Couldn’t copy diagnostics';
        button.setAttribute('aria-label', button.title);
      },
    },
    icon('diagnostics', 'ui-icon'),
  );
  return button;
}

/** The panel's own layout, on top of the shared theme and components. */
const STYLES = `
${themeTokens(':host')}
:host { all: initial; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
${COMPONENT_STYLES}

.card, .pill {
  position: fixed; right: 16px; bottom: 16px; z-index: 2147483647;
  color: var(--fg); background: var(--bg); border: 1px solid var(--border); box-shadow: var(--shadow);
}
.card { width: 320px; max-width: calc(100vw - 32px); border-radius: 14px; font-size: 13px; line-height: 1.45; overflow: hidden; }
.card.enter { animation: enter 180ms ease-out; }
@keyframes enter { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }

.pill { display: inline-flex; align-items: center; gap: 8px; padding: 6px 14px 6px 8px; border-radius: 999px; font-size: 13px; font-weight: 600; line-height: 1.2; }
.pill:hover { background: var(--subtle); }
.pill .brand-mark { width: 20px; height: 20px; }

.body { display: flex; flex-direction: column; gap: 12px; padding: 14px; }
.context { padding: 7px 10px; border-radius: 8px; background: var(--subtle); color: var(--muted); font-size: 12px; overflow-wrap: anywhere; }
.context strong { color: var(--fg); font-weight: 600; }

@media (prefers-reduced-motion: reduce) {
  .card.enter { animation: none; }
}
`;
