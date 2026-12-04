/* Appearance preferences.
   - palette + light/dark mode keep the legacy localStorage keys
     (`mochi.palette`, `mochi.theme`) so existing choices survive.
   - look settings moved to `ledger.settings.v2` because the redesign has
     new defaults (the old v1 blob always stored the old moji font). */

export const PALETTES = [
  { id: 'mochi', label: 'Ink', note: 'ดำ–ขาว คลาสสิก', swatch: ['#141413', '#f2b705', '#e8e6e0'] },
  { id: 'matcha', label: 'Matcha', note: 'เขียวใบไม้', swatch: ['#2f6b4a', '#a9d18e', '#e5f0e9'] },
  { id: 'soda', label: 'Soda', note: 'ฟ้าท้องฟ้า', swatch: ['#2459b8', '#7fc3f5', '#e5edfa'] },
  { id: 'sakura', label: 'Sakura', note: 'ชมพูซากุระ', swatch: ['#b8436b', '#f4b6c9', '#f8e6ed'] },
] as const
export type PaletteId = (typeof PALETTES)[number]['id']

export const MODES = [
  { id: 'auto', label: 'อัตโนมัติ' },
  { id: 'light', label: 'สว่าง' },
  { id: 'dark', label: 'มืด' },
] as const
export type ModeId = (typeof MODES)[number]['id']

/** Fonts: the two editorial defaults + the three classic choices. Extra
 *  families are fetched only when picked. */
export const FONTS = [
  { id: 'standard', label: 'มาตรฐาน', note: 'Inter · Noto Sans Thai', stack: '"Inter", "Noto Sans Thai", ui-sans-serif, system-ui, sans-serif', href: null },
  { id: 'serif', label: 'หนังสือ', note: 'Noto Serif Thai — อ่านแบบหนังสือ', stack: '"Noto Serif Thai", "Instrument Serif", ui-serif, Georgia, serif', href: null },
  { id: 'itim', label: 'โมจิ-สไตล์', note: 'Itim — น่ารัก ลายมือ', stack: '"Itim", "Noto Sans Thai", ui-sans-serif, sans-serif', href: 'family=Itim' },
  { id: 'mali', label: 'มาลี', note: 'Mali — สดใส แบบเด็ก ๆ', stack: '"Mali", "Noto Sans Thai", ui-sans-serif, sans-serif', href: 'family=Mali:wght@400;500;600' },
  { id: 'prompt', label: 'ธรรมดา', note: 'Prompt — เรียบร้อย อ่านง่าย', stack: '"Prompt", "Noto Sans Thai", ui-sans-serif, sans-serif', href: 'family=Prompt:wght@400;500;600' },
] as const
export type FontId = (typeof FONTS)[number]['id']

export const ELEV_STEPS = ['แบน', 'บาง', 'ปกติ', 'นุ่ม', 'ลอย'] as const

export interface LookSettings {
  elev: number      // 0…4
  radius: number    // 0…100
  font: FontId
  backdrop: boolean // faded pixel-art landscape behind the app
  effects: boolean  // confirmation bursts
}

const KEY_P = 'mochi.palette'
const KEY_T = 'mochi.theme'
const KEY_S = 'ledger.settings.v2'
export const DEFAULTS: LookSettings = { elev: 2, radius: 50, font: 'standard', backdrop: true, effects: true }

function readLS(key: string): string | null {
  try { return localStorage.getItem(key) } catch { return null }
}
function writeLS(key: string, value: string) {
  try { localStorage.setItem(key, value) } catch { /* private mode */ }
}

function readSettings(): LookSettings {
  try {
    const raw = readLS(KEY_S)
    const parsed = raw ? (JSON.parse(raw) as Partial<LookSettings>) : {}
    const s: LookSettings = { ...DEFAULTS }
    for (const k of Object.keys(DEFAULTS) as (keyof LookSettings)[]) if (parsed[k] !== undefined) (s as unknown as Record<string, unknown>)[k] = parsed[k]
    if (!FONTS.some((f) => f.id === s.font)) s.font = DEFAULTS.font
    return s
  } catch {
    return { ...DEFAULTS }
  }
}

const p0 = readLS(KEY_P)
const t0 = readLS(KEY_T)

export const prefs = $state({
  palette: (PALETTES.some((x) => x.id === p0) ? p0 : 'mochi') as PaletteId,
  mode: (MODES.some((x) => x.id === t0) ? t0 : 'auto') as ModeId,
  resolved: 'light' as 'light' | 'dark',
  look: readSettings(),
})

const media = typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)') : null
const loadedFonts = new Set<string>()

function ensureFont(href: string | null) {
  if (!href || loadedFonts.has(href)) return
  loadedFonts.add(href)
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = `https://fonts.googleapis.com/css2?${href}&display=swap`
  document.head.appendChild(link)
}

export function applyPrefs(): void {
  const el = document.documentElement
  const resolved = prefs.mode === 'auto' ? (media?.matches ? 'dark' : 'light') : prefs.mode
  prefs.resolved = resolved
  el.dataset.palette = prefs.palette
  el.dataset.theme = resolved
  const s = prefs.look
  el.style.setProperty('--elev', String(s.elev / 2))
  el.style.setProperty('--r-scale', (0.4 + (s.radius / 100) * 1.2).toFixed(3))
  const f = FONTS.find((x) => x.id === s.font) ?? FONTS[0]
  ensureFont(f.href)
  el.style.setProperty('--font-body', f.stack)
  el.dataset.backdrop = s.backdrop ? 'on' : 'off'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', resolved === 'dark' ? '#121211' : '#F7F6F2')
  writeLS(KEY_P, prefs.palette)
  writeLS(KEY_T, prefs.mode)
  writeLS(KEY_S, JSON.stringify(s))
}

export function initPrefs(): () => void {
  const root = $effect.root(() => {
    $effect(() => {
      // Track every field so any change re-applies.
      void prefs.palette; void prefs.mode; void JSON.stringify(prefs.look)
      applyPrefs()
    })
  })
  const onMedia = () => { if (prefs.mode === 'auto') applyPrefs() }
  media?.addEventListener('change', onMedia)
  return () => { root(); media?.removeEventListener('change', onMedia) }
}

export function setPalette(id: PaletteId) { prefs.palette = id }
export function setMode(id: ModeId) { prefs.mode = id }
export function cycleMode() {
  const i = MODES.findIndex((m) => m.id === prefs.mode)
  prefs.mode = MODES[(i + 1) % MODES.length].id
}
export function cyclePalette() {
  const i = PALETTES.findIndex((p) => p.id === prefs.palette)
  prefs.palette = PALETTES[(i + 1) % PALETTES.length].id
}
export function updateLook(partial: Partial<LookSettings>) { Object.assign(prefs.look, partial) }
export function resetLook() { prefs.look = { ...DEFAULTS } }
