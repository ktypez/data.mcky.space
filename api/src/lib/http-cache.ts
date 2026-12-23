// ----------------------------------------------------------------------------
// Catalog revision ETags — revision-based, not a hash of the body, so a
// revalidation costs one indexed settings-row read instead of a full D1 scan.
// Response-shape changes add a path contract suffix; data mutations bump the
// revision (see lib/revision.ts). Pure module — unit tested.
// ----------------------------------------------------------------------------

const CLIENT_READ = /^\/api\/clients(?:\/list|\/(?!trash$|count$|search$)[^/]+)?$/

/** GETs that participate in revision ETags: the catalog, list, map, by-id.
 *  `?raw=true` is excluded because it exposes admin-only `notes`. */
export function isClientsReadPath(method: string, path: string, search = ''): boolean {
  if (method !== 'GET' || !CLIENT_READ.test(path)) return false
  return new URLSearchParams(search).get('raw') !== 'true'
}

export function revEtag(rev: number): string {
  return `"rev-${rev}"`
}

/** Bump the path contract when a cached response shape changes.
 *  v2 — `branch` joined the list payload; v3 — `notes` is admin-only.
 *  Admin responses use a distinct validator so a browser's public (notes-free)
 *  cache entry can never satisfy an authenticated 304 revalidation. */
export function clientDataEtag(path: string, rev: number, admin = false): string {
  const scope = admin ? '-admin' : ''
  const suffix = path === '/api/clients/list' ? '-list-notes-v3' : '-v3'
  return `"rev-${rev}${suffix}${scope}"`
}

export function etagMatches(ifNoneMatch: string | null, etag: string): boolean {
  if (!ifNoneMatch) return false
  return ifNoneMatch.split(',').some((tag) => {
    const value = tag.trim().replace(/^W\//, '')
    return value === '*' || value === etag
  })
}

export const REVALIDATE = 'public, no-cache, must-revalidate'

export function notModified(etag: string): Response {
  return new Response(null, { status: 304, headers: { ETag: etag, 'Cache-Control': REVALIDATE } })
}
