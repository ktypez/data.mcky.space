/// <reference types="@cloudflare/workers-types" />

// Bindings for `import { env } from 'cloudflare:workers'` (merged into the
// runtime's Cloudflare.Env). Keep in sync with wrangler.toml.
declare namespace Cloudflare {
  interface Env {
    DB: D1Database
    BUCKET: R2Bucket
    R2_PUBLIC_URL: string
    CLERK_SECRET_KEY?: string
    /** Local `wrangler dev` only (api/.dev.vars). Ignored unless the request
     *  also targets localhost — see lib/auth.ts. */
    DEV_ADMIN_TOKEN?: string
  }
}
