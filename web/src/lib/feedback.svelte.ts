/* Toasts + confirmation bursts (bursts respect Settings → effects and
   prefers-reduced-motion). */
import { prefs } from './prefs.svelte'

export type Tone = 'default' | 'ok' | 'warn' | 'info' | 'danger'

export interface Toast { id: number; message: string; tone: Tone; icon: string | null }
export interface Burst { id: number; x: number; y: number; tone: Tone; size: number; still: boolean }

export const toasts: Toast[] = $state([])
export const bursts: Burst[] = $state([])
let seq = 0
const burstedEvents = new WeakSet<Event>()

export function toast(message: string, opts: { tone?: Tone; icon?: string; ttl?: number } = {}): number {
  const t: Toast = { id: ++seq, message, tone: opts.tone ?? 'default', icon: opts.icon ?? null }
  const ttl = opts.ttl ?? 2600
  setTimeout(() => {
    toasts.push(t)
    if (toasts.length > 4) toasts.shift()
    if (ttl > 0) setTimeout(() => dismissToast(t.id), ttl)
  }, 0)
  return t.id
}

export function dismissToast(id: number): void {
  const i = toasts.findIndex((t) => t.id === id)
  if (i >= 0) toasts.splice(i, 1)
}

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function burstAt(e: Event | null | undefined, opts: { tone?: Tone; size?: number } = {}): void {
  if (!prefs.look.effects) return
  if (e && burstedEvents.has(e)) return
  const current = e?.currentTarget as Node | null
  const el = (current?.nodeType === 1 ? current : e?.target) as Element | null
  if (!el || typeof el.getBoundingClientRect !== 'function') return
  if (e) burstedEvents.add(e)
  const pointer = e && 'clientX' in e && 'clientY' in e ? e as MouseEvent : null
  const hasPointerPosition = !!pointer && (pointer.clientX !== 0 || pointer.clientY !== 0)
  let x = 0, y = 0
  if (hasPointerPosition) {
    x = pointer!.clientX
    y = pointer!.clientY
  } else {
    const r = el.getBoundingClientRect()
    x = r.left + r.width / 2
    y = r.top + r.height / 2
  }
  const b: Burst = {
    id: ++seq,
    x,
    y,
    tone: opts.tone ?? 'default',
    size: opts.size ?? 44,
    still: reduced(),
  }
  // Keep the click task short: mount the decorative burst in its own task.
  setTimeout(() => {
    bursts.push(b)
    setTimeout(() => {
      const i = bursts.findIndex((z) => z.id === b.id)
      if (i >= 0) bursts.splice(i, 1)
    }, 560)
  }, 0)
}
