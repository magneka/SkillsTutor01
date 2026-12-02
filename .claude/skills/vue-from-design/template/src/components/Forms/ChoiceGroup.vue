<script setup lang="ts">
import { useId } from 'vue';
import './Forms.css';

/** Radios (v-model = the chosen value), checkboxes or switches (v-model = the checked values). */
const props = defineProps<{
  type: 'radio' | 'checkbox' | 'switch';
  legend: string;
  options: { value: string; label: string; disabled?: boolean }[];
  help?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
}>();
const model = defineModel<string | string[]>({ required: true });
const name = useId();
const checked = (v: string) => (Array.isArray(model.value) ? model.value.includes(v) : model.value === v);
const toggle = (v: string) => {
  if (props.type === 'radio') model.value = v;
  else { const arr = Array.isArray(model.value) ? model.value : []; model.value = arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]; }
};
</script>

<template>
  <fieldset :class="['field', error && 'is-invalid', disabled && 'is-disabled']" :disabled="disabled">
    <legend class="field-label">{{ legend }}<span v-if="required" class="req" aria-hidden="true">*</span></legend>
    <label v-for="o in options" :key="o.value" :class="['check', type === 'switch' && 'switch']">
      <input :type="type === 'radio' ? 'radio' : 'checkbox'" :role="type === 'switch' ? 'switch' : undefined" :name="name" :value="o.value"
        :checked="checked(o.value)" :disabled="disabled || o.disabled" :aria-invalid="!!error" @change="toggle(o.value)" />
      {{ o.label }}
    </label>
    <small v-if="help" class="field-help">{{ help }}</small>
    <small v-if="error" class="field-error" role="alert">{{ error }}</small>
  </fieldset>
</template>
