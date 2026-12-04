<script lang="ts" module>
  export interface Command {
    id: string
    label: string
    icon?: string
    group: string
    hint?: string[]
    keywords?: string
    run: () => void
  }
</script>

<script lang="ts">
  import { layer } from '../lib/layers'
  import { tokenize } from '../lib/model'
  import Icon from './Icon.svelte'
  import Kbd from './Kbd.svelte'

  let { commands, onclose }: { commands: Command[]; onclose: () => void } = $props()
  let q = $state('')
  let active = $state(0)
  let listEl: HTMLDivElement | undefined = $state()

  const filtered = $derived.by(() => {
    const tokens = tokenize(q)
    if (!tokens.length) return commands
    return commands.filter((c) => {
      const hay = `${c.label} ${c.group} ${c.keywords ?? ''}`.toLowerCase()
      return tokens.every((t) => hay.includes(t))
    })
  })
  const groups = $derived.by(() => {
    const map = new Map<string, Command[]>()
    for (const c of filtered) {
      if (!map.has(c.group)) map.set(c.group, [])
      map.get(c.group)!.push(c)
    }
    return [...map.entries()]
  })

  $effect(() => { void q; active = 0 })
  $effect(() => {
    listEl?.querySelector(`[data-idx="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  })

  function choose(c: Command | undefined) {
    if (!c) return
    onclose()
    c.run()
  }
  function onkey(e: KeyboardEvent) {
    const n = filtered.length
    if (e.key === 'ArrowDown') { e.preventDefault(); if (n) active = (active + 1) % n }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (n) active = (active - 1 + n) % n }
    else if (e.key === 'Enter') { e.preventDefault(); choose(filtered[active]) }
  }
</script>

<div class="scrim" role="presentation" onclick={(e) => e.target === e.currentTarget && onclose()}>
  <div class="palette" role="dialog" aria-modal="true" aria-label="คำสั่งด่วน" tabindex="-1" use:layer={onclose} onkeydown={onkey}>
    <div class="head">
      <Icon name="search" size={18} />
      <input data-autofocus bind:value={q} placeholder="ค้นหาคำสั่ง หน้า หรือลูกค้า…" autocomplete="off" spellcheck="false"
             role="combobox" aria-expanded="true" aria-controls="cmd-list" aria-activedescendant={filtered.length ? `cmd-${active}` : undefined} />
      <Kbd keys={['esc']} />
    </div>
    <div class="list" id="cmd-list" role="listbox" bind:this={listEl}>
      {#if filtered.length === 0}
        <p class="empty">ไม่พบผลลัพธ์สำหรับ “{q}”</p>
      {:else}
        {#each groups as [group, items] (group)}
          <div class="group">{group}</div>
          {#each items as c (c.id)}
            {@const idx = filtered.indexOf(c)}
            <button id="cmd-{idx}" data-idx={idx} role="option" aria-selected={idx === active} class="item" class:on={idx === active}
                    onmousemove={() => (active = idx)} onclick={() => choose(c)}>
              <span class="ic"><Icon name={c.icon ?? 'sparkles'} size={16} /></span>
              <span class="label">{c.label}</span>
              {#if c.hint}<Kbd keys={c.hint} />{/if}
            </button>
          {/each}
        {/each}
      {/if}
    </div>
    <div class="foot"><Kbd keys={['↑', '↓']} /> เลือก <Kbd keys={['↵']} /> เปิด</div>
  </div>
</div>

<style>
  .scrim {
    position: fixed; inset: 0; z-index: 950;
    display: flex; justify-content: center; align-items: flex-start;
    padding: min(14vh, 120px) 16px 16px;
    background: var(--scrim);
    animation: fade var(--dur) var(--ease);
  }
  .palette {
    width: min(100%, 600px); max-height: min(70vh, 560px);
    display: flex; flex-direction: column;
    border: 1px solid var(--line); border-radius: var(--r-lg);
    background: var(--surface); box-shadow: var(--shadow-lg);
    overflow: hidden; outline: none;
    animation: pop var(--dur-slow) var(--ease-spring);
  }
  .head { display: flex; align-items: center; gap: 12px; height: 56px; padding: 0 16px; border-bottom: 1px solid var(--line); color: var(--ink-3); }
  input { flex: 1; min-width: 0; border: 0; outline: none; background: transparent; color: var(--ink); font-size: var(--fs-lg); }
  input::placeholder { color: var(--ink-4); }
  .list { flex: 1; overflow-y: auto; padding: 6px; }
  .group { padding: 12px 10px 6px; font-size: var(--fs-2xs); color: var(--ink-4); }
  .item {
    width: 100%; display: flex; align-items: center; gap: 12px;
    min-height: 42px; padding: 6px 10px;
    border-radius: var(--r-sm); text-align: left; color: var(--ink-2);
  }
  .item.on { background: var(--sunk); color: var(--ink); }
  .ic { width: 28px; height: 28px; display: grid; place-items: center; border-radius: var(--r-xs); border: 1px solid var(--line); background: var(--surface); flex: none; }
  .label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--fs-md); }
  .empty { padding: 28px; text-align: center; color: var(--ink-3); font-size: var(--fs-sm); }
  .foot { display: flex; align-items: center; gap: 6px; padding: 9px 14px; border-top: 1px solid var(--line); font-size: var(--fs-2xs); color: var(--ink-4); background: var(--surface-2); }
  @keyframes fade { from { opacity: 0; } }
  @keyframes pop { from { opacity: 0; transform: translateY(-6px) scale(.98); } }
</style>
