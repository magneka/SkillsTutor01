<script setup lang="ts">
import { computed } from 'vue';
import Icon from '../Icon/Icon.vue';
import type { IconName } from '../Icon/icons';
import type { PanelVariant } from './types';
import './Panels.css';

/** Slots: default (body), title (instead of the `title` prop), footer (instead of the `footer` prop). */
const props = withDefaults(defineProps<{
  variant?: PanelVariant;
  /** Use one of the site's own surfaces (.surface-N from the design system). */
  surface?: number;
  title?: string;
  icon?: IconName;
  footer?: string;
}>(), { variant: 'default' });
const slots = defineSlots<{ default?(): unknown; title?(): unknown; footer?(): unknown }>();
const cls = computed(() => ['panel', props.variant !== 'default' && `panel-${props.variant}`, props.surface && `surface-${props.surface}`]);
</script>

<template>
  <section :class="cls">
    <div v-if="title || slots.title" class="panel-header"><Icon v-if="icon" :name="icon" /><slot name="title">{{ title }}</slot></div>
    <div class="panel-body"><slot /></div>
    <div v-if="footer || slots.footer" class="panel-footer"><slot name="footer">{{ footer }}</slot></div>
  </section>
</template>
