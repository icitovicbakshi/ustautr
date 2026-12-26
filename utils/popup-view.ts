// The toolbar popup's view: a search box, then one section per site with that site's results. Pure view: the model
// comes in, user intents go out. Built from the same components and styles as the on-page panel.

import type { PopupModel, SiteResults } from './popup-lookup';
import { POPUP_SITES } from './popup-lookup';
import { handoffUrl, searchUrl, siteLabels, type Site } from './sites';
import { brandMark, el, icon, spinner } from './ui/dom';
import { candidateRow, iconAvatar, rowLink, skeletonRow } from './ui/player';
import { COMPONENT_STYLES, themeTokens } from './ui/styles';

export interface PopupActions {
  onQueryInput(query: string): void;
  onSearch(): void;
}

export interface PopupViewOptions {
  actions: PopupActions;
  /** Shown in the footer, so it's easy to tell which build is installed. */
  version: string;
}

export interface PopupView {
  render(model: PopupModel): void;
}

/** Builds the popup into `container`. The search form is built once (so typing and focus are never disturbed). */
export function createPopupView(container: HTMLElement, { actions, version }: PopupViewOptions): PopupView {
  const input = el('input', {
    id: 'player-name',
    type: 'search',
    placeholder: 'First and last name',
    autocomplete: 'off',
    spellcheck: false,
    autofocus: true,
    required: true,
  });
  const go = el('button', { className: 'btn primary', type: 'submit', disabled: true }, 'Go', icon('arrowRight'));
  input.addEventListener('input', () => {
    go.disabled = !input.value.trim();
    actions.onQueryInput(input.value);
  });
  const form = el(
    'form',
    {
      className: 'search',
      role: 'search',
      onsubmit: (event: SubmitEvent) => {
        event.preventDefault();
        if (input.value.trim()) actions.onSearch();
      },
    },
    el('label', { htmlFor: 'player-name' }, 'Find a player on USTA and UTR'),
    el('div', { className: 'input-row' }, input, go),
  );
  const results = el('div', { className: 'results', ariaLive: 'polite' });

  container.replaceChildren(
    el('style', { textContent: STYLES }),
    el(
      'div',
      { className: 'popup' },
      el('header', { className: 'header' }, el('span', { className: 'brand' }, brandMark(), el('span', {}, 'USTA ⇄ UTR'))),
      form,
      results,
      el('footer', { className: 'footer' }, el('span', {}, 'Profiles open in a new tab'), el('span', { title: 'Extension version' }, version)),
    ),
  );
  results.replaceChildren(...renderResults({ query: '', searched: '', results: { usta: { status: 'idle' }, utr: { status: 'idle' } } }));
  input.focus();

  return {
    render(model) {
      if (input.value !== model.query) input.value = model.query;
      go.disabled = !model.query.trim();
      results.replaceChildren(...renderResults(model));
    },
  };
}

function renderResults(model: PopupModel): HTMLElement[] {
  if (!model.searched) {
    return [
      el(
        'p',
        { className: 'intro' },
        'Type a name to search both sites at once. ',
        el('span', { className: 'muted' }, 'UTR results show ratings and details where UTR makes them public.'),
      ),
    ];
  }
  return POPUP_SITES.map((site) => siteSection(site, model.results[site], model.searched));
}

/** One site's heading and results. */
function siteSection(site: Site, results: SiteResults, name: string): HTMLElement {
  const label = siteLabels[site];
  return el(
    'section',
    { className: 'site-section', ariaLabel: `${label} results` },
    el(
      'div',
      { className: 'section-head' },
      el('h2', { className: 'eyebrow' }, results.status === 'loading' ? spinner() : '', label),
      el('span', { className: 'muted' }, sectionCount(results)),
    ),
    ...sectionBody(site, results, name),
  );
}

function sectionCount(results: SiteResults): string {
  if (results.status !== 'found') return '';
  if (results.total > results.candidates.length) return `Top ${results.candidates.length} of ${results.total}`;
  return results.total === 1 ? '1 result' : `${results.total} results`;
}

function sectionBody(site: Site, results: SiteResults, name: string): HTMLElement[] {
  const label = siteLabels[site];
  switch (results.status) {
    case 'idle':
      return [];

    case 'loading':
      return [skeletonRow('small'), skeletonRow('small')];

    case 'found':
      return [el('ul', { className: 'choices' }, ...results.candidates.map((c) => el('li', {}, candidateRow(c))))];

    case 'empty':
      return [el('p', { className: 'note' }, `No one named ${name} on ${label}. Check the spelling, or try fewer words.`), ...searchPageRow(site, name)];

    case 'failed':
      return results.refused
        ? [el('p', { className: 'note' }, `${label} didn't allow a search from here.`), ...searchPageRow(site, name)]
        : [el('p', { className: 'note' }, `${label} didn't respond. Try again in a moment.`), ...searchPageRow(site, name)];

    case 'elsewhere': {
      const href = handoffUrl(site, name) ?? searchUrl(site, name);
      if (!href) return [el('p', { className: 'note' }, `${label} can't be searched from here.`)];
      return [
        actionRow(href, `Find ${name} on ${label}`, `Opens ${label}'s player search; the extension picks out the player there.`),
        el('p', { className: 'muted tip' }, `Tip: open this from a ${label} page to see ${label} results right here.`),
      ];
    }
  }
}

/** The site's own search page, filled in with the name, where that page shows results on arrival (USTA). */
function searchPageRow(site: Site, name: string): HTMLElement[] {
  const href = searchUrl(site, name);
  const label = siteLabels[site];
  return href ? [actionRow(href, `Search ${label} for ${name}`, `Opens ${label}'s player search`)] : [];
}

/** A row that opens a site to do something (rather than a player's profile). */
function actionRow(href: string, title: string, subtitle: string): HTMLElement {
  return rowLink({
    href,
    title,
    leading: iconAvatar('search'),
    content: el('span', { className: 'lines' }, el('span', { className: 'player-name' }, title), el('span', { className: 'muted' }, subtitle)),
  });
}

/** The popup's own layout, on top of the shared theme and components. */
const STYLES = `
${themeTokens(':root')}
${COMPONENT_STYLES}

html, body { margin: 0; background: var(--bg); color: var(--fg); }
body { width: 360px; font-size: 13px; line-height: 1.45; }
.popup { display: flex; flex-direction: column; }

.search { display: flex; flex-direction: column; gap: 6px; padding: 14px; border-bottom: 1px solid var(--border); }
input[type="search"]::-webkit-search-cancel-button { cursor: pointer; }

.results { display: flex; flex-direction: column; gap: 18px; padding: 14px; }
.intro { color: var(--fg); }
.intro .muted { display: block; margin-top: 4px; }
.site-section { display: flex; flex-direction: column; gap: 8px; }
.section-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.section-head h2 { margin: 0; }
.note { color: var(--fg); overflow-wrap: anywhere; }
.tip { font-size: 11px; }
.choices { max-height: none; } /* the popup itself scrolls; no box-in-a-box */

.footer {
  display: flex; justify-content: space-between; gap: 8px; padding: 8px 14px;
  border-top: 1px solid var(--border); color: var(--muted); font-size: 11px;
}
`;
