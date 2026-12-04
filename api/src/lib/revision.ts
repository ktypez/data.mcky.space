import { eq, sql } from 'drizzle-orm'
import { getDb, type Db } from '../db/client'
import { settings } from '../db/schema'

// Catalog revision counter — backs the `rev-N` ETags in http-cache.ts so a
// revalidation costs one indexed settings-row read instead of a full scan.
export const REV_KEY = 'meta:v1:clients_rev'

/** Current revision, or -1 when unreadable (callers then skip ETags). */
export async function readClientsRev(db: Db = getDb()): Promise<number> {
  try {
    const [row] = await db.select({ value: settings.value }).from(settings).where(eq(settings.key, REV_KEY))
    const rev = Number(row?.value)
    return Number.isSafeInteger(rev) && rev >= 0 ? rev : -1
  } catch {
    return -1
  }
}

/** Statement that bumps the revision — always batched with the mutation. */
export function bumpClientsRevStmt(db: Db = getDb()) {
  return db
    .insert(settings)
    .values({ key: REV_KEY, value: '1' })
    .onConflictDoUpdate({
      target: settings.key,
      set: { value: sql`CAST(${settings.value} AS INTEGER) + 1` },
    })
}

// A conditional GET reads the revision in onBeforeHandle and the 200 path
// needs it again in mapResponse; memoise per Request so it is read once.
const revByRequest = new WeakMap<Request, Promise<number>>()
export function clientsRevFor(request: Request): Promise<number> {
  let rev = revByRequest.get(request)
  if (!rev) {
    rev = readClientsRev()
    revByRequest.set(request, rev)
  }
  return rev
}
