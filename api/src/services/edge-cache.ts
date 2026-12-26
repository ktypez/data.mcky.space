import { clientsRevFor } from '../lib/revision'

/**
 * Edge-cache a public JSON read in caches.default, keyed by URL **and the
 * catalog revision**. Any write bumps the revision, so cached count/search
 * answers are never stale (the old 60 s URL-only key could serve results
 * from before an edit). Returns plain data so the response schema applies.
 */
export async function cachedByRevision<T>(
  request: Request,
  set: { headers: Record<string, string | number> },
  build: () => Promise<T>,
): Promise<T> {
  const rev = await clientsRevFor(request)
  if (rev < 0) return build()
  const url = new URL(request.url)
  url.searchParams.set('__rev', String(rev))
  const key = new Request(url.toString(), { method: 'GET' })
  const cache = (caches as unknown as { default: Cache }).default

  set.headers['Cache-Control'] = 'public, max-age=60'
  try {
    const hit = await cache.match(key)
    if (hit) return (await hit.json()) as T
  } catch { /* cache unavailable — fall through */ }

  const data = await build()
  try {
    await cache.put(key, new Response(JSON.stringify(data), {
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=300' },
    }))
  } catch { /* cache full / unsupported — serve anyway */ }
  return data
}
