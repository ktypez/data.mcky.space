<script lang="ts">
  import type { Snippet } from 'svelte'

  let { title, aside }: { title: string; aside?: Snippet } = $props()
</script>

<header class="ph">
  <h1 class="serif"><span class="mark">{title}</span></h1>
  {#if aside}<div class="aside">{@render aside()}</div>{/if}
</header>

<style>
  .ph {
    display: flex; align-items: center; justify-content: space-between; gap: 16px;
    min-height: 40px; padding-top: clamp(20px, 3.5vw, 36px);
  }
  h1 { font-size: var(--fs-2xl); line-height: 1.1; letter-spacing: -0.015em; }
  /* highlighter stroke behind the lower half of the title */
  .mark {
    padding: 0 .12em;
    background: linear-gradient(transparent 58%, var(--hl-soft) 58%, var(--hl-soft) 92%, transparent 92%);
    -webkit-box-decoration-break: clone; box-decoration-break: clone;
  }
  .aside { display: flex; gap: 8px; align-items: center; flex: none; }
</style>
