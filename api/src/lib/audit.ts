import { lt } from 'drizzle-orm'
import { getDb, type Db } from '../db/client'
import { auditLog } from '../db/schema'
import { clientIp } from './auth'

export const AUDIT_RETENTION_DAYS = 90

export interface AuditEntry {
  action: string
  target?: string | null
  payload?: Record<string, unknown> | null
}

/** Audit insert as a batchable statement — committed with the mutation it
 *  describes (the old fire-and-forget insert could be dropped when the
 *  isolate finished the response before the promise settled). */
export function auditStmt(request: Request | null, entry: AuditEntry, db: Db = getDb()) {
  return db.insert(auditLog).values({
    id: crypto.randomUUID(),
    action: entry.action,
    target: entry.target ?? null,
    payload: entry.payload ?? null,
    ip: request ? clientIp(request) : null,
    createdAt: Date.now(),
  })
}

export async function purgeOldAuditLog(db: Db = getDb(), now = Date.now()): Promise<number> {
  const cutoff = now - AUDIT_RETENTION_DAYS * 86_400_000
  const result = await db.delete(auditLog).where(lt(auditLog.createdAt, cutoff))
  return result.meta.changes ?? 0
}
