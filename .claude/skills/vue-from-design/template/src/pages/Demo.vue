<script setup lang="ts">
/** Demo block in the design system's showcase style. */
defineProps<{ title?: string; row?: boolean }>();
</script>

<template>
  <h3 v-if="title">{{ title }}</h3>
  <div :class="['demo', row && 'demo-row', 'mb-5']" style="border-radius: var(--radius-lg)"><slot /></div>
</template>
