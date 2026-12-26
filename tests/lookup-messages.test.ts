import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { requestUstaSearchInActiveTab, SearchUnavailableHere } from '../utils/lookup-messages';

afterEach(() => {
  vi.restoreAllMocks();
  fakeBrowser.reset();
});

describe('searching USTA from the current tab', () => {
  it('asks the USTA page in the current tab to run the search', async () => {
    vi.spyOn(fakeBrowser.tabs, 'query').mockResolvedValue([{ id: 7 }] as never);
    const send = vi.spyOn(fakeBrowser.tabs, 'sendMessage').mockResolvedValue({ ok: true, value: [] } as never);

    await expect(requestUstaSearchInActiveTab('Alex Rivera')).resolves.toEqual([]);
    expect(send).toHaveBeenCalledWith(7, { type: 'usta-search', query: 'Alex Rivera' });
  });

  it('reports that USTA can’t be searched from here when nothing in the tab answers', async () => {
    vi.spyOn(fakeBrowser.tabs, 'query').mockResolvedValue([{ id: 7 }] as never);
    vi.spyOn(fakeBrowser.tabs, 'sendMessage').mockRejectedValue(new Error('Could not establish connection. Receiving end does not exist.'));

    await expect(requestUstaSearchInActiveTab('Alex Rivera')).rejects.toBeInstanceOf(SearchUnavailableHere);
  });

  it('passes on USTA’s own errors, keeping the status', async () => {
    vi.spyOn(fakeBrowser.tabs, 'query').mockResolvedValue([{ id: 7 }] as never);
    vi.spyOn(fakeBrowser.tabs, 'sendMessage').mockResolvedValue({ ok: false, error: 'USTA search failed with status 403', status: 403 } as never);

    await expect(requestUstaSearchInActiveTab('Alex Rivera')).rejects.toMatchObject({ status: 403 } as never);
  });
});
