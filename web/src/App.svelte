<script lang="ts">
  import { onMount } from 'svelte'
  import { route, initRouter, go, openRecord, openEditor } from './lib/router.svelte'
  import { prefs, initPrefs, cycleMode, cyclePalette, setMode, PALETTES } from './lib/prefs.svelte'
  import { auth, initAuth, login, logout } from './lib/auth.svelte'
  import { catalog, loadClients, findClient, startAutoRefresh } from './lib/clients.svelte'
  import { startUpdater } from './lib/updater.svelte'
  import { shopValues, joinNames } from './lib/names'

  import Rail from './components/Rail.svelte'
  import TopBar from './components/TopBar.svelte'
  import TabBar from './components/TabBar.svelte'
  import Toaster from './components/Toaster.svelte'
  import BurstLayer from './components/BurstLayer.svelte'
  import Splash from './components/Splash.svelte'
  import UpdateNotice from './components/UpdateNotice.svelte'
  import CommandPalette, { type Command } from './components/CommandPalette.svelte'
  import RecordSheet from './components/RecordSheet.svelte'
  import EditorSheet from './components/EditorSheet.svelte'

  import Ledger from './pages/Ledger.svelte'
  import Trash from './pages/Trash.svelte'
  import Settings from './pages/Settings.svelte'
  import Tokens from './pages/Tokens.svelte'
  import NotFound from './pages/NotFound.svelte'

  let paletteOpen = $state(false)

  onMount(() => {
    const stops = [initRouter(), initPrefs(), startAutoRefresh(), startUpdater()]
    void initAuth()
    void loadClients()
    return () => stops.forEach((stop) => stop())
  })

  // ⌘K / Ctrl+K toggles the command palette from anywhere.
  function onkey(e: KeyboardEvent) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      paletteOpen = !paletteOpen
    }
  }

  const recordClient = $derived(route.record ? findClient(route.record) : undefined)
  const editClient = $derived(route.edit ? findClient(route.edit) : undefined)
  const canEdit = $derived(auth.signedIn && (route.isNew || !!editClient))

  // Editing needs sign-in; an unknown record id becomes a quiet no-op once data is in.
  const sheetMissing = $derived(!catalog.loading && ((route.record && !recordClient) || (route.edit && !editClient)))

  const commands = $derived.by((): Command[] => {
    const nav: Command[] = [
      { id: 'go-ledger', group: 'ไปที่', label: 'สมุดทะเบียน', icon: 'book', keywords: 'ledger home รายการ', run: () => go('ledger') },
      ...(auth.signedIn ? [{ id: 'go-trash', group: 'ไปที่', label: 'ถังขยะ', icon: 'trash', keywords: 'trash ลบ', run: () => go('trash') }] : []),
      { id: 'go-settings', group: 'ไปที่', label: 'ตั้งค่า', icon: 'settings', keywords: 'settings', run: () => go('settings') },
      { id: 'go-tokens', group: 'ไปที่', label: 'Design tokens', icon: 'tokens', keywords: 'tokens design', run: () => go('tokens') },
    ]
    const actions: Command[] = [
      ...(auth.signedIn ? [{ id: 'new', group: 'การทำงาน', label: 'เพิ่มลูกค้าใหม่', icon: 'plus', keywords: 'new add เพิ่ม', run: () => openEditor(null) }] : []),
      { id: 'mode', group: 'การทำงาน', label: `สลับโหมด (ตอนนี้: ${prefs.mode === 'auto' ? 'อัตโนมัติ' : prefs.mode === 'dark' ? 'มืด' : 'สว่าง'})`, icon: prefs.resolved === 'dark' ? 'moon' : 'sun', keywords: 'theme dark light โหมด ธีม', run: cycleMode },
      { id: 'dark', group: 'การทำงาน', label: 'โหมดมืด', icon: 'moon', keywords: 'dark theme', run: () => setMode('dark') },
      { id: 'light', group: 'การทำงาน', label: 'โหมดสว่าง', icon: 'sun', keywords: 'light theme', run: () => setMode('light') },
      { id: 'palette', group: 'การทำงาน', label: `เปลี่ยนพาเลต (ตอนนี้: ${PALETTES.find((p) => p.id === prefs.palette)?.label})`, icon: 'palette', keywords: 'palette color สี', run: cyclePalette },
      auth.signedIn
        ? { id: 'logout', group: 'การทำงาน', label: 'ออกจากระบบ', icon: 'logout', keywords: 'logout sign out', run: () => void logout() }
        : { id: 'login', group: 'การทำงาน', label: 'เข้าสู่ระบบ', icon: 'login', keywords: 'login sign in', run: () => login() },
    ]
    const recent: Command[] = [...catalog.list]
      .sort((a, b) => b.updatedTs - a.updatedTs)
      .slice(0, 6)
      .map((c) => ({ id: `c-${c.id}`, group: 'ลูกค้าล่าสุด', label: joinNames(shopValues(c)) || c.name, icon: 'book', keywords: `${c.names.join(' ')} ${c.branch}`, run: () => openRecord(c.id) }))
    return [...nav, ...actions, ...recent]
  })
</script>

<svelte:window onkeydown={onkey} />

<div class="shell">
  <Rail />
  <div class="main">
    <TopBar onpalette={() => (paletteOpen = true)} />
    <main id="content">
      {#key route.page}
        <div class="page-in">
          {#if route.page === 'ledger'}<Ledger />
          {:else if route.page === 'trash'}<Trash />
          {:else if route.page === 'settings'}<Settings />
          {:else if route.page === 'tokens'}<Tokens />
          {:else}<NotFound />{/if}
        </div>
      {/key}
    </main>
  </div>
</div>
<TabBar />

{#if route.isNew || route.edit}
  {#if canEdit}
    {#key route.edit ?? 'new'}<EditorSheet client={editClient ?? null} />{/key}
  {:else if !auth.checking && !auth.signedIn}
    <!-- Signed-out deep link to the editor: fall back to the record view. -->
    {#if editClient}<RecordSheet client={editClient} />{/if}
  {/if}
{:else if recordClient}
  <RecordSheet client={recordClient} />
{/if}
{#if sheetMissing}<span class="sr-only" role="status">ไม่พบระเบียนนี้</span>{/if}

{#if paletteOpen}<CommandPalette {commands} onclose={() => (paletteOpen = false)} />{/if}

<Toaster />
<BurstLayer />
<UpdateNotice />
<Splash />

<style>
  .shell { display: flex; min-height: 100dvh; }
  .main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  main { flex: 1; padding-bottom: calc(var(--tabbar-h) + env(safe-area-inset-bottom)); }
  .page-in { animation: page-in var(--dur-slow) var(--ease); }
  @keyframes page-in { from { opacity: 0; transform: translateY(6px); } }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
