<script lang="ts">
  import type { Snippet } from 'svelte'
  import type { HTMLButtonAttributes } from 'svelte/elements'
  import Icon from './Icon.svelte'

  interface Props extends HTMLButtonAttributes {
    variant?: 'solid' | 'outline' | 'ghost' | 'soft' | 'danger'
    size?: 'sm' | 'md'
    icon?: string
    iconRight?: string
    reserve?: string[]
    children?: Snippet
  }
  let { variant = 'solid', size = 'md', icon, iconRight, reserve, children, class: cls = '', type = 'button', ...rest }: Props = $props()
</script>

<button {type} class={['btn', variant, size, cls, { 'fx-shine': variant === 'solid' || variant === 'danger' }]} {...rest}>
  {#if icon}<Icon name={icon} size={size === 'sm' ? 15 : 16} />{/if}
  {#if children}{#if reserve?.length}<span class="label reserve">{#each reserve as text}<span class="ghost" aria-hidden="true">{text}</span>{/each}<span class="current">{@render children()}</span></span>{:else}<span class="label">{@render children()}</span>{/if}{/if}
  {#if iconRight}<Icon name={iconRight} size={size === 'sm' ? 15 : 16} />{/if}
</button>

<style>
  .btn {
    display: inline-flex; align-items: center; justify-content: center; gap: 7px;
    height: 42px; padding: 0 16px;
    border-radius: var(--r-md);
    border: 1px solid transparent;
    font-size: var(--fs-sm); font-weight: 610; line-height: 1;
    white-space: nowrap;
    transition: background var(--dur) var(--ease), color var(--dur) var(--ease), border-color var(--dur) var(--ease),
      box-shadow var(--dur) var(--ease);
  }
  .btn.sm { height: 34px; padding: 0 12px; font-size: var(--fs-xs); gap: 6px; }
  .btn:disabled { opacity: .45; }
  .label { display: inline-flex; align-items: center; }
  .label.reserve { display: inline-grid; }
  .label.reserve > * { grid-area: 1 / 1; }
  .label.reserve .ghost { visibility: hidden; }

  /* flat primary, red on hover like blood.so */
  .solid { background: var(--ink); color: var(--paper); }
  @media (hover: hover) {
    .solid:hover:not(:disabled) { background: var(--acc); color: #fff; }
  }
  .solid:active:not(:disabled) { background: var(--acc); }

  /* hairline outline */
  .outline { background: var(--surface); color: var(--ink); border-color: var(--line-2); }
  @media (hover: hover) {
    .outline:hover:not(:disabled) { border-color: var(--ink); }
  }
  .outline:active:not(:disabled) { background: var(--surface-2); }

  .ghost { color: var(--ink-2); }
  @media (hover: hover) {
    .ghost:hover:not(:disabled) { background: var(--surface-2); color: var(--acc); }
  }

  .soft { background: var(--acc-soft); color: var(--acc-text); }
  @media (hover: hover) {
    .soft:hover:not(:disabled) { background: color-mix(in srgb, var(--acc-soft) 80%, var(--acc)); color: #fff; }
  }

  .danger { background: var(--danger); color: #fff; }
  @media (hover: hover) {
    .danger:hover:not(:disabled) { background: color-mix(in srgb, var(--danger) 88%, #000); }
  }
  :global([data-theme="dark"]) .danger { color: var(--paper); }
</style>
