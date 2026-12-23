import { describe, expect, it } from 'vitest'
import type { ClientDbRow } from '../src/db/schema'
import { toClientRow } from '../src/lib/normalize'

const row: ClientDbRow = {
  id: 'abc',
  name: '["สมชาย"]',
  shopName: '["ร้านข้าวมันไก่"]',
  branch: '',
  address: '1 ถนนสุขุมวิท',
  lat: 13.7,
  lng: 100.5,
  images: [],
  badge: null,
  notes: 'โทร 081-234-5678',
  createdAt: 1,
  updatedAt: 2,
}

describe('toClientRow notes visibility', () => {
  it('hides notes from public callers', () => {
    expect(toClientRow(row).notes).toBeNull()
    expect(toClientRow(row, false).notes).toBeNull()
  })
  it('includes notes for admins', () => {
    expect(toClientRow(row, true).notes).toBe('โทร 081-234-5678')
  })
})
