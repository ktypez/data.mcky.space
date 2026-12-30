<script lang="ts">
  let { checked, onchange, label }: { checked: boolean; onchange: (v: boolean) => void; label: string } = $props()
</script>

<button class={['toggle', { on: checked }]} role="switch" aria-checked={checked} aria-label={label} onclick={() => onchange(!checked)}>
  <i></i>
</button>

<style>
  .toggle {
    position: relative; flex: none;
    width: 40px; height: 24px; border-radius: var(--r-pill);
    background: var(--line-2);
    box-shadow: inset 0 1px 2px rgb(0 0 0 / .14);
    transition: background var(--dur) var(--ease);
  }
  .toggle:active i { width: 22px; }
  .on:active i { transform: translateX(12px); }
  i {
    position: absolute; top: 3px; left: 3px;
    width: 18px; height: 18px; border-radius: 50%;
    background: linear-gradient(180deg, #fff, #f1f0ec); box-shadow: 0 1px 1px rgb(0 0 0 / .12), 0 2px 5px rgb(0 0 0 / .18);
    transition: transform var(--dur) var(--ease-spring), width var(--dur-fast) var(--ease);
  }
  .on { background: var(--acc); }
  .on i { transform: translateX(16px); background: var(--acc-ink); }
</style>
