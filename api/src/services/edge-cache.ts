import { REVALIDATE } from '../lib/http-cache'

/**
 * Per-request helper for authenticated catalog reads: the revision ETag on
 * the outer response handles 304s, and the browser must revalidate privately.
 * Client PII is never placed in caches.default (shared across users).
 */
export async function cachedByRevision<T>(
  _request: Request,
  set: { headers: Record<string, string | number> },
  build: () => Promise<T>,
): Promise<T> {
  set.headers['Cache-Control'] = REVALIDATE
  return build()
}
