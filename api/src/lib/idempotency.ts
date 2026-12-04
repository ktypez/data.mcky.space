import { inArray } from 'drizzle-orm'
import { getDb, type Db } from '../db/client'
import { settings } from '../db/schema'
import { IDEM_V1_PREFIX, IDEM_V2_PREFIX, keyPrefix } from './keyspace'

// Clients may send `Idempotency-Key` on writes; a retry with the same key
// (and same session) replays the first response instead of writing twice.
// v2 records carry a timestamp so maintenance can expire them — v1 records
// had none and accumulated in `settings` forever.
export const IDEM_TTL_MS = 7 * 86_400_000

async function hashFor(request: Request): Promise<string | null> {
  const supplied = request.headers.get('Idempotency-Key')?.trim()
  const auth = request.headers.get('authorization')?.trim()
  if (!supplied || supplied.length > 200 || !auth) return null
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${auth}:${supplied}`))
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('')
}

export interface Idempotency {
  /** Previously stored response for this key, if any. */
  replay: Record<string, unknown> | null
  /** Batchable statement that records `response` (null when no key sent). */
  store: (response: Record<string, unknown>) => ReturnType<typeof storeStmt> | null
}

function storeStmt(db: Db, key: string, response: Record<string, unknown>) {
  return db
    .insert(settings)
    .values({ key, value: JSON.stringify({ at: Date.now(), response }) })
    .onConflictDoNothing()
}

export async function idempotency(request: Request, db: Db = getDb()): Promise<Idempotency> {
  const hash = await hashFor(request)
  if (!hash) return { replay: null, store: () => null }
  const v2 = IDEM_V2_PREFIX + hash
  const v1 = IDEM_V1_PREFIX + hash
  const rows = await db.select().from(settings).where(inArray(settings.key, [v2, v1]))
  let replay: Record<string, unknown> | null = null
  for (const row of rows) {
    try {
      const parsed = JSON.parse(row.value) as Record<string, unknown>
      replay = row.key === v2 ? (parsed.response as Record<string, unknown>) ?? null : parsed
      if (replay) break
    } catch { /* unreadable record — treat as absent */ }
  }
  return { replay, store: (response) => storeStmt(db, v2, response) }
}

/** Drop expired v2 records and every legacy v1 record. */
export async function purgeIdempotency(db: Db = getDb(), now = Date.now()): Promise<number> {
  const legacy = await db.delete(settings).where(keyPrefix(IDEM_V1_PREFIX))
  const rows = await db.select().from(settings).where(keyPrefix(IDEM_V2_PREFIX))
  const expired = rows
    .filter((r) => {
      try { return now - Number((JSON.parse(r.value) as { at?: number }).at ?? 0) > IDEM_TTL_MS }
      catch { return true }
    })
    .map((r) => r.key)
  let removed = legacy.meta.changes ?? 0
  for (let i = 0; i < expired.length; i += 90) {
    // D1 caps bound parameters per statement at 100.
    const res = await db.delete(settings).where(inArray(settings.key, expired.slice(i, i + 90)))
    removed += res.meta.changes ?? 0
  }
  return removed
}

