<script setup lang="ts">
import './Media.css';

/** Image with caption, hover zoom, click-to-open (lightbox) and a context menu (right click, ContextMenu key or Shift+F10). */
withDefaults(defineProps<{
  src: string; alt: string; title: string; caption?: string;
  /** CSS aspect ratio, e.g. "16/9", "4/5", "1" */
  ratio?: string;
  variant?: 'default' | 'framed' | 'overlay' | 'rounded';
  openLabel?: string;
}>(), { variant: 'default', openLabel: 'Open image' });
const emit = defineEmits<{ open: []; menu: [x: number, y: number] }>();
const onContext = (e: MouseEvent) => { e.preventDefault(); emit('menu', e.clientX, e.clientY); };
const onKey = (e: KeyboardEvent) => {
  if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) { e.preventDefault(); const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); emit('menu', r.left + 20, r.top + 20); }
};
</script>

<template>
  <figure :class="['media-card', variant !== 'default' && `media-${variant}`]" :style="ratio ? { '--ar': ratio } : undefined">
    <button type="button" class="media-frame" :aria-label="`${openLabel}: ${title}`" @click="emit('open')" @contextmenu="onContext" @keydown="onKey">
      <img :src="src" :alt="alt" />
    </button>
    <figcaption><b>{{ title }}</b>{{ caption }}</figcaption>
  </figure>
</template>
