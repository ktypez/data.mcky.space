<script lang="ts">
  import { onMount } from 'svelte'
  import type * as Leaflet from 'leaflet'
  import { CENTER, plusCode } from '../lib/geo'
  import { prefs } from '../lib/prefs.svelte'

  let { lat, lng, onchange }: { lat: number | null; lng: number | null; onchange: (lat: number, lng: number) => void } = $props()

  /** Street level — close enough to see which building the pin is on. */
  const PIN_ZOOM = 17
  let holder: HTMLDivElement | undefined = $state()
  let map: Leaflet.Map | null = $state(null)
  let L: typeof Leaflet | null = null
  let marker: Leaflet.Marker | null = null
  let failed = $state(false)

  const pinIcon = () => L!.divIcon({
    className: 'ledger-pin',
    html: '<span></span>',
    iconSize: [26, 26],
    iconAnchor: [13, 24],
  })

  function place(a: number, b: number) {
    if (!map || !L) return
    if (marker) marker.setLatLng([a, b])
    else marker = L.marker([a, b], { icon: pinIcon(), keyboard: false }).addTo(map)
  }

  onMount(() => {
    let cancelled = false
    ;(async () => {
      try {
        const mod = await import('leaflet')
        await import('leaflet/dist/leaflet.css')
        L = (mod as unknown as { default?: typeof Leaflet }).default ?? mod
        if (cancelled || !holder) return
        const has = lat != null && lng != null
        const m = L.map(holder, { attributionControl: false, minZoom: 5, zoomControl: true })
          .setView(has ? [lat!, lng!] : [CENTER.lat, CENTER.lng], has ? PIN_ZOOM : 12)
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, detectRetina: true }).addTo(m)
        // The effect below moves the pin and zooms to it.
        m.on('click', (e: Leaflet.LeafletMouseEvent) => onchange(e.latlng.lat, e.latlng.lng))
        map = m
        if (has) { place(lat!, lng!); lastKey = `${lat},${lng}` }
        setTimeout(() => !cancelled && m.invalidateSize(), 150)
      } catch {
        if (!cancelled) failed = true
      }
    })()
    return () => {
      cancelled = true
      try { map?.remove() } catch { /* ignore */ }
      map = null
      marker = null
    }
  })

  // Any new coordinate (map tap, typed coords / plus code, geolocation)
  // moves the pin and zooms in on it — never zooms back out.
  let lastKey = ''
  $effect(() => {
    if (!map) return
    if (lat == null || lng == null) {
      // Coordinates cleared: drop the pin so the next one starts fresh.
      marker?.remove()
      marker = null
      lastKey = ''
      return
    }
    const key = `${lat},${lng}`
    if (key === lastKey) return
    lastKey = key
    place(lat, lng)
    map.invalidateSize()
    map.flyTo([lat, lng], Math.max(map.getZoom(), PIN_ZOOM), { duration: 0.6 })
  })
</script>

<div class="map-wrap" class:dark={prefs.resolved === 'dark'}>
  {#if failed}
    <div class="fail">ไม่สามารถโหลดแผนที่ได้ — ใส่พิกัดด้านล่างแทนได้</div>
  {:else}
    <div class="map" bind:this={holder}></div>
    {#if lat != null && lng != null}
      <div class="readout mono"><span>{lat.toFixed(5)}, {lng.toFixed(5)}</span><i></i><b>{plusCode(lat, lng)}</b></div>
    {:else}
      <div class="readout hint">แตะบนแผนที่เพื่อปักหมุด</div>
    {/if}
  {/if}
</div>

<style>
  .map-wrap { position: relative; border: 1px solid var(--line-2); border-radius: var(--r-md); overflow: hidden; background: var(--sunk); }
  .map { height: 240px; z-index: 0; }
  .dark .map :global(.leaflet-tile-pane) { filter: invert(1) hue-rotate(180deg) brightness(.92) contrast(.88) saturate(.7); }
  .fail { padding: 36px 16px; text-align: center; color: var(--ink-3); font-size: var(--fs-sm); }
  .readout {
    position: absolute; left: 10px; bottom: 10px; z-index: 500;
    display: inline-flex; align-items: center; gap: 8px;
    padding: 5px 10px; border-radius: var(--r-pill);
    background: var(--surface); border: 1px solid var(--line); box-shadow: var(--shadow-sm);
    font-size: var(--fs-2xs); color: var(--ink-2);
  }
  .readout i { width: 1px; height: 12px; background: var(--line-2); }
  .readout b { font-weight: 500; color: var(--ink); }
  .readout.hint { font-family: var(--font-sans); color: var(--ink-3); }
  :global(.ledger-pin span) {
    display: block; width: 26px; height: 26px;
    background: var(--acc); border: 2.5px solid #fff;
    border-radius: 50% 50% 50% 0; transform: rotate(-45deg);
    box-shadow: 0 3px 10px rgb(0 0 0 / .3);
  }
</style>
