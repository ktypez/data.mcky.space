/* History router.
   Pages are real paths:  /  /settings  /trash  /tokens
   Record details and editors use real pages:
      /c/<id>      record detail (legacy ?c=<id> links remain supported)
      /edit/<id>   editor for an existing record
      /add         editor for a new record
   Legacy links ?view=trash / ?view=tokens are rewritten on load. */

export type Page = 'ledger' | 'settings' | 'trash' | 'tokens' | 'notfound'

const PATHS: Record<Exclude<Page, 'notfound'>, string> = {
  ledger: '/',
  settings: '/settings',
  trash: '/trash',
  tokens: '/tokens',
}

function pageOf(pathname: string): Page {
  const p = pathname.replace(/\/+$/, '') || '/'
  for (const [page, path] of Object.entries(PATHS)) if (path === p) return page as Page
  if (p === '/index.html') return 'ledger'
  return 'notfound'
}

function snapshot() {
  const url = new URL(window.location.href)
  const editPath = url.pathname.match(/^\/edit\/([^/]+)\/?$/)
  const recordPath = url.pathname.match(/^\/c\/([^/]+)\/?$/)
  return {
    page: url.pathname === '/add' || editPath || recordPath ? 'ledger' : pageOf(url.pathname),
    record: recordPath ? decodeURIComponent(recordPath[1]) : url.searchParams.get('c'),
    edit: editPath ? decodeURIComponent(editPath[1]) : url.searchParams.get('edit'),
    isNew: url.pathname.replace(/\/+$/, '') === '/add' || url.searchParams.has('new'),
  }
}

export const route = $state(snapshot())

function sync() { Object.assign(route, snapshot()) }

/** Did WE push the current entry for a sheet? Then close = history.back(). */
const isOverlayEntry = () => !!(history.state && history.state.overlay)

function write(url: URL, replace: boolean, state: Record<string, unknown> = {}) {
  const href = url.pathname + url.search + url.hash
  if (replace) history.replaceState({ ...(history.state ?? {}), ...state }, '', href)
  else history.pushState(state, '', href)
  sync()
}

export function initRouter(): () => void {
  // Rewrite legacy ?view= deep links to real paths.
  const url = new URL(window.location.href)
  const legacy = url.searchParams.get('view')
  if (legacy === 'trash' || legacy === 'tokens' || legacy === 'settings') {
    url.searchParams.delete('view')
    url.pathname = PATHS[legacy]
    write(url, true)
  }
  const legacyRecord = url.searchParams.get('c')
  if (legacyRecord) {
    url.searchParams.delete('c')
    url.pathname = `/c/${encodeURIComponent(legacyRecord)}`
    write(url, true)
  }
  window.addEventListener('popstate', sync)
  return () => window.removeEventListener('popstate', sync)
}

export function go(page: Exclude<Page, 'notfound'>): void {
  const url = new URL(window.location.href)
  if (url.pathname === PATHS[page] && !url.search) return
  write(new URL(PATHS[page], url.origin), false)
}

export function pathFor(page: Exclude<Page, 'notfound'>): string { return PATHS[page] }

function withSheet(params: Record<string, string | null>): URL {
  const url = new URL(window.location.href)
  for (const k of ['c', 'edit', 'new']) url.searchParams.delete(k)
  for (const [k, v] of Object.entries(params)) if (v !== null) url.searchParams.set(k, v)
  return url
}

export function openRecord(id: string): void {
  write(new URL(`/c/${encodeURIComponent(id)}`, window.location.origin), false)
}

export function openEditor(id: string | null = null): void {
  const url = new URL(id ? `/edit/${encodeURIComponent(id)}` : '/add', window.location.origin)
  write(url, false)
}

/** Save finished: swap editor → record without adding history. */
export function swapToRecord(id: string): void {
  const url = new URL(`/c/${encodeURIComponent(id)}`, window.location.origin)
  write(url, true)
}

export function closeSheet(): void {
  if (route.isNew || route.edit || route.record) {
    if (history.length > 1) history.back()
    else write(new URL('/', window.location.origin), true)
  } else if (isOverlayEntry()) history.back()
  else write(withSheet({}), true)
}

export function recordLink(id: string): string {
  return `${window.location.origin}/c/${encodeURIComponent(id)}`
}
