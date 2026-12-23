import { describe, expect, it } from 'vitest'
import { normalize, query, counts, tokenize, recentCutoffOf } from '../src/lib/model'

const DAY = 86_400_000
const now = Date.UTC(2026, 11, 4)
const rows = [
  { id: 'a', name: ['สมชาย'], shopName: ['ข้าวมันไก่ป้าแดง'], branch: 'สาขา 1', images: ['https://x/a.jpg'], notes: 'โทรก่อน', updatedAt: now, createdAt: now - 10 * DAY },
  { id: 'b', name: ['Alice'], shopName: [], branch: '', images: [], notes: null, updatedAt: now - 20 * DAY, createdAt: now - 30 * DAY },
  { id: 'c', name: 'Bob', shopName: 'ร้านส้มตำ', images: [], updatedAt: now - 2 * DAY, createdAt: now - 3 * DAY },
].map(normalize)

describe('normalize', () => {
  it('shapes API rows', () => {
    const [a, b, c] = rows
    expect(a).toMatchObject({ id: 'a', name: 'ข้าวมันไก่ป้าแดง', customer: 'สมชาย', note: 'โทรก่อน', photos: ['https://x/a.jpg'] })
    expect(a.updatedAt).toBe('2026-12-04')
    expect(b).toMatchObject({ name: 'Alice', note: '', photos: [] })
    expect(c.names).toEqual(['Bob'])
    expect(c.shopNames).toEqual(['ร้านส้มตำ'])
  })
  it('survives junk', () => {
    const n = normalize({})
    expect(n.name).toBe('(ไม่มีชื่อ)')
    expect(n.lat).toBeNull()
    expect(n.updatedAt).toBe('')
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
    expect(query(rows, { filter: 'note' }).map((c) => c.id)).toEqual(['a'])
    expect(query(rows, { filter: 'recent' }).map((c) => c.id)).toEqual(['a', 'c'])
  })
  it('counts every filter', () => {
    expect(counts(rows)).toEqual({ all: 3, photo: 1, nophoto: 2, note: 1, recent: 2 })
    expect(recentCutoffOf(rows)).toBe(now - 14 * DAY)
  })
})

describe('views', () => {
  it('maps each view to a filter + sort', async () => {
    const { VIEWS, viewQuery } = await import('../src/lib/model')
    expect(VIEWS.map((v) => v.label)).toEqual(['ล่าสุด', 'ชื่อ', 'มีรูป', 'ไม่มีรูป'])
    expect(viewQuery('name')).toEqual({ filter: 'all', sort: 'name' })
    expect(query(rows, viewQuery('nophoto')).map((c) => c.id)).toEqual(['c', 'b'])
  })
})
