// MCKY SSO Kit — single-file browser auth for any mcky.space app.
//
// Copy into src/lib/mcky-sso.ts and use:
//   const sso = new MckySso('my-app')
//   await sso.init()          // handles ?code= callback + restores session
//   sso.login()               // redirects to me.mcky.space, returns to this exact page
//   await sso.getToken()      // Bearer token for your API
//   sso.signedIn / sso.user / sso.subject
//   await sso.logout()
//
// Flow (simple SSO):
//   app → GET me.mcky.space/api/oidc/authorize?client_id=...&redirect_uri=<this page>&PKCE
//   (signed out → Portal shows SignInForm; signed in → cookie reused, no prompt)
//   → 302 back to <this page>?code=...&state=... → exchange code → tokens in localStorage.
//
// No secrets in browser. Access token 15m (auto-refresh), refresh 30d rotating.

const ISSUER = 'https://me.mcky.space'
const AUTHORIZE = `${ISSUER}/api/oidc/authorize`
const TOKEN = `${ISSUER}/api/oidc/token`
const USERINFO = `${ISSUER}/api/oidc/userinfo`
const REVOKE = `${ISSUER}/api/oidc/revoke`
const PREFIX = 'mcky-sso'

export type SsoUser = { sub: string; name?: string; email?: string; picture?: string }
type Tokens = { access_token: string; refresh_token: string; expires_in: number; scope?: string }

function k(clientId: string, suffix: string): string { return `${PREFIX}:${clientId}:${suffix}` }
function b64url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
function random(): string { return b64url(crypto.getRandomValues(new Uint8Array(32))) }
async function challenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  return b64url(new Uint8Array(digest))
}
async function postJson(url: string, body: Record<string, string>): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 10_000)
  try {
    return await fetch(url, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } finally { clearTimeout(timer) }
}

export class MckySso {
  private tokens: Tokens | null = null
  private claims: SsoUser | null = null
  private timer: ReturnType<typeof setTimeout> | null = null
  private refreshing: Promise<string | null> | null = null
  private listeners = new Set<() => void>()
  private readonly redirectUri: string
  private readonly scopes: string

  constructor(
    private readonly clientId: string,
    redirectUri?: string,
    scopes = 'openid profile email',
  ) {
    // Portal only allows the app root as redirect_uri; `login(returnTo)`
    // remembers the exact destination in sessionStorage instead.
    this.redirectUri = redirectUri ?? `${window.location.origin}/`
    this.scopes = scopes
  }

  subscribe(fn: () => void): () => void { this.listeners.add(fn); return () => this.listeners.delete(fn) }
  private notify(): void { for (const fn of this.listeners) fn() }
  get signedIn(): boolean { return !!this.tokens }
  get user(): SsoUser | null { return this.claims }
  get subject(): string | null { return this.claims?.sub ?? null }

  /** Call once on app startup. Handles the ?code= callback and restores tokens. */
  async init(): Promise<boolean> {
    const url = new URL(window.location.href)
    const code = url.searchParams.get('code')
    const state = url.searchParams.get('state')
    if (code && state) {
      const verifier = sessionStorage.getItem(k(this.clientId, 'pkce'))
      const expected = sessionStorage.getItem(k(this.clientId, 'state'))
      sessionStorage.removeItem(k(this.clientId, 'pkce'))
      sessionStorage.removeItem(k(this.clientId, 'state'))
      url.searchParams.delete('code')
      url.searchParams.delete('state')
      window.history.replaceState(null, '', url.toString())
      if (verifier && expected && state === expected) await this.exchange(code, verifier)
    } else {
      this.restore()
    }
    if (this.tokens) {
      if (this.nearExpiry()) await this.refresh()
      else await this.loadClaims()
      this.scheduleRefresh()
    }
    this.notify()
    return !!this.tokens
  }

  /** Redirect to me.mcky.space for sign-in; returns to the exact current page. */
  async login(returnTo = window.location.href): Promise<void> {
    sessionStorage.setItem(k(this.clientId, 'return_to'), returnTo)
    const verifier = random()
    const state = random()
    sessionStorage.setItem(k(this.clientId, 'pkce'), verifier)
    sessionStorage.setItem(k(this.clientId, 'state'), state)
    const url = new URL(AUTHORIZE)
    for (const [key, value] of Object.entries({
      client_id: this.clientId,
      redirect_uri: this.redirectUri,
      response_type: 'code',
      scope: this.scopes,
      state,
      code_challenge: await challenge(verifier),
      code_challenge_method: 'S256',
    })) url.searchParams.set(key, value)
    window.location.assign(url.toString())
  }

  /** Valid Bearer token for your API, refreshing silently when near expiry. */
  async getToken(): Promise<string | null> {
    if (!this.tokens) return null
    if (this.nearExpiry()) return this.refresh()
    return this.tokens.access_token
  }

  async logout(): Promise<void> {
    const refresh = this.tokens?.refresh_token
    if (refresh) {
      try { await postJson(REVOKE, { token: refresh }) } catch { /* best effort */ }
    }
    this.clear()
  }

  private nearExpiry(): boolean {
    return Number(localStorage.getItem(k(this.clientId, 'expires_at')) || 0) - Date.now() < 60_000
  }
  private restore(): void {
    try {
      const raw = localStorage.getItem(k(this.clientId, 'tokens'))
      this.tokens = raw ? JSON.parse(raw) as Tokens : null
      const claims = localStorage.getItem(k(this.clientId, 'claims'))
      this.claims = claims ? JSON.parse(claims) as SsoUser : null
    } catch { this.clear() }
  }
  private save(tokens: Tokens): void {
    this.tokens = tokens
    localStorage.setItem(k(this.clientId, 'tokens'), JSON.stringify(tokens))
    localStorage.setItem(k(this.clientId, 'expires_at'), String(Date.now() + Math.max(0, tokens.expires_in - 30) * 1000))
    this.notify()
  }
  private async exchange(code: string, verifier: string): Promise<void> {
    const res = await postJson(TOKEN, {
      grant_type: 'authorization_code', client_id: this.clientId, code,
      code_verifier: verifier, redirect_uri: this.redirectUri,
    })
    if (!res.ok) { this.clear(); return }
    this.save(await res.json() as Tokens)
    await this.loadClaims()
    await this.returnToSaved()
  }
  private async returnToSaved(): Promise<void> {
    const saved = sessionStorage.getItem(k(this.clientId, 'return_to'))
    if (!saved) return
    sessionStorage.removeItem(k(this.clientId, 'return_to'))
    const target = new URL(saved, window.location.origin)
    const here = new URL(window.location.href)
    if (target.origin === here.origin && target.pathname === here.pathname && target.search === here.search && !target.hash) return
    window.location.replace(target.toString())
  }
  private async loadClaims(): Promise<void> {
    if (!this.tokens) return
    try {
      const res = await fetch(USERINFO, { headers: { Authorization: `Bearer ${this.tokens.access_token}` } })
      if (res.ok) {
        this.claims = await res.json() as SsoUser
        localStorage.setItem(k(this.clientId, 'claims'), JSON.stringify(this.claims))
      }
    } catch { /* keep cached claims */ }
  }
  private async refresh(): Promise<string | null> {
    if (this.refreshing) return this.refreshing
    this.refreshing = (async () => {
      if (!this.tokens?.refresh_token) return null
      const res = await postJson(TOKEN, {
        grant_type: 'refresh_token', client_id: this.clientId, refresh_token: this.tokens.refresh_token,
      })
      if (!res.ok) { if (res.status >= 400 && res.status < 500) this.clear(); return null }
      this.save(await res.json() as Tokens)
      await this.loadClaims()
      return this.tokens?.access_token ?? null
    })().finally(() => { this.refreshing = null })
    return this.refreshing
  }
  private scheduleRefresh(): void {
    if (this.timer) clearTimeout(this.timer)
    if (!this.tokens) return
    const delay = Math.max(10_000, Number(localStorage.getItem(k(this.clientId, 'expires_at')) || 0) - Date.now())
    this.timer = setTimeout(() => {
      void this.refresh().then((t) => { if (t) this.scheduleRefresh() })
    }, delay)
  }
  private clear(): void {
    this.tokens = null
    this.claims = null
    if (this.timer) clearTimeout(this.timer)
    this.timer = null
    for (const suffix of ['tokens', 'expires_at', 'claims']) localStorage.removeItem(k(this.clientId, suffix))
    this.notify()
  }
}
