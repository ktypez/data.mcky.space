import { describe, expect, it } from 'vitest'
import { toNameArray, thumbUrl } from '@ledger/shared'
import { clientColumns, likeContains, normalizeCoords, roundCoord, sanitizeImages, serializeNames } from '../src/lib/normalize'

describe('names', () => {
  it('accepts arrays, JSON strings and legacy plain strings', () => {
    expect(toNameArray(['a', ' ', 'b', 3])).toEqual(['a', 'b'])
    expect(toNameArray('["x","y"]')).toEqual(['x', 'y'])
    expect(toNameArray('ร้าน A')).toEqual(['ร้าน A'])
    expect(toNameArray('  ')).toEqual([])
    expect(toNameArray(null)).toEqual([])
    expect(serializeNames('solo')).toBe('["solo"]')
  })
})

describe('coords', () => {
  it('rounds to 5 decimals and rejects out-of-range pairs', () => {
    expect(roundCoord(16.123456789)).toBe(16.12346)
    expect(roundCoord(Number.NaN)).toBeNull()
    expect(normalizeCoords(91, 10)).toEqual({ lat: null, lng: null })
    expect(normalizeCoords('16', 102)).toEqual({ lat: null, lng: null })
    expect(normalizeCoords(16.4, 102.8)).toEqual({ lat: 16.4, lng: 102.8 })
  })
})

describe('clientColumns', () => {
  it('normalises a tolerant payload', () => {
    const c = clientColumns({ name: 'n', shopName: ['s', ''], branch: '  b ', lat: 1, lng: 2, images: ['data:image/png;base64,AA', 'https://r2/x.jpg', 5], badge: 3, notes: 'hi' })
    expect(c).toEqual({ name: '["n"]', shopName: '["s"]', branch: 'b', address: '', lat: 1, lng: 2, images: ['https://r2/x.jpg'], badge: null, notes: 'hi' })
  })
  it('never stores base64 blobs as image URLs', () => {
    expect(sanitizeImages(['data:image/jpeg;base64,AAAA'])).toEqual([])
  })
})

describe('likeContains', () => {
  it('escapes wildcards', () => {
    expect(likeContains('50%_off\\')).toBe('%50\\%\\_off\\\\%')
  })
})

describe('thumbUrl', () => {
  it('derives the R2 thumbnail key', () => {
    expect(thumbUrl('https://pub.r2.dev/clients/abc/123-0-xyz.png')).toBe('https://pub.r2.dev/clients/abc/t/123-0-xyz.jpg')
    expect(thumbUrl('https://elsewhere.com/a.jpg')).toBeNull()
    expect(thumbUrl(null)).toBeNull()
  })
})
