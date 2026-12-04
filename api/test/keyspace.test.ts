import { describe, expect, it } from 'vitest'
import { SQLiteSyncDialect } from 'drizzle-orm/sqlite-core'
import { inArray, sql } from 'drizzle-orm'
import { settings } from '../src/db/schema'
import { keyPrefix } from '../src/lib/keyspace'

const dialect = new SQLiteSyncDialect()

describe('keyPrefix', () => {
  it('emits an index-friendly range instead of LIKE', () => {
    const q = dialect.sqlToQuery(keyPrefix('trash:v1:'))
    expect(q.sql).toBe('("settings"."key" >= ? and "settings"."key" < ?)')
    expect(q.params).toEqual(['trash:v1:', 'trash:v1;'])
  })
})

// Regression guard for the old purgeExpiredTrash bug: sql`key IN (${array})`
// expanded to `IN ((?, ?))`, which D1 rejects as "row value misused".
describe('IN lists', () => {
  it('inArray produces a flat list', () => {
    const q = dialect.sqlToQuery(inArray(settings.key, ['a', 'b']))
    expect(q.sql).toBe('"settings"."key" in (?, ?)')
  })
  it('the hand-parenthesised form nests', () => {
    expect(dialect.sqlToQuery(sql`${settings.key} IN (${['a', 'b']})`).sql).toBe('"settings"."key" IN ((?, ?))')
  })
})
