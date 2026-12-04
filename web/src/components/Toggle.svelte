<script lang="ts">
  let { checked, onchange, label }: { checked: boolean; onchange: (v: boolean) => void; label: string } = $props()
</script>

<button class="toggle" class:on={checked} role="switch" aria-checked={checked} aria-label={label} onclick={() => onchange(!checked)}>
  <i></i>
</button>

<style>
  .toggle {
    position: relative; flex: none;
    width: 40px; height: 24px; border-radius: var(--r-pill);
    background: var(--line-2);
    transition: background var(--dur) var(--ease);
  }
  i {
    position: absolute; top: 3px; left: 3px;
    width: 18px; height: 18px; border-radius: 50%;
    background: #fff; box-shadow: 0 1px 3px rgb(0 0 0 / .2);
    transition: transform var(--dur) var(--ease-spring);
  }
  .on { background: var(--acc); }
  .on i { transform: translateX(16px); background: var(--acc-ink); }
</style>
