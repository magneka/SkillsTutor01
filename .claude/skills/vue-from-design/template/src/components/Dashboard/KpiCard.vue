<script setup lang="ts">
import Icon from '../Icon/Icon.vue';
import type { IconName } from '../Icon/icons';
import './Dashboard.css';

withDefaults(defineProps<{ label: string; value: string; delta?: string; trend?: 'up' | 'down'; icon?: IconName }>(), { trend: 'up' });
</script>

<template>
  <div class="kpi">
    <div class="kpi-label">{{ label }}<span v-if="icon" class="icon-badge"><Icon :name="icon" /></span></div>
    <div class="kpi-value">{{ value }}</div>
    <span v-if="delta" :class="['kpi-delta', trend]">{{ trend === 'up' ? '▲' : '▼' }} {{ delta }}</span>
  </div>
</template>
