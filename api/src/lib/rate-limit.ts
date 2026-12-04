// Per-isolate fixed-window limiter for admin routes. Best-effort: each
// Worker isolate keeps its own buckets; Cloudflare's edge absorbs the rest.
const LIMIT = 60
const WINDOW_MS = 60_000
const MAX_BUCKETS = 2000
const buckets = new Map<string, { n: number; reset: number }>()

export function hitRateLimit(key: string, now = Date.now()): boolean {
  const b = buckets.get(key)
  if (!b || b.reset <= now) {
    buckets.set(key, { n: 1, reset: now + WINDOW_MS })
    if (buckets.size > MAX_BUCKETS) buckets.delete(buckets.keys().next().value!)
    return false
  }
  b.n += 1
  return b.n > LIMIT
}

export function resetRateLimit(): void {
  buckets.clear()
}
