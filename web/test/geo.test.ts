import { describe, expect, it } from 'vitest'
import { parseCoords, parsePlusCode, parseLocation, plusCode, CENTER } from '../src/lib/geo'

describe('geo', () => {
  it('parses coordinate pairs and map links', () => {
    expect(parseCoords('16.4322, 102.8236')).toEqual({ lat: 16.4322, lng: 102.8236 })
    expect(parseCoords('16.4322 102.8236')).toEqual({ lat: 16.4322, lng: 102.8236 })
    expect(parseCoords('https://maps.google.com/?q=13.75,100.5')).toEqual({ lat: 13.75, lng: 100.5 })
    expect(parseCoords('hello')).toBeNull()
    expect(parseCoords('200, 500')).toBeNull()
  })
  it('round-trips plus codes', () => {
    const code = plusCode(CENTER.lat, CENTER.lng)
    const back = parsePlusCode(code)!
    expect(Math.abs(back.lat - CENTER.lat)).toBeLessThan(0.001)
    expect(Math.abs(back.lng - CENTER.lng)).toBeLessThan(0.001)
    // Short code recovered against the reference point.
    const short = parseLocation(code.slice(4))!
    expect(Math.abs(short.lat - CENTER.lat)).toBeLessThan(0.001)
  })
})
