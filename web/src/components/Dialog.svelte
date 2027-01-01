<script lang="ts">
  import type { Snippet } from 'svelte'
  import { layer } from '../lib/layers'
  import Icon from './Icon.svelte'

  let { title, icon = 'info', tone = 'default', onclose, children, actions }: {
    title: string
    icon?: string
    tone?: 'default' | 'danger' | 'warn'
    onclose: () => void
    children: Snippet
    actions: Snippet
  } = $props()
</script>

<div class="scrim" role="presentation" onclick={(e) => e.target === e.currentTarget && onclose()}>
  <div class="dialog" role="alertdialog" aria-modal="true" aria-label={title} tabindex="-1" {@attach layer(() => onclose())}>
    <span class="ic {tone}"><Icon name={icon} size={20} /></span>
    <h2 class="serif">{title}</h2>
    <div class="text">{@render children()}</div>
    <div class="acts">{@render actions()}</div>
  </div>
</div>

<style>
  .scrim {
    position: fixed; inset: 0; z-index: 900;
    display: grid; place-items: center; padding: 20px;
    background: var(--scrim);
    animation: fade var(--dur) var(--ease);
  }
  .dialog {
    width: min(100%, 400px); padding: 24px;
    border: 1px solid var(--line-2); border-radius: var(--r-md);
    background: var(--surface); box-shadow: var(--shadow-lg);
    overflow: clip;
    outline: none;
    animation: pop var(--dur-slow) var(--ease-spring);
  }
  .ic { width: 40px; height: 40px; display: grid; place-items: center; border-radius: var(--r-sm); background: var(--sunk); color: var(--ink-2); }
  .ic.danger { background: var(--danger-soft); color: var(--danger); }
  .ic.warn { background: var(--warn-soft); color: var(--warn); }
  h2 { margin-top: 16px; font-size: var(--fs-xl); font-weight: 815; }
  .text { margin-top: 6px; font-size: var(--fs-sm); color: var(--ink-2); }
  .acts { display: flex; justify-content: flex-end; gap: 8px; margin-top: 22px; }
  @keyframes fade { from { opacity: 0; } }
  @keyframes pop { from { opacity: 0; transform: translateY(6px) scale(.97); } }
</style>
