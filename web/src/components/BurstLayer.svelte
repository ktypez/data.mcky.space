<script lang="ts">
  import { bursts } from '../lib/feedback.svelte'
  const RAYS = Array.from({ length: 8 }, (_, i) => i * 45)
</script>

<div class="layer" aria-hidden="true">
  {#each bursts as b (b.id)}
    <span class={['burst', b.tone, { still: b.still }]} style="left:{b.x}px; top:{b.y}px; --s:{b.size}px">
      <i class="ring"></i>
      {#each RAYS as deg}<i class="ray" style="--a:{deg}deg"></i>{/each}
    </span>
  {/each}
</div>

<style>
   .layer { position: fixed; inset: 0; pointer-events: none; z-index: 2100; }
  .burst { position: absolute; width: 0; height: 0; color: var(--acc); }
  .burst.ok { color: var(--ok); } .burst.warn, .burst.danger { color: var(--warn); } .burst.info { color: var(--info); }
  .ring {
    position: absolute; left: calc(var(--s) / -2); top: calc(var(--s) / -2);
    width: var(--s); height: var(--s); border-radius: 50%;
    border: 1.5px solid currentColor; opacity: 0;
    animation: ring .5s var(--ease) forwards;
  }
  .ray {
    position: absolute; left: -1px; top: 0; width: 2px; height: calc(var(--s) * .22);
    border-radius: 2px; background: currentColor;
    transform-origin: 1px 0;
    transform: rotate(var(--a)) translateY(calc(var(--s) * .3));
    opacity: 0;
    animation: ray .46s var(--ease) forwards;
  }
  .burst.still .ring { opacity: .55; animation: none; }
  .burst.still .ray { opacity: .9; animation: none; }
  @keyframes ring { 0% { transform: scale(.3); opacity: .55; } 100% { transform: scale(1.15); opacity: 0; } }
  @keyframes ray { 0% { opacity: 0; transform: rotate(var(--a)) translateY(calc(var(--s) * .2)) scaleY(.4); } 30% { opacity: .9; } 100% { opacity: 0; transform: rotate(var(--a)) translateY(calc(var(--s) * .62)) scaleY(1); } }
</style>
