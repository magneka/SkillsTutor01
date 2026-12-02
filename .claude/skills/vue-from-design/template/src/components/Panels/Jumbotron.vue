<script setup lang="ts">
import { computed } from 'vue';
import type { JumbotronVariant } from './types';
import './Panels.css';

/** Slots: default (text), actions (buttons). `full` = the full-width hero with an h1. */
const props = withDefaults(defineProps<{ variant?: JumbotronVariant; size?: 'sm' | 'md'; full?: boolean; surface?: number; title: string; eyebrow?: string }>(),
  { variant: 'primary', size: 'md' });
const slots = defineSlots<{ default?(): unknown; actions?(): unknown }>();
const cls = computed(() => ['jumbotron', props.variant !== 'primary' && `jumbotron-${props.variant}`, props.size === 'sm' && 'jumbotron-sm',
  props.full && 'jumbotron-full', props.surface && `surface-${props.surface}`]);
</script>

<template>
  <section :class="cls">
    <div v-if="full" class="container-xl">
      <p v-if="eyebrow" class="eyebrow">{{ eyebrow }}</p>
      <h1>{{ title }}</h1>
      <p v-if="slots.default"><slot /></p>
      <div v-if="slots.actions" class="demo-row mt-4"><slot name="actions" /></div>
    </div>
    <template v-else>
      <p v-if="eyebrow" class="eyebrow">{{ eyebrow }}</p>
      <h2>{{ title }}</h2>
      <p v-if="slots.default"><slot /></p>
      <div v-if="slots.actions" class="demo-row mt-4"><slot name="actions" /></div>
    </template>
  </section>
</template>
