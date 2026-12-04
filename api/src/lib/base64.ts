export interface DecodedDataUrl {
  contentType: string
  ext: string
  bytes: Uint8Array
}

const DATA_URL = /^data:(image\/[\w.+-]+);base64,(.+)$/s

/** Decode a `data:image/...;base64,` URL. A plain loop over atob() output is
 *  several times faster than `Uint8Array.from(str, cb)` on multi-MB photos. */
export function decodeDataUrl(input: string): DecodedDataUrl | null {
  const m = input.match(DATA_URL)
  if (!m) return null
  let binary: string
  try { binary = atob(m[2]) } catch { return null }
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  const sub = m[1].split('/')[1].toLowerCase()
  const ext = sub === 'jpeg' ? 'jpg' : sub.replace(/[^a-z0-9]/g, '') || 'bin'
  return { contentType: m[1], ext, bytes }
}

/** Upper bound for a base64-encoded 10 MB image (plus header slack). */
export const MAX_BASE64_LENGTH = Math.ceil((10 * 1024 * 1024 * 4) / 3) + 128
export const MAX_THUMB_LENGTH = 100_000
