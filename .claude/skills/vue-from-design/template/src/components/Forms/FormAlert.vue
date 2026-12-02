<script setup lang="ts">
import { t } from '../../i18n/i18n';
import Icon from '../Icon/Icon.vue';
import './Forms.css';

/** Shown on top of a form while it has (touched) invalid fields. */
defineProps<{ count: number }>();
</script>

<template>
  <div v-if="count" class="alert alert-danger form-alert show" role="alert">
    <Icon name="alert" />
    <div><span class="alert-title">{{ t('form.errorsTitle') }}</span><p>{{ t('form.errorsCount', { count }) }}</p></div>
  </div>
</template>
