/** A failed HTTP call, keeping the status so the UI can tell "refused" (401/403) from "unreachable". */
export class HttpError extends Error {
  constructor(
    message: string,
    readonly status: number | undefined,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

/**
 * The extension was reloaded or updated while this page stayed open. This copy of the content script can no longer
 * reach the background worker; only reloading the page fixes it.
 */
export function isContextInvalidated(error: unknown): boolean {
  return error instanceof Error && /extension context invalidated/i.test(error.message);
}

/** The site refused the call: typically sign-in required, or bot protection. Retrying won't help. */
export function isRefused(error: unknown): boolean {
  return error instanceof HttpError && (error.status === 401 || error.status === 403);
}
