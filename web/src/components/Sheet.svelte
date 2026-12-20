<script lang="ts">
  import type { Snippet } from 'svelte'
  import { layer } from '../lib/layers'
  import Icon from './Icon.svelte'

  let { label, onclose, children, footer, header }: {
    label: string
    onclose: () => void
    children: Snippet
    footer?: Snippet
    header?: Snippet
  } = $props()

  const BASE_RATIO = 0.6
  const TOP_GAP = 28

  let dragY = $state(0)
  let heightPx = $state<number | null>(null)
  let dragging = $state(false)
  let sheetEl: HTMLDivElement | undefined
  let scrimEl: HTMLDivElement | undefined
  let liveH = 0
  let liveDragY = 0

  function applyLive(h: number, y: number) {
    liveH = h
    liveDragY = y
    if (sheetEl) {
      sheetEl.style.height = `${h}px`
      sheetEl.style.transform = y ? `translateY(${y}px)` : ''
    }
    if (scrimEl) scrimEl.style.opacity = y ? String(Math.max(0.25, 1 - y / 320)) : ''
  }

  function clearLiveStyles() {
    if (sheetEl) {
      sheetEl.classList.remove('dragging')
      sheetEl.style.transform = ''
      sheetEl.style.willChange = ''
    }
    if (scrimEl) scrimEl.style.opacity = ''
  }

  // Bottom-sheet gestures on narrow screens: drag up to expand, down to dismiss.
  function sheetGestures(node: HTMLElement) {
    const body = node.querySelector<HTMLElement>('.body')
    const narrow = () => window.matchMedia('(max-width: 640px)').matches
    const baseH = () => window.innerHeight * BASE_RATIO
    const maxH = () => window.innerHeight - TOP_GAP

    let startX = 0, startY = 0, startH = 0, lastY = 0, lastT = 0, vy = 0
    let engaged = false, allowed = false, fromBar = false, suppressClick = false

    function onStart(e: TouchEvent) {
      if (e.touches.length !== 1 || !narrow()) return
      const t = e.touches[0]
      const target = e.target as Element | null
      startX = t.clientX
      startY = lastY = t.clientY
      startH = node.getBoundingClientRect().height
      liveH = startH
      liveDragY = 0
      lastT = performance.now()
      vy = 0
      engaged = false
      fromBar = !!target?.closest?.('.bar')
      // Don't hijack gestures that start on form controls or links.
      allowed = fromBar || !target?.closest?.('input, textarea, select, button, a, [contenteditable]')
    }

    function onMove(e: TouchEvent) {
      if (!allowed || e.touches.length !== 1 || !narrow()) return
      const t = e.touches[0]
      const dy = startY - t.clientY // up = positive
      const dx = t.clientX - startX
      if (!engaged) {
        if (Math.abs(dy) < 4 || Math.abs(dy) <= Math.abs(dx)) return
        if (!fromBar) {
          if (dy > 0) return // upward drag on content scrolls it
          if (body && body.scrollTop > 0) return
        }
        engaged = true
        dragging = true
        node.classList.add('dragging')
        node.style.willChange = 'transform, height'
      }
      const now = performance.now()
      vy = (t.clientY - lastY) / Math.max(1, now - lastT) // down = positive
      lastY = t.clientY
      lastT = now
      if (e.cancelable) e.preventDefault()

      if (dy >= 0) {
        applyLive(Math.min(maxH(), startH + dy), 0)
      } else {
        const room = Math.max(0, startH - baseH())
        applyLive(startH - Math.min(room, -dy), Math.max(0, -dy - room))
      }
    }

    function settle() {
      if (!engaged) return
      const base = baseH(), max = maxH()
      const h = liveH || startH
      const y = liveDragY
      const dismiss = y > Math.min(140, base * 0.35) || (vy > 0.55 && y > 24)
      const expand = !dismiss && (h > (base + max) / 2 || (vy < -0.55 && h > base + 40))
      if (y > 8) {
        suppressClick = true
        setTimeout(() => (suppressClick = false), 350)
      }
      engaged = false
      dragging = false
      clearLiveStyles()
      dragY = 0
      if (dismiss) {
        onclose()
      } else {
        const targetH = expand ? max : base
        if (sheetEl) sheetEl.style.height = `${targetH}px`
        heightPx = targetH
      }
    }

    function onCancel() {
      const base = baseH(), max = maxH()
      if (engaged) {
        const targetH = (liveH || startH) > (base + max) / 2 ? max : base
        clearLiveStyles()
        if (sheetEl) sheetEl.style.height = `${targetH}px`
        heightPx = targetH
      }
      engaged = false
      dragging = false
      dragY = 0
    }

    function onClick(e: MouseEvent) {
      if (!suppressClick) return
      suppressClick = false
      e.preventDefault()
      e.stopPropagation()
    }

    // Keep a snapped sheet aligned when the viewport changes.
    function onResize() {
      if (dragging) return
      if (!narrow()) { heightPx = null; dragY = 0; return }
      if (heightPx == null) return
      heightPx = heightPx > (baseH() + maxH()) / 2 ? maxH() : baseH()
    }

    node.addEventListener('touchstart', onStart, { passive: true })
    node.addEventListener('touchmove', onMove, { passive: false })
    node.addEventListener('touchend', settle)
    node.addEventListener('touchcancel', onCancel)
    node.addEventListener('click', onClick, true)
    window.addEventListener('resize', onResize)

    return {
      destroy() {
        node.removeEventListener('touchstart', onStart)
        node.removeEventListener('touchmove', onMove)
        node.removeEventListener('touchend', settle)
        node.removeEventListener('touchcancel', onCancel)
        node.removeEventListener('click', onClick, true)
        window.removeEventListener('resize', onResize)
      },
    }
  }
</script>

<div class="scrim" bind:this={scrimEl} role="presentation" style:opacity={dragY ? Math.max(0.25, 1 - dragY / 320) : null} onclick={(e) => e.target === e.currentTarget && onclose()}>
  <div
    class="sheet"
    bind:this={sheetEl}
    class:dragging
    role="dialog"
    aria-modal="true"
    aria-label={label}
    tabindex="-1"
    use:layer={onclose}
    use:sheetGestures
    style:height={heightPx != null ? `${heightPx}px` : null}
    style:transform={dragY ? `translateY(${dragY}px)` : null}
  >
    <span class="grab" aria-hidden="true"></span>
    <header class="bar">
      <div class="bar-title">{#if header}{@render header()}{/if}</div>
      <button class="close tap" onclick={onclose} aria-label="ปิด"><Icon name="close" size={18} /></button>
    </header>
    <div class="body">{@render children()}</div>
    {#if footer}<footer class="foot">{@render footer()}</footer>{/if}
  </div>
</div>

<style>
  .scrim {
    position: fixed; inset: 0; z-index: 800;
    display: flex; justify-content: flex-end;
    background: var(--scrim);
    animation: fade var(--dur) var(--ease);
  }
  .sheet {
    position: relative;
    width: min(100%, 560px); height: 100%;
    display: flex; flex-direction: column;
    background: var(--surface);
    border-left: 1px solid var(--line);
    box-shadow: var(--shadow-lg);
    overflow: clip;
    outline: none;
    animation: slide var(--dur-slow) var(--ease);
    transition: height 240ms var(--ease), transform 240ms var(--ease);
  }
  .sheet.dragging { transition: none; }
  .grab { display: none; }
  .bar {
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    height: 56px; padding: 0 12px 0 24px; flex: none;
    border-bottom: 1px solid var(--line);
  }
  .bar-title { min-width: 0; font-size: var(--fs-xs); color: var(--ink-3); }
  .close {
    width: 36px; height: 36px; display: grid; place-items: center; border-radius: var(--r-pill);
    color: var(--ink-2);
  }
  .body { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; }
  .foot {
    display: flex; gap: 8px; align-items: center; flex-wrap: wrap;
    padding: 14px 24px calc(14px + env(safe-area-inset-bottom));
    border-top: 1px solid var(--line);
    background: var(--surface-2);
  }
  @keyframes fade { from { opacity: 0; } }
  @keyframes slide { from { transform: translateX(28px); opacity: 0; } }

  @media (max-width: 640px) {
    .scrim { align-items: flex-end; }
    .sheet {
      width: 100%; height: 60dvh; max-height: calc(100dvh - 28px);
      border-left: 0; border-top: 1px solid var(--line);
      border-radius: var(--r-lg) var(--r-lg) 0 0;
      animation-name: rise;
    }
    .grab {
      display: block; position: absolute; top: 6px; left: 50%; z-index: 1;
      width: 36px; height: 4px; margin-left: -18px; border-radius: var(--r-pill);
      background: var(--line-2); opacity: .8; pointer-events: none;
    }
    .bar { padding-left: 18px; }
    .foot { padding-left: 18px; padding-right: 18px; }
    @keyframes rise { from { transform: translateY(40px); opacity: 0; } }
  }
</style>
