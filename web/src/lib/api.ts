/* Thin fetch layer. Dev goes through the Vite proxy (`/api`); production
   talks to the worker directly (the worker allows data.mcky.space and
   Pages preview origins). */
import { getToken } from './auth.svelte'

export const API_BASE = import.meta.env.DEV ? '' : (import.meta.env.VITE_API_BASE || 'https://data-api.fall3n.workers.dev')

export class ApiError extends Error {
  constructor(message: string, readonly status: number) { super(message) }
}

interface RequestOpts {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  /** Attach the bearer token when the caller needs admin-only fields. */
  auth?: boolean
  /** Sent as Idempotency-Key so a retried write is applied once. */
  idempotencyKey?: string
  signal?: AbortSignal
  timeoutMs?: number
}

const DEFAULT_TIMEOUT_MS = 15_000

export async function api<T>(path: string, opts: RequestOpts = {}): Promise<T> {
  const headers: Record<string, string> = {}
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json'
  if (opts.auth) {
    const token = await getToken()
    if (!token) throw new ApiError('เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่', 401)
    headers.Authorization = `Bearer ${token}`
  }
  if (opts.idempotencyKey) headers['Idempotency-Key'] = opts.idempotencyKey

  const controller = new AbortController()
  let timedOut = false
  const onExternalAbort = () => controller.abort(opts.signal?.reason)
  if (opts.signal) {
    if (opts.signal.aborted) controller.abort(opts.signal.reason)
    else opts.signal.addEventListener('abort', onExternalAbort, { once: true })
  }
  const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const timer = timeoutMs > 0 ? setTimeout(() => { timedOut = true; controller.abort() }, timeoutMs) : null

  let res: Response
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: opts.method ?? 'GET',
      headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      signal: controller.signal,
    })
  } catch (e) {
    if (timedOut) throw new ApiError('การเชื่อมต่อหมดเวลา กรุณาลองใหม่', 408)
    throw e
  } finally {
    if (timer) clearTimeout(timer)
    opts.signal?.removeEventListener('abort', onExternalAbort)
  }

  let data: unknown = null
  try { data = await res.json() } catch { /* empty body */ }
  if (!res.ok) {
    const msg = (data as { error?: string } | null)?.error || `HTTP ${res.status}`
    throw new ApiError(msg, res.status)
  }
  return data as T
}

export const newKey = () => (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`)
