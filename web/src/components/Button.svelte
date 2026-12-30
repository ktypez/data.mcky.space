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
    height: 38px; padding: 0 16px;
    border-radius: var(--r-pill);
    border: 1px solid transparent;
    font-size: var(--fs-sm); font-weight: 500; line-height: 1;
    white-space: nowrap;
    transition: background var(--dur) var(--ease), color var(--dur) var(--ease), border-color var(--dur) var(--ease),
      box-shadow var(--dur) var(--ease), transform var(--dur-fast) var(--ease);
  }
  .btn.sm { height: 32px; padding: 0 12px; font-size: var(--fs-xs); gap: 6px; }
  .btn:disabled { opacity: .45; }
  .label { display: inline-flex; align-items: center; }
  .label.reserve { display: inline-grid; }
  .label.reserve > * { grid-area: 1 / 1; }
  .label.reserve .ghost { visibility: hidden; }

  /* Tactile: lift on hover (pointer devices only), press in on tap. */
  @media (hover: hover) {
    .btn:not(.ghost):hover:not(:disabled) { transform: translateY(-1px); }
  }
  .btn:active:not(:disabled) { transform: translateY(0) scale(.97); }

  /* glossy dark pill */
  .solid { background: var(--btn-gloss), var(--acc); color: var(--acc-ink); border-color: color-mix(in srgb, var(--acc) 80%, #000); box-shadow: var(--btn-solid); }
  @media (hover: hover) {
    .solid:hover:not(:disabled) { background: var(--btn-gloss), color-mix(in srgb, var(--acc) 90%, var(--paper)); }
  }
  .solid:active:not(:disabled) { box-shadow: var(--btn-press); }

  /* raised paper pill */
  .outline { background: var(--btn-face); color: var(--ink); border-color: var(--line-2); box-shadow: var(--btn-raised); }
  @media (hover: hover) {
    .outline:hover:not(:disabled) { border-color: var(--ink-4); }
  }
  .outline:active:not(:disabled) { background: var(--sunk); box-shadow: var(--btn-press-soft); }

  .ghost { color: var(--ink-2); }
  @media (hover: hover) {
    .ghost:hover:not(:disabled) { background: var(--sunk); color: var(--ink); }
  }
  .ghost:active:not(:disabled) { box-shadow: var(--btn-press-soft); }

  .soft { background: var(--acc-soft); color: var(--acc-text); box-shadow: inset 0 1px 0 rgb(255 255 255 / .5), 0 1px 2px rgb(20 18 12 / .06); }
  @media (hover: hover) {
    .soft:hover:not(:disabled) { background: color-mix(in srgb, var(--acc-soft) 80%, var(--acc)); }
  }
  .soft:active:not(:disabled) { box-shadow: var(--btn-press-soft); }

  .danger { background: var(--btn-gloss), var(--danger); color: #fff; border-color: color-mix(in srgb, var(--danger) 80%, #000); box-shadow: var(--btn-solid); --sheen: rgb(255 255 255 / .35); }
  @media (hover: hover) {
    .danger:hover:not(:disabled) { background: var(--btn-gloss), color-mix(in srgb, var(--danger) 88%, #000); }
  }
  .danger:active:not(:disabled) { box-shadow: var(--btn-press); }
  :global([data-theme="dark"]) .danger { color: var(--paper); }
</style>
