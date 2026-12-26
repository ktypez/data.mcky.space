<script lang="ts">
  import { catalog, loadClients } from '../lib/clients.svelte'
  import { auth, login } from '../lib/auth.svelte'
  import { openRecord, openEditor } from '../lib/router.svelte'
  import { VIEWS, query, viewQuery, type ViewId } from '../lib/model'
  import { burstAt } from '../lib/feedback.svelte'
  import PageHeader from '../components/PageHeader.svelte'
  import { search } from '../lib/search.svelte'
  import Segmented from '../components/Segmented.svelte'
  import ClientRow from '../components/ClientRow.svelte'
  import Button from '../components/Button.svelte'
  import Icon from '../components/Icon.svelte'

  const PAGE = 80

  let view = $state<ViewId>('recent')
  let limit = $state(PAGE)
  let sentinel: HTMLDivElement | undefined = $state()

  const total = $derived(catalog.list.length)
  const q = $derived(search.q)
  const rows = $derived(query(catalog.list, { q, ...viewQuery(view) }))
  const filtered = $derived(view !== 'recent' && view !== 'name')
  const visible = $derived(rows.slice(0, limit))

  // A new query starts from the top of the list again.
  $effect(() => { void q; void view; limit = PAGE })

  // Render progressively: extend the window as the sentinel nears the viewport.
  $effect(() => {
    if (!sentinel) return
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) limit += PAGE
    }, { rootMargin: '800px 0px' })
    io.observe(sentinel)
    return () => io.disconnect()
  })

  function clear() { search.q = ''; if (filtered) view = 'recent' }
</script>

<div class="page">
  <PageHeader title="สมุดทะเบียน">
    {#snippet aside()}
      {#if auth.signedIn}
        <span class="desk-add"><Button icon="plus" onclick={(e) => { burstAt(e, { tone: 'ok', size: 44 }); openEditor(null) }}>เพิ่มลูกค้า</Button></span>
      {:else if !auth.checking}
        <span class="desk-add"><Button variant="outline" onclick={() => login()}>เข้าสู่ระบบ</Button></span>
      {/if}
    {/snippet}
  </PageHeader>

  <section class="tools" aria-label="มุมมอง">
    <div class="views"><Segmented options={VIEWS} bind:value={view} label="มุมมอง" /></div>
    {#if q}<span class="searching">ผลการค้นหา “<b>{q}</b>”</span>{/if}
  </section>

  <div class="summary">
    <span class="tnum"><b>{rows.length.toLocaleString('th-TH')}</b> จาก {total.toLocaleString('th-TH')} รายการ</span>
    {#if q || filtered}<button class="reset" onclick={clear}>ล้างตัวกรอง</button>{/if}
    {#if !auth.checking && !auth.signedIn}<span class="guest-hint">ดูข้อมูลได้ทั่วไป · เข้าสู่ระบบเพื่อดูโน้ตและแก้ไข</span>{/if}
    {#if catalog.loading && total > 0}<span class="sync"><i></i>กำลังซิงก์</span>{/if}
  </div>

  <section class="card" aria-busy={catalog.loading && total === 0}>
    {#if catalog.loading && total === 0}
      {#each Array(6) as _, i (i)}
        <div class="skel"><span class="a"></span><span class="l"><i></i><i></i></span></div>
      {/each}
    {:else if catalog.error && total === 0}
      <div class="state">
        <span class="state-ic warn"><Icon name="info" size={22} /></span>
        <h3 class="serif">โหลดข้อมูลไม่สำเร็จ</h3>
        <p>{catalog.error}</p>
        <Button variant="outline" onclick={() => loadClients(true)}>ลองใหม่</Button>
      </div>
    {:else if rows.length === 0}
      <div class="state">
        <span class="state-ic"><Icon name="search" size={22} /></span>
        <h3 class="serif">{total === 0 ? 'ยังไม่มีลูกค้าในสมุด' : 'ไม่พบรายการที่ตรงกัน'}</h3>
        <p>{total === 0
          ? (auth.signedIn ? 'เริ่มบันทึกลูกค้ารายแรกได้เลย' : 'เข้าสู่ระบบเพื่อเพิ่มลูกค้ารายแรก')
          : 'ลองคำค้นอื่น หรือล้างตัวกรอง'}</p>
        {#if total > 0}<Button variant="outline" onclick={clear}>ล้างตัวกรอง</Button>
        {:else if auth.signedIn}<Button icon="plus" onclick={() => openEditor(null)}>เพิ่มลูกค้า</Button>
        {:else if !auth.checking}<Button variant="outline" onclick={() => login()}>เข้าสู่ระบบ</Button>{/if}
      </div>
    {:else}
      <div class="list" role="list">
        {#each visible as c (c.id)}
          <div role="listitem"><ClientRow client={c} onopen={(x) => openRecord(x.id)} /></div>
        {/each}
      </div>
      {#if visible.length < rows.length}<div class="more" bind:this={sentinel}>กำลังแสดงเพิ่ม…</div>{/if}
    {/if}
  </section>

  {#if catalog.error && total > 0}
    <p class="stale">ข้อมูลอาจไม่ล่าสุด — {catalog.error} <button onclick={() => loadClients(true)}>ลองใหม่</button></p>
  {/if}
</div>

{#if auth.signedIn}
  <button class="fab" aria-label="เพิ่มลูกค้า" onclick={(e) => { burstAt(e, { tone: 'ok', size: 52 }); openEditor(null) }}>
    <Icon name="plus" size={24} />
  </button>
{/if}

<style>
  .page { max-width: 1040px; margin: 0 auto; padding: 0 clamp(16px, 4vw, 40px) 96px; }
  .tools { display: flex; gap: 12px; align-items: center; margin-top: 20px; }
  .searching { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--fs-sm); color: var(--ink-3); }
  .searching b { color: var(--ink); font-weight: 500; }
  .views { flex: none; min-width: 0; max-width: 100%; }

  .summary { display: flex; align-items: center; gap: 14px; margin: 18px 0 10px; font-size: var(--fs-sm); color: var(--ink-3); }
  .summary b { color: var(--hl-ink); font-weight: 600; }
  .reset { font-size: var(--fs-xs); color: var(--ink-2); text-decoration: underline; text-underline-offset: 3px; }
  .sync { margin-left: auto; display: inline-flex; align-items: center; gap: 6px; font-size: var(--fs-2xs); }
  .guest-hint { margin-left: auto; font-size: var(--fs-2xs); color: var(--ink-4); text-align: right; }
  .sync i { width: 6px; height: 6px; border-radius: 50%; background: var(--acc); animation: pulse 1.2s ease-in-out infinite; }

  .card { border: 1px solid var(--line); border-radius: var(--r-lg); background: var(--surface); box-shadow: var(--shadow-card); overflow: clip; transition: box-shadow var(--dur) var(--ease); }
  .more { padding: 18px; text-align: center; font-size: var(--fs-xs); color: var(--ink-4); }

  .skel { display: flex; align-items: center; gap: 16px; height: 72px; padding: 0 20px; border-bottom: 1px solid var(--line); }
  .skel .a { width: 44px; height: 44px; border-radius: var(--r-sm); }
  .skel .l { flex: 1; display: flex; flex-direction: column; gap: 8px; }
  .skel i { display: block; height: 10px; border-radius: 6px; width: 46%; }
  .skel i + i { width: 28%; }
  .skel .a, .skel i { background: linear-gradient(90deg, var(--sunk), var(--surface-2), var(--sunk)); background-size: 200% 100%; animation: shimmer 1.4s linear infinite; }

  .state { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 56px 24px; text-align: center; }
  .state-ic { width: 52px; height: 52px; display: grid; place-items: center; border-radius: 50%; background: var(--sunk); color: var(--ink-3); margin-bottom: 6px; }
  .state-ic.warn { background: var(--warn-soft); color: var(--warn); }
  .state h3 { font-size: var(--fs-xl); }
  .state p { font-size: var(--fs-sm); color: var(--ink-3); margin-bottom: 10px; }
  .stale { margin-top: 12px; font-size: var(--fs-xs); color: var(--warn); }
  .stale button { text-decoration: underline; color: inherit; }

  .fab {
    position: fixed; right: max(20px, env(safe-area-inset-right)); bottom: calc(var(--tabbar-h) + 20px + env(safe-area-inset-bottom));
    z-index: 60; width: 56px; height: 56px; display: none; place-items: center;
    border-radius: 50%; background: var(--btn-gloss), var(--ink); color: var(--paper);
    box-shadow: var(--btn-solid-hover);
    transition: transform var(--dur) var(--ease-spring), box-shadow var(--dur) var(--ease);
  }
  .fab:active { transform: scale(.94); box-shadow: var(--btn-press), var(--btn-solid); }

  @keyframes shimmer { to { background-position: -200% 0; } }
  @keyframes pulse { 50% { opacity: .3; } }

  @media (max-width: 960px) { .fab { display: grid; } .desk-add { display: none; } }
  @media (max-width: 760px) {
    .tools { flex-direction: column; align-items: stretch; }
    .views :global(.seg) { display: flex; width: 100%; }
    .views :global(.seg button) { flex: 1 0 auto; }
    .summary { flex-wrap: wrap; gap: 8px 14px; }
    .guest-hint { margin-left: 0; flex-basis: 100%; text-align: left; }
  }
</style>
