/* Overlay stack: Escape closes only the top-most layer (palette over
   dialog over lightbox over sheet), and focus returns to whatever opened
   it. Use as `use:layer={onclose}` on the overlay root. */
const stack: { close: () => void }[] = []

if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || stack.length === 0) return
    e.preventDefault()
    e.stopImmediatePropagation()
    stack[stack.length - 1].close()
  }, true)
}

export const hasLayers = () => stack.length > 0

// Lock page scroll while any layer is open; released when the last closes.
function syncScrollLock() {
  document.documentElement.classList.toggle('layer-open', stack.length > 0)
}

export function layer(node: HTMLElement, close: () => void) {
  const entry = { close }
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
  return {
    update(next: () => void) { entry.close = next },
    destroy() {
      node.removeEventListener('keydown', onKey)
      const i = stack.indexOf(entry)
      if (i >= 0) stack.splice(i, 1)
      syncScrollLock()
      if (previous && document.contains(previous)) previous.focus({ preventScroll: true })
    },
  }
}
