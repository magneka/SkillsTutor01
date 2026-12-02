<script setup lang="ts">
import { watch } from 'vue';
import { t, i18n } from './i18n/i18n';
import { useLanguageStore } from './stores/language/language';
import IconSprite from './components/Icon/IconSprite.vue';
import TopMenu from './components/Header/TopMenu.vue';
import Footer from './components/Footer/Footer.vue';
import Toaster from './components/Panels/Toaster.vue';
import LoadingOverlay from './components/Spinner/LoadingOverlay.vue';

// Keeps i18next and <html lang> in sync with the language stored in Pinia.
const language = useLanguageStore();
watch(() => language.language, (lng) => {
  if (i18n.language !== lng) void i18n.changeLanguage(lng);
  document.documentElement.lang = lng;
}, { immediate: true });
</script>

<template>
  <IconSprite />
  <a class="skip-link" href="#main">{{ t('app.skip') }}</a>
  <div id="page">
    <TopMenu />
    <main id="main"><RouterView /></main>
    <Footer />
  </div>
  <Toaster />
  <LoadingOverlay />
</template>
