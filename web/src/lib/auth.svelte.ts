/* Session — real Clerk session shared with me.mcky.space (the publishable
   key is public; the secret never reaches the browser). Login uses the
   same portal redirect as before.

   Local dev only: VITE_DEV_ADMIN_TOKEN signs you in as a fake admin and is
   sent as the bearer token (the local worker accepts it on localhost). It
   is compiled out of production builds (import.meta.env.DEV is false). */
import type { Clerk as ClerkType } from '@clerk/clerk-js'

const PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || 'pk_live_Y2xlcmsubWNreS5zcGFjZSQ'
const DEV_TOKEN: string | undefined = import.meta.env.DEV ? import.meta.env.VITE_DEV_ADMIN_TOKEN : undefined

export interface AuthState {
  checking: boolean
  signedIn: boolean
  name: string
  email: string
  userId: string | null
}

export const auth: AuthState = $state({ checking: true, signedIn: false, name: '', email: '', userId: null })

let clerk: ClerkType | null = null
let started: Promise<void> | null = null

export function initAuth(): Promise<void> {
  if (started) return started
  started = (async () => {
    if (DEV_TOKEN) {
      Object.assign(auth, { checking: false, signedIn: true, name: 'Local admin', email: 'dev@localhost', userId: 'dev' })
      return
    }
    try {
      const { Clerk } = await import('@clerk/clerk-js')
      const instance = new Clerk(PUBLISHABLE_KEY)
      await instance.load()
      clerk = instance
      const sync = () => {
        const u = instance.user
        const name = [u?.firstName, u?.lastName].filter(Boolean).join(' ').trim()
        Object.assign(auth, {
          checking: false,
          signedIn: !!instance.session,
          name: name || u?.username || '',
          email: u?.primaryEmailAddress?.emailAddress || '',
          userId: u?.id || null,
        })
      }
      instance.addListener(sync)
      sync()
    } catch {
      // Clerk unreachable (network/CSP) — stay in guest mode.
      Object.assign(auth, { checking: false, signedIn: false })
    }
  })()
  return started
}

export async function getToken(): Promise<string | null> {
  if (DEV_TOKEN) return DEV_TOKEN
  try {
    return clerk?.session ? await clerk.session.getToken() : null
  } catch {
    return null
  }
}

export function login(redirect = window.location.href): void {
  window.location.replace(`https://me.mcky.space?from=data&redirect=${encodeURIComponent(redirect)}`)
}

export async function logout(): Promise<void> {
  try { await clerk?.signOut() } catch { /* session may be gone */ }
  Object.assign(auth, { checking: false, signedIn: false, name: '', email: '', userId: null })
}
