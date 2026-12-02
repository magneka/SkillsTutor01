<script setup lang="ts">
import './Dashboard.css';
defineProps<{ value: number; label: string; color?: string }>();
</script>

<template>
  <small>{{ label }}</small>
  <div class="progress" role="progressbar" :aria-valuenow="value" aria-valuemin="0" aria-valuemax="100" :aria-label="label">
    <span :style="{ width: `${value}%`, background: color }" />
  </div>
</template>
