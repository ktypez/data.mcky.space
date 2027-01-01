<script lang="ts">
  // brand mark now served from /favicon.svg
  import { go } from '../lib/router.svelte'
  import Button from '../components/Button.svelte'
</script>

<div class="nf">
  <img src="/favicon.svg" alt="" width="120" height="120" />
  <span class="eyebrow">404 · ไม่พบหน้า</span>
  <h1 class="serif">หน้านี้ไม่มีอยู่ในสมุด</h1>
  <p>ลิงก์อาจพิมพ์ผิด หรือหน้านี้ถูกย้ายไปแล้ว</p>
  <Button iconRight="arrow-right" onclick={() => go('ledger')}>กลับหน้าสมุดทะเบียน</Button>
</div>

<style>
  .nf { min-height: 70vh; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 40px 20px; text-align: center; }
  img { margin-bottom: 12px; }
  .eyebrow { font-size: var(--fs-xs); color: var(--ink-3); }
  h1 { font-size: var(--fs-display); line-height: 1.03; }
  p { color: var(--ink-3); margin-bottom: 14px; }
</style>
