<script lang="ts">
  // brand mark now served from /favicon.svg
  import { route, go, pathFor } from '../lib/router.svelte'
  import { auth } from '../lib/auth.svelte'
  import { catalog } from '../lib/clients.svelte'
  import Icon from './Icon.svelte'

  const items = $derived([
    { id: 'ledger' as const, label: 'สมุดทะเบียน', icon: 'book', count: catalog.list.length },
    ...(auth.signedIn ? [{ id: 'trash' as const, label: 'ถังขยะ', icon: 'trash', count: undefined }] : []),
    { id: 'settings' as const, label: 'ตั้งค่า', icon: 'settings', count: undefined },
  ])

  function nav(e: MouseEvent, id: 'ledger' | 'trash' | 'settings') {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
    e.preventDefault()
    go(id)
  }
</script>

<aside class="rail" aria-label="เมนูหลัก">
  <a class="mark" href="/" onclick={(e) => nav(e, 'ledger')} aria-label="DATA Ledger — หน้าแรก">
    <img src="/favicon.svg" alt="" width="40" height="40" />
  </a>

  <nav>
    <span class="nav-label">DATA Ledger</span>
    {#each items as it (it.id)}
      <a href={pathFor(it.id)} class={{ on: route.page === it.id }} aria-current={route.page === it.id ? 'page' : undefined} onclick={(e) => nav(e, it.id)}>
        <Icon name={it.icon} size={15} />
        <span>{it.label}</span>
        {#if it.count}<b class="tnum">{it.count}</b>{/if}
      </a>
    {/each}
  </nav>

  <p class="foot">data.mcky.space<br />สมุดทะเบียนลูกค้า</p>
</aside>

<style>
  .rail {
    position: sticky; top: 0;
    height: 100dvh; width: var(--rail-w); flex: none;
    display: flex; flex-direction: column;
    padding: 22px 20px 22px;
    border-right: 1px solid var(--line);
    background: var(--paper);
  }
  .mark { display: block; width: max-content; padding: 2px 8px; margin-left: 0; border-radius: var(--r-sm); }
  .mark img {
    width: 34px; height: 34px; border-radius: var(--r-sm);
  }

  nav { margin-top: auto; display: flex; flex-direction: column; gap: 2px; }
  .nav-label { padding: 0 10px 10px; font-size: var(--fs-2xs); font-weight: 700; color: var(--ink-4); letter-spacing: .04em; text-transform: uppercase; }
  nav a {
    display: flex; align-items: center; gap: 9px;
    height: 40px; padding: 0 10px;
    border-radius: var(--r-sm);
    color: var(--ink-3);
    font-size: var(--fs-sm);
    font-weight: 550;
    text-decoration: none;
    transition: background var(--dur) var(--ease), color var(--dur) var(--ease);
  }
  @media (hover: hover) {
    nav a:hover { color: var(--acc); background: var(--surface-2); }
  }
  nav a.on { background: var(--surface-2); color: var(--ink); font-weight: 690; box-shadow: inset 3px 0 0 var(--acc); }
  nav a.on :global(svg) { color: var(--acc); }
  nav a span { flex: 1; }
  nav b { font-weight: 600; font-size: var(--fs-2xs); color: var(--ink-4); }
  nav a.on b { color: var(--acc); font-weight: 690; }
  .foot { margin-top: 26px; padding: 0 10px; font-size: var(--fs-2xs); line-height: 1.6; color: var(--ink-4); }

  @media (max-width: 960px) { .rail { display: none; } }
</style>
