<script lang="ts">
  let { name, size = 40 }: { name: string; size?: number } = $props()
  const initial = $derived((name || '?').replace(/^(ร้าน|ร\.|คุณ)\s*/, '').trim().charAt(0).toUpperCase() || '?')
  // Stable pastel from the name — same name, same tile.
  const hue = $derived([...(name || '?')].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 360, 7))
</script>

<span class="mono" style="--h:{hue}; width:{size}px; height:{size}px; font-size:{Math.round(size * 0.44)}px" aria-hidden="true">{initial}</span>

<style>
  .mono {
    display: inline-grid; place-items: center; flex: none;
    border-radius: var(--r-sm);
    background: hsl(var(--h) 45% 92%);
    color: hsl(var(--h) 35% 32%);
    font-family: var(--font-display);
    line-height: 1;
  }
  :global([data-theme="dark"]) .mono { background: hsl(var(--h) 22% 20%); color: hsl(var(--h) 45% 78%); }
</style>
