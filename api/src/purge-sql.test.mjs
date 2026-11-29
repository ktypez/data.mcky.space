import test from 'node:test'
import assert from 'node:assert/strict'
import { SQLiteSyncDialect, sqliteTable, text } from 'drizzle-orm/sqlite-core'
import { inArray, sql } from 'drizzle-orm'

// Regression guard for the production bug in purgeExpiredTrash: Drizzle's
// sql`key IN (${array})` expands the array to (?, ?) already, so the extra
// parentheses produced `key IN ((?, ?))` — rejected by D1 as
// "row value misused". `inArray` emits the correct `key in (?, ?)`.
const settings = sqliteTable('settings', { key: text('key').primaryKey() })
const dialect = new SQLiteSyncDialect()

test('inArray produces a flat IN list', () => {
  const q = dialect.sqlToQuery(inArray(settings.key, ['trash:v1:a', 'trash:v1:b']))
  assert.equal(q.sql, '"settings"."key" in (?, ?)')
  assert.deepEqual(q.params, ['trash:v1:a', 'trash:v1:b'])
})

test('the old hand-parenthesised SQL produced a nested list', () => {
  const q = dialect.sqlToQuery(sql`${settings.key} IN (${['a', 'b']})`)
  assert.equal(q.sql, '"settings"."key" IN ((?, ?))')
  assert.deepEqual(q.params, ['a', 'b'])
})
