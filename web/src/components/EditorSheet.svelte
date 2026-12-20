<script lang="ts">
  import { untrack } from 'svelte'
  import { MAX_IMAGES } from '@ledger/shared'
  import type { Client } from '../lib/model'
  import { normalize, paymentToBadge } from '../lib/model'
  import { saveClient } from '../lib/write'
  import { upsertClient, refreshClients } from '../lib/clients.svelte'
  import { closeSheet, swapToRecord } from '../lib/router.svelte'
  import { toast, burstAt } from '../lib/feedback.svelte'
  import Dialog from './Dialog.svelte'
  import Button from './Button.svelte'
  import Icon from './Icon.svelte'
  import Segmented from './Segmented.svelte'
  import MapPicker from './MapPicker.svelte'
  import LocationField from './LocationField.svelte'
  import PhotoUpload from './PhotoUpload.svelte'

  let { client }: { client: Client | null } = $props()

  type BadgeChoice = 'none' | 'penpay' | 'credit'
  const BADGES = [
    { id: 'none', label: 'เก็บเงิน' },
    { id: 'penpay', label: 'วางบิล' },
    { id: 'credit', label: 'บัตรเครดิต' },
  ] as const

  // Form state is seeded once from the record being edited.
  const seed = untrack(() => client)
  const isEdit = !!seed
  let names = $state<string[]>(seed?.names.length ? [...seed.names] : [''])
  let shops = $state<string[]>(seed?.shopNames.length ? [...seed.shopNames] : [''])
  let branch = $state(seed?.branch ?? '')
  let address = $state(seed?.address ?? '')
  let lat = $state<number | null>(seed?.lat ?? null)
  let lng = $state<number | null>(seed?.lng ?? null)
  let images = $state<string[]>(seed ? [...seed.photos] : [])
  let thumbs = $state<Record<string, string | null>>({})
  let badge = $state<BadgeChoice>(paymentToBadge(seed?.payment ?? null) ?? 'none')
  let notes = $state(seed?.note ?? '')
  const originalImages = seed ? [...seed.photos] : []

  let photoModal = $state(false)
  let saving = $state(false)
  let error = $state('')
  let confirmLeave = $state(false)

  const fieldsSnapshot = () => JSON.stringify([names, shops, branch, address, lat, lng, badge, notes])
  const initialFields = fieldsSnapshot()
  const imagesChanged = $derived(images.length !== originalImages.length || images.some((src, i) => src !== originalImages[i]))
  const dirty = $derived(imagesChanged || fieldsSnapshot() !== initialFields)
  const hasName = $derived(names.some((n) => n.trim()) || shops.some((s) => s.trim()))

  function requestClose() {
    if (saving) return
    if (dirty) confirmLeave = true
    else closeSheet()
  }

  function setCoords(a: number, b: number) {
    lat = Math.round(a * 1e6) / 1e6
    lng = Math.round(b * 1e6) / 1e6
  }

  function removePhoto(i: number, e: Event) {
    burstAt(e, { tone: 'warn', size: 28 })
    const removed = images[i]
    images = images.filter((_, idx) => idx !== i)
    if (removed in thumbs) {
      const next = { ...thumbs }
      delete next[removed]
      thumbs = next
    }
  }

  async function save(e?: Event) {
    if (saving) return
    if (!hasName) { error = 'กรุณากรอกชื่อลูกค้าหรือชื่อร้านอย่างน้อยหนึ่งช่อง'; return }
    if (e) burstAt(e, { tone: 'ok', size: 48 })
    saving = true
    error = ''
    try {
      const saved = await saveClient({
        id: seed?.id ?? null,
        name: names.map((x) => x.trim()).filter(Boolean),
        shopName: shops.map((x) => x.trim()).filter(Boolean),
        branch: branch.trim(),
        address: address.trim(),
        lat, lng,
        images: $state.snapshot(images),
        thumbs: $state.snapshot(thumbs),
        originalImages,
        badge: badge === 'none' ? null : badge,
        notes: notes.trim() || null,
        createdAt: seed?.createdAt ?? null,
      })
      // Update locally and return at once; reconcile in the background.
      const record = normalize(saved)
      upsertClient(record)
      toast('บันทึกระเบียนแล้ว', { tone: 'ok', icon: 'check' })
      swapToRecord(record.id)
      void refreshClients()
    } catch (err) {
      error = err instanceof Error ? err.message : 'บันทึกไม่สำเร็จ'
    } finally {
      saving = false
    }
  }

  function onkey(e: KeyboardEvent) {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); void save() }
  }
</script>

<svelte:window onkeydown={onkey} />

<section class="editor-page" aria-label={isEdit ? 'แก้ไขลูกค้า' : 'เพิ่มลูกค้าใหม่'}>
  <header class="page-header">
    <div><span class="eyebrow">{isEdit ? 'แก้ไขระเบียน' : 'ระเบียนใหม่'}{#if dirty} · <span class="dirty">ยังไม่บันทึก</span>{/if}</span>
      <h1 class="serif">{isEdit ? 'แก้ไขลูกค้า' : 'เพิ่มลูกค้าใหม่'}</h1></div>
    <Button variant="ghost" onclick={requestClose}>ยกเลิก</Button>
  </header>
  <form class="form" onsubmit={(e) => { e.preventDefault(); void save() }}>

    <fieldset>
      <legend>ชื่อลูกค้า</legend>
      {#each names as _, i (i)}
        <div class="multi">
          <input class="field-input" bind:value={names[i]} placeholder="ชื่อลูกค้า" data-autofocus={i === 0 ? true : undefined} />
          {#if names.length > 1}
            <button type="button" class="sq" aria-label="ลบชื่อ" onclick={() => (names = names.filter((_, x) => x !== i))}><Icon name="x" size={15} /></button>
          {/if}
        </div>
      {/each}
      <button type="button" class="add" onclick={(e) => { burstAt(e, { size: 26 }); names.push('') }}><Icon name="plus" size={14} /> เพิ่มชื่อ</button>
    </fieldset>

    <fieldset>
      <legend>ชื่อร้าน</legend>
      {#each shops as _, i (i)}
        <div class="multi">
          <input class="field-input" bind:value={shops[i]} placeholder="ชื่อร้าน" />
          {#if shops.length > 1}
            <button type="button" class="sq" aria-label="ลบชื่อร้าน" onclick={() => (shops = shops.filter((_, x) => x !== i))}><Icon name="x" size={15} /></button>
          {/if}
        </div>
      {/each}
      <button type="button" class="add" onclick={(e) => { burstAt(e, { size: 26 }); shops.push('') }}><Icon name="plus" size={14} /> เพิ่มชื่อร้าน</button>
    </fieldset>

    <div class="grid2">
      <label class="field"><span class="lbl">สาขา</span><input class="field-input" bind:value={branch} placeholder="สาขา" /></label>
      <label class="field"><span class="lbl">ที่อยู่</span><input class="field-input" bind:value={address} placeholder="ที่อยู่" /></label>
    </div>

    <fieldset>
      <legend>ตำแหน่ง
        {#if lat != null}<button type="button" class="clear-loc" onclick={() => { lat = null; lng = null }}>ล้างพิกัด</button>{/if}
      </legend>
      <MapPicker {lat} {lng} onchange={setCoords} />
      <LocationField {lat} {lng} onchange={setCoords} />
    </fieldset>

    <fieldset>
      <legend>ประเภทชำระ</legend>
      <Segmented options={BADGES} bind:value={badge} label="ประเภทชำระ" />
    </fieldset>

    <label class="field"><span class="lbl">โน้ต</span><textarea class="field-input" bind:value={notes} rows="3" placeholder="โน้ตเพิ่มเติม"></textarea></label>

    <fieldset>
      <legend>รูปภาพ <span class="muted">({images.length}/{MAX_IMAGES})</span></legend>
      <div class="photos">
        {#each images as src, i (src)}
          <div class="photo">
            <img {src} alt={`รูป ${i + 1}`} />
            <button type="button" class="rm" aria-label="ลบรูป" onclick={(e) => removePhoto(i, e)}><Icon name="x" size={13} /></button>
            {#if src.startsWith('data:')}<span class="new">ใหม่</span>{/if}
          </div>
        {/each}
        {#if images.length < MAX_IMAGES}
          <button type="button" class="upload" onclick={() => (photoModal = true)}><Icon name="photo" size={20} /><span>เพิ่มรูป</span></button>
        {/if}
      </div>
    </fieldset>

    {#if error}<p class="err" role="alert">{error}</p>{/if}
  </form>

  <footer class="page-footer">
    <Button icon="check" onclick={save} disabled={saving} reserve={['กำลังบันทึก…', 'บันทึก']}>{saving ? 'กำลังบันทึก…' : 'บันทึก'}</Button>
    <Button variant="ghost" onclick={requestClose} disabled={saving}>ยกเลิก</Button>
    <span class="kb muted">Ctrl/⌘ + Enter</span>
  </footer>
</section>

{#if photoModal}
  <PhotoUpload onclose={() => (photoModal = false)} onadd={(data, thumb) => {
    if (images.length < MAX_IMAGES) { images.push(data); thumbs[data] = thumb }
  }} />
{/if}

{#if confirmLeave}
  <Dialog title="ทิ้งการแก้ไข?" icon="info" tone="warn" onclose={() => (confirmLeave = false)}>
    ข้อมูลที่แก้ไขยังไม่ได้บันทึก หากปิดตอนนี้การแก้ไขจะหายไป
    {#snippet actions()}
      <Button variant="ghost" size="sm" onclick={() => (confirmLeave = false)}>แก้ไขต่อ</Button>
      <Button variant="danger" size="sm" onclick={() => { confirmLeave = false; closeSheet() }}>ทิ้งการแก้ไข</Button>
    {/snippet}
  </Dialog>
{/if}

<style>
  .dirty { color: var(--warn); }
  .editor-page { width: min(100% - 40px, 780px); margin: 0 auto; padding: 28px 0 calc(40px + env(safe-area-inset-bottom)); }
  .page-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding-bottom: 22px; border-bottom: 1px solid var(--line); }
  .eyebrow { font-size: var(--fs-xs); color: var(--ink-3); }
  h1 { margin-top: 5px; font-size: var(--fs-2xl); letter-spacing: -0.015em; }
  .form { display: flex; flex-direction: column; gap: 22px; padding: 24px 0; }
  .page-footer { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; padding-top: 16px; border-top: 1px solid var(--line); }
  fieldset { border: 0; margin: 0; padding: 0; min-width: 0; display: flex; flex-direction: column; gap: 8px; }
  legend, .lbl { display: flex; align-items: center; gap: 8px; width: 100%; padding: 0; margin-bottom: 8px; font-size: var(--fs-xs); font-weight: 500; color: var(--ink-2); }
  fieldset legend { margin-bottom: 0; padding-bottom: 8px; }
  .field { display: flex; flex-direction: column; min-width: 0; }
  .grid2 { display: grid; grid-template-columns: 1fr 1.6fr; gap: 12px; }
  .multi { display: flex; gap: 8px; }
  .sq { width: 42px; flex: none; display: grid; place-items: center; border: 1px solid var(--line-2); border-radius: var(--r-sm); color: var(--ink-3); background: var(--btn-face); box-shadow: var(--btn-raised); transition: box-shadow var(--dur) var(--ease), border-color var(--dur) var(--ease), color var(--dur) var(--ease), transform var(--dur-fast) var(--ease); }
  @media (hover: hover) {
    .sq:hover { color: var(--danger); border-color: var(--danger); }
  }
  .sq:active { transform: scale(.95); box-shadow: var(--btn-press-soft); }
  .add { align-self: flex-start; display: inline-flex; align-items: center; gap: 5px; height: 28px; padding: 0 10px; border-radius: var(--r-pill); font-size: var(--fs-xs); color: var(--ink-2); border: 1px dashed var(--line-2); }
  @media (hover: hover) {
    .add:hover { color: var(--hl-ink); border-color: var(--hl); background: var(--hl-soft); }
  }
  .add:active { transform: scale(.96); }
  .clear-loc { margin-left: auto; font-size: var(--fs-2xs); color: var(--ink-3); }
  @media (hover: hover) {
    .clear-loc:hover { color: var(--danger); }
  }

  .photos { display: flex; gap: 10px; flex-wrap: wrap; }
  .photo, .upload { position: relative; width: 112px; height: 112px; border-radius: var(--r-md); overflow: clip; }
  .photo { border: 1px solid var(--line); }
  .photo img { width: 100%; height: 100%; object-fit: cover; }
  .rm { position: absolute; top: 6px; right: 6px; width: 24px; height: 24px; display: grid; place-items: center; border-radius: 50%; background: rgb(0 0 0 / .55); color: #fff; }
  .new { position: absolute; left: 6px; bottom: 6px; padding: 1px 7px; border-radius: var(--r-pill); background: var(--sun); color: #141413; font-size: 10px; font-weight: 600; }
  .upload { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; border: 1.5px dashed var(--line-2); color: var(--ink-3); font-size: var(--fs-xs); }
  @media (hover: hover) {
    .upload:hover { border-color: var(--hl); color: var(--hl-ink); background: var(--hl-soft); }
  }
  .err { padding: 10px 14px; border-radius: var(--r-sm); background: var(--danger-soft); color: var(--danger); font-size: var(--fs-sm); }
  .kb { margin-left: auto; font-size: var(--fs-2xs); }

  @media (max-width: 640px) {
    .editor-page { width: min(100% - 36px, 780px); padding-top: 20px; }
    .grid2 { grid-template-columns: 1fr; }
    .kb { display: none; }
  }
</style>
