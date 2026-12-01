<script lang="ts">
  import './Dashboard.css';

  let { value, label, color }: { value: number; label: string; color?: string } = $props();
</script>

<small>{label}</small>
<div class="progress" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
  <span style:width="{value}%" style:background={color}></span>
</div>
