<script lang="ts">
  let { label, display, hint = '', min = 0, max = 100, step = 1, value, oninput, inline = false }: {
    label: string; display: string; hint?: string; min?: number; max?: number; step?: number; value: number; oninput: (v: number) => void
    /** One-row layout for settings lists: label · track · value. */
    inline?: boolean
  } = $props()
  const id = `sl-${Math.random().toString(36).slice(2, 8)}`
  const pct = $derived(((value - min) / (max - min)) * 100)
</script>

<div class={['slider', { inline }]}>
  {#if inline}
    <label for={id}>{label}</label>
    <input {id} type="range" {min} {max} {step} {value} style="--p:{pct}%" oninput={(e) => oninput(Number(e.currentTarget.value))} />
    <span class="val tnum">{display}</span>
  {:else}
    <div class="top">
      <label for={id}>{label}</label>
      <span class="val tnum">{display}</span>
    </div>
    <input {id} type="range" {min} {max} {step} {value} style="--p:{pct}%" oninput={(e) => oninput(Number(e.currentTarget.value))} />
    {#if hint}<p class="hint">{hint}</p>{/if}
  {/if}
</div>

<style>
  .slider { display: flex; flex-direction: column; gap: 8px; }
  .slider.inline { display: grid; grid-template-columns: minmax(0, 1fr) minmax(120px, 200px) 52px; align-items: center; gap: 14px; }
  .top { display: flex; justify-content: space-between; align-items: baseline; }
  label { font-size: var(--fs-sm); font-weight: 500; }
  .val { font-size: var(--fs-xs); color: var(--ink-3); font-variant-numeric: tabular-nums; }
  .inline .val { text-align: right; }
  .hint { font-size: var(--fs-xs); color: var(--ink-3); }
  input { appearance: none; width: 100%; height: 22px; background: transparent; margin: 0; }
  input::-webkit-slider-runnable-track { height: 4px; border-radius: 4px; background: linear-gradient(90deg, var(--acc) var(--p), var(--line) var(--p)); }
  input::-moz-range-track { height: 4px; border-radius: 4px; background: linear-gradient(90deg, var(--acc) var(--p), var(--line) var(--p)); }
  input::-webkit-slider-thumb { appearance: none; width: 18px; height: 18px; margin-top: -7px; border-radius: 50%; background: var(--btn-face); border: 1px solid var(--line-2); box-shadow: var(--btn-raised-hover), inset 0 0 0 4px var(--surface), inset 0 0 0 9px var(--hl); transition: transform var(--dur-fast) var(--ease); }
  input::-moz-range-thumb { width: 18px; height: 18px; border-radius: 50%; background: var(--btn-face); border: 1px solid var(--line-2); box-shadow: var(--btn-raised-hover), inset 0 0 0 4px var(--surface), inset 0 0 0 9px var(--hl); }
  input:active::-webkit-slider-thumb { transform: scale(1.15); }
</style>
