import { env } from 'cloudflare:workers'
import { drizzle } from 'drizzle-orm/d1'
import * as schema from './schema'

function create() {
  return drizzle(env.DB, { schema })
}

export type Db = ReturnType<typeof create>

// One drizzle handle per isolate — construction is cheap but not free, and
// D1 needs no per-request setup.
let db: Db | null = null
export function getDb(): Db {
  return (db ??= create())
}

/** A single statement that can be passed to `db.batch([...])`. */
export type BatchItem = Parameters<Db['batch']>[0][number]

/**
 * Run statements as one D1 batch: a single network round trip, executed
 * atomically (D1 wraps a batch in an implicit transaction). Every write path
 * groups its mutation + revision bump + audit row + idempotency record here,
 * so a failure can never leave half of them applied.
 */
export async function runBatch(items: BatchItem[]): Promise<void> {
  if (items.length === 0) return
  const [first, ...rest] = items
  await getDb().batch([first, ...rest])
}
