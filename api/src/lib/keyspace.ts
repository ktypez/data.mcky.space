import { and, gte, lt, type SQL } from 'drizzle-orm'
import { settings } from '../db/schema'

/**
 * Prefix scan over the settings primary key as a RANGE (`key >= p AND
 * key < p+1`). SQLite's LIKE is case-insensitive, so `LIKE 'trash:v1:%'`
 * cannot use the TEXT primary-key index and scanned the whole table
 * (including every idempotency record). The range form is an index seek.
 */
export function keyPrefix(prefix: string): SQL {
  const last = prefix.charCodeAt(prefix.length - 1)
  const upper = prefix.slice(0, -1) + String.fromCharCode(last + 1)
  return and(gte(settings.key, prefix), lt(settings.key, upper))!
}

export const TRASH_PREFIX = 'trash:v1:'
export const trashKey = (id: string) => `${TRASH_PREFIX}${id}`

export const IDEM_V1_PREFIX = 'idem:v1:'
export const IDEM_V2_PREFIX = 'idem:v2:'
