<script setup lang="ts">
import { ref } from 'vue';
import { t } from '../../i18n/i18n';
import Icon from '../Icon/Icon.vue';
import type { IconName } from '../Icon/icons';
import type { AlertType } from './types';
import './Panels.css';

const ICON: Record<AlertType, IconName> = { info: 'info', success: 'check', warning: 'alert', danger: 'alert', primary: 'bell' };
withDefaults(defineProps<{ type?: AlertType; title?: string; dismissible?: boolean }>(), { type: 'info' });
const emit = defineEmits<{ dismiss: [] }>();
const slots = defineSlots<{ default?(): unknown }>();
const open = ref(true);
const dismiss = () => { open.value = false; emit('dismiss'); };
</script>

<template>
  <div v-if="open" :class="['alert', `alert-${type}`]" :role="type === 'danger' ? 'alert' : 'status'">
    <Icon :name="ICON[type]" />
    <div><span v-if="title" class="alert-title">{{ title }}</span><p v-if="slots.default"><slot /></p></div>
    <button v-if="dismissible" type="button" class="alert-close" :aria-label="t('actions.dismiss')" @click="dismiss"><Icon name="x" /></button>
  </div>
</template>
