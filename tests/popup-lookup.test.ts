import { describe, expect, it, vi } from 'vitest';
import { HttpError } from '../utils/http-error';
import { SearchUnavailableHere } from '../utils/lookup-messages';
import { MAX_CHOICES, type Candidate } from '../utils/matching';
import { createPopupLookup, toSiteResults, type PopupModel, type SiteSearch } from '../utils/popup-lookup';

function player(site: 'usta' | 'utr', id: string, name: string): Candidate {
  return { player: { site, id, name }, details: '' };
}

function setup(search: { usta: SiteSearch; utr: SiteSearch }) {
  const models: PopupModel[] = [];
  const lookup = createPopupLookup({ search, onChange: (model) => models.push(model) });
  return { lookup, models };
}

describe('popup lookup', () => {
  it('searches both sites for the typed name and shows each site’s results', async () => {
    const usta = vi.fn(async () => [player('usta', '20', 'Alex Rivera')]);
    const utr = vi.fn(async () => [player('utr', '1', 'Alexis Klein'), player('utr', '2', 'Alex Rivera')]);
    const { lookup } = setup({ usta, utr });

    lookup.setQuery('  Alex Rivera ');
    await lookup.search();

    expect(usta).toHaveBeenCalledWith('Alex Rivera');
    expect(utr).toHaveBeenCalledWith('Alex Rivera');
    expect(lookup.model.searched).toBe('Alex Rivera');
    expect(lookup.model.results.usta).toEqual({ status: 'found', candidates: [player('usta', '20', 'Alex Rivera')], total: 1 });
    // Exact name first.
    expect(lookup.model.results.utr).toMatchObject({ status: 'found', total: 2 });
    expect(lookup.model.results.utr.status === 'found' && lookup.model.results.utr.candidates[0]?.player.id).toBe('2');
  });

  it('shows both sites loading first', async () => {
    const { lookup, models } = setup({ usta: async () => [], utr: async () => [] });

    lookup.setQuery('Alex Rivera');
    await lookup.search();

    expect(models[0]?.results).toEqual({ usta: { status: 'loading' }, utr: { status: 'loading' } });
  });

  it('offers to open a site that can’t be searched from here, without holding up the other', async () => {
    const { lookup } = setup({
      usta: async () => {
        throw new SearchUnavailableHere('USTA');
      },
      utr: async () => [player('utr', '2', 'Alex Rivera')],
    });

    lookup.setQuery('Alex Rivera');
    await lookup.search();

    expect(lookup.model.results.usta).toEqual({ status: 'elsewhere' });
    expect(lookup.model.results.utr.status).toBe('found');
  });

  it('tells a refusal apart from a site that didn’t respond', async () => {
    const { lookup } = setup({
      usta: async () => {
        throw new HttpError('forbidden', 403);
      },
      utr: async () => {
        throw new Error('network down');
      },
    });

    lookup.setQuery('Alex Rivera');
    await lookup.search();

    expect(lookup.model.results.usta).toEqual({ status: 'failed', refused: true });
    expect(lookup.model.results.utr).toEqual({ status: 'failed', refused: false });
  });

  it('ignores an older search that answers after a newer one', async () => {
    let finishFirst!: (value: Candidate[]) => void;
    const utr = vi
      .fn<SiteSearch>()
      .mockImplementationOnce(() => new Promise((resolve) => (finishFirst = resolve)))
      .mockImplementationOnce(async () => [player('utr', '9', 'Sam Lee')]);
    const { lookup } = setup({ usta: async () => [], utr });

    lookup.setQuery('Alex Rivera');
    const first = lookup.search();
    lookup.setQuery('Sam Lee');
    await lookup.search();
    finishFirst([player('utr', '2', 'Alex Rivera')]);
    await first;

    expect(lookup.model.searched).toBe('Sam Lee');
    expect(lookup.model.results.utr).toMatchObject({ status: 'found', candidates: [player('utr', '9', 'Sam Lee')] });
  });

  it('does nothing for an empty name', async () => {
    const utr = vi.fn(async () => []);
    const { lookup, models } = setup({ usta: utr, utr });

    lookup.setQuery('   ');
    await lookup.search();

    expect(utr).not.toHaveBeenCalled();
    expect(models).toEqual([]);
  });
});

describe('a site’s results in the popup', () => {
  it('is empty when the site found no one', () => {
    expect(toSiteResults('Alex Rivera', [])).toEqual({ status: 'empty' });
  });

  it('keeps a short list but remembers how many there were', () => {
    const many = Array.from({ length: 10 }, (_, i) => player('utr', String(i), `Player ${i}`));

    const results = toSiteResults('Alex Rivera', many);

    expect(results).toMatchObject({ status: 'found', total: 10 });
    expect(results.status === 'found' && results.candidates).toHaveLength(MAX_CHOICES);
  });
});
