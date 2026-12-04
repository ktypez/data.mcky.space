import { describe, expect, it } from 'vitest'
import { clientClip, fmtDate, fmtDateFull, branchValue, fmtBytes } from '../src/lib/format'
import { shopValues, personValues, joinNames } from '../src/lib/names'

describe('clientClip', () => {
  it('matches the legacy clipboard format', () => {
    const text = clientClip({ names: ['สมชาย', 'สมหญิง'], customer: 'สมชาย', shopNames: ['ร้าน ข้าวมันไก่'], name: 'ร้าน ข้าวมันไก่', branch: 'สาขา: บางนา', address: '1/2 ถนนสุขุมวิท', lat: 13.7, lng: 100.5 })
    expect(text).toBe([
      '👤 : สมชาย', '👤 : สมหญิง', '🏠 : ข้าวมันไก่', 'สาขา : บางนา', 'ที่อยู่ : 1/2 ถนนสุขุมวิท', 'แผนที่ : https://maps.google.com/?q=13.7,100.5',
    ].join('\n'))
  })
  it('skips empty parts', () => {
    expect(clientClip({ names: [], customer: '', shopNames: [], name: 'X', branch: '', address: '', lat: null, lng: null })).toBe('🏠 : X')
  })
})

describe('dates and sizes', () => {
  it('formats Thai dates', () => {
    expect(fmtDate('2026-12-04')).toBe('4 ธ.ค.')
    expect(fmtDateFull('2026-01-15')).toBe('15 ม.ค. 2569')
    expect(fmtDate('')).toBe('—')
  })
  it('strips labels and formats bytes', () => {
    expect(branchValue('สาขา บางนา')).toBe('บางนา')
    expect(fmtBytes(512)).toBe('512 B')
    expect(fmtBytes(2048)).toBe('2.0 KB')
    expect(fmtBytes(3 * 1024 * 1024)).toBe('3.0 MB')
  })
})

describe('names', () => {
  it('promotes the first customer when there is no shop', () => {
    expect(shopValues({ names: ['A', 'B'], shopNames: [] })).toEqual(['A'])
    expect(personValues({ names: ['A', 'B'], shopNames: [] })).toEqual(['B'])
    expect(personValues({ names: ['A'], shopNames: ['S'] })).toEqual(['A'])
    expect(joinNames(['a', 'b'])).toBe('a / b')
  })
})
