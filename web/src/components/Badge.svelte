<script lang="ts">
  import type { Snippet } from 'svelte'
  import Icon from './Icon.svelte'
  let { tone = 'default', icon, children }: { tone?: 'default' | 'ok' | 'warn' | 'info' | 'danger' | 'acc' | 'sun'; icon?: string; children: Snippet } = $props()
</script>

<span class="badge {tone}">
  {#if icon}<Icon name={icon} size={12} stroke={2} />{:else}<i></i>{/if}
  {@render children()}
</span>

<style>
  .badge {
    display: inline-flex; align-items: center; gap: 5px;
    height: 22px; padding: 0 8px;
    border-radius: var(--r-pill);
    border: 1px solid var(--line);
    background: var(--surface);
    color: var(--ink-2);
    font-size: var(--fs-2xs); font-weight: 500; white-space: nowrap;
  }
  i { width: 6px; height: 6px; border-radius: 50%; background: var(--ink-4); }
  .ok   { color: var(--ok);     background: var(--ok-soft);     border-color: transparent; } .ok i { background: var(--ok); }
  .warn { color: var(--warn);   background: var(--warn-soft);   border-color: transparent; } .warn i { background: var(--warn); }
  .info { color: var(--info);   background: var(--info-soft);   border-color: transparent; } .info i { background: var(--info); }
  .danger { color: var(--danger); background: var(--danger-soft); border-color: transparent; } .danger i { background: var(--danger); }
  .acc  { color: var(--acc-text); background: var(--acc-soft);  border-color: transparent; } .acc i { background: var(--acc); }
  .sun  { color: var(--warn);   background: var(--sun-soft);    border-color: transparent; } .sun i { background: var(--sun); }
</style>
