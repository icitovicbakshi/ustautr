// The toolbar popup's logic: the user types a name, and both sites are searched at once. Each site's results are
// tracked separately, so one slow or unavailable site never holds up the other. No DOM here; the view renders the
// model this produces.

import { diag } from './diagnostics';
import { isRefused } from './http-error';
import { SearchUnavailableHere } from './lookup-messages';
import { MAX_CHOICES, rankByName, type Candidate } from './matching';
import { siteLabels, type Site } from './sites';

/** The order the sites are searched and shown in. */
export const POPUP_SITES: readonly Site[] = ['usta', 'utr'];

export type SiteResults =
  /** Nothing searched yet. */
  | { status: 'idle' }
  | { status: 'loading' }
  /** Best first, at most MAX_CHOICES; `total` is how many the site returned. */
  | { status: 'found'; candidates: readonly Candidate[]; total: number }
  | { status: 'empty' }
  | { status: 'failed'; refused: boolean }
  /** This site can't be searched from here (USTA, outside USTA's pages): offer to open it and finish there. */
  | { status: 'elsewhere' };

export interface PopupModel {
  /** What's in the search box. */
  query: string;
  /** The name the current results are for. */
  searched: string;
  results: Record<Site, SiteResults>;
}

/** Searches one site by name. Throws SearchUnavailableHere when that site can't be searched from here. */
export type SiteSearch = (name: string) => Promise<Candidate[]>;

export interface PopupLookupOptions {
  search: Record<Site, SiteSearch>;
  onChange(model: PopupModel): void;
}

export interface PopupLookup {
  readonly model: PopupModel;
  setQuery(query: string): void;
  /** Searches both sites for the current query. Resolves when both have answered. */
  search(): Promise<void>;
}

const IDLE: Record<Site, SiteResults> = { usta: { status: 'idle' }, utr: { status: 'idle' } };

export function createPopupLookup({ search, onChange }: PopupLookupOptions): PopupLookup {
  let model: PopupModel = { query: '', searched: '', results: IDLE };
  /** Increases with every search, so a slow answer to an older search is ignored. */
  let searchSeq = 0;

  function update(next: Partial<PopupModel>) {
    model = { ...model, ...next };
    onChange(model);
  }

  async function searchSite(site: Site, name: string, seq: number) {
    let result: SiteResults;
    try {
      result = toSiteResults(name, await search[site](name));
      diag(`${siteLabels[site]} search returned`, { status: result.status });
    } catch (error) {
      if (error instanceof SearchUnavailableHere) result = { status: 'elsewhere' };
      else {
        diag(`${siteLabels[site]} search failed`, error);
        result = { status: 'failed', refused: isRefused(error) };
      }
    }
    if (seq !== searchSeq) return;
    update({ results: { ...model.results, [site]: result } });
  }

  return {
    get model() {
      return model;
    },

    setQuery(query) {
      model = { ...model, query }; // typing doesn't re-render: the box already shows it
    },

    async search() {
      const name = model.query.trim();
      if (!name) return;
      const seq = ++searchSeq;
      diag('Searching both sites from the toolbar', { nameLength: name.length });
      update({ searched: name, results: { usta: { status: 'loading' }, utr: { status: 'loading' } } });
      await Promise.all(POPUP_SITES.map((site) => searchSite(site, name, seq)));
    },
  };
}

/** A site's answer as the popup shows it: best matches first, a short list. */
export function toSiteResults(name: string, candidates: readonly Candidate[]): SiteResults {
  if (candidates.length === 0) return { status: 'empty' };
  return { status: 'found', candidates: rankByName(name, candidates).slice(0, MAX_CHOICES), total: candidates.length };
}
