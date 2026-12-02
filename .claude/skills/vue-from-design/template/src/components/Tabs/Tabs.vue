<script setup lang="ts">
import { computed, ref, useId } from 'vue';
import './Tabs.css';

export interface TabItem { id: string; label: string; content?: string; disabled?: boolean }

/**
 * WAI-ARIA tabs: arrow keys, Home/End, disabled tabs are skipped.
 * Panel content: a slot named after the tab id (<template #details>…</template>), else `item.content`.
 */
const props = withDefaults(defineProps<{
  items: TabItem[];
  label: string;
  variant?: 'underline' | 'bordered' | 'pills' | 'filled';
  /** Colour accent: primary-bordered or accent pills. */
  color?: 'default' | 'primary' | 'accent';
  defaultTab?: string;
}>(), { variant: 'underline', color: 'default' });
const emit = defineEmits<{ change: [id: string] }>();
const uid = useId();
const active = ref(props.defaultTab ?? props.items.find((i) => !i.disabled)?.id);
const refs: Record<string, HTMLButtonElement | null> = {};
const enabled = computed(() => props.items.filter((i) => !i.disabled));
const select = (id: string) => { active.value = id; emit('change', id); refs[id]?.focus(); };
const onKey = (e: KeyboardEvent) => {
  const list = enabled.value, i = list.findIndex((x) => x.id === active.value);
  const step = ({ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<string, number>)[e.key];
  if (step) { e.preventDefault(); select(list[(i + step + list.length) % list.length].id); }
  else if (e.key === 'Home') { e.preventDefault(); select(list[0].id); }
  else if (e.key === 'End') { e.preventDefault(); select(list[list.length - 1].id); }
};
const cls = computed(() => ['tabs', props.variant !== 'underline' && `tabs-${props.variant}`, props.color !== 'default' && `tabs-${props.color}`]);
</script>

<template>
  <div :class="cls">
    <div class="tab-list" role="tablist" :aria-label="label" @keydown="onKey">
      <button v-for="it in items" :key="it.id" :ref="(el) => { refs[it.id] = el as HTMLButtonElement | null; }" type="button" role="tab" class="tab"
        :id="`${uid}-t-${it.id}`" :aria-controls="`${uid}-p-${it.id}`" :aria-selected="active === it.id" :aria-disabled="it.disabled || undefined"
        :tabindex="active === it.id ? 0 : -1" @click="!it.disabled && select(it.id)">{{ it.label }}</button>
    </div>
    <div v-for="it in items" :key="it.id" class="tab-panel" role="tabpanel" :id="`${uid}-p-${it.id}`" :aria-labelledby="`${uid}-t-${it.id}`" :hidden="active !== it.id">
      <slot v-if="active === it.id" :name="it.id" :item="it">{{ it.content }}</slot>
    </div>
  </div>
</template>
