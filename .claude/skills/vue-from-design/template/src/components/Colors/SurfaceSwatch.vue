<script setup lang="ts">
import './Colors.css';
defineProps<{ surface: string; label: string; kind: string; bg: string; fg: string }>();
</script>

<!-- `surface` is the site surface class, e.g. "surface-1". -->
<template>
  <div :class="['surface-swatch', surface]">
    <b>{{ label }}</b>
    <span><code>.{{ surface }}</code> · {{ kind }}<br /><code>{{ bg }} / {{ fg }}</code></span>
  </div>
</template>
