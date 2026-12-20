<script lang="ts">
  import type { Client } from '../lib/model'
  import { PAYMENT } from '../lib/model'
  import { fmtDateTime, copyText, clientClip, googleMapsUrl } from '../lib/format'
  import { shopValues, personValues, joinNames } from '../lib/names'
  import { auth } from '../lib/auth.svelte'
  import { openEditor, closeSheet, recordLink } from '../lib/router.svelte'
  import { deleteClient } from '../lib/write'
  import { removeClient, refreshClients } from '../lib/clients.svelte'
  import { toast, burstAt } from '../lib/feedback.svelte'
  import { plusCode } from '../lib/geo'
  import { layer } from '../lib/layers'
  import Dialog from './Dialog.svelte'
  import Button from './Button.svelte'
  import Badge from './Badge.svelte'
  import Icon from './Icon.svelte'
  import Monogram from './Monogram.svelte'

  let { client }: { client: Client } = $props()

  let index = $state(0)
  let broken = $state<Record<string, boolean>>({})
  let lightbox = $state(false)
  let confirmDelete = $state(false)
  let deleting = $state(false)
  let copied = $state<'all' | 'link' | null>(null)
  let startX: number | null = null
  let startY: number | null = null

  // Reset the carousel when a different record is shown.
  let lastId = ''
  $effect.pre(() => {
    if (client.id !== lastId) { lastId = client.id; index = 0; broken = {} }
  })

  const photos = $derived(client.photos)
  const photo = $derived(photos[index])
  const shops = $derived(joinNames(shopValues(client)))
  const customers = $derived(joinNames(personValues(client)))
  const pay = $derived(client.payment ? PAYMENT[client.payment] : null)
  const hasCoords = $derived(typeof client.lat === 'number' && typeof client.lng === 'number')

  function step(delta: number, e?: Event) {
    if (photos.length < 2) return
    if (e) burstAt(e, { size: 32 })
    index = (index + delta + photos.length) % photos.length
  }
  function onDown(e: PointerEvent) { startX = e.clientX; startY = e.clientY }
  function onUp(e: PointerEvent) {
    if (startX === null || startY === null) return
    const dx = e.clientX - startX, dy = e.clientY - startY
    startX = startY = null
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1)
    else if (Math.abs(dx) < 8 && Math.abs(dy) < 8 && photo && !broken[photo]) lightbox = true
  }

  async function copy(kind: 'all' | 'link', e: MouseEvent) {
    burstAt(e, { size: 40 })
    const ok = await copyText(kind === 'all' ? clientClip(client) : recordLink(client.id))
    if (ok) { copied = kind; setTimeout(() => { if (copied === kind) copied = null }, 1800) }
    toast(ok ? (kind === 'all' ? 'คัดลอกข้อมูลแล้ว' : 'คัดลอกลิงก์แล้ว') : 'คัดลอกไม่สำเร็จ', { tone: ok ? 'ok' : 'warn', icon: ok ? 'check' : 'info' })
  }

  async function softDelete() {
    if (deleting) return
    deleting = true
    try {
      await deleteClient(client.id)
      removeClient(client.id)
      toast('ย้ายไปถังขยะแล้ว (กู้คืนได้ 30 วัน)', { tone: 'warn', icon: 'trash' })
      confirmDelete = false
      closeSheet()
      void refreshClients()
    } catch {
      toast('ลบไม่สำเร็จ', { tone: 'warn', icon: 'info' })
    } finally {
      deleting = false
    }
  }

  function onLightboxKey(e: KeyboardEvent) {
    if (e.key === 'ArrowRight') step(1)
    else if (e.key === 'ArrowLeft') step(-1)
  }
</script>

<article class="detail-page" aria-label="รายละเอียดลูกค้า">
  <header class="page-header">
    <button class="back" onclick={closeSheet}><Icon name="chevron-left" size={17} /> กลับ</button>
    <span class="crumb">สมุดทะเบียน <Icon name="chevron-right" size={12} /> <span class="mono">#{client.id.slice(0, 8)}</span></span>
  </header>
  <div class="content">
    <div class="media" role="presentation" onpointerdown={onDown} onpointerup={onUp}>
      {#if photo && !broken[photo]}
        <img src={photo} alt={shops} decoding="async" onerror={() => (broken = { ...broken, [photo]: true })} />
        <span class="zoom"><Icon name="expand" size={14} /></span>
      {:else}
        <div class="mono-fill"><Monogram name={shops || client.name} size={88} /></div>
      {/if}
      {#if photos.length > 1}
        <button class="nav prev" onclick={(e) => { e.stopPropagation(); step(-1, e) }} onpointerdown={(e) => e.stopPropagation()} onpointerup={(e) => e.stopPropagation()} aria-label="รูปก่อนหน้า"><Icon name="chevron-left" size={18} /></button>
        <button class="nav next" onclick={(e) => { e.stopPropagation(); step(1, e) }} onpointerdown={(e) => e.stopPropagation()} onpointerup={(e) => e.stopPropagation()} aria-label="รูปถัดไป"><Icon name="chevron-right" size={18} /></button>
        <span class="count tnum">{index + 1} / {photos.length}</span>
      {/if}
    </div>

    <div class="tags">
      {#if pay}<Badge tone={pay.tone} icon={client.payment === 'card' ? 'card' : 'bolt'}>{pay.label}</Badge>{:else}<Badge>ทั่วไป</Badge>{/if}
      {#if photos.length}<Badge icon="photo">มีรูป {photos.length}</Badge>{/if}
      {#if client.note}<Badge tone="sun" icon="note">มีโน้ต</Badge>{/if}
    </div>

    <h2 class="serif title">{shops}</h2>
    {#if customers}<p class="subtitle">ลูกค้า · {customers}</p>{/if}
    {#if client.branch}<p class="subtitle">สาขา · {client.branch}</p>{/if}

    <div class="actions">
      <Button icon={copied === 'all' ? 'check' : 'copy'} onclick={(e) => copy('all', e)} reserve={['คัดลอกแล้ว', 'คัดลอกข้อมูล']}>{copied === 'all' ? 'คัดลอกแล้ว' : 'คัดลอกข้อมูล'}</Button>
      <Button variant="outline" icon={copied === 'link' ? 'check' : 'link'} onclick={(e) => copy('link', e)} reserve={['คัดลอกแล้ว', 'ลิงก์']}>{copied === 'link' ? 'คัดลอกแล้ว' : 'ลิงก์'}</Button>
      {#if auth.signedIn}
        <Button variant="outline" icon="edit" onclick={() => openEditor(client.id)}>แก้ไข</Button>
        <Button variant="ghost" icon="trash" onclick={(e) => { burstAt(e, { tone: 'warn', size: 36 }); confirmDelete = true }}>ลบ</Button>
      {/if}
    </div>

    {#if client.note}
      <section class="note">
        <Icon name="note" size={16} />
        <p>{client.note}</p>
      </section>
    {/if}

    <section class="section details-card">
      <h3>รายละเอียด</h3>
      <dl>
        <div><dt>ที่อยู่</dt><dd>{client.address || '—'}</dd></div>
        <div><dt>ชื่อร้าน</dt><dd>{joinNames(client.shopNames) || '—'}</dd></div>
        <div><dt>ลูกค้า</dt><dd>{joinNames(client.names) || '—'}</dd></div>
        {#if client.branch}<div><dt>สาขา</dt><dd>{client.branch}</dd></div>{/if}
        <div><dt>การชำระ</dt><dd>{pay ? pay.label : 'เก็บเงิน'}</dd></div>
        <div><dt>สร้างเมื่อ</dt><dd>{fmtDateTime(client.createdAt)}</dd></div>
        <div><dt>อัปเดตล่าสุด</dt><dd>{fmtDateTime(client.updatedTs)}</dd></div>
        <div><dt>รหัส</dt><dd class="mono">{client.id}</dd></div>
      </dl>
    </section>

    {#if hasCoords}
      <section class="section details-card coords-card">
        <h3>พิกัด</h3>
        <a class="coord" href={googleMapsUrl(client.lat!, client.lng!)} target="_blank" rel="noreferrer">
          <span class="pin"><Icon name="pin" size={18} /></span>
          <span class="coord-txt">
            <b class="mono">{client.lat!.toFixed(6)}, {client.lng!.toFixed(6)}</b>
            <small class="mono">{plusCode(client.lat!, client.lng!)}</small>
          </span>
          <span class="open">Google Maps <Icon name="arrow-up-right" size={14} /></span>
        </a>
      </section>
    {/if}

    <p class="foot mono">record {client.id} · สร้าง {fmtDateTime(client.createdAt)}</p>
  </div>
</article>

{#if confirmDelete}
  <Dialog title="ย้ายไปถังขยะ?" icon="trash" tone="warn" onclose={() => !deleting && (confirmDelete = false)}>
    “{shops}” จะย้ายไปถังขยะ และกู้คืนได้ภายใน 30 วัน
    {#snippet actions()}
      <Button variant="ghost" size="sm" disabled={deleting} onclick={() => (confirmDelete = false)}>ยกเลิก</Button>
      <Button variant="solid" size="sm" icon="trash" disabled={deleting} onclick={softDelete} reserve={['กำลังลบ…', 'ย้ายไปถังขยะ']}>{deleting ? 'กำลังลบ…' : 'ย้ายไปถังขยะ'}</Button>
    {/snippet}
  </Dialog>
{/if}

{#if lightbox && photo}
  <div class="lightbox" role="dialog" aria-modal="true" aria-label="รูปภาพ" tabindex="-1"
       use:layer={() => (lightbox = false)} onkeydown={onLightboxKey}
       onclick={(e) => e.target === e.currentTarget && (lightbox = false)}>
    <img src={photo} alt={`รูปที่ ${index + 1}`} />
    {#if photos.length > 1}
      <button class="lb-nav prev" aria-label="รูปก่อนหน้า" onclick={() => step(-1)}><Icon name="chevron-left" size={22} /></button>
      <button class="lb-nav next" aria-label="รูปถัดไป" onclick={() => step(1)}><Icon name="chevron-right" size={22} /></button>
      <span class="lb-count tnum">{index + 1} / {photos.length}</span>
    {/if}
    <button class="lb-close" onclick={() => (lightbox = false)} aria-label="ปิดรูป"><Icon name="close" size={18} /> ปิด</button>
  </div>
{/if}

<style>
  .crumb { display: inline-flex; align-items: center; gap: 6px; }
  .crumb .mono { font-size: var(--fs-2xs); }
  .detail-page { width: min(100% - 40px, 900px); margin: 0 auto; padding: 18px 0 40px; }
  .page-header { display: flex; align-items: center; gap: 14px; padding-bottom: 16px; border-bottom: 1px solid var(--line); margin-bottom: 22px; }
  .back { display: inline-flex; align-items: center; gap: 4px; padding: 7px 10px; border-radius: var(--r-pill); color: var(--ink-2); font-size: var(--fs-sm); }
  @media (hover: hover) {
    .back:hover { background: var(--surface-2); color: var(--ink); }
  }
  .content { padding: 0 0 28px; }

  .media {
    position: relative; aspect-ratio: 4 / 3;
    border-radius: var(--r-md); overflow: clip;
    background: var(--sunk); border: 1px solid var(--line);
    touch-action: pan-y; user-select: none; cursor: zoom-in;
  }
  .media img { width: 100%; height: 100%; object-fit: cover; }
  .mono-fill { width: 100%; height: 100%; display: grid; place-items: center; cursor: default; }
  .zoom { position: absolute; top: 10px; right: 10px; width: 28px; height: 28px; display: grid; place-items: center; border-radius: 50%; background: rgb(0 0 0 / .4); color: #fff; }
  .nav {
    position: absolute; top: 50%; transform: translateY(-50%);
    width: 36px; height: 36px; display: grid; place-items: center;
    border-radius: 50%; background: rgb(255 255 255 / .9); color: #141413; box-shadow: var(--shadow-md);
  }
  .prev { left: 10px; } .next { right: 10px; }
  .count { position: absolute; bottom: 10px; left: 50%; transform: translateX(-50%); padding: 2px 10px; border-radius: var(--r-pill); background: rgb(0 0 0 / .5); color: #fff; font-size: var(--fs-2xs); }

  .tags { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 18px; }
  .title { margin-top: 12px; font-size: var(--fs-2xl); line-height: 1.15; letter-spacing: -0.015em; word-break: break-word; }
  .subtitle { margin-top: 4px; font-size: var(--fs-sm); color: var(--ink-2); }
  .actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 18px; }

  .note {
    display: flex; gap: 10px; margin-top: 20px; padding: 14px 16px;
    border-radius: var(--r-md); background: var(--sun-soft); color: var(--ink);
  }
  .note :global(svg) { flex: none; margin-top: 3px; color: var(--warn); }
  .note p { white-space: pre-wrap; font-size: var(--fs-sm); line-height: 1.6; }

  .section { margin-top: 26px; }
  h3 { font-size: var(--fs-xs); color: var(--ink-3); padding-bottom: 8px; border-bottom: 1px solid var(--line); }
  dl { margin: 0; }
  dl div { display: grid; grid-template-columns: 112px minmax(0, 1fr); gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--line); }
  .details-card { overflow: clip; border: 1px solid var(--line); border-radius: var(--r-lg); background: var(--surface); box-shadow: var(--shadow-card); }
  .details-card h3 { padding: 14px 18px 10px; }
  .details-card dl div { padding: 11px 18px; }
  .details-card dl div:last-child { border-bottom: 0; }
  .coords-card .coord { margin: 0; padding: 12px 18px; border: 0; border-radius: 0; }
  @media (hover: hover) {
    .coords-card .coord:hover { background: var(--surface-2); }
  }
  dt { font-size: var(--fs-sm); color: var(--ink-3); }
  dd { margin: 0; font-size: var(--fs-sm); color: var(--ink); word-break: break-word; }
  dd.mono, .foot { font-size: var(--fs-xs); }

  .coord {
    display: flex; align-items: center; gap: 12px; margin-top: 12px; padding: 12px;
    border: 1px solid var(--line); border-radius: var(--r-md);
    text-decoration: none; transition: border-color var(--dur) var(--ease);
  }
  @media (hover: hover) {
    .coord:hover { border-color: var(--line-2); }
  }
  .pin { width: 38px; height: 38px; display: grid; place-items: center; border-radius: var(--r-sm); background: var(--acc-soft); color: var(--acc-text); flex: none; }
  .coord-txt { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .coord-txt b { font-weight: 500; font-size: var(--fs-sm); }
  .coord-txt small { color: var(--ink-3); font-size: var(--fs-2xs); }
  .open { display: inline-flex; align-items: center; gap: 4px; font-size: var(--fs-xs); color: var(--ink-2); white-space: nowrap; }
  .foot { margin-top: 26px; color: var(--ink-4); }

  .lightbox {
    position: fixed; inset: 0; z-index: 980;
    display: grid; place-items: center; padding: 56px 16px;
    background: rgb(10 10 9 / .92); outline: none;
    animation: fade var(--dur) var(--ease);
  }
  .lightbox img { max-width: 100%; max-height: 100%; object-fit: contain; border-radius: var(--r-sm); }
  .lb-nav { position: absolute; top: 50%; transform: translateY(-50%); width: 44px; height: 44px; display: grid; place-items: center; border-radius: 50%; background: rgb(255 255 255 / .12); color: #fff; }
  .lb-nav.prev { left: 16px; } .lb-nav.next { right: 16px; }
  .lb-count { position: absolute; bottom: 20px; left: 50%; transform: translateX(-50%); color: rgb(255 255 255 / .8); font-size: var(--fs-xs); }
  .lb-close { position: absolute; top: 14px; right: 14px; display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 14px; border-radius: var(--r-pill); background: rgb(255 255 255 / .12); color: #fff; font-size: var(--fs-sm); }
  @keyframes fade { from { opacity: 0; } }
  @media (max-width: 640px) { .detail-page { width: min(100% - 36px, 900px); padding-top: 14px; } dl div { grid-template-columns: 96px minmax(0, 1fr); } }
</style>
