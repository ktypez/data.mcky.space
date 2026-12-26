import { describe, expect, it } from 'vitest'
import type { ClientDbRow } from '../src/db/schema'
import { rowClip } from '../src/lib/clip'

const base: Pick<ClientDbRow, 'name' | 'shopName' | 'branch' | 'address' | 'lat' | 'lng'> = {
  name: '["สมชาย","สมหญิง"]',
  shopName: '["ร้าน ข้าวมันไก่"]',
  branch: 'สาขา: บางนา',
  address: '1/2 ถนนสุขุมวิท',
  lat: 13.7,
  lng: 100.5,
}

describe('rowClip', () => {
  it('renders the legacy clipboard format from raw DB columns', () => {
    expect(rowClip(base)).toBe([
      '👤 : สมชาย', '👤 : สมหญิง', '🏠 : ข้าวมันไก่', 'สาขา : บางนา',
      'ที่อยู่ : 1/2 ถนนสุขุมวิท', 'แผนที่ : https://maps.google.com/?q=13.7,100.5',
    ].join('\n'))
  })

  it('uses only customer names when there is no shop (no duplicate)', () => {
    const text = rowClip({ ...base, shopName: '[]', branch: '', address: '' })
    expect(text).toBe('👤 : สมชาย\n👤 : สมหญิง\nแผนที่ : https://maps.google.com/?q=13.7,100.5')
  })

  it('uses only shop names when there is no customer', () => {
    expect(rowClip({ ...base, name: '[]', branch: '', address: '', lat: null, lng: null }))
      .toBe('🏠 : ข้าวมันไก่')
  })

  it('omits the map line without both coordinates', () => {
    expect(rowClip({ ...base, shopName: '[]', branch: '', address: '', lat: null, lng: null }))
      .toBe('👤 : สมชาย\n👤 : สมหญิง')
  })
})
