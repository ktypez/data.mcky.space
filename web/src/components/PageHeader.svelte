<script lang="ts">
  import type { Snippet } from 'svelte'
  import landscape from '../assets/landscape.webp'
  import { prefs } from '../lib/prefs.svelte'

  let { eyebrow, title, lead, banner = false, aside, children }: {
    eyebrow: string
    title: string
    lead?: string
    banner?: boolean
    aside?: Snippet
    children?: Snippet
  } = $props()
</script>

<header class="ph">
  <div class="text">
    <span class="eyebrow">{eyebrow}</span>
    <h1 class="serif">{title}</h1>
    {#if lead}<p class="lead">{lead}</p>{/if}
  </div>
  {#if aside}<div class="aside">{@render aside()}</div>{/if}
</header>

{#if banner && prefs.look.banner}
  <figure class="banner">
    <img src={landscape} alt="" width="1600" height="679" fetchpriority="high" decoding="async" />
    {#if children}<div class="overlay">{@render children()}</div>{/if}
  </figure>
{/if}

<style>
  .ph { padding-top: clamp(28px, 5vw, 56px); display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; flex-wrap: wrap; }
  .text { min-width: 0; max-width: 640px; }
  .eyebrow { font-size: var(--fs-sm); color: var(--ink-3); }
  h1 { margin-top: 10px; font-size: var(--fs-3xl); line-height: 1.08; letter-spacing: -0.02em; }
  .lead { margin-top: 14px; font-size: var(--fs-lg); line-height: 1.6; color: var(--ink-2); }
  .aside { display: flex; gap: 8px; align-items: center; }

  .banner {
    position: relative; margin: 28px 0 0;
    height: clamp(120px, 18vw, 200px);
    border-radius: var(--r-lg);
    overflow: hidden;
    background: #6bb6f0;
    box-shadow: var(--shadow-md);
  }
  .banner img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 62%; image-rendering: pixelated; }
  :global([data-theme="dark"]) .banner img { filter: brightness(.78) saturate(.9); }
  .overlay { position: absolute; inset: auto 16px 16px 16px; display: flex; gap: 8px; flex-wrap: wrap; }
  @media (max-width: 640px) {
    h1 { margin-top: 6px; }
    .lead { font-size: var(--fs-md); margin-top: 10px; }
    .banner { margin-top: 20px; height: 112px; border-radius: var(--r-md); }
    .overlay { inset: auto 10px 10px 10px; }
  }
</style>
