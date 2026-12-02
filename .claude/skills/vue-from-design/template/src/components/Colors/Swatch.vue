<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import './Colors.css';

/** Live swatch of a token (reads the current CSS variable, so config edits show up). */
const props = defineProps<{ token: string; label: string }>();
const value = ref('');
const read = () => { value.value = getComputedStyle(document.documentElement).getPropertyValue(`--${props.token}`).trim().toUpperCase(); };
onMounted(read);
watch(() => props.token, read);
</script>

<template>
  <div class="swatch">
    <div class="swatch-chip" :style="{ background: `var(--${token})`, color: `var(--${token}-fg, inherit)` }">Aa</div>
    <div class="swatch-meta"><b>{{ label }}</b><code>--{{ token }}</code><br /><code>{{ value }}</code></div>
  </div>
</template>
