<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { t } from '../../i18n/i18n';
import Icon from '../Icon/Icon.vue';
import './Modal.css';

/** Native <dialog>: focus trap, Esc to close, focus returns to the opener. Slots: default (body), footer. */
const props = withDefaults(defineProps<{ open: boolean; title: string; size?: 'md' | 'lg' }>(), { size: 'md' });
const emit = defineEmits<{ close: [] }>();
const slots = defineSlots<{ default?(): unknown; footer?(): unknown }>();
const el = ref<HTMLDialogElement | null>(null);
const sync = () => { const d = el.value; if (!d) return; if (props.open && !d.open) d.showModal(); else if (!props.open && d.open) d.close(); };
onMounted(sync);
watch(() => props.open, sync, { flush: 'post' });
const onBackdrop = (e: MouseEvent) => { if (e.target === el.value) emit('close'); };
</script>

<template>
  <dialog ref="el" :class="['modal', size === 'lg' && 'modal-lg']" :aria-label="title" @cancel.prevent="emit('close')" @click="onBackdrop">
    <div class="modal-header"><h2>{{ title }}</h2><button type="button" class="btn btn-ghost btn-icon btn-sm" :aria-label="t('actions.close')" @click="emit('close')"><Icon name="x" /></button></div>
    <div class="modal-body"><slot /></div>
    <div v-if="slots.footer" class="modal-footer"><slot name="footer" /></div>
  </dialog>
</template>
