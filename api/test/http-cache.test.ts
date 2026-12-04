import { describe, expect, it } from 'vitest'
import { clientDataEtag, etagMatches, isClientsReadPath, revEtag } from '../src/lib/http-cache'

describe('isClientsReadPath', () => {
  it.each([
    ['/api/clients', true], ['/api/clients/list', true], ['/api/clients/map', true],
    ['/api/clients/abc123', true], ['/api/clients/trash', false], ['/api/clients/count', false],
    ['/api/clients/search', false], ['/api/clients/a/b', false], ['/api/audit', false],
  ])('%s → %s', (path, expected) => {
    expect(isClientsReadPath('GET', path)).toBe(expected)
  })
  it('never applies to writes', () => {
    expect(isClientsReadPath('PUT', '/api/clients/abc')).toBe(false)
  })
})

describe('etags', () => {
  it('suffixes the list contract', () => {
    expect(clientDataEtag('/api/clients', 7)).toBe('"rev-7"')
    expect(clientDataEtag('/api/clients/list', 7)).toBe('"rev-7-list-notes-v2"')
    expect(revEtag(0)).toBe('"rev-0"')
  })
  it('matches weak, listed and wildcard validators', () => {
    expect(etagMatches('W/"rev-3"', '"rev-3"')).toBe(true)
    expect(etagMatches('"rev-1", "rev-3"', '"rev-3"')).toBe(true)
    expect(etagMatches('*', '"rev-3"')).toBe(true)
    expect(etagMatches('"rev-2"', '"rev-3"')).toBe(false)
    expect(etagMatches(null, '"rev-3"')).toBe(false)
  })
})
