/* Client view-model: API rows (ClientRow) are shaped once into `Client`
   so components never touch wire details. Filters/sorts/search mirror the
   previous ledger exactly. */
import type { ClientRow } from '@ledger/shared'
import { toNameArray } from '@ledger/shared'

export type Payment = 'day' | 'card' | null

export interface Client {
  id: string
  /** Display title: first shop name, else first customer name. */
  name: string
  /** First customer name. */
  customer: string
  names: string[]
  shopNames: string[]
  payment: Payment
  note: string
  photos: string[]
  branch: string
  address: string
  lat: number | null
  lng: number | null
  createdAt: number
  /** YYYY-MM-DD of updatedTs. */
  updatedAt: string
  updatedTs: number
}

const first = (v: unknown) => toNameArray(v)[0] ?? ''

export function badgeToPayment(badge: unknown): Payment {
  return badge === 'penpay' ? 'day' : badge === 'credit' ? 'card' : null
}
export function paymentToBadge(p: Payment): 'penpay' | 'credit' | null {
  return p === 'day' ? 'penpay' : p === 'card' ? 'credit' : null
}

export function normalize(row: Partial<ClientRow> | Record<string, unknown>): Client {
  const r = row as Partial<ClientRow>
  const ts = Number(r?.updatedAt) || 0
  return {
    id: String(r?.id ?? ''),
    name: first(r?.shopName) || first(r?.name) || '(ไม่มีชื่อ)',
    customer: first(r?.name),
    names: toNameArray(r?.name),
    shopNames: toNameArray(r?.shopName),
    payment: badgeToPayment(r?.badge),
    note: typeof r?.notes === 'string' && r.notes.trim() ? r.notes : '',
    photos: Array.isArray(r?.images) ? r.images.filter((x): x is string => typeof x === 'string' && !!x) : [],
    branch: typeof r?.branch === 'string' ? r.branch : '',
    address: typeof r?.address === 'string' ? r.address : '',
    lat: typeof r?.lat === 'number' ? r.lat : null,
    lng: typeof r?.lng === 'number' ? r.lng : null,
    createdAt: Number(r?.createdAt) || 0,
    updatedAt: ts ? new Date(ts).toISOString().slice(0, 10) : '',
    updatedTs: ts,
  }
}

export const PAYMENT = {
  day: { id: 'day', label: 'วางบิล', short: 'วางบิล', tone: 'ok' },
  card: { id: 'card', label: 'บัตรเครดิต', short: 'บัตร', tone: 'info' },
} as const

export type FilterId = 'all' | 'photo' | 'nophoto' | 'note' | 'recent' | 'day' | 'card'
export type SortId = 'recent' | 'name'

export interface FilterDef { id: FilterId; label: string; test: (c: Client, ctx: { recentCutoff: number }) => boolean }

export const FILTERS: FilterDef[] = [
  { id: 'all', label: 'ทั้งหมด', test: () => true },
  { id: 'photo', label: 'มีรูป', test: (c) => c.photos.length > 0 },
  { id: 'nophoto', label: 'ไม่มีรูป', test: (c) => c.photos.length === 0 },
  { id: 'note', label: 'มีโน้ต', test: (c) => !!c.note },
  { id: 'recent', label: 'ล่าสุด', test: (c, ctx) => c.updatedTs >= ctx.recentCutoff },
  { id: 'day', label: 'วางบิล', test: (c) => c.payment === 'day' },
  { id: 'card', label: 'บัตรเครดิต', test: (c) => c.payment === 'card' },
]

export const SORTS: { id: SortId; label: string; cmp: (a: Client, b: Client) => number }[] = [
  { id: 'recent', label: 'ล่าสุด', cmp: (a, b) => b.updatedTs - a.updatedTs },
  { id: 'name', label: 'ชื่อ', cmp: (a, b) => a.name.localeCompare(b.name, 'th') },
]

/** "Recent" = updated within 14 days of the newest record. */
export function recentCutoffOf(list: Client[]): number {
  const maxTs = list.reduce((m, c) => Math.max(m, c.updatedTs), 0)
  return maxTs - 14 * 24 * 3600 * 1000
}

export function counts(list: Client[]): Record<FilterId, number> {
  const ctx = { recentCutoff: recentCutoffOf(list) }
  const out = {} as Record<FilterId, number>
  for (const f of FILTERS) out[f.id] = 0
  for (const c of list) for (const f of FILTERS) if (f.test(c, ctx)) out[f.id]++
  return out
}

/* Search: customer + shop names (all aliases), note and branch. Tokens split
   on spaces and "+" — every token must match. "ข้าว + ไก่" ⇒ "ข้าวมันไก่". */
const searchCache = new WeakMap<Client, string>()
export function searchableText(c: Client): string {
  let text = searchCache.get(c)
  if (text === undefined) {
    text = [...c.names, ...c.shopNames, c.name, c.customer, c.note, c.branch]
      .filter((v) => typeof v === 'string' && v.trim())
      .join(' ')
      .toLowerCase()
    searchCache.set(c, text)
  }
  return text
}

export function tokenize(q: string): string[] {
  return q.trim().toLowerCase().split(/[\s+]+/).filter(Boolean)
}

export function query(list: Client[], { q = '', filter = 'all', sort = 'recent' }: { q?: string; filter?: FilterId; sort?: SortId } = {}): Client[] {
  const f = FILTERS.find((x) => x.id === filter) ?? FILTERS[0]
  const ctx = { recentCutoff: recentCutoffOf(list) }
  const tokens = tokenize(q)
  const result = list.filter((c) => {
    if (!f.test(c, ctx)) return false
    if (!tokens.length) return true
    const text = searchableText(c)
    return tokens.every((t) => text.includes(t))
  })
  const s = SORTS.find((x) => x.id === sort) ?? SORTS[0]
  return result.sort(s.cmp)
}

/* Ledger view bar: one segmented control for sort + the common filters.
   Filter views list newest first. */
export type ViewId = 'recent' | 'name' | 'photo' | 'nophoto' | 'card'
export const VIEWS: { id: ViewId; label: string; filter: FilterId; sort: SortId }[] = [
  { id: 'recent', label: 'ล่าสุด', filter: 'all', sort: 'recent' },
  { id: 'name', label: 'ชื่อ', filter: 'all', sort: 'name' },
  { id: 'photo', label: 'มีรูป', filter: 'photo', sort: 'recent' },
  { id: 'nophoto', label: 'ไม่มีรูป', filter: 'nophoto', sort: 'recent' },
  { id: 'card', label: 'บัตรเครดิต', filter: 'card', sort: 'recent' },
]
export function viewQuery(view: ViewId): { filter: FilterId; sort: SortId } {
  const v = VIEWS.find((x) => x.id === view) ?? VIEWS[0]
  return { filter: v.filter, sort: v.sort }
}
