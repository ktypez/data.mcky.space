<script lang="ts">
  import type { Snippet } from 'svelte'

  let { title, aside }: { title: string; aside?: Snippet } = $props()
</script>

<header class="ph">
  <h1 class="serif">{title}</h1>
  {#if aside}<div class="aside">{@render aside()}</div>{/if}
</header>

<style>
  .ph {
    display: flex; align-items: center; justify-content: space-between; gap: 16px;
    min-height: 40px; padding: clamp(20px, 3.5vw, 36px) 0 16px;
  }
  h1 { font-size: clamp(28px, 3.2vw, 40px); font-weight: 815; line-height: 1.03; letter-spacing: -.03em; }
  .aside { display: flex; gap: 8px; align-items: center; flex: none; }
</style>
