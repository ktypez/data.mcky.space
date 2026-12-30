<script lang="ts">
  import { prefs, PALETTES, MODES, FONTS, ELEV_STEPS, setPalette, setMode, updateLook, resetLook, type FontId, type PaletteId } from '../lib/prefs.svelte'
  import { toast, burstAt } from '../lib/feedback.svelte'
  import { go } from '../lib/router.svelte'
  import PageHeader from '../components/PageHeader.svelte'
  import Segmented from '../components/Segmented.svelte'
  import Slider from '../components/Slider.svelte'
  import Toggle from '../components/Toggle.svelte'
  import Button from '../components/Button.svelte'
  import Icon from '../components/Icon.svelte'

  const elevName = $derived(ELEV_STEPS[prefs.look.elev] ?? 'ปกติ')
  const radiusScale = $derived((0.4 + (prefs.look.radius / 100) * 1.2).toFixed(2))

  function pickPalette(id: PaletteId, e: MouseEvent) {
    if (prefs.palette === id) return
    setPalette(id)
    burstAt(e, { size: 36 })
  }
  function pickFont(id: FontId, e: MouseEvent) {
    if (prefs.look.font === id) return
    burstAt(e, { size: 30 })
    updateLook({ font: id })
  }
  function reset() {
    resetLook()
    toast('คืนค่าเริ่มต้นแล้ว', { tone: 'ok', icon: 'check' })
  }
</script>

<div class="page">
  <PageHeader title="ตั้งค่า">
    {#snippet aside()}
      <Button variant="outline" size="sm" icon="restore" onclick={reset}>คืนค่าเริ่มต้น</Button>
    {/snippet}
  </PageHeader>

  <h2 class="group">ธีม</h2>
  <section class="card">
    <div class="row">
      <span class="lbl">พาเลต</span>
      <div class="swatches" role="radiogroup" aria-label="พาเลต">
        {#each PALETTES as p (p.id)}
          <button class={['sw', { on: prefs.palette === p.id }]} role="radio" aria-checked={prefs.palette === p.id}
                  title={`${p.label} — ${p.note}`} aria-label={p.label} onclick={(e) => pickPalette(p.id, e)}
                  style="--a:{p.swatch[0]}; --b:{p.swatch[1]}">
            {#if prefs.palette === p.id}<Icon name="check" size={13} stroke={2.4} />{/if}
          </button>
        {/each}
        <span class="sw-name">{PALETTES.find((p) => p.id === prefs.palette)?.label}</span>
      </div>
    </div>
    <div class="row">
      <span class="lbl">โหมด</span>
      <Segmented options={MODES} value={prefs.mode} onchange={setMode} label="โหมดสี" />
    </div>
    <div class="row col">
      <span class="lbl">ฟอนต์</span>
      <div class="fonts" role="radiogroup" aria-label="ฟอนต์">
        {#each FONTS as f (f.id)}
          <button class={['font', { on: prefs.look.font === f.id }]} role="radio" aria-checked={prefs.look.font === f.id}
                  title={f.note} style="font-family:{f.stack}" onclick={(e) => pickFont(f.id, e)}>{f.label}</button>
        {/each}
      </div>
    </div>
  </section>

  <h2 class="group">รูปลักษณ์</h2>
  <section class="card">
    <div class="row"><Slider inline label="ความลึกของการ์ด" display={elevName} min={0} max={4} value={prefs.look.elev} oninput={(v) => updateLook({ elev: v })} /></div>
    <div class="row"><Slider inline label="ขอบโค้ง" display={`× ${radiusScale}`} value={prefs.look.radius} oninput={(v) => updateLook({ radius: v })} /></div>
    <div class="row">
      <span class="lbl">พื้นหลัง <small>ภาพทุ่งหญ้าพิกเซลจาง ๆ</small></span>
      <Toggle label="พื้นหลัง" checked={prefs.look.backdrop} onchange={(v) => updateLook({ backdrop: v })} />
    </div>
    <div class="row">
      <span class="lbl">เอฟเฟกต์ <small>ประกายเมื่อกดปุ่ม</small></span>
      <Toggle label="เอฟเฟกต์" checked={prefs.look.effects} onchange={(v) => updateLook({ effects: v })} />
    </div>
  </section>

  <p class="foot">บันทึกไว้ในเบราว์เซอร์นี้ · <a href="/tokens" onclick={(e) => { e.preventDefault(); go('tokens') }}>โทเค็นดีไซน์</a></p>
</div>

<style>
  .page { max-width: 720px; margin: 0 auto; padding: 0 clamp(16px, 4vw, 40px) 96px; }
  .group { margin: 24px 0 8px 4px; font-family: var(--font-body); font-size: var(--fs-xs); font-weight: 500; color: var(--ink-3); }
  .card {
    border: 1px solid var(--line); border-radius: var(--r-lg); background: var(--surface);
    box-shadow: var(--shadow-card); overflow: clip; contain: layout paint;
    transition: box-shadow var(--dur) var(--ease), border-radius var(--dur) var(--ease);
  }
  .row { display: flex; align-items: center; justify-content: space-between; gap: 16px; min-height: 54px; padding: 10px 16px; border-bottom: 1px solid var(--line); }
  .row:last-child { border-bottom: 0; }
  .row.col { flex-direction: column; align-items: stretch; gap: 10px; padding-block: 14px; }
  .row > :global(.slider) { flex: 1; }
  .lbl { font-size: var(--fs-sm); font-weight: 500; }
  .lbl small { margin-left: 6px; font-weight: 400; font-size: var(--fs-2xs); color: var(--ink-3); }

  .swatches { display: flex; align-items: center; gap: 8px; }
  .sw {
    position: relative; width: 28px; height: 28px; display: grid; place-items: center; border-radius: 50%;
    background: linear-gradient(135deg, var(--a) 50%, var(--b) 50%);
    color: #fff; box-shadow: 0 0 0 1px var(--line), inset 0 1px 1px rgb(255 255 255 / .35), 0 2px 5px -1px rgb(0 0 0 / .25);
    transition: box-shadow var(--dur) var(--ease), transform var(--dur) var(--ease-spring);
  }
  @media (hover: hover) {
    .sw:hover { transform: scale(1.08) translateY(-1px); }
  }
  .sw:active { transform: scale(.94); }
  .sw.on::after { content: ""; position: absolute; inset: 0; border-radius: 50%; pointer-events: none; box-shadow: 0 0 0 2px var(--surface), 0 0 0 4px var(--hl); }
  .sw-name { min-width: 56px; margin-left: 4px; font-size: var(--fs-xs); color: var(--ink-3); }

  .fonts { display: flex; flex-wrap: wrap; gap: 6px; }
  .font {
    position: relative; height: 34px; padding: 0 14px; border-radius: var(--r-pill);
    border: 1px solid var(--line); background: var(--btn-face); color: var(--ink-2); font-size: var(--fs-sm);
    box-shadow: var(--btn-raised);
    transition: border-color var(--dur) var(--ease), background var(--dur) var(--ease), box-shadow var(--dur) var(--ease), transform var(--dur-fast) var(--ease);
  }
  @media (hover: hover) {
    .font:hover { border-color: var(--line-2); color: var(--ink); }
  }
  .font:active { transform: scale(.96); box-shadow: var(--btn-press-soft); }
  .font.on { border-color: color-mix(in srgb, var(--ink) 80%, #000); background: var(--btn-gloss), var(--ink); color: var(--paper); }
  .font.on::after { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; box-shadow: var(--btn-solid); }

  .foot { margin-top: 18px; padding-left: 4px; font-size: var(--fs-xs); color: var(--ink-3); }
  .foot a { color: var(--ink-2); text-underline-offset: 3px; }

  @media (max-width: 520px) {
    .row > :global(.slider.inline) { grid-template-columns: 1fr 52px; row-gap: 4px; }
    .row > :global(.slider.inline input) { grid-column: 1 / -1; grid-row: 2; }
    .sw-name { display: none; }
  }
</style>
