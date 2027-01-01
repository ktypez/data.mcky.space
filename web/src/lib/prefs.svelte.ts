/* Appearance preferences.
   - palette + light/dark mode keep the legacy localStorage keys
     (`mochi.palette`, `mochi.theme`) so existing choices survive.
   - look settings moved to `ledger.settings.v2` because the redesign has
     new defaults (the old v1 blob always stored the old moji font). */

export const PALETTES = [
  { id: 'mochi', label: 'Blood Red', note: 'แดง สไตล์ blood.so', swatch: ['#dc1019', '#101011', '#dddde0'] },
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
const applied = { palette: '', theme: '', elev: '', radius: '', font: '', backdrop: '' }
let paletteTimer: ReturnType<typeof setTimeout> | null = null

type PaletteTokens = Record<'light' | 'dark', Record<string, string>>
const PALETTE_TOKENS: Record<PaletteId, PaletteTokens> = {
  mochi: {
    light: { '--acc': '#dc1019', '--acc-ink': '#ffffff', '--acc-soft': '#ffccc9', '--acc-text': '#dc1019', '--hl': '#dc1019', '--hl-soft': '#ffccc9', '--hl-ink': '#b00d14', '--backdrop-img': 'url("/fieldguide/backdrop-ink-day.png")', '--backdrop-anim': 'url("/fieldguide/backdrop-ink-day.webp")' },
    dark: { '--acc': '#ff605e', '--acc-ink': '#121214', '--acc-soft': '#3a1a1a', '--acc-text': '#ff605e', '--hl': '#ff605e', '--hl-soft': '#3a1a1a', '--hl-ink': '#ff8b89', '--backdrop-img': 'url("/fieldguide/backdrop-ink-night.png")', '--backdrop-anim': 'url("/fieldguide/backdrop-ink-night.webp")' },
  },
  matcha: {
    light: { '--acc': '#2f6b4a', '--acc-ink': '#fff', '--acc-soft': '#e5f0e9', '--acc-text': '#2f6b4a', '--hl': '#2f6b4a', '--hl-soft': '#e5f0e9', '--hl-ink': '#235239', '--backdrop-img': 'url("/fieldguide/backdrop-matcha-day.png")', '--backdrop-anim': 'url("/fieldguide/backdrop-matcha-day.webp")' },
    dark: { '--acc': '#7cc49b', '--acc-ink': '#0f1f16', '--acc-soft': '#1b2a21', '--acc-text': '#8fd1ab', '--hl': '#7cc49b', '--hl-soft': '#1b2a21', '--hl-ink': '#8fd1ab', '--backdrop-img': 'url("/fieldguide/backdrop-matcha-night.png")', '--backdrop-anim': 'url("/fieldguide/backdrop-matcha-night.webp")' },
  },
  soda: {
    light: { '--acc': '#2459b8', '--acc-ink': '#fff', '--acc-soft': '#e5edfa', '--acc-text': '#2459b8', '--hl': '#2459b8', '--hl-soft': '#e5edfa', '--hl-ink': '#1b458e', '--backdrop-img': 'url("/fieldguide/backdrop-soda-day.png")', '--backdrop-anim': 'url("/fieldguide/backdrop-soda-day.webp")' },
    dark: { '--acc': '#82a9f2', '--acc-ink': '#0d1830', '--acc-soft': '#19243a', '--acc-text': '#99b9f5', '--hl': '#82a9f2', '--hl-soft': '#19243a', '--hl-ink': '#99b9f5', '--backdrop-img': 'url("/fieldguide/backdrop-soda-night.png")', '--backdrop-anim': 'url("/fieldguide/backdrop-soda-night.webp")' },
  },
  sakura: {
    light: { '--acc': '#b8436b', '--acc-ink': '#fff', '--acc-soft': '#f8e6ed', '--acc-text': '#b8436b', '--hl': '#b8436b', '--hl-soft': '#f8e6ed', '--hl-ink': '#8d3251', '--backdrop-img': 'url("/fieldguide/backdrop-sakura-day.png")', '--backdrop-anim': 'url("/fieldguide/backdrop-sakura-day.webp")' },
    dark: { '--acc': '#ec92b2', '--acc-ink': '#2a0f19', '--acc-soft': '#321c25', '--acc-text': '#f2a6c1', '--hl': '#ec92b2', '--hl-soft': '#321c25', '--hl-ink': '#f2a6c1', '--backdrop-img': 'url("/fieldguide/backdrop-sakura-night.png")', '--backdrop-anim': 'url("/fieldguide/backdrop-sakura-night.webp")' },
  },
}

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
  if (prefs.resolved !== resolved) prefs.resolved = resolved
  const themeChanged = applied.theme !== resolved
  const paletteChanged = applied.palette !== prefs.palette
  if (themeChanged) { el.dataset.theme = resolved; applied.theme = resolved }
  if (paletteChanged || themeChanged) {
    const tokens = PALETTE_TOKENS[prefs.palette][resolved]
    const keys = Object.keys(tokens).filter((name) => tokens[name])
    if (paletteTimer) { clearTimeout(paletteTimer); paletteTimer = null }
    if (!applied.palette || themeChanged) {
      // First paint or theme swap: apply with the rest of the theme change.
      for (const name of keys) el.style.setProperty(name, tokens[name])
    } else {
      // Palette swap: one property per task keeps every restyle well under a frame.
      let i = 0
      const step = () => {
        if (i >= keys.length) { paletteTimer = null; return }
        const name = keys[i++]
        el.style.setProperty(name, tokens[name])
        paletteTimer = i < keys.length ? setTimeout(step, 0) : null
      }
      paletteTimer = setTimeout(step, 0)
    }
    if (paletteChanged) applied.palette = prefs.palette
  }
  const s = prefs.look
  const elev = String(s.elev / 2)
  if (applied.elev !== elev) { el.style.setProperty('--elev', elev); applied.elev = elev }
  const radius = (0.4 + (s.radius / 100) * 1.2).toFixed(3)
  if (applied.radius !== radius) { el.style.setProperty('--r-scale', radius); applied.radius = radius }
  const f = FONTS.find((x) => x.id === s.font) ?? FONTS[0]
  ensureFont(f.href)
  if (applied.font !== f.stack) { el.style.setProperty('--font-body', f.stack); applied.font = f.stack }
  const backdrop = s.backdrop ? 'on' : 'off'
  if (applied.backdrop !== backdrop) { el.dataset.backdrop = backdrop; applied.backdrop = backdrop }
  const meta = document.querySelector('meta[name="theme-color"]')
  const color = resolved === 'dark' ? '#121214' : '#FFFFFF'
  if (meta?.getAttribute('content') !== color) meta?.setAttribute('content', color)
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
