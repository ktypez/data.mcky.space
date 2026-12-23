<script lang="ts">
  import type { Client } from '../lib/model'
  import { clientClip, copyText, branchValue } from '../lib/format'
  import { shopValues, personValues, joinNames } from '../lib/names'
  import { toast, burstAt } from '../lib/feedback.svelte'
  import { thumbUrl } from '@ledger/shared'
  import Monogram from './Monogram.svelte'
  import Badge from './Badge.svelte'
  import Button from './Button.svelte'
  import Icon from './Icon.svelte'
  import Dialog from './Dialog.svelte'

  let { client, onopen }: { client: Client; onopen: (c: Client) => void } = $props()

  const photo = $derived(client.photos[0])
  const thumb = $derived(thumbUrl(photo))
  let src = $state<string | null>(null)
  let failed = $state(false)
  let showNote = $state(false)
  // Prefer the 96 px R2 thumbnail; fall back to the full photo, then monogram.
  $effect(() => { src = thumb ?? photo ?? null; failed = false })
  function onerror() {
    if (src && src === thumb && photo) src = photo
    else failed = true
  }

  const noPhoto = $derived(!photo)
  const shops = $derived(joinNames(shopValues(client)))
  const customers = $derived(joinNames(personValues(client)))
  const branch = $derived(branchValue(client.branch))

  async function copy(e: MouseEvent) {
    e.stopPropagation()
    const ok = await copyText(clientClip(client))
    burstAt(e, { tone: ok ? 'ok' : 'warn', size: 34 })
    toast(ok ? 'คัดลอกข้อมูลลูกค้าแล้ว' : 'คัดลอกไม่สำเร็จ', { tone: ok ? 'ok' : 'warn', icon: ok ? 'check' : 'info' })
  }
</script>

<div class="row" role="button" tabindex="0" onclick={() => onopen(client)}
     onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onopen(client) } }}>
  <span class="ava">
    {#if src && !failed}
      <img {src} alt="" loading="lazy" decoding="async" width="44" height="44" {onerror} />
    {:else}
      <Monogram name={client.name} size={44} />
    {/if}
  </span>

  <span class="who">
    <span class="name" title={shops}>{shops}</span>
    <span class="sub">
      {#if customers}<span title={customers}>{customers}</span>{/if}
      {#if customers && branch}<i>·</i>{/if}
      {#if branch}<span class="branch" title={`สาขา · ${branch}`}>สาขา {branch}</span>{/if}
    </span>
  </span>

  <span class="flags">
    {#if noPhoto}<Badge>ไม่มีรูป</Badge>{/if}
  </span>

  <!-- Note marker stays visible on phones; tap opens the note without leaving the list. -->
  <span class="note-slot">
    {#if client.note}
      <button class="note tap" title={client.note} aria-label="ดูโน้ต" onclick={(e) => { e.stopPropagation(); showNote = true }}>
        <Badge tone="sun" icon="note">มีโน้ต</Badge>
      </button>
    {/if}
  </span>

  <button class="copy tap" aria-label="คัดลอกข้อมูลลูกค้า" title="คัดลอกข้อมูลลูกค้า" onclick={copy}>
    <Icon name="copy" size={15} />
  </button>
</div>

{#if showNote}
  <Dialog title={`โน้ต · ${shops}`} icon="note" onclose={() => (showNote = false)}>
    <p class="note-body">{client.note}</p>
    {#snippet actions()}<Button variant="outline" onclick={() => (showNote = false)}>ปิด</Button>{/snippet}
  </Dialog>
{/if}

<style>
  .row {
    display: grid;
    grid-template-columns: 44px minmax(0, 1.6fr) minmax(0, 1fr) 80px 36px;
    align-items: center; gap: 16px;
    min-height: 72px; padding: 12px 20px;
    border-bottom: 1px solid var(--line);
    cursor: pointer; outline: none;
    content-visibility: auto; contain-intrinsic-size: auto 72px;
    transition: background var(--dur-fast) var(--ease), box-shadow var(--dur-fast) var(--ease);
  }
  .row:last-child { border-bottom: 0; }
  .row:focus-visible { background: color-mix(in srgb, var(--hl-soft) 32%, var(--surface)); box-shadow: inset 3px 0 0 var(--hl); }
  @media (hover: hover) {
    .row:hover { background: color-mix(in srgb, var(--hl-soft) 32%, var(--surface)); box-shadow: inset 3px 0 0 var(--hl); }
  }
  .row:active { background: color-mix(in srgb, var(--hl-soft) 55%, var(--surface)); }
  .ava { width: 44px; height: 44px; border-radius: var(--r-sm); overflow: hidden; background: var(--sunk); }
  .ava img { width: 100%; height: 100%; object-fit: cover; }
  .who { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .name { font-size: var(--fs-md); font-weight: 500; color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .sub { display: flex; gap: 6px; min-width: 0; font-size: var(--fs-xs); color: var(--ink-3); white-space: nowrap; overflow: hidden; }
  .sub span { overflow: hidden; text-overflow: ellipsis; }
  .sub i { font-style: normal; color: var(--ink-4); }
  .branch { flex: none; max-width: 50%; }
  .flags { display: flex; gap: 5px; flex-wrap: wrap; min-width: 0; }
  .note-slot { display: flex; justify-content: flex-end; min-width: 0; }
  .note { display: inline-flex; border-radius: var(--r-pill); }
  .note-body { white-space: pre-wrap; line-height: 1.6; }
  .copy {
    width: 34px; height: 34px; display: grid; place-items: center;
    border-radius: 50%; color: var(--ink-3);
  }

  @media (max-width: 760px) {
    .row { grid-template-columns: 44px minmax(0, 1fr) auto 34px; gap: 12px; padding: 12px 14px; }
    .flags { display: none; }
  }
</style>
