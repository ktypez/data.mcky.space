/* Write layer — same endpoints and payload shape as the previous editor:
   POST/PUT /api/clients, base64 photos via /api/photo-request, Bearer
   session JWT. Writes now send an Idempotency-Key so a retry after a
   flaky connection is applied once. */
import type { ClientRow, TrashAction, TrashRow } from '@ledger/shared'
import { api, newKey } from './api'

export const generateId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
const isBase64 = (s: string) => s.startsWith('data:image')

export interface EditorPayload {
  id: string | null
  name: string[]
  shopName: string[]
  branch: string
  address: string
  lat: number | null
  lng: number | null
  /** Persisted URLs + new base64 data URLs. */
  images: string[]
  /** base64 data URL → small thumbnail data URL */
  thumbs: Record<string, string | null>
  originalImages: string[]
  badge: 'penpay' | 'credit' | null
  notes: string | null
  createdAt: number | null
}

async function uploadPhotos(clientId: string, base64: string[], deleted: string[], thumbs: Record<string, string | null>) {
  const data = await api<{ images: string[] }>('/api/photo-request', {
    method: 'POST',
    auth: true,
    timeoutMs: 45_000,
    body: { clientId, images: base64, deletedImages: deleted, thumbs: base64.map((u) => thumbs[u] ?? null) },
  })
  return data.images ?? []
}

/** Create or update; returns a ClientRow-shaped record for the local store. */
export async function saveClient(c: EditorPayload): Promise<ClientRow> {
  const base64 = c.images.filter(isBase64)
  const clean = c.images.filter((s) => !isBase64(s))
  const id = c.id || generateId()
  const now = Date.now()
  const body = {
    id,
    name: c.name,
    shopName: c.shopName,
    branch: c.branch || '',
    address: c.address || '',
    lat: c.lat,
    lng: c.lng,
    images: clean,
    badge: c.badge || null,
    notes: c.notes || null,
  }

  if (c.id) {
    // Row first: drops references to removed photos before R2 cleanup, so a
    // failed cleanup can never leave the row pointing at a missing file.
    await api(`/api/clients/${encodeURIComponent(id)}`, { method: 'PUT', auth: true, body, idempotencyKey: newKey() })
    const deleted = c.originalImages.filter((u) => !clean.includes(u))
    const images = base64.length || deleted.length ? await uploadPhotos(id, base64, deleted, c.thumbs) : clean
    return { ...body, images, createdAt: c.createdAt ?? now, updatedAt: now }
  }

  // Create: the row must exist before photos can be keyed under its id.
  await api('/api/clients', { method: 'POST', auth: true, body, idempotencyKey: newKey() })
  let images = clean
  if (base64.length) {
    try {
      images = await uploadPhotos(id, base64, [], c.thumbs)
    } catch {
      // Roll back so a failed upload can't leave an empty record behind.
      try { await deleteClient(id) } catch { /* best effort */ }
      throw new Error('อัปโหลดรูปไม่สำเร็จ กรุณาลองใหม่อีกครั้ง')
    }
  }
  return { ...body, images, createdAt: now, updatedAt: now }
}

/** Soft delete → 30-day trash. */
export function deleteClient(id: string) {
  return api<{ ok: boolean }>(`/api/clients/${encodeURIComponent(id)}`, { method: 'DELETE', auth: true, idempotencyKey: newKey() })
}

export function fetchTrash() {
  return api<TrashRow[]>('/api/clients/trash', { auth: true })
}

export function trashAction(id: string, action: TrashAction) {
  return api<{ ok: boolean }>(`/api/clients/trash?action=${action}`, { method: 'POST', auth: true, body: { id } })
}
