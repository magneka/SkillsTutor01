<script lang="ts">
  import './Colors.css';

  /** Live swatch of a token (reads the current CSS variable, so config edits show up). */
  let { token, label }: { token: string; label: string } = $props();
  let value = $state('');
  $effect(() => { value = getComputedStyle(document.documentElement).getPropertyValue(`--${token}`).trim().toUpperCase(); });
</script>

<div class="swatch">
  <div class="swatch-chip" style:background="var(--{token})" style:color="var(--{token}-fg, inherit)">Aa</div>
  <div class="swatch-meta"><b>{label}</b><code>--{token}</code><br /><code>{value}</code></div>
</div>
