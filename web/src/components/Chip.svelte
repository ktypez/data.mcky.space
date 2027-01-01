<script lang="ts">
  import type { Snippet } from 'svelte'
  let { active = false, count, onclick, children }: { active?: boolean; count?: number; onclick?: (e: MouseEvent) => void; children: Snippet } = $props()
</script>

<button class={['chip', { on: active }]} aria-pressed={active} {onclick}>
  <span>{@render children()}</span>
  {#if count !== undefined}<b class="tnum">{count}</b>{/if}
</button>

<style>
  .chip {
    display: inline-flex; align-items: center; gap: 7px; flex: none;
    height: 32px; padding: 0 11px;
    border: 1px solid var(--line);
    border-radius: var(--r-md);
    background: var(--surface);
    color: var(--ink-2);
    font-size: var(--fs-xs); font-weight: 575;
    transition: background var(--dur) var(--ease), color var(--dur) var(--ease), border-color var(--dur) var(--ease);
  }
  @media (hover: hover) {
    .chip:hover { border-color: var(--ink); color: var(--acc); }
  }
  b { font-weight: 690; color: var(--ink-3); font-size: var(--fs-2xs); }
  .on { background: var(--ink); border-color: var(--ink); color: var(--paper); }
  .on:hover { color: var(--paper); }
  .on b { color: color-mix(in srgb, var(--acc-ink) 70%, transparent); }
</style>
