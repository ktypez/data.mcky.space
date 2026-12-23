import { toNameArray } from '@ledger/shared'
import type { ClientRow } from '@ledger/shared'
import type { ClientDbRow } from '../db/schema'

export { toNameArray }

/** Names are stored as a JSON-encoded string[] in a TEXT column. */
export function serializeNames(value: unknown): string {
  return JSON.stringify(toNameArray(value))
}

/** Round to 5 decimals (~1.1 m) — enough for a shop pin, avoids leaking more. */
export function roundCoord(n: unknown): number | null {
  if (typeof n !== 'number' || !Number.isFinite(n)) return null
  return Math.round(n * 1e5) / 1e5
}

export function normalizeCoords(lat: unknown, lng: unknown): { lat: number | null; lng: number | null } {
  if (typeof lat !== 'number' || typeof lng !== 'number' ||
      !Number.isFinite(lat) || !Number.isFinite(lng) ||
      lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return { lat: null, lng: null }
  }
  return { lat, lng }
}

export function normalizeBranch(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

export function optionalText(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}

/** Only persisted R2/http URLs may live in `images` — never base64 blobs. */
export function sanitizeImages(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((v): v is string => typeof v === 'string' && /^https?:\/\//.test(v))
}

/** DB row → wire shape: names decoded, branch trimmed, coords rounded.
 *  `notes` often carries phone numbers, so only admins receive it. */
export function toClientRow(row: ClientDbRow, includeNotes = false): ClientRow {
  return {
    id: row.id,
    name: toNameArray(row.name),
    shopName: toNameArray(row.shopName),
    branch: normalizeBranch(row.branch),
    address: row.address,
    lat: roundCoord(row.lat),
    lng: roundCoord(row.lng),
    images: Array.isArray(row.images) ? row.images : [],
    badge: row.badge,
    notes: includeNotes ? row.notes : null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

/** Shared create/update column mapping (tolerant of legacy payloads). */
export function clientColumns(data: Record<string, unknown>) {
  const coords = normalizeCoords(data.lat, data.lng)
  return {
    name: serializeNames(data.name),
    shopName: serializeNames(data.shopName),
    branch: normalizeBranch(data.branch),
    address: typeof data.address === 'string' ? data.address : String(data.address ?? ''),
    lat: coords.lat,
    lng: coords.lng,
    images: sanitizeImages(data.images),
    badge: optionalText(data.badge),
    notes: optionalText(data.notes),
  }
}

/** Escape LIKE wildcards so a search for "50%" matches literally. */
export function likeContains(keyword: string): string {
  return `%${keyword.replace(/[\\%_]/g, (c) => `\\${c}`)}%`
}

export function newClientId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
}
