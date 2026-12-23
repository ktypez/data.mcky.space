import { and, desc, eq, or, sql } from 'drizzle-orm'
import type { ClientRow } from '@ledger/shared'
import { thumbUrl } from '@ledger/shared'
import { getDb, runBatch, type BatchItem } from '../db/client'
import { clients, settings } from '../db/schema'
import { auditStmt } from '../lib/audit'
import { idempotency } from '../lib/idempotency'
import { trashKey } from '../lib/keyspace'
import { clientColumns, likeContains, newClientId, normalizeBranch, roundCoord, toClientRow } from '../lib/normalize'
import { bumpClientsRevStmt } from '../lib/revision'

export type Result<T> = { ok: true; data: T; status?: number } | { ok: false; status: number; error: string }

const byRecent = [desc(clients.updatedAt), clients.id] as const

export function isUniqueViolation(e: unknown): boolean {
  return e instanceof Error && /UNIQUE constraint failed|SQLITE_CONSTRAINT/i.test(`${e.message} ${(e as { cause?: Error }).cause?.message ?? ''}`)
}

// ---------------------------------------------------------------- reads

export async function listClients(limit?: string, includeNotes = false): Promise<ClientRow[]> {
  const q = getDb().select().from(clients).orderBy(...byRecent)
  const n = limit && limit !== 'all' ? Number.parseInt(limit, 10) : NaN
  const rows = Number.isFinite(n) && n > 0 ? await q.limit(n) : await q
  return rows.map((r) => toClientRow(r, includeNotes))
}

/** Lightweight catalog rows — name/shopName stay RAW db strings (contract). */
export async function listLite() {
  const rows = await getDb()
    .select({
      id: clients.id,
      name: clients.name,
      shopName: clients.shopName,
      branch: clients.branch,
      // First image only — avoids shipping the whole JSON array per row.
      image: sql<string | null>`json_extract(${clients.images}, '$[0]')`,
      badge: clients.badge,
      hasNotes: sql<number>`CASE WHEN NULLIF(TRIM(${clients.notes}), '') IS NULL THEN 0 ELSE 1 END`,
      updatedAt: clients.updatedAt,
      createdAt: clients.createdAt,
    })
    .from(clients)
    .orderBy(...byRecent)

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    shopName: r.shopName,
    branch: normalizeBranch(r.branch),
    image: r.image ?? null,
    thumb: thumbUrl(r.image),
    badge: r.badge,
    hasNotes: Boolean(r.hasNotes),
    updatedAt: r.updatedAt,
    createdAt: r.createdAt,
  }))
}

/** Map points: no notes, plus a derived thumb for the first photo. */
export async function mapPoints() {
  const rows = await getDb()
    .select({
      id: clients.id, name: clients.name, shopName: clients.shopName, branch: clients.branch,
      address: clients.address, lat: clients.lat, lng: clients.lng, images: clients.images,
      badge: clients.badge, createdAt: clients.createdAt, updatedAt: clients.updatedAt,
    })
    .from(clients)
    .orderBy(...byRecent)

  return rows.map((row) => {
    const base = toClientRow({ ...row, notes: null })
    return { ...base, lat: row.lat, lng: row.lng, notes: null, thumb: thumbUrl(base.images[0]) }
  })
}

export async function countClients(): Promise<{ count: number }> {
  const [row] = await getDb().select({ count: sql<number>`count(*)` }).from(clients)
  return { count: row?.count ?? 0 }
}

/** Raw rows (historic contract: names stay JSON strings), max 10. */
export async function searchClients(q: string, includeNotes = false) {
  // Each keyword adds 3 `%kw%` scans that cannot use an index — cap at 5.
  const keywords = q.trim().split(/\s+/).filter(Boolean).slice(0, 5)
  if (keywords.length === 0) return []
  const conditions = keywords.map((kw) => {
    const pattern = likeContains(kw)
    return or(
      sql`${clients.name} LIKE ${pattern} ESCAPE '\\'`,
      sql`${clients.shopName} LIKE ${pattern} ESCAPE '\\'`,
      sql`${clients.branch} LIKE ${pattern} ESCAPE '\\'`,
    )
  })
  const rows = await getDb().select().from(clients).where(and(...conditions)).limit(10)
  return rows.map((r) => ({ ...r, lat: roundCoord(r.lat), lng: roundCoord(r.lng), notes: includeNotes ? r.notes : null }))
}

export async function getClient(id: string) {
  const [row] = await getDb().select().from(clients).where(eq(clients.id, id))
  return row ?? null
}

/** Most-recent client whose name/shop/branch matches every keyword — backs
 *  GET /api/clients/clip (same matching rules as /search, but one row). */
export async function findClientForClip(name: string) {
  const keywords = name.trim().split(/\s+/).filter(Boolean).slice(0, 5)
  if (keywords.length === 0) return null
  const conditions = keywords.map((kw) => {
    const pattern = likeContains(kw)
    return or(
      sql`${clients.name} LIKE ${pattern} ESCAPE '\\'`,
      sql`${clients.shopName} LIKE ${pattern} ESCAPE '\\'`,
      sql`${clients.branch} LIKE ${pattern} ESCAPE '\\'`,
    )
  })
  const [row] = await getDb().select().from(clients).where(and(...conditions)).orderBy(...byRecent).limit(1)
  return row ?? null
}

// ---------------------------------------------------------------- writes
// Every mutation is ONE atomic D1 batch: row change + revision bump + audit
// row + idempotency record. Before, these were 3–4 sequential round trips
// with a fire-and-forget audit insert.

export async function createClient(request: Request, data: Record<string, unknown>): Promise<Result<{ ok: true; id: string }>> {
  const idem = await idempotency(request)
  if (idem.replay) return { ok: true, data: idem.replay as { ok: true; id: string }, status: 201 }

  const db = getDb()
  const id = typeof data.id === 'string' && data.id.trim() ? data.id.trim() : newClientId()
  const now = Date.now()
  const columns = clientColumns(data)
  const response = { ok: true as const, id }
  const items: BatchItem[] = [
    db.insert(clients).values({ id, ...columns, createdAt: now, updatedAt: now }),
    bumpClientsRevStmt(db),
    auditStmt(request, { action: 'client.create', target: id, payload: { name: columns.name } }),
  ]
  const store = idem.store(response)
  if (store) items.push(store)

  try {
    await runBatch(items)
  } catch (e) {
    if (isUniqueViolation(e)) return { ok: false, status: 409, error: 'Client already exists' }
    throw e
  }
  return { ok: true, data: response, status: 201 }
}

export async function updateClient(request: Request, id: string, data: Record<string, unknown>): Promise<Result<{ ok: true }>> {
  const idem = await idempotency(request)
  if (idem.replay) return { ok: true, data: idem.replay as { ok: true } }

  const db = getDb()
  const [exists] = await db.select({ id: clients.id }).from(clients).where(eq(clients.id, id))
  if (!exists) return { ok: false, status: 404, error: 'Not found' }

  const response = { ok: true as const }
  const items: BatchItem[] = [
    db.update(clients).set({ ...clientColumns(data), updatedAt: Date.now() }).where(eq(clients.id, id)),
    bumpClientsRevStmt(db),
    auditStmt(request, { action: 'client.update', target: id }),
  ]
  const store = idem.store(response)
  if (store) items.push(store)
  await runBatch(items)
  return { ok: true, data: response }
}

/** Soft delete: snapshot into the 30-day trash, then remove the row. */
export async function softDeleteClient(request: Request, id: string): Promise<Result<{ ok: true }>> {
  const idem = await idempotency(request)
  if (idem.replay) return { ok: true, data: idem.replay as { ok: true } }

  const db = getDb()
  const row = await getClient(id)
  if (!row) return { ok: false, status: 404, error: 'Not found' }

  const snapshot = JSON.stringify({ ...row, deletedAt: Date.now() })
  const response = { ok: true as const }
  const items: BatchItem[] = [
    // Newest snapshot wins if an older one for the same id is still there.
    db.insert(settings).values({ key: trashKey(id), value: snapshot })
      .onConflictDoUpdate({ target: settings.key, set: { value: snapshot } }),
    db.delete(clients).where(eq(clients.id, id)),
    bumpClientsRevStmt(db),
    auditStmt(request, { action: 'client.delete', target: id }),
  ]
  const store = idem.store(response)
  if (store) items.push(store)
  await runBatch(items)
  return { ok: true, data: response }
}
