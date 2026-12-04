import { env } from 'cloudflare:workers'
import { createRemoteJWKSet, jwtVerify } from 'jose'

// Portal custom OIDC (me.mcky.space) + legacy Clerk issuers while old
// sessions drain out. Any valid app session is an admin.
const PORTAL_ISSUER = 'https://me.mcky.space'
const CLERK_JWKS = 'https://clerk.mcky.space/.well-known/jwks.json'
const TRUSTED_ISSUERS = [
  { issuer: PORTAL_ISSUER, jwksUrl: `${PORTAL_ISSUER}/.well-known/jwks.json`, audience: ['data', 'work'] },
  { issuer: 'https://clerk.mcky.space', jwksUrl: CLERK_JWKS },
  { issuer: 'https://clerk.com', jwksUrl: CLERK_JWKS },
  { issuer: 'https://clerk.com/v1', jwksUrl: CLERK_JWKS },
] as const

const jwksCache = new Map<string, ReturnType<typeof createRemoteJWKSet>>()
function jwks(url: string) {
  let set = jwksCache.get(url)
  if (!set) {
    set = createRemoteJWKSet(new URL(url))
    jwksCache.set(url, set)
  }
  return set
}

/** Positive verifications cached per isolate (token → expiry ms). */
const verified = new Map<string, number>()
const VERIFIED_TTL = 60_000
const VERIFIED_MAX = 1000

export function bearerToken(request: Request): string | null {
  const m = (request.headers.get('authorization') || '').match(/^Bearer\s+([\w-]+\.[\w-]+\.[\w-]+|[\w-]{16,})$/i)
  return m ? m[1] : null
}

/** Local-only escape hatch: `wrangler dev` with DEV_ADMIN_TOKEN in .dev.vars.
 *  Requires BOTH the secret and a localhost request URL, so it is inert on
 *  the deployed worker even if the variable were set by mistake. */
function isDevAdmin(request: Request, token: string): boolean {
  const devToken = env.DEV_ADMIN_TOKEN
  if (!devToken || token !== devToken) return false
  const host = new URL(request.url).hostname
  return host === 'localhost' || host === '127.0.0.1'
}

export async function isAdmin(request: Request): Promise<boolean> {
  const token = bearerToken(request)
  if (!token) return false
  if (isDevAdmin(request, token)) return true
  if (token.split('.').length !== 3) return false

  const now = Date.now()
  const hit = verified.get(token)
  if (hit && hit > now) return true

  for (const trusted of TRUSTED_ISSUERS) {
    try {
      const { payload } = await jwtVerify(token, jwks(trusted.jwksUrl), {
        issuer: trusted.issuer,
        ...('audience' in trusted ? { audience: [...trusted.audience] } : {}),
        clockTolerance: 60,
      })
      if (typeof payload.sub !== 'string' || payload.sub === '') continue
      // Never cache past the token's own expiry.
      const exp = typeof payload.exp === 'number' ? payload.exp * 1000 : now + VERIFIED_TTL
      verified.set(token, Math.min(now + VERIFIED_TTL, exp))
      if (verified.size > VERIFIED_MAX) verified.delete(verified.keys().next().value!)
      return true
    } catch {
      // Try the next explicitly trusted issuer.
    }
  }
  return false
}

export function clientIp(request: Request): string {
  return (
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  )
}
