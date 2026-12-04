import { eq } from 'drizzle-orm'
import { getDb, type Db } from '../db/client'
import { settings } from '../db/schema'
import { purgeOldAuditLog } from '../lib/audit'
import { purgeIdempotency } from '../lib/idempotency'
import { purgeExpiredTrash } from './trash'

const MARKER = 'maintenance:last'
const INTERVAL = 24 * 3600_000

export interface MaintenanceReport {
  trash: number
  audit: number
  idempotency: number
  failed: string[]
}

/** Purge expired trash, old audit rows and stale idempotency records.
 *  The marker only advances when every step succeeded, so a failing purge
 *  retries on the next run instead of hiding for a day. */
export async function runMaintenance(db: Db = getDb()): Promise<MaintenanceReport> {
  const report: MaintenanceReport = { trash: 0, audit: 0, idempotency: 0, failed: [] }
  const steps: [keyof Omit<MaintenanceReport, 'failed'>, () => Promise<number>][] = [
    ['trash', () => purgeExpiredTrash(db)],
    ['audit', () => purgeOldAuditLog(db)],
    ['idempotency', () => purgeIdempotency(db)],
  ]
  for (const [name, step] of steps) {
    try { report[name] = await step() }
    catch (e) { report.failed.push(name); console.error(`[maintenance] ${name} failed`, e) }
  }
  if (report.failed.length === 0) {
    const now = String(Date.now())
    await db.insert(settings).values({ key: MARKER, value: now })
      .onConflictDoUpdate({ target: settings.key, set: { value: now } })
  }
  return report
}

/** Fallback for the cron trigger: run at most once a day from a request. */
export async function maybeDailyMaintenance(db: Db = getDb()): Promise<void> {
  try {
    const [row] = await db.select({ value: settings.value }).from(settings).where(eq(settings.key, MARKER))
    if (Date.now() - (Number(row?.value) || 0) < INTERVAL) return
    await runMaintenance(db)
  } catch (e) {
    console.error('[maintenance] failed', e)
  }
}
