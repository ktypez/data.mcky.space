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
</script>

<div class="scrim" role="presentation" onclick={(e) => e.target === e.currentTarget && onclose()}>
  <div class="sheet" role="dialog" aria-modal="true" aria-label={label} tabindex="-1" use:layer={onclose}>
    <header class="bar">
      <div class="bar-title">{#if header}{@render header()}{/if}</div>
      <button class="close" onclick={onclose} aria-label="ปิด"><Icon name="close" size={18} /></button>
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
    width: min(100vw, 560px); height: 100%;
    display: flex; flex-direction: column;
    background: var(--surface);
    border-left: 1px solid var(--line);
    box-shadow: var(--shadow-lg);
    outline: none;
    animation: slide var(--dur-slow) var(--ease);
  }
  .bar {
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    height: 56px; padding: 0 12px 0 24px; flex: none;
    border-bottom: 1px solid var(--line);
  }
  .bar-title { min-width: 0; font-size: var(--fs-xs); color: var(--ink-3); }
  .close {
    width: 36px; height: 36px; display: grid; place-items: center; border-radius: var(--r-pill);
    color: var(--ink-2); transition: background var(--dur) var(--ease);
  }
  .close:hover { background: var(--sunk); color: var(--ink); }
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
      width: 100%; height: calc(100dvh - 28px);
      border-left: 0; border-top: 1px solid var(--line);
      border-radius: var(--r-lg) var(--r-lg) 0 0;
      animation-name: rise;
    }
    .bar { padding-left: 18px; }
    .foot { padding-left: 18px; padding-right: 18px; }
    @keyframes rise { from { transform: translateY(40px); opacity: 0; } }
  }
</style>
