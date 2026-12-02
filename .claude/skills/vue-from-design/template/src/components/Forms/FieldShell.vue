<script setup lang="ts">
import './Forms.css';

/** Label above, help text below; an error replaces the help text. Disabled greys out label, help and control. */
defineProps<{ id: string; label: string; help?: string; error?: string; required?: boolean; disabled?: boolean }>();
</script>

<template>
  <div :class="['field', error && 'is-invalid', disabled && 'is-disabled']">
    <label class="field-label" :for="id">{{ label }}<span v-if="required" class="req" aria-hidden="true">*</span></label>
    <slot />
    <small v-if="help" class="field-help" :id="`${id}-h`">{{ help }}</small>
    <small v-if="error" class="field-error" :id="`${id}-e`" role="alert">{{ error }}</small>
  </div>
</template>
