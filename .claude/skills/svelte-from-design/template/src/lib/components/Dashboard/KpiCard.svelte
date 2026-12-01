<script module lang="ts">
  import type { IconName } from '../Icon/icons';
  export interface KpiCardProps { label: string; value: string; delta?: string; trend?: 'up' | 'down'; icon?: IconName }
</script>

<script lang="ts">
  import Icon from '../Icon/Icon.svelte';
  import './Dashboard.css';

  let { label, value, delta, trend = 'up', icon }: KpiCardProps = $props();
</script>

<div class="kpi">
  <div class="kpi-label">{label}{#if icon}<span class="icon-badge"><Icon name={icon} /></span>{/if}</div>
  <div class="kpi-value">{value}</div>
  {#if delta}<span class="kpi-delta {trend}">{trend === 'up' ? '▲' : '▼'} {delta}</span>{/if}
</div>
