// First-party OIDC browser client for MCKY apps (truck, data, paper, dept).
//
// Copy this file into each app's src/lib/. It replaces clerk-js entirely:
//   * Authorization Code + PKCE against me.mcky.space
//   * Access token 15 min, refresh token 30 days and rotating
//   * getToken() refreshes silently before expiry — no 7-day forced logout
//   * The app APIs keep seeing the same `sub` (legacy Clerk id), so no
//     database rows need rewriting.
//
// No secrets in the browser: only client_id and a public random verifier.

const ISSUER = 'https://me.mcky.space'
const AUTH_ENDPOINT = `${ISSUER}/api/oidc/authorize`
const TOKEN_ENDPOINT = `${ISSUER}/api/oidc/token`
const USERINFO_ENDPOINT = `${ISSUER}/api/oidc/userinfo`
const REVOKE_ENDPOINT = `${ISSUER}/api/oidc/revoke`
const STORAGE_PREFIX = 'mcky-oidc'
const FETCH_TIMEOUT_MS = 10_000
const RETRY_DELAY_MS = 30_000

async function fetchWithTimeout(input: RequestInfo | URL, init: RequestInit = {}, timeoutMs = FETCH_TIMEOUT_MS): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(input, { ...init, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

type TokenSet = {
  access_token: string
  refresh_token: string
  expires_in: number
  scope: string
}

type Claims = {
  sub: string
  name?: string
  email?: string
  picture?: string
}

function key(suffix: string, clientId: string): string {
  return `${STORAGE_PREFIX}:${clientId}:${suffix}`
}

function base64url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function randomOpaque(): string {
  return base64url(crypto.getRandomValues(new Uint8Array(32)))
}

async function pkceChallenge(verifier: string): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new Error('WebCrypto subtle API requires HTTPS or localhost')
  }
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  return base64url(new Uint8Array(digest))
}

export class MckyOidc {
  private refreshTimer: ReturnType<typeof setTimeout> | null = null
  private refreshing: Promise<string | null> | null = null
  private tokens: TokenSet | null = null
  private claims: Claims | null = null
  private listeners = new Set<() => void>()
  private loginPrep: Promise<{ verifier: string; state: string; challenge: string }> | null = null
  private loginStart: Promise<void> | null = null

  constructor(
    private readonly clientId: string,
    private readonly redirectUri: string = window.location.origin + window.location.pathname,
    private readonly scopes: string = 'openid profile email',
  ) {}

  /** Subscribe to background token/claims updates (e.g. silent refresh failure). */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private notify(): void {
    for (const fn of this.listeners) fn()
  }

  /** Call once on app startup. Handles the OAuth callback if present. */
  async init(): Promise<boolean> {
    const url = new URL(window.location.href)
    const code = url.searchParams.get('code')
    const state = url.searchParams.get('state')
    if (code && state) {
      url.searchParams.delete('code')
      url.searchParams.delete('state')
      window.history.replaceState(null, '', url.toString())
      const verifier = sessionStorage.getItem(key('pkce', this.clientId))
      const expected = sessionStorage.getItem(key('state', this.clientId))
      sessionStorage.removeItem(key('pkce', this.clientId))
      sessionStorage.removeItem(key('state', this.clientId))
      if (!verifier || !expected || state !== expected) return false
      await this.exchange(code, verifier)
      // Apps may stash a post-login destination before calling login().
      const saved = sessionStorage.getItem(key('return_to', this.clientId))
      if (saved) {
        sessionStorage.removeItem(key('return_to', this.clientId))
        try {
          const target = new URL(saved, window.location.origin)
          const sameDoc = target.origin === window.location.origin
            && target.pathname === window.location.pathname
            && target.search === window.location.search
          if (!sameDoc) {
            window.location.replace(target.toString())
            return true
          }
          if (target.hash) window.history.replaceState(null, '', target.toString())
        } catch {
          window.location.replace(saved)
          return true
        }
      }
    } else {
      this.restore()
    }
    if (this.tokens) {
      if (this.isNearExpiry()) {
        // Refresh stale tokens rather than hitting userinfo with an expired access token.
        if (this.claims) {
          void this.refresh()
            .then((t) => { if (t) this.scheduleRefresh() })
            .catch(() => { if (this.tokens) this.scheduleRefresh(RETRY_DELAY_MS) })
        } else {
          await this.refresh().catch(() => null)
          if (this.tokens) this.scheduleRefresh()
        }
      } else {
        if (this.claims) void this.loadClaims()
        else await this.loadClaims()
        this.scheduleRefresh()
      }
      return !!this.tokens
    }
    return false
  }

  get signedIn(): boolean {
    return !!this.tokens
  }

  get user(): Claims | null {
    return this.claims
  }

  get subject(): string | null {
    return this.claims?.sub ?? null
  }

  /** Remember where to send the browser after a successful OIDC callback. */
  setReturnTo(url: string): void {
    sessionStorage.setItem(key('return_to', this.clientId), url)
  }

  /** Precompute PKCE so a later login tap can redirect without a main-thread hash. */
  prepareLogin(): Promise<{ verifier: string; state: string; challenge: string }> {
    if (!this.loginPrep) {
      this.loginPrep = (async () => {
        const verifier = randomOpaque()
        const state = randomOpaque()
        return { verifier, state, challenge: await pkceChallenge(verifier) }
      })().catch((err) => {
        this.loginPrep = null
        throw err
      })
    }
    return this.loginPrep
  }

  login(): Promise<void> {
    if (this.loginStart) return this.loginStart
    this.loginStart = (async () => {
      try {
        const { verifier, state, challenge } = this.loginPrep
          ? await this.loginPrep
          : await this.prepareLogin()
        this.loginPrep = null
        // Give the click handler its own task before doing crypto-adjacent
        // work and navigating. This avoids a >100ms long task on slower CPUs.
        await new Promise<void>((resolve) => setTimeout(resolve, 0))
        sessionStorage.setItem(key('pkce', this.clientId), verifier)
        sessionStorage.setItem(key('state', this.clientId), state)
        const url = new URL(AUTH_ENDPOINT)
        url.searchParams.set('client_id', this.clientId)
        url.searchParams.set('redirect_uri', this.redirectUri)
        url.searchParams.set('response_type', 'code')
        url.searchParams.set('scope', this.scopes)
        url.searchParams.set('state', state)
        url.searchParams.set('code_challenge', challenge)
        url.searchParams.set('code_challenge_method', 'S256')
        // Route through the portal page: it holds the Clerk session and will
        // replay this authorize request with the proper Authorization header.
        const portal = new URL('https://me.mcky.space/')
        portal.searchParams.set('authorize', url.toString())
        window.location.assign(portal.toString())
      } catch (err) {
        this.loginStart = null
        throw err
      }
    })()
    return this.loginStart
  }

  /** Returns a valid access token, refreshing it silently when needed. */
  async getToken(): Promise<string | null> {
    if (!this.tokens) return null
    if (this.isNearExpiry()) return this.refresh().catch(() => null)
    return this.tokens.access_token
  }

  async logout(): Promise<void> {
    const refresh = this.tokens?.refresh_token
    if (refresh) {
      try {
        await fetchWithTimeout(REVOKE_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: refresh }),
        }, 4_000)
      } catch { /* best effort */ }
    }
    this.clear()
  }

  private isNearExpiry(): boolean {
    const exp = Number(localStorage.getItem(key('expires_at', this.clientId)) || 0)
    return exp - Date.now() < 60_000
  }

  private restore(): void {
    const raw = localStorage.getItem(key('tokens', this.clientId))
    if (!raw) return
    try {
      this.tokens = JSON.parse(raw) as TokenSet
      const rawClaims = localStorage.getItem(key('claims', this.clientId))
      if (rawClaims) this.claims = JSON.parse(rawClaims) as Claims
    } catch {
      this.clear()
    }
  }

  private async exchange(code: string, verifier: string): Promise<void> {
    const response = await fetchWithTimeout(TOKEN_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'authorization_code',
        client_id: this.clientId,
        code,
        code_verifier: verifier,
        redirect_uri: this.redirectUri,
      }),
    })
    if (!response.ok) { this.clear(); return }
    this.save(await response.json() as TokenSet)
  }

  private async refresh(): Promise<string | null> {
    if (this.refreshing) return this.refreshing
    this.refreshing = (async () => {
      if (!this.tokens?.refresh_token) return null
      const response = await fetchWithTimeout(TOKEN_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          grant_type: 'refresh_token',
          client_id: this.clientId,
          refresh_token: this.tokens.refresh_token,
        }),
      })
      if (!response.ok) {
        // Only drop the session on client/auth rejection (4xx), not transient 5xx.
        if (response.status >= 400 && response.status < 500) this.clear()
        return null
      }
      this.save(await response.json() as TokenSet)
      await this.loadClaims()
      return this.tokens?.access_token ?? null
    })().finally(() => { this.refreshing = null })
    return this.refreshing
  }

  private save(tokens: TokenSet): void {
    this.tokens = tokens
    localStorage.setItem(key('tokens', this.clientId), JSON.stringify(tokens))
    localStorage.setItem(
      key('expires_at', this.clientId),
      String(Date.now() + Math.max(0, tokens.expires_in - 30) * 1000),
    )
    this.notify()
  }

  private async loadClaims(): Promise<void> {
    if (!this.tokens) return
    try {
      const response = await fetchWithTimeout(USERINFO_ENDPOINT, {
        headers: { Authorization: `Bearer ${this.tokens.access_token}` },
      }, 6_000)
      if (response.ok) {
        this.claims = await response.json() as Claims
        localStorage.setItem(key('claims', this.clientId), JSON.stringify(this.claims))
        this.notify()
      }
    } catch { /* keep cached claims */ }
  }

  private scheduleRefresh(overrideDelayMs?: number): void {
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer)
      this.refreshTimer = null
    }
    if (!this.tokens) return
    const exp = Number(localStorage.getItem(key('expires_at', this.clientId)) || 0)
    const delay = overrideDelayMs ?? Math.max(10_000, exp - Date.now())
    this.refreshTimer = setTimeout(() => {
      this.refreshTimer = null
      void this.refresh()
        .then((token) => {
          if (token) this.scheduleRefresh()
          else if (this.tokens) this.scheduleRefresh(RETRY_DELAY_MS)
        })
        .catch(() => {
          if (this.tokens) this.scheduleRefresh(RETRY_DELAY_MS)
        })
    }, delay)
  }

  private clear(): void {
    this.tokens = null
    this.claims = null
    if (this.refreshTimer) clearTimeout(this.refreshTimer)
    this.refreshTimer = null
    for (const suffix of ['tokens', 'expires_at', 'claims']) {
      localStorage.removeItem(key(suffix, this.clientId))
    }
    this.notify()
  }
}
