import { Elysia, t, status } from 'elysia'
import { cors } from '@elysiajs/cors'
import { openapi } from '@elysiajs/openapi'
import { CloudflareAdapter } from 'elysia/adapter/cloudflare-worker'
import { desc, eq } from 'drizzle-orm'
import { getDb, runBatch } from './db/client'
import { auditLog, settings } from './db/schema'
import { auditStmt } from './lib/audit'
import { clientIp, isAdmin } from './lib/auth'
import { corsHeaders, isAllowedOrigin } from './lib/cors'
import { REVALIDATE, clientDataEtag, etagMatches, isClientsReadPath, notModified } from './lib/http-cache'
import { toClientRow } from './lib/normalize'
import { hitRateLimit } from './lib/rate-limit'
import { clientsRevFor } from './lib/revision'
import {
  ClientInputShape, ClientListItemShape, ClientMapShape, ClientShape, ErrorShape, OkShape,
  RawClientShape, THEME_IDS,
} from './models'
import {
  countClients, createClient, findClientForClip, getClient, listClients, listLite, mapPoints, searchClients,
  softDeleteClient, updateClient, type Result,
} from './services/clients'
import { rowClip } from './lib/clip'
import { cachedByRevision } from './services/edge-cache'
import { maybeDailyMaintenance, runMaintenance } from './services/maintenance'
import { handlePhotoRequest } from './services/photos'
import { forceDeleteFromTrash, listTrash, restoreFromTrash } from './services/trash'

/** Map a service Result to Elysia: data on success, `status()` on failure. */
function reply<T>(result: Result<T>, set?: { status?: number | string }) {
  if (!result.ok) return status(result.status as 404, { error: result.error })
  if (set && result.status) set.status = result.status
  return result.data
}

const app = new Elysia({ adapter: CloudflareAdapter })
  .use(cors({
    origin: (request) => isAllowedOrigin(request.headers.get('origin')),
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: corsHeaders.allowedHeaders,
    exposeHeaders: corsHeaders.exposedHeaders,
    maxAge: 86400,
  }))

  // Revision ETags. A conditional catalog read is answered 304 from one
  // indexed settings-row read BEFORE the handler scans D1. The revision is
  // memoised per request, so the 200 path below never reads it twice.
  // NOTE: hook callbacks must stay `async` (a sync wrapper returning a
  // Promise makes workerd see a non-Response for early macro returns).
  .onBeforeHandle(async ({ request }) => {
    const url = new URL(request.url)
    const inm = request.headers.get('If-None-Match')
    if (!inm || !isClientsReadPath(request.method, url.pathname, url.search)) return
    const rev = await clientsRevFor(request)
    if (rev < 0) return
    const etag = clientDataEtag(url.pathname, rev, await isAdmin(request))
    if (etagMatches(inm, etag)) return notModified(etag)
  })
  .mapResponse(async ({ request, response, set }) => {
    if (set.status !== undefined && set.status !== 200) return
    const url = new URL(request.url)
    if (!isClientsReadPath(request.method, url.pathname, url.search)) return
    if (response instanceof Response || response === undefined) return
    const rev = await clientsRevFor(request)
    if (rev < 0) return // counter unreadable: never fake a validator
    const admin = await isAdmin(request)
    const etag = clientDataEtag(url.pathname, rev, admin)
    if (etagMatches(request.headers.get('If-None-Match'), etag)) return notModified(etag)
    set.headers['ETag'] = etag
    set.headers['Cache-Control'] = admin ? 'private, no-cache, must-revalidate' : REVALIDATE
  })

  // Machine-readable spec + Scalar UI at /docs.
  .use(openapi({ path: '/docs' }))

  // Single admin gate — rate limit first, then session verification.
  .macro('admin', {
    async beforeHandle({ request }) {
      if (hitRateLimit(clientIp(request))) return status(429, { error: 'Too many requests' })
      if (!(await isAdmin(request))) return status(401, { error: 'Unauthorized' })
    },
  })

  // ------------------------------------------------------------- system
  .get('/api/ping', () => ({ ok: true }), { response: OkShape })

  .get('/api/auth', async ({ request }) => {
    if (request.headers.get('x-portal-check') !== 'true') return Response.json({ ok: true })
    if (!request.headers.get('Authorization')) return Response.json({ configured: true })
    return Response.json({ ok: true, configured: true, admin: await isAdmin(request) })
  })
  .post('/api/auth', () => Response.json({ error: 'Deprecated — use Portal sign-in' }, { status: 410 }))
  .delete('/api/auth', () => Response.json({ error: 'Deprecated — use Portal sign-out' }, { status: 410 }))

  // ------------------------------------------------------------- catalog reads
  .get('/api/clients', async ({ request, query }) => listClients(query.limit, await isAdmin(request)), {
    query: t.Object({ limit: t.Optional(t.String()) }),
    response: t.Array(ClientShape),
  })
  .get('/api/clients/list', () => listLite(), { response: t.Array(ClientListItemShape) })
  .get('/api/clients/map', () => mapPoints(), { response: t.Array(ClientMapShape) })
  .get('/api/clients/count', ({ request, set }) => cachedByRevision(request, set, countClients), {
    response: t.Object({ count: t.Number() }),
  })
  .get('/api/clients/search', async ({ request, set, query }) => {
    const q = query.q?.trim()
    if (!q) return []
    const admin = await isAdmin(request)
    return cachedByRevision(request, set, () => searchClients(q, admin))
  }, {
    query: t.Object({ q: t.Optional(t.String({ maxLength: 200 })) }),
    response: t.Array(RawClientShape),
  })

  // Plain-text clipboard, matched by name/shop/branch. Declared before
  // /:id so "clip" is never parsed as a client id. Text is byte-identical
  // to the web copy button (both use clientClip from @ledger/shared).
  .get('/api/clients/clip', async ({ request, query, set }) => {
    const row = await findClientForClip(query.name ?? '')
    if (!row) return status(404, { error: 'Not found' })
    // Lowercase key: Elysia checks `set.headers['content-type']` before adding
    // its own default, so a capitalized key would duplicate the header.
    set.headers['Cache-Control'] = (await isAdmin(request)) ? 'private, no-cache' : 'public, no-cache'
    set.headers['content-type'] = 'text/plain; charset=utf-8'
    return rowClip(row)
  }, {
    query: t.Object({ name: t.Optional(t.String({ maxLength: 200 })) }),
    response: { 404: ErrorShape },
  })

  // ------------------------------------------------------------- writes
  .post('/api/clients', async ({ request, body, set }) =>
    reply(await createClient(request, body as Record<string, unknown>), set), {
    admin: true,
    body: ClientInputShape,
  })

  // ------------------------------------------------------------- audit (IPs never returned)
  .get('/api/audit', () => getDb()
    .select({ id: auditLog.id, action: auditLog.action, target: auditLog.target, payload: auditLog.payload, createdAt: auditLog.createdAt })
    .from(auditLog)
    .orderBy(desc(auditLog.createdAt))
    .limit(100), { admin: true })

  // ------------------------------------------------------------- trash
  .get('/api/clients/trash', async () => {
    await maybeDailyMaintenance()
    return listTrash()
  }, { admin: true })
  .post('/api/clients/trash', async ({ request, query, body }) => {
    const id = body.id
    if (!id) return status(400, { error: 'Missing id' })
    if (query.action === 'restore') return reply(await restoreFromTrash(request, id))
    if (query.action === 'force-delete') return reply(await forceDeleteFromTrash(request, id))
    return status(400, { error: 'Invalid action' })
  }, {
    admin: true,
    query: t.Object({ action: t.Optional(t.String()) }),
    body: t.Object({ id: t.Optional(t.String()) }),
  })

  // ------------------------------------------------------------- client by id
  .get('/api/clients/:id', async ({ request, params, query }) => {
    const row = await getClient(params.id)
    if (!row) return status(404, { error: 'Not found' })
    const raw = query.raw === 'true'
    if (raw && !(await isAdmin(request))) return status(401, { error: 'Unauthorized' })
    return raw ? row : toClientRow(row, await isAdmin(request))
  }, {
    params: t.Object({ id: t.String() }),
    query: t.Object({ raw: t.Optional(t.String()) }),
    response: { 200: t.Union([RawClientShape, ClientShape]), 401: ErrorShape, 404: ErrorShape },
  })
  .put('/api/clients/:id', async ({ request, params, body }) =>
    reply(await updateClient(request, params.id, body as Record<string, unknown>)), {
    admin: true,
    params: t.Object({ id: t.String() }),
    body: ClientInputShape,
    response: { 200: OkShape, 404: ErrorShape },
  })
  .delete('/api/clients/:id', async ({ request, params }) =>
    reply(await softDeleteClient(request, params.id)), {
    admin: true,
    params: t.Object({ id: t.String() }),
  })

  // ------------------------------------------------------------- profile theme
  .get('/api/profile/theme', async () => {
    const [row] = await getDb().select().from(settings).where(eq(settings.key, 'theme'))
    return { theme: row?.value ?? 'portal' }
  }, {
    admin: true,
    response: { 200: t.Object({ theme: t.String() }), 401: ErrorShape, 429: ErrorShape },
  })
  .put('/api/profile/theme', async ({ request, body }) => {
    const { theme } = body
    if (!THEME_IDS.has(theme)) return status(400, { error: 'Unknown theme' })
    const db = getDb()
    await runBatch([
      db.insert(settings).values({ key: 'theme', value: theme })
        .onConflictDoUpdate({ target: settings.key, set: { value: theme } }),
      auditStmt(request, { action: 'profile.theme.update', payload: { theme } }),
    ])
    return { ok: true, theme }
  }, {
    admin: true,
    body: t.Object({ theme: t.String() }),
  })

  // ------------------------------------------------------------- photos
  // Manual body parse (no body schema): auth must run BEFORE a potentially
  // 10 MB JSON payload is parsed, and invalid JSON keeps its 400 shape.
  .post('/api/photo-request', async ({ request }) => {
    let raw: unknown
    try { raw = await request.json() } catch { return status(400, { error: 'Invalid request' }) }
    const result = await handlePhotoRequest(raw)
    if (result.ok) return { images: result.images }
    return status(result.status, result.body as never)
  }, {
    admin: true,
    response: {
      200: t.Object({ images: t.Array(t.String()) }),
      400: ErrorShape,
      401: ErrorShape,
      404: ErrorShape,
      413: t.Object({ error: t.String(), maxBytes: t.Number() }),
      429: ErrorShape,
      502: t.Object({ error: t.String(), detail: t.String() }),
    },
  })

  .compile()

export type App = typeof app

export default {
  fetch: (request: Request) => app.fetch(request),
  /** Daily cron (wrangler.toml [triggers]) — replaces request-time purges. */
  async scheduled(_event: ScheduledController, _env: unknown, ctx: ExecutionContext) {
    ctx.waitUntil(runMaintenance().then((r) => console.log('[maintenance]', JSON.stringify(r))))
  },
} satisfies ExportedHandler
