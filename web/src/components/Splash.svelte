<script lang="ts">
  import { onMount } from 'svelte'
  import sunflower from '../assets/sunflower.png'

  let visible = $state(true)
  onMount(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const t = window.setTimeout(() => (visible = false), reduced ? 60 : 900)
    return () => window.clearTimeout(t)
  })
</script>

{#if visible}
  <div class="splash" aria-hidden="true">
    <img src={sunflower} alt="" width="52" height="158" />
    <span class="serif">DATA Ledger</span>
  </div>
{/if}

<style>
  .splash {
    position: fixed; inset: 0; z-index: 2000;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 18px;
    background: var(--paper);
    animation: out .35s var(--ease) .6s forwards;
    pointer-events: none;
  }
  img { height: 120px; width: auto; image-rendering: pixelated; transform-origin: 50% 100%; animation: grow .6s var(--ease-spring) both; }
  span { font-size: 28px; color: var(--ink); animation: up .5s var(--ease) .12s both; }
  @keyframes grow { from { transform: scaleY(.2); opacity: 0; } }
  @keyframes up { from { transform: translateY(8px); opacity: 0; } }
  @keyframes out { to { opacity: 0; visibility: hidden; } }
</style>
