<script lang="ts">
  import { compressImage, makeThumbDataUrl, readAsDataUrl } from '../lib/image'
  import { fmtBytes } from '../lib/format'
  import { layer } from '../lib/layers'
  import Icon from './Icon.svelte'
  import Button from './Button.svelte'

  let { onclose, onadd }: { onclose: () => void; onadd: (dataUrl: string, thumb: string | null) => void } = $props()

  let originalSize = $state(0)
  let compressedSize = $state(0)
  let preview = $state<string | null>(null)
  let dataUrl = $state<string | null>(null)
  let thumb = $state<string | null>(null)
  let busy = $state(false)
  let error = $state('')
  let over = $state(false)

  const looksImage = (f: File) => f.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i.test(f.name)

  function close() {
    if (preview) URL.revokeObjectURL(preview)
    onclose()
  }

  async function handle(f: File) {
    if (!looksImage(f)) { error = 'ไฟล์นี้ไม่ใช่รูปภาพ — เลือก JPEG, PNG หรือ WebP'; return }
    if (f.size > 10 * 1024 * 1024) { error = 'ไฟล์ใหญ่เกิน 10 MB'; return }
    error = ''
    originalSize = f.size
    busy = true
    try {
      const out = await compressImage(f)
      compressedSize = out.size
      preview = URL.createObjectURL(out)
      dataUrl = await readAsDataUrl(out)
      thumb = await makeThumbDataUrl(out)
      if (out === f && f.size > 2 * 1024 * 1024) error = 'ไม่สามารถบีบอัดรูปได้ — จะส่งไฟล์ต้นฉบับ'
    } catch {
      error = 'อ่านไฟล์ไม่สำเร็จ'
    } finally {
      busy = false
    }
  }

  function confirm() {
    if (!dataUrl) return
    onadd(dataUrl, thumb)
    close()
  }
</script>

<div class="scrim" role="presentation" onclick={(e) => e.target === e.currentTarget && close()}>
  <div class="modal" role="dialog" aria-modal="true" aria-label="เพิ่มรูปร้านค้า" tabindex="-1" {@attach layer(() => close())}>
    <h2 class="serif">เพิ่มรูปร้านค้า</h2>
    {#if busy}
      <div class="busy">กำลังบีบอัดรูป…</div>
    {:else if !dataUrl}
      <label class={['drop', { over }]}
             ondragover={(e) => { e.preventDefault(); over = true }}
             ondragleave={() => (over = false)}
             ondrop={(e) => { e.preventDefault(); over = false; const f = e.dataTransfer?.files?.[0]; if (f) handle(f) }}>
        <span class="ic"><Icon name="upload" size={22} /></span>
        <b>ลากมาวาง หรือแตะเพื่อเลือกรูป</b>
        <span>JPEG · PNG · WebP — บีบอัดอัตโนมัติ</span>
        <input type="file" accept="image/*" data-autofocus onchange={(e) => { const f = e.currentTarget.files?.[0]; if (f) handle(f); e.currentTarget.value = '' }} />
      </label>
    {:else}
      {#if preview}<img src={preview} alt="ตัวอย่างรูป" />{/if}
      <p class="size mono">{#if originalSize !== compressedSize}<s>{fmtBytes(originalSize)}</s> → {/if}{fmtBytes(compressedSize)}</p>
    {/if}
    {#if error}<p class="err">{error}</p>{/if}
    <div class="acts">
      <Button variant="ghost" onclick={close}>ยกเลิก</Button>
      {#if dataUrl && !busy}<Button icon="check" onclick={confirm}>เพิ่มรูป</Button>{/if}
    </div>
  </div>
</div>

<style>
  .scrim { position: fixed; inset: 0; z-index: 900; display: grid; place-items: center; padding: 20px; background: var(--scrim); animation: fade var(--dur) var(--ease); }
  .modal { width: min(100%, 420px); padding: 22px; border: 1px solid var(--line); border-radius: var(--r-lg); background: var(--surface); box-shadow: var(--shadow-lg); outline: none; animation: pop var(--dur-slow) var(--ease-spring); }
  h2 { font-size: var(--fs-xl); margin-bottom: 16px; }
  .drop {
    position: relative; display: flex; flex-direction: column; align-items: center; gap: 6px;
    padding: 30px 16px; text-align: center; cursor: pointer;
    border: 1.5px dashed var(--line-2); border-radius: var(--r-md);
    color: var(--ink-3); font-size: var(--fs-xs);
    transition: border-color var(--dur) var(--ease), background var(--dur) var(--ease);
  }
  .drop.over, .drop:focus-within { border-color: var(--acc); background: var(--acc-soft); }
  @media (hover: hover) {
    .drop:hover { border-color: var(--acc); background: var(--acc-soft); }
  }
  .drop b { color: var(--ink); font-size: var(--fs-sm); font-weight: 500; }
  .ic { width: 44px; height: 44px; display: grid; place-items: center; border-radius: var(--r-md); background: var(--sunk); color: var(--ink-2); margin-bottom: 4px; }
  .drop input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
  .busy { padding: 40px; text-align: center; color: var(--ink-3); }
  img { width: 100%; max-height: 280px; object-fit: contain; border-radius: var(--r-sm); background: var(--sunk); }
  .size { margin-top: 8px; font-size: var(--fs-xs); color: var(--ink-3); text-align: center; }
  .err { margin-top: 10px; font-size: var(--fs-xs); color: var(--danger); }
  .acts { display: flex; justify-content: flex-end; gap: 8px; margin-top: 18px; }
  @keyframes fade { from { opacity: 0; } }
  @keyframes pop { from { opacity: 0; transform: scale(.97); } }
</style>
