<script setup lang="ts">
import { computed } from 'vue';
import { t } from '../../i18n/i18n';
import Modal from './Modal.vue';
import Button from '../Buttons/Button.vue';
import Icon from '../Icon/Icon.vue';
import type { IconName } from '../Icon/icons';
import type { Variant } from '../Buttons/types';
import './Modal.css';

/** OK/Cancel, confirm and alert dialogs. */
const props = withDefaults(defineProps<{
  open: boolean; title: string; message: string; kind?: 'primary' | 'info' | 'danger'; icon?: IconName;
  confirmLabel?: string; cancelLabel?: string;
  /** Alert style: only one button. */
  alert?: boolean;
}>(), { kind: 'primary', icon: 'info' });
const emit = defineEmits<{ confirm: []; cancel: [] }>();
const variant = computed<Variant>(() => (props.kind === 'danger' ? 'danger' : props.kind === 'info' ? 'info' : 'primary'));
</script>

<template>
  <Modal :open="open" :title="title" @close="emit('cancel')">
    <div :class="['modal-icon', kind]"><Icon :name="icon" /></div>
    <p>{{ message }}</p>
    <template #footer>
      <Button v-if="!alert" appearance="outline" @click="emit('cancel')">{{ cancelLabel ?? t('actions.cancel') }}</Button>
      <Button :variant="variant" @click="emit('confirm')">{{ confirmLabel ?? t('actions.ok') }}</Button>
    </template>
  </Modal>
</template>
