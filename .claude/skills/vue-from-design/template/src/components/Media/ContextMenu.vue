<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';
import Icon from '../Icon/Icon.vue';
import type { IconName } from '../Icon/icons';
import './Media.css';

export interface MenuItem { id: string; label: string; icon?: IconName }

/** Positioned menu with arrow-key navigation; closes on Escape or outside click. */
const props = withDefaults(defineProps<{ at: { x: number; y: number } | null; items: MenuItem[]; label?: string }>(), { label: 'Image menu' });
const emit = defineEmits<{ select: [id: string]; close: [] }>();
const el = ref<HTMLUListElement | null>(null);
const pos = ref({ left: '0px', top: '0px' });

const off = (e: Event) => { if (!el.value?.contains(e.target as Node)) emit('close'); };
const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') emit('close'); };
const unlisten = () => { document.removeEventListener('mousedown', off); document.removeEventListener('keydown', esc); };
watch(() => props.at, async (at) => {
  unlisten();
  if (!at) return;
  document.addEventListener('mousedown', off); document.addEventListener('keydown', esc);
  await nextTick();
  if (!el.value) return;
  const r = el.value.getBoundingClientRect();
  pos.value = { left: `${Math.min(at.x, window.innerWidth - r.width - 8)}px`, top: `${Math.min(at.y, window.innerHeight - r.height - 8)}px` };
  el.value.querySelector('button')?.focus();
}, { immediate: true });
onBeforeUnmount(unlisten);

const onKey = (e: KeyboardEvent) => {
  const b = [...(el.value?.querySelectorAll('button') ?? [])], i = b.indexOf(document.activeElement as HTMLButtonElement);
  if (e.key === 'ArrowDown') { e.preventDefault(); b[(i + 1) % b.length]?.focus(); }
  if (e.key === 'ArrowUp') { e.preventDefault(); b[(i - 1 + b.length) % b.length]?.focus(); }
};
const pick = (id: string) => { emit('select', id); emit('close'); };
</script>

<template>
  <ul v-if="at" ref="el" class="ctx-menu" role="menu" :aria-label="label" :style="pos" @keydown="onKey">
    <li v-for="it in items" :key="it.id" role="none">
      <button type="button" role="menuitem" @click="pick(it.id)"><Icon v-if="it.icon" :name="it.icon" />{{ it.label }}</button>
    </li>
  </ul>
</template>
