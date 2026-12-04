<script lang="ts">
  import type { Snippet } from 'svelte'
  let { active = false, count, onclick, children }: { active?: boolean; count?: number; onclick?: (e: MouseEvent) => void; children: Snippet } = $props()
</script>

<button class="chip" class:on={active} aria-pressed={active} {onclick}>
  <span>{@render children()}</span>
  {#if count !== undefined}<b class="tnum">{count}</b>{/if}
</button>

<style>
  .chip {
    display: inline-flex; align-items: center; gap: 7px; flex: none;
    height: 32px; padding: 0 12px;
    border: 1px solid var(--line);
    border-radius: var(--r-pill);
    background: var(--btn-face);
    color: var(--ink-2);
    font-size: var(--fs-xs); font-weight: 500;
    box-shadow: var(--btn-raised);
    transition: background var(--dur) var(--ease), color var(--dur) var(--ease), border-color var(--dur) var(--ease), box-shadow var(--dur) var(--ease), transform var(--dur-fast) var(--ease);
  }
  .chip:hover { border-color: var(--line-2); color: var(--ink); box-shadow: var(--btn-raised-hover); }
  .chip:active { transform: scale(.96); box-shadow: var(--btn-press-soft); }
  b { font-weight: 500; color: var(--ink-3); font-size: var(--fs-2xs); }
  .on { background: var(--btn-gloss), var(--acc); border-color: var(--acc); color: var(--acc-ink); box-shadow: var(--btn-solid); }
  .on b { color: color-mix(in srgb, var(--acc-ink) 70%, transparent); }
</style>
