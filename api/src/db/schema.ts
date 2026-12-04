import { sqliteTable, text, integer, real, index } from 'drizzle-orm/sqlite-core'

// Mirrors production D1 (ezzylist-db) exactly — see api/migrations/0000_baseline.sql.

export const clients = sqliteTable('clients', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  shopName: text('shop_name').notNull(),
  branch: text('branch').notNull().default(''),
  address: text('address').notNull(),
  lat: real('lat'),
  lng: real('lng'),
  images: text('images', { mode: 'json' }).$type<string[]>().notNull().default([]),
  badge: text('badge'),
  notes: text('notes'),
  createdAt: integer('created_at', { mode: 'number' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'number' }).notNull(),
}, (table) => [
  index('clients_updated_at_idx').on(table.updatedAt),
])

/** Key/value store: trash snapshots, idempotency replays, counters, theme. */
export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
})

export const auditLog = sqliteTable('audit_log', {
  id: text('id').primaryKey(),
  actor: text('actor'),
  action: text('action').notNull(),
  target: text('target'),
  payload: text('payload', { mode: 'json' }).$type<Record<string, unknown>>(),
  ip: text('ip'),
  createdAt: integer('created_at', { mode: 'number' }).notNull(),
}, (table) => [
  index('audit_log_created_at_idx').on(table.createdAt),
])

export type ClientDbRow = typeof clients.$inferSelect
export type ClientDbInsert = typeof clients.$inferInsert
