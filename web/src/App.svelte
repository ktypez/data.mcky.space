<script lang="ts">
  import { onMount } from 'svelte'
  import { route, initRouter } from './lib/router.svelte'
  import { initPrefs } from './lib/prefs.svelte'
  import { auth, initAuth } from './lib/auth.svelte'
  import { catalog, loadClients, findClient, startAutoRefresh, upgradeToAdmin } from './lib/clients.svelte'
  import { startUpdater } from './lib/updater.svelte'
  import { focusSearch } from './lib/search.svelte'

  import Rail from './components/Rail.svelte'
  import TopBar from './components/TopBar.svelte'
  import TabBar from './components/TabBar.svelte'
  import Toaster from './components/Toaster.svelte'
  import BurstLayer from './components/BurstLayer.svelte'
  import Splash from './components/Splash.svelte'
  import UpdateNotice from './components/UpdateNotice.svelte'
  import RecordSheet from './components/RecordSheet.svelte'
  import EditorSheet from './components/EditorSheet.svelte'

  import Ledger from './pages/Ledger.svelte'
  import Trash from './pages/Trash.svelte'
  import Settings from './pages/Settings.svelte'
  import Tokens from './pages/Tokens.svelte'
  import NotFound from './pages/NotFound.svelte'

  onMount(() => {
    const stops = [initRouter(), initPrefs(), startAutoRefresh(), startUpdater()]
    // Auth and catalog reads can hit storage/network; keep them off the
    // first interactive frame on slow/4x-throttled devices.
    // Public catalog paints immediately; sign-in upgrades it with admin notes.
    setTimeout(() => void loadClients(), 0)
    setTimeout(() => {
      void initAuth().then(() => { if (auth.signedIn) upgradeToAdmin() })
    }, 0)
    return () => {
      stops.forEach((stop) => stop())
    }
  })

  // `/` (outside text fields) or ⌘K / Ctrl+K jumps to the top-bar search box.
  function onkey(e: KeyboardEvent) {
    if (document.documentElement.classList.contains('layer-open')) return
    const t = e.target as HTMLElement | null
    const typing = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)
    const cmdK = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k'
    if (cmdK || (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey)) {
      e.preventDefault()
      focusSearch()
    }
  }

  const recordClient = $derived(route.record ? findClient(route.record) : undefined)
  const editClient = $derived(route.edit ? findClient(route.edit) : undefined)
  const canEdit = $derived(auth.signedIn && (route.isNew || !!editClient))

  // Editing needs sign-in; an unknown record id becomes a quiet no-op once data is in.
  const sheetMissing = $derived(!catalog.loading && ((route.record && !recordClient) || (route.edit && !editClient)))
</script>

<svelte:window onkeydown={onkey} />

<div class="shell">
  <Rail />
  <div class="main">
    <TopBar />
    <main id="content">
      {#if route.isNew || route.edit}
        {#if canEdit}
          {#key route.edit ?? 'new'}<EditorSheet client={editClient ?? null} />{/key}
        {:else if !auth.checking && !auth.signedIn}
          {#if editClient}<RecordSheet client={editClient} />{/if}
        {/if}
      {:else if recordClient}
        <RecordSheet client={recordClient} />
      {:else}
      {#key route.page}
        <div class="page-in">
          {#if route.page === 'ledger'}<Ledger />
          {:else if route.page === 'trash'}<Trash />
          {:else if route.page === 'settings'}<Settings />
          {:else if route.page === 'tokens'}<Tokens />
          {:else}<NotFound />{/if}
        </div>
      {/key}
      {/if}
    </main>
  </div>
</div>
<TabBar />

{#if sheetMissing}<span class="sr-only" role="status">ไม่พบระเบียนนี้</span>{/if}

<Toaster />
<BurstLayer />
<UpdateNotice />
<Splash />

<style>
  .shell { position: relative; z-index: 1; display: flex; min-height: 100dvh; }
  .main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  main { flex: 1; padding-bottom: calc(var(--tabbar-h) + env(safe-area-inset-bottom)); }
  .page-in { animation: page-in var(--dur-slow) var(--ease); }
  @keyframes page-in { from { opacity: 0; transform: translateY(6px); } }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
