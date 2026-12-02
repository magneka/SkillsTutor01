<script setup lang="ts">
import { t } from '../../i18n/i18n';
import { useUiStore } from '../../stores/ui/ui';
import Icon from '../Icon/Icon.vue';
import './Panels.css';

// Toast stack in the design system's own .toast styles. Show one with toast.success('…') from stores/ui/ui.ts.
const ui = useUiStore();
</script>

<template>
  <div class="toast-stack" role="status" aria-live="polite">
    <div v-for="item in ui.toasts" :key="item.id" :class="['toast', item.type !== 'info' && `toast-${item.type}`]">
      <Icon :name="item.type === 'danger' ? 'alert' : item.type === 'success' ? 'check' : 'bell'" />
      <div style="flex: 1">{{ item.text }}</div>
      <button type="button" class="alert-close" :aria-label="t('actions.close')" @click="ui.dismissToast(item.id)"><Icon name="x" /></button>
    </div>
  </div>
</template>
