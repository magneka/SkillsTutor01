<script setup lang="ts">
import FieldShell from './FieldShell.vue';
import { useField } from './field';
import './Forms.css';

defineOptions({ inheritAttrs: false });
/** v-model text input. Other attributes (type, placeholder, autocomplete, min, max …) go to the <input>; `class` to the field. */
const props = defineProps<{ label: string; help?: string; error?: string; required?: boolean; disabled?: boolean; id?: string; type?: string }>();
const model = defineModel<string>({ default: '' });
const { fid, describedBy } = useField(props);
</script>

<template>
  <FieldShell :id="fid" :label="label" :help="help" :error="error" :required="required" :disabled="disabled" :class="$attrs.class">
    <input v-bind="{ ...$attrs, class: undefined }" :id="fid" :type="type ?? 'text'" :value="model" :required="required" :disabled="disabled"
      :aria-invalid="!!error" :aria-describedby="describedBy" @input="model = ($event.target as HTMLInputElement).value" />
  </FieldShell>
</template>
