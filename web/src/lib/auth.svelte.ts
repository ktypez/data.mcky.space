// Portal OIDC session for DATA LEDGER — replaces clerk-js.
// The `sub` from the portal is the legacy Clerk id, and the data API already
// trusts issuer https://me.mcky.space with audience 'data'/'work'.
import { MckyOidc } from './oidc-client'
import { toast } from './feedback.svelte'

const DEV_TOKEN: string | undefined = import.meta.env.DEV
  ? import.meta.env.VITE_DEV_ADMIN_TOKEN
  : undefined

export interface AuthState {
  checking: boolean
  signedIn: boolean
  name: string
  email: string
  userId: string | null
}

export const auth: AuthState = $state({
  checking: true, signedIn: false, name: '', email: '', userId: null,
})

const oidc = new MckyOidc('data')
let started: Promise<void> | null = null

function sync(): void {
  if (DEV_TOKEN) {
    Object.assign(auth, {
      checking: false, signedIn: true, name: 'Local admin',
      email: 'dev@localhost', userId: 'dev',
    })
    return
  }
  const user = oidc.user
  Object.assign(auth, {
    checking: false,
    signedIn: oidc.signedIn,
    name: user?.name || user?.email || '',
    email: user?.email || '',
    userId: oidc.subject,
  })
}

export function initAuth(): Promise<void> {
  if (started) return started
  started = (async () => {
    if (DEV_TOKEN) { sync(); return }
    oidc.subscribe(sync)
    try {
      await oidc.init()
    } catch {
      // Portal unreachable — stay in guest mode.
    }
    setTimeout(() => void oidc.prepareLogin().catch(() => null), 0)
    sync()
  })()
  return started
}

export async function getToken(): Promise<string | null> {
  if (DEV_TOKEN) return DEV_TOKEN
  return oidc.getToken()
}

export function login(redirect = window.location.href): void {
  if (DEV_TOKEN) return
  // Preserve the caller's destination through the OIDC redirect.
  oidc.setReturnTo(redirect)
  void oidc.login().catch(() => {
    toast('ต้องเปิดผ่าน HTTPS หรือ localhost เพื่อเข้าสู่ระบบ', { tone: 'warn', icon: 'info' })
  })
}

export async function logout(): Promise<void> {
  if (DEV_TOKEN) return
  await oidc.logout()
  sync()
}
