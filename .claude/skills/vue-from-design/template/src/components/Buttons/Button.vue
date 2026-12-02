<script setup lang="ts">
import { computed } from 'vue';
import Icon from '../Icon/Icon.vue';
import type { IconName } from '../Icon/icons';
import type { Variant } from './types';
import './Buttons.css';

const props = withDefaults(defineProps<{
  variant?: Variant;
  appearance?: 'solid' | 'outline' | 'ghost' | 'link';
  size?: 'sm' | 'md' | 'lg';
  icon?: IconName;
  iconRight?: IconName;
  /** Icon-only button: give it an aria-label. */
  iconOnly?: boolean;
  loading?: boolean;
  block?: boolean;
  /** Hover message (tooltip). */
  tooltip?: string;
  type?: 'button' | 'submit' | 'reset';
}>(), { variant: 'primary', appearance: 'solid', size: 'md', type: 'button' });

const cls = computed(() => ['btn', props.variant !== 'primary' && `btn-${props.variant}`, props.appearance !== 'solid' && `btn-${props.appearance}`,
  props.size !== 'md' && `btn-${props.size}`, props.iconOnly && 'btn-icon', props.block && 'btn-block', props.loading && 'is-loading']);
</script>

<!-- Other attributes (disabled, aria-*, data-*, class, @click) pass through to the <button>. -->
<template>
  <button :type="type" :class="cls" :data-tip="tooltip" :aria-busy="loading || undefined">
    <Icon v-if="icon" :name="icon" /><slot /><Icon v-if="iconRight" :name="iconRight" />
  </button>
</template>
