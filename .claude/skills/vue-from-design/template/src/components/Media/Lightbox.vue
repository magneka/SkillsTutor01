<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import Icon from '../Icon/Icon.vue';
import './Media.css';

export interface LightboxImage { src: string; alt: string; title: string }

const props = withDefaults(defineProps<{
  images: LightboxImage[];
  /** Index of the open image, or null when closed. */
  index: number | null;
  labels?: { previous: string; next: string; close: string; viewer: string };
}>(), { labels: () => ({ previous: 'Previous image', next: 'Next image', close: 'Close', viewer: 'Image viewer' }) });
const emit = defineEmits<{ 'update:index': [i: number]; close: [] }>();
const el = ref<HTMLDialogElement | null>(null);
const img = computed(() => (props.index !== null ? props.images[props.index] : null));
const sync = () => { const d = el.value; if (!d) return; const open = props.index !== null; if (open && !d.open) d.showModal(); else if (!open && d.open) d.close(); };
onMounted(sync);
watch(() => props.index !== null, sync, { flush: 'post' });
const go = (step: number) => { if (props.index !== null) emit('update:index', (props.index + step + props.images.length) % props.images.length); };
const onKey = (e: KeyboardEvent) => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); };
const onBackdrop = (e: MouseEvent) => { if (e.target === el.value) emit('close'); };
</script>

<template>
  <dialog ref="el" class="modal lightbox" :aria-label="labels.viewer" @cancel.prevent="emit('close')" @keydown="onKey" @click="onBackdrop">
    <template v-if="img"><img :src="img.src" :alt="img.alt" /><p>{{ img.title }}</p></template>
    <button type="button" class="lb-btn lb-prev" :aria-label="labels.previous" @click="go(-1)"><Icon name="arrow" style="transform: rotate(180deg)" /></button>
    <button type="button" class="lb-btn lb-next" :aria-label="labels.next" @click="go(1)"><Icon name="arrow" /></button>
    <button type="button" class="lb-btn lb-close" :aria-label="labels.close" @click="emit('close')"><Icon name="x" /></button>
  </dialog>
</template>
