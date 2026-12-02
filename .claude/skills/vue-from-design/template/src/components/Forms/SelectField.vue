<script setup lang="ts">
import FieldShell from './FieldShell.vue';
import { useField } from './field';
import './Forms.css';

defineOptions({ inheritAttrs: false });
/** v-model select: a string, or string[] when `multiple`. */
const props = defineProps<{ label: string; help?: string; error?: string; required?: boolean; disabled?: boolean; id?: string;
  options: { value: string; label: string }[]; placeholder?: string; multiple?: boolean }>();
const model = defineModel<string | string[]>({ default: '' });
const { fid, describedBy } = useField(props);
const isSelected = (v: string) => (Array.isArray(model.value) ? model.value.includes(v) : model.value === v);
const onChange = (e: Event) => {
  const s = e.target as HTMLSelectElement;
  model.value = props.multiple ? [...s.selectedOptions].map((o) => o.value) : s.value;
};
</script>

<template>
  <FieldShell :id="fid" :label="label" :help="help" :error="error" :required="required" :disabled="disabled" :class="$attrs.class">
    <select v-bind="{ ...$attrs, class: undefined }" :id="fid" :multiple="multiple" :required="required" :disabled="disabled"
      :aria-invalid="!!error" :aria-describedby="describedBy" @change="onChange">
      <option v-if="placeholder && !multiple" value="" :selected="model === ''">{{ placeholder }}</option>
      <option v-for="o in options" :key="o.value" :value="o.value" :selected="isSelected(o.value)">{{ o.label }}</option>
    </select>
  </FieldShell>
</template>
