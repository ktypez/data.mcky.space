<script lang="ts">
  import { update } from '../lib/updater.svelte'
</script>

{#if update.show}
  <div class="update" role="alertdialog" aria-live="assertive" aria-label="อัปเดตแอป">
    <b>{update.phase === 'applying' ? 'กำลังอัปเดต…' : 'มีเวอร์ชันใหม่'}</b>
    <span>{update.phase === 'applying' ? 'กำลังติดตั้งและรีเฟรชอัตโนมัติ' : 'แอปจะอัปเดตอัตโนมัติในอีกครู่'}</span>
    <i class="track"><i></i></i>
  </div>
{/if}

<style>
  .update {
    position: fixed; z-index: 1200; left: 50%; top: 18px; transform: translateX(-50%);
    width: min(92vw, 340px); padding: 14px 16px;
    display: flex; flex-direction: column; gap: 4px;
    border: 1px solid var(--line); border-radius: var(--r-md);
    background: var(--surface); box-shadow: var(--shadow-lg);
    animation: drop var(--dur-slow) var(--ease-spring);
  }
  b { font-weight: 600; font-size: var(--fs-sm); }
  span { font-size: var(--fs-xs); color: var(--ink-3); }
  .track { display: block; height: 3px; margin-top: 8px; border-radius: 3px; background: var(--line); overflow: hidden; }
  .track i { display: block; height: 100%; width: 40%; background: var(--acc); animation: slide 1.1s var(--ease) infinite; }
  @keyframes drop { from { opacity: 0; transform: translate(-50%, -10px); } }
  @keyframes slide { from { transform: translateX(-100%); } to { transform: translateX(260%); } }
</style>
