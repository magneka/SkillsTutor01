<script setup lang="ts">
import { STEPS } from '../../theme/color';
import './Colors.css';
defineProps<{ name: string }>();
</script>

<template>
  <div class="scale-strip" role="img" :aria-label="`${name} 50–900`">
    <span v-for="s in STEPS" :key="s" :style="{ background: `var(--${name}-${s})`, color: s < 500 ? `var(--${name}-900)` : '#fff' }">{{ s }}</span>
  </div>
</template>
