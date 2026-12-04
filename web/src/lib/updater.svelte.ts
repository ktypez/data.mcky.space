/* Service-worker updates: detect a waiting worker, show a short notice,
   then hand over control and reload automatically (same flow as before). */
export const update = $state({ show: false, phase: 'idle' as 'idle' | 'found' | 'applying' })

let registration: ServiceWorkerRegistration | null = null
let applying = false
let reloaded = false
let lastCheck = 0
let poll = 0

function onControllerChange() {
  if (!applying || reloaded) return
  reloaded = true
  window.location.reload()
}

async function check() {
  if (!registration || applying || !navigator.onLine || document.visibilityState !== 'visible' || Date.now() - lastCheck < 30_000) return
  lastCheck = Date.now()
  try { await registration.update() } catch { /* retry later */ }
}

function apply(worker: ServiceWorker) {
  if (applying) return
  applying = true
  update.show = true
  update.phase = 'found'
  window.setTimeout(() => {
    update.phase = 'applying'
    try { worker.postMessage({ type: 'SKIP_WAITING' }) } catch { /* ignore */ }
    window.setTimeout(() => { if (!reloaded) window.location.reload() }, 2600)
  }, 1300)
}

export function startUpdater(): () => void {
  if (import.meta.env.DEV || !('serviceWorker' in navigator)) return () => {}
  navigator.serviceWorker.addEventListener('controllerchange', onControllerChange)
  navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).then((reg) => {
    registration = reg
    reg.addEventListener('updatefound', () => {
      const w = reg.installing
      if (!w || applying) return
      w.addEventListener('statechange', () => {
        if (w.state === 'installed' && navigator.serviceWorker.controller) apply(w)
      })
    })
    if (reg.waiting && navigator.serviceWorker.controller) apply(reg.waiting)
    poll = window.setInterval(() => void check(), 5 * 60_000)
    window.addEventListener('online', check)
    window.addEventListener('pageshow', check)
    document.addEventListener('visibilitychange', check)
    void check()
  }).catch(() => { /* SW blocked — app still works online */ })
  return () => {
    window.clearInterval(poll)
    window.removeEventListener('online', check)
    window.removeEventListener('pageshow', check)
    document.removeEventListener('visibilitychange', check)
    navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange)
  }
}
