<script lang="ts">
  import sunflower from '../assets/sunflower.png'
  import { auth, login, logout } from '../lib/auth.svelte'
  import { prefs, cycleMode } from '../lib/prefs.svelte'
  import { go } from '../lib/router.svelte'
  import { burstAt } from '../lib/feedback.svelte'
  import Icon from './Icon.svelte'
  import Kbd from './Kbd.svelte'

  let { onpalette }: { onpalette: () => void } = $props()
  const modeIcon = $derived(prefs.mode === 'auto' ? 'auto' : prefs.mode === 'dark' ? 'moon' : 'sun')
  const modeLabel = $derived(prefs.mode === 'auto' ? 'โหมด: อัตโนมัติ' : prefs.mode === 'dark' ? 'โหมด: มืด' : 'โหมด: สว่าง')
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
</script>

<header class="top">
  <a class="brand" href="/" onclick={(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); go('ledger') }}>
    <img class="mini-mark" src={sunflower} alt="" width="16" height="48" />
    <span class="serif word">DATA Ledger</span>
  </a>

  <div class="actions">
    <button class="cmd" onclick={onpalette} aria-label="เปิดคำสั่งด่วน">
      <Icon name="search" size={15} />
      <span class="cmd-text">ค้นหา / คำสั่ง</span>
      <Kbd keys={[isMac ? '⌘' : 'Ctrl', 'K']} />
    </button>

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
    background: color-mix(in srgb, var(--paper) 88%, transparent);
    backdrop-filter: saturate(1.4) blur(10px);
    -webkit-backdrop-filter: saturate(1.4) blur(10px);
  }
  .brand { display: inline-flex; align-items: center; gap: 10px; text-decoration: none; color: var(--ink); }
  .word { font-size: 26px; line-height: 1; letter-spacing: -0.015em; }
  .mini-mark { display: none; height: 30px; width: auto; image-rendering: pixelated; }

  .actions { display: flex; align-items: center; gap: 8px; }
  .cmd {
    display: inline-flex; align-items: center; gap: 9px;
    height: 36px; padding: 0 8px 0 13px;
    border: 1px solid var(--line); border-radius: var(--r-pill);
    background: var(--btn-face); color: var(--ink-3);
    font-size: var(--fs-xs);
    box-shadow: var(--btn-raised);
    transition: border-color var(--dur) var(--ease), color var(--dur) var(--ease), box-shadow var(--dur) var(--ease), transform var(--dur-fast) var(--ease);
  }
  .cmd:hover { border-color: var(--line-2); color: var(--ink); box-shadow: var(--btn-raised-hover); }
  .cmd:active { transform: scale(.97); box-shadow: var(--btn-press-soft); }
  .icon-btn {
    width: 36px; height: 36px; display: grid; place-items: center;
    border-radius: 50%; color: var(--ink-2);
  }
  .pill {
    display: inline-flex; align-items: center; gap: 8px;
    height: 36px; padding: 0 16px;
    border-radius: var(--r-pill); border: 1px solid transparent;
    font-size: var(--fs-sm); font-weight: 500; white-space: nowrap;
    transition: background var(--dur) var(--ease), border-color var(--dur) var(--ease), box-shadow var(--dur) var(--ease), transform var(--dur-fast) var(--ease);
  }
  button.pill:active { transform: scale(.97); }
  .pill.solid { background: var(--btn-gloss), var(--ink); color: var(--paper); border-color: color-mix(in srgb, var(--ink) 80%, #000); box-shadow: var(--btn-solid); }
  .pill.solid:hover { background: var(--btn-gloss), color-mix(in srgb, var(--ink) 88%, var(--paper)); box-shadow: var(--btn-solid-hover); }
  .pill.solid:active { box-shadow: var(--btn-press); }
  .pill.outline { padding: 0 12px 0 4px; border-color: var(--line-2); background: var(--btn-face); color: var(--ink-2); box-shadow: var(--btn-raised); }
  .pill.outline:hover { border-color: var(--ink-4); color: var(--ink); box-shadow: var(--btn-raised-hover); }
  .pill.outline:active { box-shadow: var(--btn-press-soft); }
  .pill.ghost { color: var(--ink-4); }
  .avatar { width: 28px; height: 28px; display: grid; place-items: center; border-radius: 50%; background: var(--hl-soft); color: var(--hl-ink); font-size: var(--fs-xs); font-weight: 600; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--hl) 35%, transparent); }
  .who { max-width: 140px; overflow: hidden; text-overflow: ellipsis; }

  @media (max-width: 960px) {
    .top { padding: 0 16px; }
    .mini-mark { display: block; }
  }
  @media (max-width: 640px) {
    .word { font-size: 22px; }
    .cmd { width: 36px; padding: 0; justify-content: center; }
    .cmd-text, .cmd :global(.kbd) { display: none; }
    .who { display: none; }
    .pill.outline { padding: 0 8px 0 4px; }
  }
</style>
