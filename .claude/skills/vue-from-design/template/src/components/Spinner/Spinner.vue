<script setup lang="ts">
import './Spinner.css';
withDefaults(defineProps<{ size?: 'sm' | 'md' | 'lg'; color?: 'primary' | 'accent' | 'secondary'; variant?: 'ring' | 'dots'; label?: string }>(),
  { size: 'md', color: 'primary', variant: 'ring', label: 'Loading' });
</script>

<template>
  <span v-if="variant === 'dots'" class="dots" role="status" :aria-label="label"><i /><i /><i /></span>
  <span v-else :class="['spinner', size !== 'md' && `spinner-${size}`, color !== 'primary' && `spinner-${color}`]" role="status" :aria-label="label" />
</template>
