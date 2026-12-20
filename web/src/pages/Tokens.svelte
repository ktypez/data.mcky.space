<script lang="ts">
  import { onMount } from 'svelte'
  import { prefs } from '../lib/prefs.svelte'
  import { copyText } from '../lib/format'
  import { toast, burstAt } from '../lib/feedback.svelte'
  import { go } from '../lib/router.svelte'
  import PageHeader from '../components/PageHeader.svelte'
  import Button from '../components/Button.svelte'
  import Chip from '../components/Chip.svelte'
  import Segmented from '../components/Segmented.svelte'
  import Toggle from '../components/Toggle.svelte'
  import Badge from '../components/Badge.svelte'
  import SearchInput from '../components/SearchInput.svelte'
  import Kbd from '../components/Kbd.svelte'
  import Monogram from '../components/Monogram.svelte'

  const COLORS = [
    { n: '--paper', label: 'Paper' }, { n: '--surface', label: 'Surface' }, { n: '--surface-2', label: 'Surface · 2' }, { n: '--sunk', label: 'Sunken' },
    { n: '--ink', label: 'Ink' }, { n: '--ink-2', label: 'Ink · 2' }, { n: '--ink-3', label: 'Ink · 3' }, { n: '--ink-4', label: 'Ink · 4' },
    { n: '--line', label: 'Line' }, { n: '--line-2', label: 'Line · 2' },
    { n: '--acc', label: 'Accent' }, { n: '--acc-soft', label: 'Accent · soft' }, { n: '--acc-text', label: 'Accent · text' },
    { n: '--hl', label: 'Highlight' }, { n: '--hl-soft', label: 'Highlight · soft' }, { n: '--hl-ink', label: 'Highlight · text' },
    { n: '--ok', label: 'OK' }, { n: '--warn', label: 'Warn' }, { n: '--info', label: 'Info' }, { n: '--danger', label: 'Danger' }, { n: '--sun', label: 'Sun' },
  ]
  const TYPE = ['--fs-3xl', '--fs-2xl', '--fs-xl', '--fs-lg', '--fs-md', '--fs-sm', '--fs-xs', '--fs-2xs']

  let vals = $state<Record<string, string>>({})
  function read() {
    const cs = getComputedStyle(document.documentElement)
    const out: Record<string, string> = {}
    for (const t of COLORS) out[t.n] = cs.getPropertyValue(t.n).trim()
    vals = out
  }
  onMount(read)
  $effect(() => {
    void prefs.palette; void prefs.resolved; void JSON.stringify(prefs.look)
    requestAnimationFrame(read)
  })

  const code = $derived(`/* design tokens · ${prefs.palette} / ${prefs.resolved} */\n:root {\n  --elev: ${(prefs.look.elev / 2).toFixed(2)};\n  --r-scale: ${(0.4 + (prefs.look.radius / 100) * 1.2).toFixed(2)};\n${COLORS.map((t) => `  ${t.n}: ${vals[t.n] || '…'};`).join('\n')}\n}`)

  let seg = $state<'one' | 'two' | 'three'>('one')
  let toggled = $state(true)
  let demo = $state('')

  async function copyTokens(e: MouseEvent) {
    burstAt(e, { size: 40 })
    const ok = await copyText(code)
    toast(ok ? 'คัดลอกโทเค็นแล้ว' : 'คัดลอกไม่สำเร็จ', { tone: ok ? 'ok' : 'warn', icon: ok ? 'check' : 'info' })
  }
</script>

<div class="page">
  <PageHeader title="Design tokens">
    {#snippet aside()}
      <div class="acts">
        <a class="back" href="/settings" onclick={(e) => { e.preventDefault(); go('settings') }}>กลับตั้งค่า</a>
        <Button variant="outline" size="sm" icon="copy" onclick={copyTokens}>คัดลอกโทเค็น</Button>
      </div>
    {/snippet}
  </PageHeader>

  <section class="block">
    <h2 class="serif">Color</h2>
    <div class="grid">
      {#each COLORS as t (t.n)}
        <div class="tok">
          <span class="sw" style="background:var({t.n})"></span>
          <span class="meta"><b>{t.label}</b><code>{t.n}</code><small class="mono">{vals[t.n] || '…'}</small></span>
        </div>
      {/each}
    </div>
  </section>

  <section class="block">
    <h2 class="serif">Type</h2>
    <div class="type">
      <p class="serif" style="font-size:var(--fs-3xl)">สมุดทะเบียน · Ledger</p>
      {#each TYPE as t (t)}<div class="type-row"><code>{t}</code><span style="font-size:var({t})">ลูกค้า ร้านค้า ที่อยู่ 0123</span></div>{/each}
    </div>
  </section>

  <section class="block">
    <h2 class="serif">Components</h2>
    <div class="gal">
      <div class="cell"><h3>Button</h3><div class="row"><Button>Solid</Button><Button variant="soft">Soft</Button><Button variant="outline">Outline</Button><Button variant="ghost">Ghost</Button><Button variant="danger" size="sm">Danger</Button></div></div>
      <div class="cell"><h3>Chip</h3><div class="row"><Chip active count={512}>มีรูป</Chip><Chip count={30}>มีโน้ต</Chip><Chip count={84}>วางบิล</Chip></div></div>
      <div class="cell"><h3>Segmented</h3><Segmented options={[{ id: 'one', label: 'ล่าสุด' }, { id: 'two', label: 'ชื่อ' }, { id: 'three', label: 'มีรูป' }]} bind:value={seg} /></div>
      <div class="cell"><h3>Toggle · Kbd</h3><div class="row"><Toggle label="ตัวอย่าง" checked={toggled} onchange={(v) => (toggled = v)} /><Kbd keys={['⌘', 'K']} /><Kbd keys={['/']} /></div></div>
      <div class="cell"><h3>Badge</h3><div class="row"><Badge>ทั่วไป</Badge><Badge tone="ok" icon="bolt">วางบิล</Badge><Badge tone="info" icon="card">บัตรเครดิต</Badge><Badge tone="sun" icon="note">มีโน้ต</Badge><Badge tone="warn">เหลือ 5 วัน</Badge><Badge tone="danger">ลบ</Badge></div></div>
      <div class="cell"><h3>Monogram</h3><div class="row">{#each ['ลาบ ก้อย', 'ข้าวมันไก่', 'Mochi', 'ส้มตำ'] as n (n)}<Monogram name={n} size={40} />{/each}</div></div>
      <div class="cell wide"><h3>Search</h3><SearchInput bind:value={demo} placeholder="ค้นหา…" hint={['/']} /></div>
      <div class="cell wide"><h3>Effects</h3><button class="burst" onclick={(e) => burstAt(e, { size: 70 })}>แตะเพื่อดูประกาย</button></div>
    </div>
  </section>

  <section class="block">
    <h2 class="serif">CSS</h2>
    <pre class="code mono">{code}</pre>
  </section>
</div>

<style>
  .page { max-width: 1040px; margin: 0 auto; padding: 0 clamp(16px, 4vw, 40px) 96px; }
  .acts { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
  .back { display: inline-flex; align-items: center; justify-content: center; height: 32px; padding: 0 12px; border-radius: var(--r-pill); color: var(--ink-2); font-size: var(--fs-xs); font-weight: 500; text-decoration: none; }
  @media (hover: hover) { .back:hover { background: var(--sunk); color: var(--ink); } }
  .back:active { box-shadow: var(--btn-press-soft); }
  .block { margin-top: 28px; padding-top: 22px; border-top: 1px solid var(--line); contain: layout paint; }
  .block h2 { font-size: var(--fs-2xl); margin-bottom: 18px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 10px; }
  .tok { display: flex; align-items: center; gap: 12px; padding: 10px; border: 1px solid var(--line); border-radius: var(--r-md); background: var(--surface); }
  .sw { width: 42px; height: 42px; flex: none; border-radius: var(--r-sm); border: 1px solid var(--line); }
  .meta { display: flex; flex-direction: column; min-width: 0; }
  .meta b { font-size: var(--fs-sm); font-weight: 500; }
  .meta code, .meta small { font-size: var(--fs-2xs); color: var(--ink-3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .type { display: flex; flex-direction: column; gap: 10px; }
  .type-row { display: grid; grid-template-columns: 90px 1fr; align-items: baseline; gap: 16px; padding-bottom: 10px; border-bottom: 1px solid var(--line); }
  .type-row code { font-size: var(--fs-2xs); color: var(--ink-3); }
  .gal { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 12px; }
  .cell { padding: 16px; border: 1px solid var(--line); border-radius: var(--r-md); background: var(--surface); box-shadow: var(--shadow-card); }
  .cell h3 { font-size: var(--fs-2xs); color: var(--ink-3); font-weight: 500; margin-bottom: 12px; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .burst { width: 100%; padding: 22px; border: 1px dashed var(--line-2); border-radius: var(--r-md); color: var(--ink-2); font-size: var(--fs-sm); }
  .code { padding: 18px; border-radius: var(--r-md); background: var(--sunk); border: 1px solid var(--line); font-size: var(--fs-xs); line-height: 1.7; overflow-x: auto; overscroll-behavior: contain; white-space: pre; }
</style>
