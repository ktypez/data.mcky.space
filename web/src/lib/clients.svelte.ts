/* Catalog store.
   1. Paint instantly from the IndexedDB snapshot of the last good load.
   2. Revalidate GET /api/clients?limit=all — the worker answers with a
      revision ETag + `no-cache`, so the browser's HTTP cache turns repeat
      loads into a ~200-byte 304.
   3. Writes upsert locally and revalidate in the background.
   4. Revalidate again when the tab comes back after a while, so edits made
      on another device show up without a manual reload. */
import type { ClientRow } from '@ledger/shared'
import { api } from './api'
import { auth } from './auth.svelte'
import { idbGet, idbSet } from './idb'
import { normalize, type Client } from './model'

const SNAPSHOT_KEY = 'clients:v1'
const STALE_AFTER_MS = 60_000

export const catalog = $state({
  list: [] as Client[],
  loading: true,
  error: null as string | null,
  /** true once data came from the network this session (not just cache). */
  fresh: false,
  /** true once the catalog in memory has admin-only notes. */
  hasAdminNotes: false,
})

let inflight: Promise<void> | null = null
let inflightAbort: AbortController | null = null
let lastFetch = 0

async function fetchAll(signal?: AbortSignal): Promise<void> {
  const admin = auth.signedIn
  const rows = await api<ClientRow[]>('/api/clients?limit=all', { signal, auth: admin })
  const list = (Array.isArray(rows) ? rows : []).map(normalize)
  catalog.list = list
  catalog.error = null
  catalog.fresh = true
  catalog.hasAdminNotes = admin
  lastFetch = Date.now()
  // Never let a public (notes-free) snapshot overwrite an admin one.
  if (admin || !catalog.hasAdminNotes) void idbSet(SNAPSHOT_KEY, rows)
}

/** First load: snapshot → network. `force` cancels any stalled load and re-runs. */
export function loadClients(force = false): Promise<void> {
  if (inflight) {
    if (!force) return inflight
    inflightAbort?.abort()
    inflight = null
  }
  if (catalog.fresh && !force) return Promise.resolve()
  const controller = new AbortController()
  inflightAbort = controller
  inflight = (async () => {
    if (!catalog.fresh && catalog.list.length === 0) {
      const snap = await idbGet<ClientRow[]>(SNAPSHOT_KEY)
      if (controller.signal.aborted) return
      if (Array.isArray(snap) && snap.length && !catalog.fresh) {
        catalog.list = snap.map(normalize)
        catalog.hasAdminNotes = snap.some((r) => typeof r.notes === 'string')
        catalog.loading = false
      }
    }
    if (catalog.list.length === 0) catalog.loading = true
    catalog.error = null
    try {
      await fetchAll(controller.signal)
    } catch (e) {
      if (controller.signal.aborted) return
      // Keep a cached list visible; only surface the error when empty.
      if (catalog.list.length === 0) catalog.error = e instanceof Error ? e.message : String(e)
    } finally {
      if (inflightAbort === controller) {
        catalog.loading = false
        inflight = null
        inflightAbort = null
      }
    }
  })()
  return inflight
}

/** Background revalidation — never flips loading/error. */
export async function refreshClients(): Promise<void> {
  if (inflight) return inflight
  try { await fetchAll() } catch { /* a later load will catch up */ }
}

/** Called after sign-in: upgrade a public catalog with admin-only notes. */
export function upgradeToAdmin(): void {
  if (auth.signedIn && (!catalog.hasAdminNotes || !catalog.fresh)) void refreshClients()
}

export function upsertClient(client: Client): void {
  if (catalog.hasAdminNotes) {
    const i = catalog.list.findIndex((c) => c.id === client.id)
    if (i >= 0) catalog.list[i] = client
    else catalog.list.unshift(client)
  } else {
    void refreshClients()
  }
}

export function removeClient(id: string): void {
  catalog.list = catalog.list.filter((c) => c.id !== id)
}

export function findClient(id: string | null | undefined): Client | undefined {
  return id ? catalog.list.find((c) => c.id === id) : undefined
}

export function startAutoRefresh(): () => void {
  const onVisible = () => {
    if (document.visibilityState === 'visible' && Date.now() - lastFetch > STALE_AFTER_MS) void refreshClients()
  }
  document.addEventListener('visibilitychange', onVisible)
  window.addEventListener('online', onVisible)
  return () => {
    document.removeEventListener('visibilitychange', onVisible)
    window.removeEventListener('online', onVisible)
  }
}
