<script lang="ts">
  import type { Snippet } from 'svelte'
  import type { HTMLButtonAttributes } from 'svelte/elements'
  import Icon from './Icon.svelte'

  interface Props extends HTMLButtonAttributes {
    variant?: 'solid' | 'outline' | 'ghost' | 'soft' | 'danger'
    size?: 'sm' | 'md'
    icon?: string
    iconRight?: string
    children?: Snippet
  }
  let { variant = 'solid', size = 'md', icon, iconRight, children, class: cls = '', type = 'button', ...rest }: Props = $props()
</script>

<button {type} class="btn {variant} {size} {cls}" {...rest}>
  {#if icon}<Icon name={icon} size={size === 'sm' ? 15 : 16} />{/if}
  {#if children}<span class="label">{@render children()}</span>{/if}
  {#if iconRight}<Icon name={iconRight} size={size === 'sm' ? 15 : 16} />{/if}
</button>

<style>
  .btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 7px;
    height: 38px; padding: 0 16px;
    border-radius: var(--r-pill);
    border: 1px solid transparent;
    font-size: var(--fs-sm); font-weight: 500; line-height: 1;
    white-space: nowrap;
    transition: background var(--dur) var(--ease), color var(--dur) var(--ease), border-color var(--dur) var(--ease), transform var(--dur-fast) var(--ease);
  }
  .btn.sm { height: 32px; padding: 0 12px; font-size: var(--fs-xs); gap: 6px; }
  .btn:active:not(:disabled) { transform: scale(.97); }
  .btn:disabled { opacity: .45; }
  .label { display: inline-flex; align-items: center; }

  .solid { background: var(--acc); color: var(--acc-ink); box-shadow: var(--shadow-sm); }
  .solid:hover:not(:disabled) { background: color-mix(in srgb, var(--acc) 86%, var(--paper)); }
  .outline { background: var(--surface); color: var(--ink); border-color: var(--line-2); }
  .outline:hover:not(:disabled) { border-color: var(--ink-3); }
  .ghost { color: var(--ink-2); }
  .ghost:hover:not(:disabled) { background: var(--sunk); color: var(--ink); }
  .soft { background: var(--acc-soft); color: var(--acc-text); }
  .soft:hover:not(:disabled) { background: color-mix(in srgb, var(--acc-soft) 80%, var(--acc)); }
  .danger { background: var(--danger); color: #fff; }
  .danger:hover:not(:disabled) { background: color-mix(in srgb, var(--danger) 88%, #000); }
</style>
