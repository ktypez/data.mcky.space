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
    display: inline-flex; gap: 0; padding: 0; flex: none;
    max-width: 100%; overflow-x: auto; overscroll-behavior: contain; scrollbar-width: none;
    border-bottom: 1px solid var(--line);
    background: transparent;
  }
  button {
    position: relative; height: 38px; padding: 0 14px;
    border-radius: 0;
    color: var(--ink-3);
    font-size: var(--fs-sm); font-weight: 550; white-space: nowrap;
    display: inline-flex; align-items: center; gap: 6px;
    transition: color var(--dur) var(--ease), background var(--dur) var(--ease);
  }
  .seg::-webkit-scrollbar { display: none; }
  button { flex: none; }
  @media (hover: hover) {
    button:hover { color: var(--acc); }
  }
  .on { color: var(--ink); font-weight: 690; }
  .on::after {
    content: ""; position: absolute; inset-inline: 0; bottom: -1px; height: 3px;
    background: var(--acc); border-radius: 3px 3px 0 0;
  }
</style>
