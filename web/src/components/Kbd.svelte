<script lang="ts">
  let { keys }: { keys: string[] } = $props()
</script>

<span class="kbd" aria-hidden="true">{#each keys as k}<kbd>{k}</kbd>{/each}</span>

<style>
  .kbd { display: inline-flex; gap: 3px; flex: none; }
  kbd {
    min-width: 20px; height: 20px; padding: 0 5px;
    display: inline-grid; place-items: center;
    border: 1px solid var(--line); border-bottom-width: 2px;
    border-radius: 5px;
    background: var(--surface-2); color: var(--ink-3);
    font-family: var(--font-mono); font-size: 10.5px; line-height: 1;
  }
</style>
