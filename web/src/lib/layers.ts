/* Overlay stack: Escape closes only the top-most layer (palette over
   dialog over lightbox over sheet), and focus returns to whatever opened
   it. Use as `{@attach layer(onclose)}` on the overlay root; wrap changing
   handlers at call time (`{@attach layer(() => onclose())}`) so a new
   identity does not re-attach. */
const stack: { close: () => void; node: HTMLElement }[] = []
let intercepting = false
let lastTouchY = 0

if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || stack.length === 0) return
    e.preventDefault()
    e.stopImmediatePropagation()
    stack[stack.length - 1].close()
  }, true)
}

export const hasLayers = () => stack.length > 0

// Mark <html> for keyboard routing while a layer is open. Background scroll is
// intercepted below without mutating root overflow (avoids full-page restyle).
function scrollableWithin(target: EventTarget | null, root: HTMLElement): HTMLElement | null {
  let el = target instanceof Element ? target : null
  while (el && el !== root.parentElement) {
    const style = getComputedStyle(el)
    if ((style.overflowY === 'auto' || style.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 1) {
      return el as HTMLElement
    }
    if (el === root) break
    el = el.parentElement
  }
  return null
}

function topEntry() {
  return stack[stack.length - 1]
}

function onWheel(e: WheelEvent) {
  const entry = topEntry()
  if (!entry) return
  const scroller = scrollableWithin(e.target, entry.node)
  if (!scroller) { e.preventDefault(); return }
  const canScroll = e.deltaY > 0
    ? scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 1
    : e.deltaY < 0 ? scroller.scrollTop > 0 : true
  if (!canScroll) e.preventDefault()
}

function onTouchStart(e: TouchEvent) {
  if (e.touches.length === 1) lastTouchY = e.touches[0].clientY
}

function onTouchMove(e: TouchEvent) {
  const entry = topEntry()
  if (!entry) return
  if (!scrollableWithin(e.target, entry.node)) { e.preventDefault(); return }
  if (e.touches.length === 1) lastTouchY = e.touches[0].clientY
}

function syncScrollLock() {
  const open = stack.length > 0
  document.documentElement.classList.toggle('layer-open', open)
  if (open && !intercepting) {
    intercepting = true
    window.addEventListener('wheel', onWheel, { passive: false, capture: true })
    window.addEventListener('touchstart', onTouchStart, { passive: true, capture: true })
    window.addEventListener('touchmove', onTouchMove, { passive: false, capture: true })
  } else if (!open && intercepting) {
    intercepting = false
    window.removeEventListener('wheel', onWheel, { capture: true })
    window.removeEventListener('touchstart', onTouchStart, { capture: true })
    window.removeEventListener('touchmove', onTouchMove, { capture: true })
  }
}

export function layer(close: () => void): (node: HTMLElement) => () => void {
  return (node: HTMLElement) => {
    const entry = { close, node }
    stack.push(entry)
    syncScrollLock()
    const previous = document.activeElement as HTMLElement | null
    queueMicrotask(() => {
      if (!node.contains(document.activeElement)) {
        const auto = node.querySelector<HTMLElement>('[data-autofocus]')
        ;(auto ?? node).focus({ preventScroll: true })
      }
    })
    // Keep Tab inside the layer.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || stack[stack.length - 1] !== entry) return
      const items = [...node.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]),textarea,select,[tabindex]:not([tabindex="-1"])')]
        .filter((el) => el.offsetParent !== null)
      if (items.length === 0) return
      const first = items[0], last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    node.addEventListener('keydown', onKey)
    return () => {
      node.removeEventListener('keydown', onKey)
      const i = stack.indexOf(entry)
      if (i >= 0) stack.splice(i, 1)
      syncScrollLock()
      if (previous && document.contains(previous)) previous.focus({ preventScroll: true })
    }
  }
}
