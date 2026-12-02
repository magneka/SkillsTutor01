<script setup lang="ts">
import { computed } from 'vue';
import './Typography.css';

const NAMES: Record<number, string> = { 100: 'Thin', 200: 'ExtraLight', 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold', 800: 'ExtraBold', 900: 'Black' };

/** Shows a font in every available weight, with italics. */
const props = withDefaults(defineProps<{ family: string; role: string; weights?: number[]; italic?: boolean; sample?: string }>(),
  { weights: () => [400, 700], italic: true, sample: 'The quick brown fox jumps over the lazy dog' });
const ff = computed(() => `'${props.family}'`);
const rows = computed(() => props.weights.flatMap((w) => [{ key: `${w}`, w, italic: false, label: `${w} ${NAMES[w] ?? ''}` },
  ...(props.italic ? [{ key: `${w}i`, w, italic: true, label: `${w} Italic` }] : [])]));
</script>

<template>
  <div class="font-card">
    <h3 class="mt-0">{{ family }}</h3>
    <p class="font-role">{{ role }}</p>
    <div class="specimen" :style="{ fontFamily: ff }">Aa Gg 123</div>
    <div class="weights">
      <div v-for="r in rows" :key="r.key" :style="{ fontFamily: ff, fontWeight: r.w, fontStyle: r.italic ? 'italic' : undefined }"><small>{{ r.label }}</small><span>{{ sample }}</span></div>
    </div>
  </div>
</template>
