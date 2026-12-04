<script lang="ts">
  import { prefs, PALETTES, MODES, FONTS, ELEV_STEPS, setPalette, setMode, updateLook, resetLook, type FontId, type PaletteId } from '../lib/prefs.svelte'
  import { toast, burstAt } from '../lib/feedback.svelte'
  import { go } from '../lib/router.svelte'
  import PageHeader from '../components/PageHeader.svelte'
  import Segmented from '../components/Segmented.svelte'
  import Slider from '../components/Slider.svelte'
  import Toggle from '../components/Toggle.svelte'
  import Button from '../components/Button.svelte'
  import Badge from '../components/Badge.svelte'
  import Monogram from '../components/Monogram.svelte'
  import Icon from '../components/Icon.svelte'

  const elevName = $derived(ELEV_STEPS[prefs.look.elev] ?? 'ปกติ')
  const radiusScale = $derived((0.4 + (prefs.look.radius / 100) * 1.2).toFixed(2))

  function pickPalette(id: PaletteId, e: MouseEvent) {
    setPalette(id)
    burstAt(e, { size: 46 })
    toast(`เปลี่ยนพาเลตเป็น ${PALETTES.find((p) => p.id === id)?.label ?? id}`, { icon: 'palette' })
  }
  function pickFont(id: FontId, e: MouseEvent) {
    burstAt(e, { size: 36 })
    updateLook({ font: id })
  }
  function reset() {
    resetLook()
    toast('คืนค่าเริ่มต้นแล้ว', { tone: 'ok', icon: 'check' })
  }
</script>

<div class="page">
  <PageHeader eyebrow="บทที่ III · ตั้งค่า" title="ตั้งค่าการแสดงผล" lead="ปรับสี โหมด ความโค้ง เงา และฟอนต์ให้เข้ากับการใช้งานของคุณ — บันทึกไว้ในเครื่องนี้">
    {#snippet aside()}
      <Button variant="outline" size="sm" icon="restore" onclick={reset}>คืนค่าเริ่มต้น</Button>
    {/snippet}
  </PageHeader>

  <section class="block">
    <div class="block-head"><h2 class="serif">พาเลต &amp; ธีม</h2><p>สีหลักของปุ่ม แท็ก และไฮไลต์</p></div>
    <div class="palettes" role="radiogroup" aria-label="พาเลต">
      {#each PALETTES as p (p.id)}
        <button class="pal" class:on={prefs.palette === p.id} role="radio" aria-checked={prefs.palette === p.id} onclick={(e) => pickPalette(p.id, e)}>
          <span class="sw">{#each p.swatch as c (c)}<i style="background:{c}"></i>{/each}</span>
          <span class="pal-txt"><b>{p.label}</b><small>{p.note}</small></span>
          {#if prefs.palette === p.id}<span class="tick"><Icon name="check" size={13} /></span>{/if}
        </button>
      {/each}
    </div>
    <div class="line-row">
      <span class="lbl">โหมด</span>
      <Segmented options={MODES} value={prefs.mode} onchange={setMode} label="โหมดสี" />
    </div>
  </section>

  <section class="block">
    <div class="block-head"><h2 class="serif">รูปลักษณ์</h2><p>ความลึกของการ์ด ความโค้ง และพื้นผิว</p></div>
    <div class="look">
      <div class="controls">
        <Slider label="ความลึกของการ์ด" display={elevName} min={0} max={4} value={prefs.look.elev} oninput={(v) => updateLook({ elev: v })} />
        <Slider label="ขอบโค้ง" display={`× ${radiusScale}`} value={prefs.look.radius} oninput={(v) => updateLook({ radius: v })} />
        <div class="toggles">
          <div class="tg"><span><b>พื้นกระดาษ</b><small>เส้นตารางจาง ๆ ด้านหลัง</small></span><Toggle label="พื้นกระดาษ" checked={prefs.look.texture} onchange={(v) => updateLook({ texture: v })} /></div>
          <div class="tg"><span><b>เอฟเฟกต์</b><small>ประกายเมื่อกดปุ่มสำคัญ</small></span><Toggle label="เอฟเฟกต์" checked={prefs.look.effects} onchange={(v) => updateLook({ effects: v })} /></div>
          <div class="tg"><span><b>ภาพแบนเนอร์</b><small>ภาพทุ่งหญ้าพิกเซลในหัวหน้า</small></span><Toggle label="ภาพแบนเนอร์" checked={prefs.look.banner} onchange={(v) => updateLook({ banner: v })} /></div>
        </div>
      </div>
      <div class="preview" aria-hidden="true">
        <span class="pv-label">ตัวอย่างสด</span>
        <div class="pv-card">
          <div class="pv-top">
            <Monogram name="ลาบ ก้อย" size={38} />
            <div class="pv-who"><b>ลาบ ก้อย สโมสร</b><small>ศักดิ์ชาย บุญชาญ</small></div>
            <Badge tone="ok" icon="bolt">วางบิล</Badge>
          </div>
          <div class="pv-actions">
            <Button size="sm" tabindex={-1}>เปิด</Button>
            <Button size="sm" variant="soft" tabindex={-1}>คัดลอก</Button>
            <Button size="sm" variant="outline" tabindex={-1}>แก้ไข</Button>
          </div>
        </div>
        <div class="radii">{#each ['--r-xs', '--r-sm', '--r-md', '--r-lg'] as r (r)}<span style="border-radius:var({r})" title={r}></span>{/each}</div>
      </div>
    </div>
  </section>

  <section class="block">
    <div class="block-head"><h2 class="serif">ฟอนต์</h2><p>ฟอนต์เสริมจะโหลดเมื่อเลือกเท่านั้น</p></div>
    <div class="fonts" role="radiogroup" aria-label="ฟอนต์">
      {#each FONTS as f (f.id)}
        <button class="font" class:on={prefs.look.font === f.id} role="radio" aria-checked={prefs.look.font === f.id} onclick={(e) => pickFont(f.id, e)}>
          <span class="sample" style="font-family:{f.stack}">กขค Aa</span>
          <span class="fm"><b>{f.label}</b><small>{f.note}</small></span>
          {#if prefs.look.font === f.id}<span class="tick"><Icon name="check" size={13} /></span>{/if}
        </button>
      {/each}
    </div>
  </section>

  <p class="foot">ตั้งค่าเก็บไว้ในเบราว์เซอร์นี้ · <a href="/tokens" onclick={(e) => { e.preventDefault(); go('tokens') }}>ดูโทเค็นดีไซน์</a></p>
</div>

<style>
  .page { max-width: 1040px; margin: 0 auto; padding: 0 clamp(16px, 4vw, 40px) 96px; }
  .block { margin-top: 40px; padding-top: 28px; border-top: 1px solid var(--line); }
  .block-head { margin-bottom: 20px; }
  .block-head h2 { font-size: var(--fs-2xl); letter-spacing: -0.015em; }
  .block-head p { margin-top: 4px; font-size: var(--fs-sm); color: var(--ink-3); }

  .palettes { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 12px; }
  .pal, .font {
    position: relative; display: flex; align-items: center; gap: 12px; padding: 14px; text-align: left;
    border: 1px solid var(--line); border-radius: var(--r-md); background: var(--surface);
    transition: border-color var(--dur) var(--ease), box-shadow var(--dur) var(--ease);
  }
  .pal:hover, .font:hover { border-color: var(--line-2); box-shadow: var(--shadow-sm); }
  .pal.on, .font.on { border-color: var(--ink); box-shadow: 0 0 0 1px var(--ink); }
  .sw { display: flex; flex: none; }
  .sw i { width: 22px; height: 22px; border-radius: 50%; border: 2px solid var(--surface); margin-left: -6px; }
  .sw i:first-child { margin-left: 0; }
  .pal-txt, .fm { display: flex; flex-direction: column; min-width: 0; }
  .pal-txt b, .fm b { font-size: var(--fs-sm); font-weight: 600; }
  .pal-txt small, .fm small { font-size: var(--fs-2xs); color: var(--ink-3); }
  .tick { position: absolute; top: 8px; right: 8px; width: 20px; height: 20px; display: grid; place-items: center; border-radius: 50%; background: var(--ink); color: var(--paper); }
  .line-row { display: flex; align-items: center; gap: 16px; margin-top: 20px; }
  .lbl { font-size: var(--fs-sm); font-weight: 500; color: var(--ink-2); }

  .look { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 28px; }
  .controls { display: flex; flex-direction: column; gap: 24px; }
  .toggles { display: flex; flex-direction: column; border: 1px solid var(--line); border-radius: var(--r-md); background: var(--surface); }
  .tg { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 14px; border-bottom: 1px solid var(--line); }
  .tg:last-child { border-bottom: 0; }
  .tg span { display: flex; flex-direction: column; }
  .tg b { font-size: var(--fs-sm); font-weight: 500; }
  .tg small { font-size: var(--fs-2xs); color: var(--ink-3); }

  .preview { display: flex; flex-direction: column; gap: 14px; padding: 20px; border-radius: var(--r-lg); background: var(--sunk); border: 1px solid var(--line); }
  .pv-label { font-size: var(--fs-2xs); color: var(--ink-3); }
  .pv-card { padding: 16px; border-radius: var(--r-md); background: var(--surface); border: 1px solid var(--line); box-shadow: var(--shadow-md); }
  .pv-top { display: flex; align-items: center; gap: 12px; }
  .pv-who { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .pv-who b { font-size: var(--fs-sm); font-weight: 600; }
  .pv-who small { font-size: var(--fs-xs); color: var(--ink-3); }
  .pv-actions { display: flex; gap: 6px; margin-top: 14px; flex-wrap: wrap; }
  .radii { display: flex; gap: 10px; }
  .radii span { width: 40px; height: 40px; background: var(--surface); border: 1px solid var(--line-2); }

  .fonts { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 12px; }
  .sample { flex: none; width: 74px; font-size: 20px; color: var(--ink); }
  .foot { margin-top: 40px; font-size: var(--fs-xs); color: var(--ink-3); }
  .foot a { color: var(--ink-2); text-underline-offset: 3px; }

  @media (max-width: 760px) { .look { grid-template-columns: 1fr; } }
</style>
