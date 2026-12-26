// Messages between the extension's parts. Every lookup that crosses a site boundary goes through here, so this file
// is the full list of what can be asked and of who answers:
//
//   utr-search, utr-player-name  content scripts → background worker, which holds the host permission for UTR's API.
//   usta-search                  toolbar popup → the USTA tab's content script. USTA refuses its search API from the
//                                extension itself (403), so the search runs on USTA's own page, as the page's own
//                                requests do, and only when the user asked for it.

import { HttpError } from './http-error';
import type { Candidate } from './matching';

export type LookupRequest =
  | { type: 'utr-search'; query: string }
  | { type: 'utr-player-name'; id: string }
  | { type: 'usta-search'; query: string };

export type LookupType = LookupRequest['type'];

type RequestOf<T extends LookupType> = Extract<LookupRequest, { type: T }>;

export type LookupReply<T> = { ok: true; value: T } | { ok: false; error: string; status?: number };

export function isLookupRequest(message: unknown): message is LookupRequest {
  const m = message as { type?: unknown; query?: unknown; id?: unknown } | null;
  return (
    ((m?.type === 'utr-search' || m?.type === 'usta-search') && typeof m.query === 'string') ||
    (m?.type === 'utr-player-name' && typeof m.id === 'string')
  );
}

// ---- Answering -----------------------------------------------------------------------------------------------------

export type LookupHandlers = { [T in LookupType]?: (request: RequestOf<T>) => Promise<unknown> };

/**
 * Answers the given request types in this part of the extension. Other messages are left alone (no reply), so
 * each part answers only what it handles.
 */
export function serveLookups(handlers: LookupHandlers): void {
  browser.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!isLookupRequest(message)) return;
    const handle = handlers[message.type] as ((request: LookupRequest) => Promise<unknown>) | undefined;
    if (!handle) return;
    handle(message)
      .then((value) => sendResponse({ ok: true, value } satisfies LookupReply<unknown>))
      .catch((error: unknown) =>
        sendResponse({
          ok: false,
          error: error instanceof Error ? error.message : String(error),
          status: error instanceof HttpError ? error.status : undefined,
        } satisfies LookupReply<unknown>),
      );
    return true; // keeps the message channel open for the async reply
  });
}

// ---- Asking --------------------------------------------------------------------------------------------------------

/** Searches UTR for a player by name, via the background worker. */
export function requestUtrSearch(query: string): Promise<Candidate[]> {
  return send<Candidate[]>({ type: 'utr-search', query });
}

/** Gets a UTR player's name by id, via the background worker. */
export function requestUtrPlayerName(id: string): Promise<string | null> {
  return send<string | null>({ type: 'utr-player-name', id });
}

/** This site can't be searched from where the user is; they need to open it to finish (e.g. USTA, outside USTA). */
export class SearchUnavailableHere extends Error {
  constructor(site: string) {
    super(`${site} can only be searched from its own pages`);
    this.name = 'SearchUnavailableHere';
  }
}

/**
 * Searches USTA from the user's current tab, when that tab is a USTA page with the extension running. Otherwise
 * throws SearchUnavailableHere: the caller offers to open USTA instead. Needs no tab permission: the tab's id is
 * enough to message the extension's own script in it, and only the USTA script answers.
 */
export async function requestUstaSearchInActiveTab(query: string): Promise<Candidate[]> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) throw new SearchUnavailableHere('USTA');
  try {
    return await send<Candidate[]>({ type: 'usta-search', query }, tab.id);
  } catch (error) {
    if (isNoReceiver(error)) throw new SearchUnavailableHere('USTA');
    throw error;
  }
}

/** Sends to the background worker, or to a tab's content script when `tabId` is given. */
async function send<T>(request: LookupRequest, tabId?: number): Promise<T> {
  const reply = (
    tabId === undefined ? await browser.runtime.sendMessage(request) : await browser.tabs.sendMessage(tabId, request)
  ) as LookupReply<T> | undefined;
  if (!reply) throw new Error('No reply from the extension.');
  if (!reply.ok) throw new HttpError(reply.error, reply.status);
  return reply.value;
}

/**
 * Nothing in the tab answered: it isn't a USTA page, or it was opened before the extension was (re)loaded, so the
 * extension's script isn't running there.
 */
function isNoReceiver(error: unknown): boolean {
  return error instanceof Error && /receiving end does not exist|could not establish connection|no reply from/i.test(error.message);
}
