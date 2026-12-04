/* Minimal IndexedDB key/value store (no dependency). Used to paint the
   last-known catalog instantly on reload while the network revalidates. */
const DB = 'data-ledger'
const STORE = 'kv'

let dbp: Promise<IDBDatabase> | null = null
function open(): Promise<IDBDatabase> {
  return (dbp ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  }))
}

function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then((db) => new Promise<T>((resolve, reject) => {
    const req = fn(db.transaction(STORE, mode).objectStore(STORE))
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  }))
}

export async function idbGet<T>(key: string): Promise<T | undefined> {
  try { return await tx<T>('readonly', (s) => s.get(key) as IDBRequest<T>) } catch { return undefined }
}

export async function idbSet(key: string, value: unknown): Promise<void> {
  try { await tx('readwrite', (s) => s.put(value, key)) } catch { /* private mode / quota */ }
}
