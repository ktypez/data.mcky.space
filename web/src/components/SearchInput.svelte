<script lang="ts">
  import Icon from './Icon.svelte'
  import Kbd from './Kbd.svelte'

  let { value = $bindable(''), placeholder = 'ค้นหา…', label, hint, input = $bindable(), compact = false, oninput, onkeydown }: {
    value?: string
    placeholder?: string
    /** Accessible name; defaults to the placeholder. */
    label?: string
    hint?: string[]
    input?: HTMLInputElement
    /** Shorter field for the top bar. */
    compact?: boolean
    oninput?: (value: string) => void
    onkeydown?: (e: KeyboardEvent) => void
  } = $props()
</script>

<label class={['search', { compact }]}>
  <Icon name="search" size={17} />
  <input bind:this={input} bind:value type="search" {placeholder} autocomplete="off" spellcheck="false" enterkeyhint="search" aria-label={label ?? placeholder}
         oninput={() => oninput?.(value)} {onkeydown} />
  {#if value}
    <button class="clear tap" aria-label="ล้างคำค้นหา" onclick={() => { value = ''; oninput?.(''); input?.focus() }}><Icon name="x" size={15} /></button>
  {:else if hint}
    <span class="hint"><Kbd keys={hint} /></span>
  {/if}
</label>

<style>
  .search {
    display: flex; align-items: center; gap: 10px;
    height: 42px; padding: 0 8px 0 12px;
    border: 1px solid var(--line-2);
    border-radius: var(--r-md);
    background: var(--surface);
    color: var(--ink-3);
    transition: border-color var(--dur) var(--ease), box-shadow var(--dur) var(--ease);
  }
  .search:focus-within { border-color: var(--acc); box-shadow: 0 0 0 2px var(--acc-soft); }
  .search:focus-within > :global(svg) { color: var(--acc); }
  input { flex: 1; min-width: 0; height: 100%; border: 0; outline: none; background: transparent; color: var(--ink); font-size: var(--fs-md); }
  input::placeholder { color: var(--ink-4); }
  input::-webkit-search-cancel-button { display: none; }
  .clear { width: 28px; height: 28px; display: grid; place-items: center; border-radius: var(--r-sm); color: var(--ink-3); }
  .hint { padding-right: 6px; }
  .search:focus-within .hint { display: none; }
  .compact { height: 40px; padding-left: 12px; gap: 9px; }
  .compact input { font-size: var(--fs-sm); }
  @media (max-width: 640px) { .hint { display: none; } }
</style>
