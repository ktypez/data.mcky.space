<script lang="ts">
  import { toasts, dismissToast } from '../lib/feedback.svelte'
  import Icon from './Icon.svelte'
</script>

<div class="toaster" role="status" aria-live="polite">
  {#each toasts as t (t.id)}
    <button class="toast {t.tone}" onclick={() => dismissToast(t.id)}>
      {#if t.icon}<span class="ic"><Icon name={t.icon} size={15} stroke={2} /></span>{/if}
      <span>{t.message}</span>
    </button>
  {/each}
</div>

<style>
  .toaster {
    position: fixed; z-index: 1000; left: 50%; transform: translateX(-50%);
    bottom: calc(20px + var(--tabbar-h) + env(safe-area-inset-bottom));
    display: flex; flex-direction: column; align-items: center; gap: 8px;
    pointer-events: none; width: max-content; max-width: calc(100% - 32px);
  }
  .toast {
    pointer-events: auto;
    display: inline-flex; align-items: center; gap: 9px;
    min-height: 40px; padding: 8px 16px 8px 10px;
    border-radius: var(--r-pill);
    background: var(--ink); color: var(--paper);
    font-size: var(--fs-sm); font-weight: 500; text-align: left;
    box-shadow: var(--shadow-lg);
    animation: in var(--dur-slow) var(--ease-spring);
  }
  .ic { width: 22px; height: 22px; display: grid; place-items: center; border-radius: 50%; background: color-mix(in srgb, var(--paper) 18%, transparent); }
  .ok .ic { background: var(--ok); color: #fff; }
  .warn .ic, .danger .ic { background: var(--warn); color: #fff; }
  .info .ic { background: var(--info); color: #fff; }
  :global([data-theme="dark"]) .ok .ic,
  :global([data-theme="dark"]) .warn .ic,
  :global([data-theme="dark"]) .danger .ic,
  :global([data-theme="dark"]) .info .ic { color: var(--paper); }
  @keyframes in { from { opacity: 0; transform: translateY(10px) scale(.96); } }
</style>
