/* =====================================================================
   @ledger/shared — the wire contract between api/ and web/.
   Pure TypeScript (no runtime deps) so both the Worker bundle and the
   Vite SPA can import it as source.
   ===================================================================== */

/** Payment badge stored on a client row. `null` = เก็บเงิน (cash). */
export type Badge = 'penpay' | 'credit'

/** A client row as returned by GET /api/clients and GET /api/clients/:id. */
export interface ClientRow {
  id: string
  name: string[]
  shopName: string[]
  branch: string
  address: string
  lat: number | null
  lng: number | null
  images: string[]
  badge: string | null
  notes: string | null
  createdAt: number
  updatedAt: number
}

/** A soft-deleted client snapshot from GET /api/clients/trash. */
export interface TrashRow extends ClientRow {
  deletedAt: number
  _trashKey: string
}

/** Tolerant create/update payload accepted by POST/PUT /api/clients. */
export interface ClientInput {
  id?: string
  name?: string[] | string
  shopName?: string[] | string
  branch?: string
  address?: string
  lat?: number | null
  lng?: number | null
  images?: string[]
  badge?: string | null
  notes?: string | null
}

export interface PhotoRequest {
  clientId: string
  /** Existing R2 URLs to keep plus new `data:image/...;base64,` entries. */
  images: string[]
  deletedImages?: string[]
  /** Entry-aligned with `images`: a small JPEG data URL or null. */
  thumbs?: (string | null)[]
}

export type TrashAction = 'restore' | 'force-delete'

export const TRASH_TTL_DAYS = 30
export const MAX_IMAGES = 2

/** Coerce array / JSON-encoded array / plain string into a clean string[]. */
export function toNameArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((v): v is string => typeof v === 'string' && v.trim() !== '')
  }
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return []
    if (trimmed.startsWith('[')) {
      try {
        const parsed: unknown = JSON.parse(trimmed)
        if (Array.isArray(parsed)) {
          return parsed.filter((v): v is string => typeof v === 'string' && v.trim() !== '')
        }
      } catch { /* legacy plain string — fall through */ }
    }
    return [value]
  }
  return []
}

/**
 * R2 thumbnails live at clients/{id}/t/{base}.jpg next to the full image at
 * clients/{id}/{base}.{ext}. Pure naming convention — old photos without a
 * thumb derive a URL that 404s and the UI falls back to the full image.
 */
export function thumbUrl(full: string | null | undefined): string | null {
  if (!full || !full.startsWith('http')) return null
  const m = full.match(/^(https?:\/\/[^/]+\/clients\/[^/]+\/)([^/?#]+)\.\w+([?#].*)?$/)
  if (!m) return null
  return `${m[1]}t/${m[2]}.jpg${m[3] ?? ''}`
}
