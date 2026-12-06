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

// ---------------------------------------------------------------------------
// Clipboard text — the single format behind the web copy button and
// GET /api/clients/clip. Lives here so both sides can never drift apart.
// ---------------------------------------------------------------------------

const stripLabel = (v: string, label: string) => (v || '').trim().replace(new RegExp(`^${label}[\\s:]*\\s*`), '')
const shopNameValue = (v: string) => stripLabel(v, 'ร้าน') || (v || '').trim()

/** Branch text with a leading "สาขา" label removed. */
export const branchValue = (v: string) => stripLabel(v, 'สาขา')
export const googleMapsUrl = (lat: number, lng: number) => `https://maps.google.com/?q=${lat},${lng}`

/** Minimal decoded fields needed to render the clipboard text. */
export interface ClipSource {
  names?: string[]
  shopNames?: string[]
  /** Display title fallback: first shop name, else first customer name. */
  name?: string
  /** First customer name fallback. */
  customer?: string
  branch?: string
  address?: string
  lat?: number | null
  lng?: number | null
}

/** Name / shop / branch / address / maps — exactly the legacy copy output. */
export function clientClip(c: ClipSource): string {
  const names = c.names ?? []
  const shops = c.shopNames ?? []
  const customer = c.customer ?? names[0] ?? ''
  const title = c.name ?? shops[0] ?? names[0] ?? ''
  const parts: string[] = []
  for (const n of names.length ? names : customer ? [customer] : []) parts.push(`👤 : ${n}`)
  for (const s of shops.length ? shops : title ? [title] : []) parts.push(`🏠 : ${shopNameValue(s)}`)
  const branch = branchValue(c.branch ?? '')
  if (branch) parts.push(`สาขา : ${branch}`)
  if (c.address) parts.push(`ที่อยู่ : ${c.address}`)
  if (typeof c.lat === 'number' && typeof c.lng === 'number') parts.push(`แผนที่ : ${googleMapsUrl(c.lat, c.lng)}`)
  return parts.join('\n')
}
