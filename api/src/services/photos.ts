import { eq } from 'drizzle-orm'
import { env } from 'cloudflare:workers'
import { getDb, runBatch } from '../db/client'
import { clients } from '../db/schema'
import { MAX_BASE64_LENGTH, MAX_THUMB_LENGTH, decodeDataUrl } from '../lib/base64'
import { bumpClientsRevStmt } from '../lib/revision'

// Photo objects use a unique key per upload, so immutable year-long caching
// is safe and makes repeat list views free.
const IMMUTABLE = 'public, max-age=31536000, immutable'

function r2Prefix(): string {
  return `${env.R2_PUBLIC_URL}/`
}

/** R2 object key for a public URL, or null for foreign URLs. */
export function r2KeyFor(url: string, prefix = r2Prefix()): string | null {
  return url.startsWith(prefix) ? url.slice(prefix.length).split(/[?#]/)[0] || null : null
}

/** clients/{id}/{base}.{ext} → clients/{id}/t/{base}.jpg */
export function thumbKeyFor(key: string): string | null {
  const m = key.match(/^(clients\/[^/]+\/)([^/]+)\.\w+$/)
  return m ? `${m[1]}t/${m[2]}.jpg` : null
}

/** Best-effort delete of R2 photos and their derived thumbnails. */
export async function deleteR2Urls(urls: string[]): Promise<void> {
  const keys = new Set<string>()
  for (const url of urls) {
    const key = r2KeyFor(url)
    if (!key) continue
    keys.add(key)
    const thumb = thumbKeyFor(key)
    if (thumb) keys.add(thumb)
  }
  if (keys.size === 0) return
  try {
    // R2 accepts up to 1000 keys per delete call.
    const all = [...keys]
    for (let i = 0; i < all.length; i += 1000) await env.BUCKET.delete(all.slice(i, i + 1000))
  } catch (e) {
    console.warn('[r2] delete failed', e instanceof Error ? e.message : String(e))
  }
}

export type PhotoResult =
  | { ok: true; images: string[] }
  | { ok: false; status: 400 | 404 | 413 | 502; body: Record<string, unknown> }

const bad = (): PhotoResult => ({ ok: false, status: 400, body: { error: 'Invalid request' } })

export async function handlePhotoRequest(raw: unknown): Promise<PhotoResult> {
  if (!raw || typeof raw !== 'object') return bad()
  const { clientId, images, deletedImages, thumbs } = raw as Record<string, unknown>
  if (typeof clientId !== 'string' || !Array.isArray(images)) return bad()
  // `thumbs` is entry-aligned with `images` (null for non-base64 entries).
  if (thumbs !== undefined && (!Array.isArray(thumbs) || thumbs.length !== images.length)) return bad()
  if (deletedImages !== undefined && !Array.isArray(deletedImages)) return bad()
  for (const img of images) {
    if (typeof img !== 'string') return bad()
    if (img.startsWith('data:image') && img.length > MAX_BASE64_LENGTH) {
      return { ok: false, status: 413, body: { error: 'Image too large', maxBytes: MAX_BASE64_LENGTH } }
    }
  }

  const db = getDb()
  const [client] = await db.select({ images: clients.images }).from(clients).where(eq(clients.id, clientId))
  if (!client) return { ok: false, status: 404, body: { error: 'Client not found' } }

  let uploaded: string[]
  try {
    uploaded = await Promise.all((images as string[]).map(async (img, i) => {
      if (!img.startsWith('data:image')) return img
      const full = decodeDataUrl(img)
      if (!full) throw new Error('Invalid base64 format')
      const base = `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 8)}`
      const key = `clients/${clientId}/${base}.${full.ext}`
      const thumb = Array.isArray(thumbs) ? thumbs[i] : null
      const thumbData = typeof thumb === 'string' && thumb.startsWith('data:image') && thumb.length <= MAX_THUMB_LENGTH
        ? decodeDataUrl(thumb) : null
      // Full image and thumbnail upload in parallel (were sequential).
      await Promise.all([
        env.BUCKET.put(key, full.bytes, { httpMetadata: { contentType: full.contentType, cacheControl: IMMUTABLE } }),
        thumbData
          ? env.BUCKET.put(`clients/${clientId}/t/${base}.jpg`, thumbData.bytes, {
              httpMetadata: { contentType: 'image/jpeg', cacheControl: IMMUTABLE },
            }).catch(() => { /* thumb is enhancement-only */ })
          : null,
      ])
      return `${env.R2_PUBLIC_URL}/${key}`
    }))
  } catch (e) {
    return { ok: false, status: 502, body: { error: 'Photo upload failed', detail: e instanceof Error ? e.message : String(e) } }
  }

  const removed = (Array.isArray(deletedImages) ? deletedImages : [])
    .filter((u): u is string => typeof u === 'string' && /^https?:\/\//.test(u))
  const existing = Array.isArray(client.images) ? client.images : []
  const merged = [...new Set([...existing.filter((u) => !removed.includes(u)), ...uploaded])]

  // Point the row at the new set first, then drop the removed objects, so the
  // row never references a photo that no longer exists.
  await runBatch([
    db.update(clients).set({ images: merged, updatedAt: Date.now() }).where(eq(clients.id, clientId)),
    bumpClientsRevStmt(db),
  ])
  await deleteR2Urls(removed.filter((u) => !merged.includes(u)))
  return { ok: true, images: merged }
}
