import { describe, expect, it } from 'vitest'
import { decodeDataUrl } from '../src/lib/base64'
import { isAllowedOrigin } from '../src/lib/cors'
import { hitRateLimit, resetRateLimit } from '../src/lib/rate-limit'

describe('decodeDataUrl', () => {
  it('decodes bytes and maps jpeg → jpg', () => {
    const d = decodeDataUrl(`data:image/jpeg;base64,${btoa('hey')}`)!
    expect(d.ext).toBe('jpg')
    expect(d.contentType).toBe('image/jpeg')
    expect(new TextDecoder().decode(d.bytes)).toBe('hey')
  })
  it('rejects malformed input', () => {
    expect(decodeDataUrl('data:text/plain;base64,AAAA')).toBeNull()
    expect(decodeDataUrl('data:image/png;base64,***')).toBeNull()
  })
})

describe('isAllowedOrigin', () => {
  it.each([
    ['https://data.mcky.space', true],
    ['https://data-mcky-space.pages.dev', true],
    ['https://feature-x.data-mcky-space.pages.dev', true],
    ['https://evil.com', false],
    ['https://data-mcky-space.pages.dev.evil.com', false],
    ['http://data.mcky.space', false],
    [null, false],
  ])('%s → %s', (origin, ok) => expect(isAllowedOrigin(origin)).toBe(ok))
})

describe('hitRateLimit', () => {
  it('allows 60 requests per window then blocks', () => {
    resetRateLimit()
    const now = 1_000
    for (let i = 0; i < 60; i++) expect(hitRateLimit('ip', now)).toBe(false)
    expect(hitRateLimit('ip', now)).toBe(true)
    expect(hitRateLimit('ip', now + 60_001)).toBe(false)
  })
})
