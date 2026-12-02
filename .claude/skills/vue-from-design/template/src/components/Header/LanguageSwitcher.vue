<script setup lang="ts">
import { t } from '../../i18n/i18n';
import { useLanguageStore } from '../../stores/language/language';
import { config, type Language } from '../../theme/config';
import Icon from '../Icon/Icon.vue';
import './Header.css';

/** Language choice is stored in Pinia; i18next follows it (no reload). */
const language = useLanguageStore();
</script>

<template>
  <label class="lang-switch">
    <Icon name="globe" />
    <span class="sr-only">{{ t('app.language') }}</span>
    <select :value="language.language" @change="language.setLanguage(($event.target as HTMLSelectElement).value as Language)">
      <option v-for="l in config.i18n.languages" :key="l" :value="l">{{ t(`lang.${l}`) }}</option>
    </select>
  </label>
</template>
