<script lang="ts">
  import { auth, login, logout } from '../lib/auth.svelte'
  import { prefs, cycleMode } from '../lib/prefs.svelte'
  import { go, route } from '../lib/router.svelte'
  import { burstAt } from '../lib/feedback.svelte'
  import { search, registerSearchBox } from '../lib/search.svelte'
  import Icon from './Icon.svelte'
  import SearchInput from './SearchInput.svelte'

  let box: HTMLInputElement | undefined = $state()
  let width = $state(1024)
  $effect(() => registerSearchBox(box))

  const placeholder = $derived(width <= 640
    ? 'ค้นหาลูกค้า…'
    : auth.signedIn ? 'ค้นหาชื่อ ร้าน สาขา หรือโน้ต…' : 'ค้นหาชื่อ ร้าน หรือสาขา…')

  // The box always searches the ledger: typing anywhere else jumps there.
  function oninput(v: string) {
    if (v && route.page !== 'ledger') go('ledger')
  }
  function onkeydown(e: KeyboardEvent) {
    const el = e.currentTarget as HTMLInputElement
    if (e.key === 'Escape') {
      if (search.q) { e.stopPropagation(); search.q = '' } else el.blur()
    } else if (e.key === 'Enter') {
      if (route.page !== 'ledger') go('ledger')
      // touch keyboards: Enter = done, show the results
      if (matchMedia('(hover: none)').matches) el.blur()
    }
  }
  const modeIcon = $derived(prefs.mode === 'auto' ? 'auto' : prefs.mode === 'dark' ? 'moon' : 'sun')
  const modeLabel = $derived(prefs.mode === 'auto' ? 'โหมด: อัตโนมัติ' : prefs.mode === 'dark' ? 'โหมด: มืด' : 'โหมด: สว่าง')
</script>

<svelte:window bind:innerWidth={width} />

<header class="top">
  <a class="brand" href="/" onclick={(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); go('ledger') }}>
    <img class="mini-mark" src="/favicon.svg" alt="" width="28" height="28" />
    <span class="serif word">DATA Ledger</span>
  </a>

  <div class="find" role="search">
    <SearchInput compact bind:value={search.q} bind:input={box} {placeholder} label="ค้นหาลูกค้า" hint={['/']} {oninput} {onkeydown} />
  </div>

  <div class="actions">

    <button class="icon-btn tap" onclick={(e) => { burstAt(e, { size: 36 }); cycleMode() }} aria-label={modeLabel} title={modeLabel}>
      <Icon name={modeIcon} size={17} />
    </button>

    {#if auth.signedIn}
      <button class="pill outline" onclick={() => logout()} title={auth.email ? `${auth.email} — ออกจากระบบ` : 'ออกจากระบบ'}>
        <span class="avatar">{(auth.name || 'U').charAt(0).toUpperCase()}</span>
        <span class="who">{auth.name || 'ผู้ใช้'}</span>
        <Icon name="logout" size={15} />
      </button>
    {:else if !auth.checking}
      <button class="pill solid fx-shine" onclick={() => login()} title="เข้าสู่ระบบด้วยบัญชี mcky">เข้าสู่ระบบ</button>
    {:else}
      <span class="pill ghost" aria-hidden="true">…</span>
    {/if}
  </div>
</header>

<style>
  .top {
    position: sticky; top: 0; z-index: 50;
    display: flex; align-items: center; justify-content: space-between; gap: 16px;
    height: var(--topbar-h); padding: 0 28px;
    border-bottom: 1px solid var(--line);
    background: var(--paper);
  }
  .brand { display: inline-flex; align-items: center; gap: 10px; flex: none; text-decoration: none; color: var(--ink); }
  .brand:hover { color: var(--ink); }
  .find { flex: 1; min-width: 0; max-width: 480px; margin-inline: auto; }
  .word { font-size: 25px; font-weight: 800; line-height: 1; letter-spacing: -0.03em; }
  .mini-mark { display: none; height: 28px; width: 28px; border-radius: var(--r-sm); }

  .actions { display: flex; align-items: center; gap: 8px; flex: none; }
  .icon-btn {
    width: 40px; height: 40px; display: grid; place-items: center;
    border-radius: var(--r-md); color: var(--ink-2);
  }
  .pill {
    display: inline-flex; align-items: center; gap: 8px;
    height: 40px; padding: 0 14px;
    border-radius: var(--r-md); border: 1px solid transparent;
    font-size: var(--fs-sm); font-weight: 610; white-space: nowrap;
    transition: background var(--dur) var(--ease), border-color var(--dur) var(--ease), color var(--dur) var(--ease);
  }
  .pill.solid { background: var(--ink); color: var(--paper); }
  @media (hover: hover) {
    .pill.solid:hover { background: var(--acc); color: #fff; }
  }
  .pill.outline { padding: 0 10px 0 4px; border-color: var(--line-2); background: var(--surface); color: var(--ink-2); }
  @media (hover: hover) {
    .pill.outline:hover { border-color: var(--ink); color: var(--ink); }
  }
  .pill.ghost { color: var(--ink-4); }
  .avatar { width: 28px; height: 28px; display: grid; place-items: center; border-radius: var(--r-sm); background: var(--acc-soft); color: var(--acc-text); font-size: var(--fs-xs); font-weight: 700; }
  .who { max-width: 140px; overflow: hidden; text-overflow: ellipsis; }

  @media (max-width: 960px) {
    .top { padding: 0 16px; }
    .mini-mark { display: block; }
  }
  @media (max-width: 640px) {
    .top { gap: 10px; }
    .word { display: none; }
    .actions { gap: 4px; }
    .who { display: none; }
    .pill.outline { padding: 0 8px 0 4px; }
  }
</style>
