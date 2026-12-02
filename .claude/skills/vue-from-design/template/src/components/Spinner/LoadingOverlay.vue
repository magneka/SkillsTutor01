<script setup lang="ts">
import { watch } from 'vue';
import { useUiStore } from '../../stores/ui/ui';
import Spinner from './Spinner.vue';
import './Spinner.css';

/** Full-page overlay driven by the ui store; makes the page inert while visible. */
const props = withDefaults(defineProps<{ pageId?: string }>(), { pageId: 'page' });
const ui = useUiStore();
watch(() => ui.overlay.visible, (visible) => {
  const page = document.getElementById(props.pageId); if (!page) return;
  page.inert = visible;
  if (visible) page.setAttribute('aria-busy', 'true'); else page.removeAttribute('aria-busy');
}, { flush: 'sync' });
</script>

<template>
  <div :class="['overlay', ui.overlay.visible && 'show']" role="alert" aria-live="assertive" :aria-hidden="!ui.overlay.visible">
    <template v-if="ui.overlay.visible"><Spinner size="lg" :label="ui.overlay.text" /><span class="overlay-text">{{ ui.overlay.text }}</span></template>
  </div>
</template>
