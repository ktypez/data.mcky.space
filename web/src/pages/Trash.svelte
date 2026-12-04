<script lang="ts">
  import { TRASH_TTL_DAYS, thumbUrl, type TrashRow } from '@ledger/shared'
  import { auth, login } from '../lib/auth.svelte'
  import { fetchTrash, trashAction } from '../lib/write'
  import { refreshClients } from '../lib/clients.svelte'
  import { fmtDateTime } from '../lib/format'
  import { shopValues, personValues, joinNames } from '../lib/names'
  import { toast, burstAt } from '../lib/feedback.svelte'
  import { go } from '../lib/router.svelte'
  import PageHeader from '../components/PageHeader.svelte'
  import Button from '../components/Button.svelte'
  import Badge from '../components/Badge.svelte'
  import Icon from '../components/Icon.svelte'
  import Monogram from '../components/Monogram.svelte'
  import Dialog from '../components/Dialog.svelte'
  import Kbd from '../components/Kbd.svelte'

  const DAY = 86_400_000
  const daysLeft = (at: number) => Math.max(0, TRASH_TTL_DAYS - Math.floor((Date.now() - Number(at || 0)) / DAY))
  const title = (c: TrashRow) => joinNames(shopValues(c)) || c.id || 'ไม่มีชื่อ'
  const customer = (c: TrashRow) => joinNames(personValues(c))
  const photoOf = (c: TrashRow) => { const p = c.images?.[0]; return p ? (thumbUrl(p) ?? p) : null }

  let items = $state<TrashRow[]>([])
  let loading = $state(true)
  let error = $state('')
  let busyId = $state<string | null>(null)
  let confirmItem = $state<TrashRow | null>(null)
  let focused = $state(0)
  const rowEls: HTMLButtonElement[] = $state([])

  async function load() {
    loading = true
    error = ''
    try {
      const rows = await fetchTrash()
      items = Array.isArray(rows) ? rows : []
      focused = Math.min(focused, Math.max(items.length - 1, 0))
    } catch {
      error = 'โหลดถังขยะไม่สำเร็จ'
    } finally {
      loading = false
    }
  }

  let loadedFor = false
  $effect(() => {
    if (auth.signedIn && !loadedFor) { loadedFor = true; void load() }
    if (!auth.signedIn) { loadedFor = false; loading = false }
  })

  async function restore(c: TrashRow, e?: Event) {
    if (busyId) return
    if (e) burstAt(e, { tone: 'ok', size: 40 })
    busyId = c.id
    error = ''
    try {
      await trashAction(c.id, 'restore')
      items = items.filter((x) => x.id !== c.id)
      toast(`กู้คืน “${title(c)}” แล้ว`, { tone: 'ok', icon: 'check' })
      void refreshClients()
      focused = Math.min(focused, Math.max(items.length - 1, 0))
    } catch {
      error = 'กู้คืนไม่สำเร็จ'
      toast('กู้คืนไม่สำเร็จ', { tone: 'warn', icon: 'info' })
    } finally {
      busyId = null
    }
  }

  async function forceDelete(c: TrashRow) {
    if (busyId) return
    busyId = c.id
    error = ''
    try {
      await trashAction(c.id, 'force-delete')
      items = items.filter((x) => x.id !== c.id)
      toast(`ลบ “${title(c)}” ถาวรแล้ว`, { tone: 'warn', icon: 'trash' })
      confirmItem = null
      focused = Math.min(focused, Math.max(items.length - 1, 0))
    } catch {
      error = 'ลบไม่สำเร็จ'
      toast('ลบไม่สำเร็จ', { tone: 'warn', icon: 'info' })
    } finally {
      busyId = null
    }
  }

  function focusRow(i: number) { focused = i; rowEls[i]?.focus() }
  function onRowKey(e: KeyboardEvent, i: number) {
    if (e.key === 'ArrowDown') { e.preventDefault(); focusRow(Math.min(i + 1, items.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); focusRow(Math.max(i - 1, 0)) }
    else if (e.key === 'Enter') { e.preventDefault(); void restore(items[i]) }
    else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); confirmItem = items[i] }
  }
</script>

<div class="page">
  <PageHeader eyebrow="บทที่ II · ถังขยะ" title="รายการที่ลบ" lead={`กู้คืนได้ภายใน ${TRASH_TTL_DAYS} วัน หลังจากนั้นจะถูกลบถาวรโดยอัตโนมัติ`}>
    {#snippet aside()}
      {#if auth.signedIn}
        <div class="aside">
          <span class="count serif tnum">{items.length}<small>รายการ</small></span>
          <Button variant="outline" size="sm" icon="restore" onclick={() => load()} disabled={loading}>รีเฟรช</Button>
        </div>
      {/if}
    {/snippet}
  </PageHeader>

  {#if auth.checking}
    <div class="callout"><p>กำลังตรวจสิทธิ์…</p></div>
  {:else if !auth.signedIn}
    <div class="callout">
      <span class="callout-ic"><Icon name="info" size={18} /></span>
      <div><b>ต้องเข้าสู่ระบบ</b><p>เข้าสู่ระบบเพื่อดูและกู้คืนรายการในถังขยะ</p></div>
      <Button iconRight="arrow-right" onclick={() => login()}>เข้าสู่ระบบ</Button>
    </div>
  {:else}
    <aside class="callout soft">
      <span class="callout-ic"><Icon name="info" size={18} /></span>
      <div>
        <b>ทิปการใช้งาน</b>
        <p>ใช้ <Kbd keys={['↑', '↓']} /> เพื่อเลือก, <Kbd keys={['↵']} /> เพื่อกู้คืน และ <Kbd keys={['Delete']} /> เพื่อลบถาวร</p>
      </div>
    </aside>

    {#if error}<p class="err" role="alert">{error}</p>{/if}

    <section class="card" aria-label="รายการถังขยะ">
      <div class="lhead"><span>รายการ</span><span>หมดอายุ</span><span>การทำงาน</span></div>
      {#if loading}
        <div class="empty">กำลังโหลดถังขยะ…</div>
      {:else if items.length === 0}
        <div class="empty">
          <span class="empty-ic"><Icon name="trash" size={22} /></span>
          <h3 class="serif">ถังขยะว่าง</h3>
          <p>รายการที่ลบจะมาอยู่ที่นี่</p>
          <Button variant="outline" size="sm" onclick={() => go('ledger')}>กลับไปหน้ารายการ</Button>
        </div>
      {:else}
        <div role="list">
          {#each items as c, i (c.id)}
            {@const left = daysLeft(c.deletedAt)}
            {@const img = photoOf(c)}
            <div class="row" class:active={i === focused} role="listitem" onmouseenter={() => (focused = i)}>
              <button bind:this={rowEls[i]} class="who" disabled={busyId === c.id}
                      onfocus={() => (focused = i)} onkeydown={(e) => onRowKey(e, i)} onclick={(e) => restore(c, e)}
                      aria-label={`กู้คืน ${title(c)}`}>
                <span class="ava">{#if img}<img src={img} alt="" loading="lazy" />{:else}<Monogram name={title(c)} size={40} />{/if}</span>
                <span class="txt">
                  <b>{title(c)}</b>
                  <small>{customer(c) ? `${customer(c)} · ` : ''}ลบเมื่อ {fmtDateTime(c.deletedAt)}</small>
                </span>
              </button>
              <span class="left"><Badge tone={left <= 7 ? 'warn' : 'default'}>เหลือ {left} วัน</Badge></span>
              <span class="acts">
                <Button variant="soft" size="sm" icon="restore" disabled={busyId === c.id} onclick={(e) => restore(c, e)}>กู้คืน</Button>
                <Button variant="ghost" size="sm" icon="trash" disabled={busyId === c.id} aria-label={`ลบ ${title(c)} ถาวร`} onclick={() => (confirmItem = c)}>ลบถาวร</Button>
              </span>
            </div>
          {/each}
        </div>
      {/if}
    </section>
  {/if}
</div>

{#if confirmItem}
  {@const c = confirmItem}
  <Dialog title="ลบถาวร?" icon="trash" tone="danger" onclose={() => !busyId && (confirmItem = null)}>
    “{title(c)}” จะถูกลบถาวร รวมถึงรูปภาพทั้งหมด และไม่สามารถกู้คืนได้
    {#snippet actions()}
      <Button variant="ghost" size="sm" disabled={!!busyId} onclick={() => (confirmItem = null)}>ยกเลิก</Button>
      <Button variant="danger" size="sm" icon="trash" disabled={!!busyId} onclick={() => forceDelete(c)}>{busyId ? 'กำลังลบ…' : 'ลบถาวร'}</Button>
    {/snippet}
  </Dialog>
{/if}

<style>
  .page { max-width: 1040px; margin: 0 auto; padding: 0 clamp(16px, 4vw, 40px) 96px; }
  .aside { display: flex; align-items: center; gap: 14px; }
  .count { font-size: 36px; line-height: 1; display: inline-flex; align-items: baseline; gap: 6px; }
  .count small { font-family: var(--font-body); font-size: var(--fs-xs); color: var(--ink-3); }

  .callout { display: flex; align-items: center; gap: 14px; margin-top: 32px; padding: 16px 18px; border: 1px solid var(--line); border-radius: var(--r-md); background: var(--surface); }
  .callout.soft { background: var(--surface-2); }
  .callout > div { flex: 1; min-width: 0; }
  .callout b { font-size: var(--fs-sm); font-weight: 600; }
  .callout p { font-size: var(--fs-sm); color: var(--ink-3); margin-top: 2px; line-height: 1.8; }
  .callout-ic { width: 34px; height: 34px; flex: none; display: grid; place-items: center; border-radius: var(--r-sm); background: var(--sun-soft); color: var(--warn); }
  .err { margin-top: 14px; padding: 10px 14px; border-radius: var(--r-sm); background: var(--danger-soft); color: var(--danger); font-size: var(--fs-sm); }

  .card { margin-top: 20px; border: 1px solid var(--line); border-radius: var(--r-lg); background: var(--surface); box-shadow: var(--shadow-sm); overflow: hidden; }
  .lhead, .row { display: grid; grid-template-columns: minmax(0, 1fr) 120px 220px; align-items: center; gap: 16px; padding: 0 20px; }
  .lhead { height: 40px; border-bottom: 1px solid var(--line); background: var(--surface-2); font-size: var(--fs-2xs); color: var(--ink-3); }
  .lhead span:last-child { text-align: right; }
  .row { min-height: 68px; border-bottom: 1px solid var(--line); transition: background var(--dur-fast) var(--ease); }
  .row:last-child { border-bottom: 0; }
  .row.active { background: var(--surface-2); }
  .who { display: flex; align-items: center; gap: 14px; min-width: 0; padding: 12px 0; text-align: left; border-radius: var(--r-sm); }
  .who:focus-visible { outline: 2px solid var(--acc); outline-offset: 4px; }
  .ava { width: 40px; height: 40px; flex: none; border-radius: var(--r-sm); overflow: hidden; background: var(--sunk); filter: grayscale(.6); }
  .ava img { width: 100%; height: 100%; object-fit: cover; }
  .txt { display: flex; flex-direction: column; min-width: 0; }
  .txt b { font-weight: 500; font-size: var(--fs-md); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .txt small { font-size: var(--fs-xs); color: var(--ink-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .acts { display: flex; justify-content: flex-end; gap: 6px; }

  .empty { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 56px 24px; text-align: center; color: var(--ink-3); font-size: var(--fs-sm); }
  .empty-ic { width: 52px; height: 52px; display: grid; place-items: center; border-radius: 50%; background: var(--sunk); margin-bottom: 6px; }
  .empty h3 { font-size: var(--fs-xl); color: var(--ink); }
  .empty p { margin-bottom: 8px; }

  @media (max-width: 760px) {
    .lhead { display: none; }
    .row { grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: 'who left' 'acts acts'; padding: 4px 14px 12px; gap: 4px 10px; }
    .who { grid-area: who; } .left { grid-area: left; } .acts { grid-area: acts; justify-content: flex-start; }
    .callout { flex-wrap: wrap; }
  }
</style>
