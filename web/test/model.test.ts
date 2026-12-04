import { describe, expect, it } from 'vitest'
import { normalize, query, counts, tokenize, badgeToPayment, paymentToBadge, recentCutoffOf } from '../src/lib/model'

const DAY = 86_400_000
const now = Date.UTC(2026, 11, 4)
const rows = [
  { id: 'a', name: ['สมชาย'], shopName: ['ข้าวมันไก่ป้าแดง'], branch: 'สาขา 1', images: ['https://x/a.jpg'], badge: 'penpay', notes: 'โทรก่อน', updatedAt: now, createdAt: now - 10 * DAY },
  { id: 'b', name: ['Alice'], shopName: [], branch: '', images: [], badge: 'credit', notes: null, updatedAt: now - 20 * DAY, createdAt: now - 30 * DAY },
  { id: 'c', name: 'Bob', shopName: 'ร้านส้มตำ', images: [], badge: null, updatedAt: now - 2 * DAY, createdAt: now - 3 * DAY },
].map(normalize)

describe('normalize', () => {
  it('shapes API rows', () => {
    const [a, b, c] = rows
    expect(a).toMatchObject({ id: 'a', name: 'ข้าวมันไก่ป้าแดง', customer: 'สมชาย', payment: 'day', note: 'โทรก่อน', photos: ['https://x/a.jpg'] })
    expect(a.updatedAt).toBe('2026-12-04')
    expect(b).toMatchObject({ name: 'Alice', payment: 'card', note: '', photos: [] })
    expect(c.names).toEqual(['Bob'])
    expect(c.shopNames).toEqual(['ร้านส้มตำ'])
  })
  it('survives junk', () => {
    const n = normalize({})
    expect(n.name).toBe('(ไม่มีชื่อ)')
    expect(n.lat).toBeNull()
    expect(n.updatedAt).toBe('')
  })
  it('maps badges both ways', () => {
    expect(badgeToPayment('penpay')).toBe('day')
    expect(badgeToPayment('credit')).toBe('card')
    expect(badgeToPayment('x')).toBeNull()
    expect(paymentToBadge('day')).toBe('penpay')
    expect(paymentToBadge(null)).toBeNull()
  })
})

describe('query', () => {
  it('tokenizes on spaces and +', () => {
    expect(tokenize('  ข้าว + ไก่  ')).toEqual(['ข้าว', 'ไก่'])
  })
  it('matches every token across names, shops, notes and branch', () => {
    expect(query(rows, { q: 'ข้าว + ไก่' }).map((c) => c.id)).toEqual(['a'])
    expect(query(rows, { q: 'โทร' }).map((c) => c.id)).toEqual(['a'])
    expect(query(rows, { q: 'alice' }).map((c) => c.id)).toEqual(['b'])
    expect(query(rows, { q: 'nothing' })).toEqual([])
  })
  it('filters and sorts', () => {
    expect(query(rows).map((c) => c.id)).toEqual(['a', 'c', 'b'])
    const byName = query(rows, { sort: 'name' }).map((c) => c.name)
    expect(byName).toEqual([...byName].sort((x, y) => x.localeCompare(y, 'th')))
    expect(byName).toHaveLength(3)
    expect(query(rows, { filter: 'photo' }).map((c) => c.id)).toEqual(['a'])
    expect(query(rows, { filter: 'card' }).map((c) => c.id)).toEqual(['b'])
    expect(query(rows, { filter: 'recent' }).map((c) => c.id)).toEqual(['a', 'c'])
  })
  it('counts every filter', () => {
    expect(counts(rows)).toEqual({ all: 3, photo: 1, nophoto: 2, note: 1, recent: 2, day: 1, card: 1 })
    expect(recentCutoffOf(rows)).toBe(now - 14 * DAY)
  })
})

describe('views', () => {
  it('maps each view to a filter + sort', async () => {
    const { VIEWS, viewQuery } = await import('../src/lib/model')
    expect(VIEWS.map((v) => v.label)).toEqual(['ล่าสุด', 'ชื่อ', 'มีรูป', 'ไม่มีรูป', 'บัตรเครดิต'])
    expect(viewQuery('name')).toEqual({ filter: 'all', sort: 'name' })
    expect(viewQuery('card')).toEqual({ filter: 'card', sort: 'recent' })
    expect(query(rows, viewQuery('nophoto')).map((c) => c.id)).toEqual(['c', 'b'])
  })
})
