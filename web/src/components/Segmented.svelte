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
    <button role="radio" aria-checked={o.id === value} tabindex={o.id === value ? 0 : -1} class={{ on: o.id === value }} onclick={() => pick(o.id)}>
      {o.label}
    </button>
  {/each}
</div>

<style>
  .seg {
    display: inline-flex; gap: 2px; padding: 3px; flex: none;
    max-width: 100%; overflow-x: auto; overscroll-behavior: contain; scrollbar-width: none;
    border: 1px solid var(--line);
    border-radius: var(--r-pill);
    background: var(--sunk);
    box-shadow: inset 0 1px 2px rgb(0 0 0 / .06);
  }
  button {
    position: relative; height: 30px; padding: 0 13px;
    border-radius: var(--r-pill);
    color: var(--ink-3);
    font-size: var(--fs-xs); font-weight: 500; white-space: nowrap;
    display: inline-flex; align-items: center; gap: 6px;
    transition: background var(--dur) var(--ease), color var(--dur) var(--ease), box-shadow var(--dur) var(--ease), transform var(--dur-fast) var(--ease);
  }
  button:active { transform: scale(.96); }
  .seg::-webkit-scrollbar { display: none; }
  button { flex: none; }
  @media (hover: hover) {
    button:hover { color: var(--ink); }
  }
  .on { background: var(--btn-face); color: var(--ink); }
  .on::after {
    content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
    box-shadow: var(--btn-raised), 0 0 0 1px var(--line);
    background: radial-gradient(circle at 8px 50%, var(--hl) 0 3px, var(--hl-soft) 3.5px 5px, transparent 5.5px);
  }
</style>
