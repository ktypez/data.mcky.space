// Production UI + Cloudflare Pages preview deployments of the same project
// (e.g. https://arena-xyz.data-mcky-space.pages.dev). Writes still need a
// valid session token, so previews get no extra power — only the ability to
// read and to exercise the same API from a branch deploy.
const PRODUCTION = 'https://data.mcky.space'
const PAGES_PREVIEW = /^https:\/\/[a-z0-9-]+\.data-mcky-space\.pages\.dev$/

export function isAllowedOrigin(origin: string | null | undefined): boolean {
  if (!origin) return false
  return origin === PRODUCTION || origin === 'https://data-mcky-space.pages.dev' || PAGES_PREVIEW.test(origin)
}

export const corsHeaders = {
  allowedHeaders: ['Content-Type', 'Authorization', 'x-clerk-check', 'If-None-Match', 'Idempotency-Key'],
  exposedHeaders: ['ETag'],
}
