/* Client-side photo compression (≤ 0.5 MB JPEG, ≤ 1024 px) + a 96 px
   thumbnail the worker stores next to the full image. */
const MAX_DIMENSION = 1024

async function decodeViaImageElement(file: Blob): Promise<ImageBitmap | null> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = () => reject(new Error('decode failed')); img.src = url })
    if (!img.naturalWidth || !img.naturalHeight) return null
    const canvas = document.createElement('canvas')
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    canvas.getContext('2d')!.drawImage(img, 0, 0)
    return await createImageBitmap(canvas)
  } catch {
    return null
  } finally {
    URL.revokeObjectURL(url)
  }
}

async function decode(file: Blob): Promise<ImageBitmap | null> {
  try { return await createImageBitmap(file, { imageOrientation: 'from-image' }) }
  catch { return decodeViaImageElement(file) }
}

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality))

export function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

export async function compressImage(file: File, maxSizeMB = 0.5): Promise<File> {
  const target = maxSizeMB * 1024 * 1024
  if (file.type === 'image/jpeg' && file.size <= target) return file
  try {
    const bitmap = await decode(file)
    if (!bitmap) return file
    let w = bitmap.width, h = bitmap.height
    if (w > MAX_DIMENSION || h > MAX_DIMENSION) {
      const r = Math.min(MAX_DIMENSION / w, MAX_DIMENSION / h)
      w = Math.round(w * r); h = Math.round(h * r)
    }
    const canvas = document.createElement('canvas')
    canvas.width = w; canvas.height = h
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, w, h)
    bitmap.close()
    // Binary-search the JPEG quality for the size budget.
    let lo = 0.1, hi = 0.8, best: Blob | null = null
    for (let i = 0; i < 6; i++) {
      const mid = (lo + hi) / 2
      const blob = await toBlob(canvas, 'image/jpeg', mid)
      if (!blob) break
      if (blob.size > target) hi = mid
      else { best = blob; lo = mid }
    }
    best ??= await toBlob(canvas, 'image/jpeg', 0.1)
    if (best) return new File([best], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' })
  } catch { /* fall through */ }
  return file
}

export async function makeThumbDataUrl(source: Blob, size = 96): Promise<string | null> {
  try {
    const bitmap = await decode(source)
    if (!bitmap) return null
    const r = Math.min(size / bitmap.width, size / bitmap.height, 1)
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * r))
    canvas.height = Math.max(1, Math.round(bitmap.height * r))
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    const blob = await toBlob(canvas, 'image/jpeg', 0.6)
    return blob ? await readAsDataUrl(blob) : null
  } catch {
    return null
  }
}
