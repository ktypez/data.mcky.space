<script lang="ts">
  import { parseLocation, CENTER } from '../lib/geo'
  import { burstAt } from '../lib/feedback.svelte'
  import Icon from './Icon.svelte'

  let { lat, lng, onchange }: { lat: number | null; lng: number | null; onchange: (lat: number, lng: number) => void } = $props()
  let q = $state('')
  let feedback = $state<{ ok: boolean; msg: string } | null>(null)
  let locating = $state(false)

  function search(e?: Event) {
    if (e) burstAt(e, { size: 30 })
    const text = q.trim()
    if (!text) return
    const hit = parseLocation(text, lat != null && lng != null ? { lat, lng } : CENTER)
    if (hit) {
      onchange(hit.lat, hit.lng)
      q = ''
      feedback = { ok: true, msg: `ตำแหน่ง: ${hit.lat.toFixed(4)}, ${hit.lng.toFixed(4)}` }
    } else {
      feedback = { ok: false, msg: 'ไม่รู้จักพิกัด — ลอง ละติจูด,ลองจิจูด, Plus Code หรือลิงก์ Google Maps' }
    }
  }

  function locate(e: Event) {
    burstAt(e, { size: 32 })
    if (!navigator.geolocation) { feedback = { ok: false, msg: 'อุปกรณ์นี้ไม่รองรับ Geolocation' }; return }
    locating = true
    navigator.geolocation.getCurrentPosition(
      (pos) => { locating = false; onchange(pos.coords.latitude, pos.coords.longitude); feedback = { ok: true, msg: 'ใช้ตำแหน่งปัจจุบันแล้ว' } },
      () => { locating = false; feedback = { ok: false, msg: 'ใช้ตำแหน่งไม่ได้ — อนุญาตการเข้าถึงที่ตั้งในเบราว์เซอร์' } },
      { enableHighAccuracy: true, timeout: 10_000 },
    )
  }
</script>

<div class="loc">
  <div class="row">
    <input class="field-input" bind:value={q} placeholder="ละติจูด, ลองจิจูด หรือ Plus Code" aria-label="ค้นหาตำแหน่ง"
           onkeydown={(e) => { if (e.key === 'Enter') { e.preventDefault(); search(e) } }} />
    <button class="sq" onclick={search} aria-label="ค้นหาตำแหน่ง"><Icon name="search" size={16} /></button>
  </div>
  {#if feedback}<p class={['fb', { fail: !feedback.ok }]}>{feedback.msg}</p>{/if}
  <button class="here" onclick={locate} disabled={locating}><Icon name="locate" size={15} /> <span class="reserve"><span class="ghost" aria-hidden="true">ใช้ตำแหน่งปัจจุบัน</span><span class="ghost" aria-hidden="true">กำลังค้นหา…</span><span>{locating ? 'กำลังค้นหา…' : 'ใช้ตำแหน่งปัจจุบัน'}</span></span></button>
</div>

<style>
  .loc { display: flex; flex-direction: column; gap: 8px; margin-top: 10px; }
  .row { display: flex; gap: 8px; }
  .sq { width: 42px; flex: none; display: grid; place-items: center; border: 1px solid var(--line-2); border-radius: var(--r-sm); background: var(--btn-face); color: var(--ink-2); box-shadow: var(--btn-raised); transition: box-shadow var(--dur) var(--ease), border-color var(--dur) var(--ease), transform var(--dur-fast) var(--ease); }
  @media (hover: hover) {
    .sq:hover { border-color: var(--ink-4); color: var(--ink); }
  }
  .sq:active { transform: scale(.95); box-shadow: var(--btn-press-soft); }
  .fb { font-size: var(--fs-xs); color: var(--ok); }
  .fb.fail { color: var(--danger); }
  .here { align-self: flex-start; display: inline-flex; align-items: center; gap: 6px; font-size: var(--fs-xs); font-weight: 500; color: var(--acc-text); }
  @media (hover: hover) {
    .here:hover { text-decoration: underline; }
  }
  .here:disabled { opacity: .6; }
  .reserve { display: inline-grid; }
  .reserve > * { grid-area: 1 / 1; }
  .reserve .ghost { visibility: hidden; }
</style>
