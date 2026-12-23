// ----------------------------------------------------------------------------
// Catalog revision ETags — revision-based, not a hash of the body, so a
// revalidation costs one indexed settings-row read instead of a full D1 scan.
// Response-shape changes add a path contract suffix; data mutations bump the
// revision (see lib/revision.ts). Pure module — unit tested.
// ----------------------------------------------------------------------------

const CLIENT_READ = /^\/api\/clients(?:\/list|\/(?!trash$|count$|search$)[^/]+)?$/

/** GETs that participate in revision ETags: the catalog, list, map, by-id. */
export function isClientsReadPath(method: string, path: string): boolean {
  return method === 'GET' && CLIENT_READ.test(path)
}

export function revEtag(rev: number): string {
  return `"rev-${rev}"`
}

/** Bump the path contract when a cached response shape changes.
 *  v2 — `branch` joined the list payload. */
export function clientDataEtag(path: string, rev: number): string {
  return path === '/api/clients/list' ? `"rev-${rev}-list-notes-v2"` : revEtag(rev)
}

export function etagMatches(ifNoneMatch: string | null, etag: string): boolean {
  if (!ifNoneMatch) return false
  return ifNoneMatch.split(',').some((tag) => {
    const value = tag.trim().replace(/^W\//, '')
    return value === '*' || value === etag
  })
}

// Private: authenticated client PII must never be stored in shared/CDN caches.
export const REVALIDATE = 'private, no-cache, must-revalidate'

export function notModified(etag: string): Response {
  return new Response(null, { status: 304, headers: { ETag: etag, 'Cache-Control': REVALIDATE } })
}
