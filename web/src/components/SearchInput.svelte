<script lang="ts">
  import Icon from './Icon.svelte'
  import Kbd from './Kbd.svelte'

  let { value = $bindable(''), placeholder = 'ค้นหา…', hint, input = $bindable() }: {
    value?: string
    placeholder?: string
    hint?: string[]
    input?: HTMLInputElement
  } = $props()
</script>

<label class="search">
  <Icon name="search" size={17} />
  <input bind:this={input} bind:value type="search" {placeholder} autocomplete="off" spellcheck="false" enterkeyhint="search" aria-label={placeholder} />
  {#if value}
    <button class="clear" aria-label="ล้างคำค้นหา" onclick={() => { value = ''; input?.focus() }}><Icon name="x" size={15} /></button>
  {:else if hint}
    <span class="hint"><Kbd keys={hint} /></span>
  {/if}
</label>

<style>
  .search {
    display: flex; align-items: center; gap: 10px;
    height: 42px; padding: 0 8px 0 14px;
    border: 1px solid var(--line-2);
    border-radius: var(--r-pill);
    background: var(--surface);
    color: var(--ink-3);
    transition: border-color var(--dur) var(--ease), box-shadow var(--dur) var(--ease);
  }
  .search:focus-within { border-color: var(--ink-3); box-shadow: 0 0 0 3px var(--acc-soft); }
  input { flex: 1; min-width: 0; height: 100%; border: 0; outline: none; background: transparent; color: var(--ink); font-size: var(--fs-md); }
  input::placeholder { color: var(--ink-4); }
  input::-webkit-search-cancel-button { display: none; }
  .clear { width: 28px; height: 28px; display: grid; place-items: center; border-radius: 50%; color: var(--ink-3); }
  .clear:hover { background: var(--sunk); color: var(--ink); }
  .hint { padding-right: 6px; }
  @media (max-width: 640px) { .hint { display: none; } }
</style>
