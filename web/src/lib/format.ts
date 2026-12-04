import type { Client } from './model'

const THAI_MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.']

/** "2026-12-04" → "4 ธ.ค." */
export function fmtDate(iso: string): string {
  if (!iso) return '—'
  const d = new Date(iso + 'T12:00:00')
  return `${d.getDate()} ${THAI_MONTHS[d.getMonth()]}`
}

/** "2026-12-04" → "4 ธ.ค. 2569" (Buddhist era) */
export function fmtDateFull(iso: string): string {
  if (!iso) return '—'
  const d = new Date(iso + 'T12:00:00')
  return `${d.getDate()} ${THAI_MONTHS[d.getMonth()]} ${d.getFullYear() + 543}`
}

/** ms → "4 ธ.ค. 09:05" (local time) */
export function fmtDateTime(ms: number | null | undefined): string {
  if (!ms) return '—'
  const d = new Date(ms)
  return `${d.getDate()} ${THAI_MONTHS[d.getMonth()]} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

/** Copy to clipboard — async API first, execCommand fallback (iOS/http). */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch { /* fall through */ }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.setAttribute('readonly', '')
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0'
    document.body.appendChild(ta)
    ta.select()
    ta.setSelectionRange(0, ta.value.length)
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}

// --- clipboard text: identical output to the previous ledger ---
const stripLabel = (v: string, label: string) => (v || '').trim().replace(new RegExp(`^${label}[\\s:]*\\s*`), '')
const shopNameValue = (v: string) => stripLabel(v, 'ร้าน') || (v || '').trim()
export const branchValue = (v: string) => stripLabel(v, 'สาขา')
export const googleMapsUrl = (lat: number, lng: number) => `https://maps.google.com/?q=${lat},${lng}`

/** Name / shop / branch / address / maps — exactly the old copy output. */
export function clientClip(c: Pick<Client, 'names' | 'customer' | 'shopNames' | 'name' | 'branch' | 'address' | 'lat' | 'lng'>): string {
  const parts: string[] = []
  for (const n of c.names?.length ? c.names : c.customer ? [c.customer] : []) parts.push(`👤 : ${n}`)
  for (const s of c.shopNames?.length ? c.shopNames : c.name ? [c.name] : []) parts.push(`🏠 : ${shopNameValue(s)}`)
  const branch = branchValue(c.branch)
  if (branch) parts.push(`สาขา : ${branch}`)
  if (c.address) parts.push(`ที่อยู่ : ${c.address}`)
  if (typeof c.lat === 'number' && typeof c.lng === 'number') parts.push(`แผนที่ : ${googleMapsUrl(c.lat, c.lng)}`)
  return parts.join('\n')
}

export const fmtBytes = (b: number) =>
  b < 1024 ? `${b} B` : b < 1024 * 1024 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`
