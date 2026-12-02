<script setup lang="ts">
import type { IconName } from './icons';
import './Icon.css';

/** Decorative unless `label` is given (then role="img"). */
defineProps<{ name: IconName; label?: string }>();
</script>

<template>
  <svg class="icon" :role="label ? 'img' : undefined" :aria-label="label" :aria-hidden="label ? undefined : 'true'">
    <use :href="`#i-${name}`" />
  </svg>
</template>
