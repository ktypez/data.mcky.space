<script lang="ts">
  import { route, go, pathFor } from '../lib/router.svelte'
  import { auth } from '../lib/auth.svelte'
  import Icon from './Icon.svelte'

  const items = $derived([
    { id: 'ledger' as const, label: 'สมุดทะเบียน', icon: 'book' },
    ...(auth.signedIn ? [{ id: 'trash' as const, label: 'ถังขยะ', icon: 'trash' }] : []),
    { id: 'settings' as const, label: 'ตั้งค่า', icon: 'settings' },
  ])
</script>

<nav class="tabs safe-area-inset-bottom" aria-label="เมนูหลัก">
  {#each items as it (it.id)}
    <a href={pathFor(it.id)} class={{ on: route.page === it.id }} aria-current={route.page === it.id ? 'page' : undefined}
       onclick={(e) => { e.preventDefault(); go(it.id) }}>
      <Icon name={it.icon} size={19} />
      <span>{it.label}</span>
    </a>
  {/each}
</nav>

<style>
  .tabs { display: none; }
  @media (max-width: 960px) {
    .tabs {
      position: fixed; left: 0; right: 0; bottom: 0; z-index: 60;
      display: flex; justify-content: space-around;
      height: calc(var(--tabbar-h) + env(safe-area-inset-bottom));
      padding-bottom: env(safe-area-inset-bottom);
      border-top: 1px solid var(--line);
      background: var(--paper);
    }
    a {
      flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px;
      color: var(--ink-3); text-decoration: none; font-size: 10.5px; font-weight: 550;
      box-shadow: inset 0 3px 0 transparent;
    }
    a :global(svg) { transition: color var(--dur) var(--ease); }
    a.on { color: var(--acc); font-weight: 690; box-shadow: inset 0 3px 0 var(--acc); }
  }
</style>
