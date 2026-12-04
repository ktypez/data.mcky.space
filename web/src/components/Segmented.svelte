<script lang="ts" generics="T extends string">
  let { options, value = $bindable(), onchange, label = '' }: {
    options: readonly { id: T; label: string }[]
    value: T
    onchange?: (v: T) => void
    label?: string
  } = $props()

  function pick(id: T) {
    value = id
    onchange?.(id)
  }
  function onkey(e: KeyboardEvent) {
    const i = options.findIndex((o) => o.id === value)
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      const next = options[(i + (e.key === 'ArrowRight' ? 1 : -1) + options.length) % options.length]
      pick(next.id)
    }
  }
</script>

<div class="seg" role="radiogroup" aria-label={label} tabindex="-1" onkeydown={onkey}>
  {#each options as o (o.id)}
    <button role="radio" aria-checked={o.id === value} tabindex={o.id === value ? 0 : -1} class:on={o.id === value} onclick={() => pick(o.id)}>
      {o.label}
    </button>
  {/each}
</div>

<style>
  .seg {
    display: inline-flex; gap: 2px; padding: 3px; flex: none;
    max-width: 100%; overflow-x: auto; scrollbar-width: none;
    border: 1px solid var(--line);
    border-radius: var(--r-pill);
    background: var(--sunk);
  }
  button {
    height: 30px; padding: 0 13px;
    border-radius: var(--r-pill);
    color: var(--ink-3);
    font-size: var(--fs-xs); font-weight: 500; white-space: nowrap;
    transition: background var(--dur) var(--ease), color var(--dur) var(--ease), box-shadow var(--dur) var(--ease);
  }
  .seg::-webkit-scrollbar { display: none; }
  button { flex: none; }
  button:hover { color: var(--ink); }
  .on { background: var(--surface); color: var(--ink); box-shadow: var(--shadow-sm), 0 0 0 1px var(--line); }
</style>
