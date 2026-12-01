<script lang="ts">
  import './Typography.css';

  const NAMES: Record<number, string> = { 100: 'Thin', 200: 'ExtraLight', 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold', 800: 'ExtraBold', 900: 'Black' };

  /** Shows a font in every available weight, with italics. */
  let { family, role, weights = [400, 700], italic = true, sample = 'The quick brown fox jumps over the lazy dog' }: { family: string; role: string; weights?: number[]; italic?: boolean; sample?: string } = $props();
  const ff = $derived(`'${family}'`);
</script>

<div class="font-card">
  <h3 class="mt-0">{family}</h3>
  <p class="font-role">{role}</p>
  <div class="specimen" style:font-family={ff}>Aa Gg 123</div>
  <div class="weights">
    {#each weights as w (w)}
      <div style:font-family={ff} style:font-weight={w}><small>{w} {NAMES[w]}</small><span>{sample}</span></div>
      {#if italic}<div style:font-family={ff} style:font-weight={w} style:font-style="italic"><small>{w} Italic</small><span>{sample}</span></div>{/if}
    {/each}
  </div>
</div>
