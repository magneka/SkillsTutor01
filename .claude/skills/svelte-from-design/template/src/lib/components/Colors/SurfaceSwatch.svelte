<script lang="ts">
  import './Colors.css';

  let { className, label, kind, bg, fg }: { className: string; label: string; kind: string; bg: string; fg: string } = $props();
</script>

<div class="surface-swatch {className}">
  <b>{label}</b>
  <span><code>.{className}</code> · {kind}<br /><code>{bg} / {fg}</code></span>
</div>
