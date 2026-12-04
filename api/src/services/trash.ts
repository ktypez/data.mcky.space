import { eq, inArray } from 'drizzle-orm'
import { env } from 'cloudflare:workers'
import { TRASH_TTL_DAYS } from '@ledger/shared'
import { getDb, runBatch, type Db } from '../db/client'
import { clients, settings, type ClientDbInsert } from '../db/schema'
import { auditStmt } from '../lib/audit'
import { TRASH_PREFIX, keyPrefix, trashKey } from '../lib/keyspace'
import { normalizeBranch, sanitizeImages, serializeNames, toNameArray, roundCoord } from '../lib/normalize'
import { bumpClientsRevStmt } from '../lib/revision'
import { isUniqueViolation, type Result } from './clients'
import { deleteR2Urls } from './photos'

type Snapshot = Record<string, unknown> & { deletedAt?: number }

function parse(value: string): Snapshot | null {
  try {
    const data = JSON.parse(value) as unknown
    return data && typeof data === 'object' ? (data as Snapshot) : null
  } catch {
    return null
  }
}

/** All trash snapshots, newest deletion first (index range scan). */
export async function listTrash() {
  const rows = await getDb().select().from(settings).where(keyPrefix(TRASH_PREFIX))
  const items = []
  for (const r of rows) {
    const data = parse(r.value)
    if (!data) continue
    items.push({
      ...data,
      id: String(data.id ?? r.key.slice(TRASH_PREFIX.length)),
      name: toNameArray(data.name),
      shopName: toNameArray(data.shopName),
      branch: normalizeBranch(data.branch),
      images: Array.isArray(data.images) ? data.images : [],
      deletedAt: Number(data.deletedAt) || 0,
      _trashKey: r.key,
    })
  }
  return items.sort((a, b) => b.deletedAt - a.deletedAt)
}

/** Rebuild an insertable row from a snapshot, tolerating legacy shapes
 *  (names as arrays or JSON strings, missing branch/timestamps). */
export function snapshotToRow(id: string, data: Snapshot): ClientDbInsert {
  const now = Date.now()
  const asNames = (v: unknown) => (typeof v === 'string' && v.trim().startsWith('[') ? v : serializeNames(v))
  return {
    id,
    name: asNames(data.name),
    shopName: asNames(data.shopName),
    branch: normalizeBranch(data.branch),
    address: typeof data.address === 'string' ? data.address : '',
    lat: roundCoord(data.lat),
    lng: roundCoord(data.lng),
    images: sanitizeImages(data.images),
    badge: typeof data.badge === 'string' ? data.badge : null,
    notes: typeof data.notes === 'string' ? data.notes : null,
    createdAt: Number(data.createdAt) || now,
    updatedAt: now,
  }
}

export async function restoreFromTrash(request: Request, id: string): Promise<Result<{ ok: true }>> {
  const db = getDb()
  const [row] = await db.select().from(settings).where(eq(settings.key, trashKey(id)))
  if (!row) return { ok: false, status: 404, error: 'Not found' }
  const data = parse(row.value)
  if (!data) return { ok: false, status: 422, error: 'Corrupted trash data' }

  try {
    await runBatch([
      db.insert(clients).values(snapshotToRow(id, data)),
      db.delete(settings).where(eq(settings.key, trashKey(id))),
      bumpClientsRevStmt(db),
      auditStmt(request, { action: 'client.restore', target: id }),
    ])
  } catch (e) {
    // A live client already owns this id — keep the snapshot, report it.
    if (isUniqueViolation(e)) return { ok: false, status: 409, error: 'A client with this id already exists' }
    throw e
  }
  return { ok: true, data: { ok: true } }
}

export async function forceDeleteFromTrash(request: Request, id: string): Promise<Result<{ ok: true }>> {
  const db = getDb()
  const [row] = await db.select().from(settings).where(eq(settings.key, trashKey(id)))
  if (!row) return { ok: false, status: 404, error: 'Not found' }
  const images = sanitizeImages(parse(row.value)?.images)

  // DB first: a failed R2 cleanup can only leak an object, never leave a
  // trash entry pointing at photos that are already gone.
  await runBatch([
    db.delete(settings).where(eq(settings.key, trashKey(id))),
    auditStmt(request, { action: 'client.force_delete', target: id }),
  ])
  await deleteR2Urls(images)
  return { ok: true, data: { ok: true } }
}

/** Remove trash older than the TTL (and unreadable snapshots) + their photos. */
export async function purgeExpiredTrash(db: Db = getDb(), now = Date.now()): Promise<number> {
  const cutoff = now - TRASH_TTL_DAYS * 86_400_000
  const rows = await db.select().from(settings).where(keyPrefix(TRASH_PREFIX))
  const expired: string[] = []
  const photos: string[] = []
  for (const row of rows) {
    const data = parse(row.value)
    if (!data) { expired.push(row.key); continue }
    if (data.deletedAt && data.deletedAt < cutoff) {
      expired.push(row.key)
      photos.push(...sanitizeImages(data.images))
    }
  }
  for (let i = 0; i < expired.length; i += 90) {
    await db.delete(settings).where(inArray(settings.key, expired.slice(i, i + 90)))
  }
  if (photos.length && env.BUCKET) await deleteR2Urls(photos)
  return expired.length
}
