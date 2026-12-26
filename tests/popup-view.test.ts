// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Candidate } from '../utils/matching';
import type { PopupModel } from '../utils/popup-lookup';
import { createPopupView, type PopupActions } from '../utils/popup-view';

const alexOnUtr: Candidate = { player: { site: 'utr', id: '1001', name: 'Alex Rivera' }, details: 'Austin, TX · U13', rating: { label: 'UTR 4.12' } };
const alexOnUsta: Candidate = { player: { site: 'usta', id: '2000000001', name: 'Alex Rivera' }, details: 'Austin, TX · Texas' };

function renderPopup(model?: Partial<PopupModel>) {
  const actions: PopupActions = { onQueryInput: vi.fn(), onSearch: vi.fn() };
  const container = document.createElement('main');
  document.body.append(container);
  const view = createPopupView(container, { actions, version: '0.1.1.4 (built Dec 8, 10:00)' });
  if (model) view.render({ query: 'Alex Rivera', searched: 'Alex Rivera', results: { usta: { status: 'idle' }, utr: { status: 'idle' } }, ...model });
  const section = (label: string) => container.querySelector<HTMLElement>(`section[aria-label="${label} results"]`)!;
  return { container, actions, section };
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('toolbar popup', () => {
  it('searches when the user presses Enter or clicks Go', () => {
    const { container, actions } = renderPopup();
    const input = container.querySelector('input')!;
    const go = container.querySelector<HTMLButtonElement>('button[type="submit"]')!;

    expect(go.disabled).toBe(true);
    input.value = 'Alex Rivera';
    input.dispatchEvent(new Event('input'));
    expect(actions.onQueryInput).toHaveBeenCalledWith('Alex Rivera');
    expect(go.disabled).toBe(false);

    container.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(actions.onSearch).toHaveBeenCalledTimes(1);
  });

  it('shows the installed version', () => {
    const { container } = renderPopup();

    expect(container.querySelector('footer')!.textContent).toContain('0.1.1.4');
  });

  it('lists each site’s players, linking to their profiles with details and rating', () => {
    const { section } = renderPopup({
      results: {
        usta: { status: 'found', candidates: [alexOnUsta], total: 1 },
        utr: { status: 'found', candidates: [alexOnUtr], total: 10 },
      },
    });

    const usta = section('USTA').querySelector<HTMLAnchorElement>('a.choice')!;
    expect(usta.href).toBe('https://www.usta.com/en/home/play/player-search/profile.html#uaid=2000000001');
    expect(usta.target).toBe('_blank');
    expect(section('USTA').textContent).toContain('1 result');

    const utr = section('UTR').querySelector<HTMLAnchorElement>('a.choice')!;
    expect(utr.href).toBe('https://app.utrsports.net/profiles/1001');
    expect(utr.textContent).toContain('Austin, TX · U13');
    expect(utr.querySelector('.rating')!.textContent).toBe('UTR 4.12');
    expect(section('UTR').textContent).toContain('Top 1 of 10');
  });

  it('offers to open USTA and finish the lookup there when USTA can’t be searched from this page', () => {
    const { section } = renderPopup({ results: { usta: { status: 'elsewhere' }, utr: { status: 'loading' } } });

    const link = section('USTA').querySelector<HTMLAnchorElement>('a.choice')!;
    expect(link.textContent).toContain('Find Alex Rivera on USTA');
    expect(link.href).toBe('https://www.usta.com/en/home/play/player-search.html#page=1&searchText=Alex%20Rivera&ustautr=1');
    expect(section('UTR').querySelectorAll('.skeleton')).toHaveLength(2);
  });

  it('says when a site found no one, and offers USTA’s own search page', () => {
    const { section } = renderPopup({ results: { usta: { status: 'empty' }, utr: { status: 'empty' } } });

    expect(section('UTR').textContent).toContain('No one named Alex Rivera on UTR');
    expect(section('UTR').querySelector('a')).toBeNull(); // UTR's search page shows nothing on arrival
    expect(section('USTA').querySelector<HTMLAnchorElement>('a.choice')!.href).toContain('player-search.html#page=1&searchText=Alex%20Rivera');
  });

  it('says when a site didn’t respond', () => {
    const { section } = renderPopup({ results: { usta: { status: 'idle' }, utr: { status: 'failed', refused: false } } });

    expect(section('UTR').textContent).toContain("UTR didn't respond");
  });

  it('shows names as text, never as markup', () => {
    const { section } = renderPopup({ searched: '<img src=x onerror=alert(1)>', results: { usta: { status: 'empty' }, utr: { status: 'idle' } } });

    expect(section('USTA').querySelector('img')).toBeNull();
    expect(section('USTA').textContent).toContain('<img src=x onerror=alert(1)>');
  });
});

describe('toolbar popup, before a search', () => {
  it('explains what it does', () => {
    const { container } = renderPopup();

    expect(container.querySelector('.results')!.textContent).toContain('search both sites at once');
  });
});
