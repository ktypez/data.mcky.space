import { OpenLocationCode } from 'open-location-code'

/** Default map centre (Khon Kaen) — same as the previous editor. */
export const CENTER = { lat: 16.4322, lng: 102.8236 }
const olc = new OpenLocationCode()

export function plusCode(lat: number, lng: number): string {
  return olc.encode(lat, lng, 10)
}

const inRange = (a: number, b: number) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a) <= 90 && Math.abs(b) <= 180

/** "16.43, 102.82" · "16.43 N 102.82 E" · "16.43;102.82" */
export function parseCoords(s: string): { lat: number; lng: number } | null {
  const t = s.trim()
  if (!t) return null
  let m = t.match(/^(-?\d+\.?\d*)\s*[,;\s]\s*(-?\d+\.?\d*)$/)
  if (m) {
    const a = parseFloat(m[1]), b = parseFloat(m[2])
    if (inRange(a, b)) return { lat: a, lng: b }
  }
  m = t.match(/^(-?\d+\.?\d*)\s*°?\s*([NS]?)\s*[,;\s]\s*(-?\d+\.?\d*)\s*°?\s*([EW]?)$/i)
  if (m) {
    let a = parseFloat(m[1]), b = parseFloat(m[3])
    if (m[2].toUpperCase() === 'S') a = -a
    if (m[4].toUpperCase() === 'W') b = -b
    if (inRange(a, b)) return { lat: a, lng: b }
  }
  // Google Maps share links: ...@16.43,102.82,17z or ?q=16.43,102.82
  m = t.match(/[@=](-?\d+\.\d+),\s*(-?\d+\.\d+)/)
  if (m) {
    const a = parseFloat(m[1]), b = parseFloat(m[2])
    if (inRange(a, b)) return { lat: a, lng: b }
  }
  return null
}

/** Full or short Plus Code (short codes resolve near `ref`). */
export function parsePlusCode(s: string, ref = CENTER): { lat: number; lng: number } | null {
  const code = (s.match(/[23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]{2,3}/i) || [])[0] || s.trim()
  try {
    if (!olc.isValid(code)) return null
    const full = olc.isFull(code) ? code : olc.isShort(code) ? olc.recoverNearest(code, ref.lat, ref.lng) : null
    if (!full) return null
    const d = olc.decode(full)
    return { lat: d.latitudeCenter, lng: d.longitudeCenter }
  } catch {
    return null
  }
}

export function parseLocation(s: string, ref = CENTER) {
  return parseCoords(s) ?? parsePlusCode(s, ref)
}
