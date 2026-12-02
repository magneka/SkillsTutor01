<script setup lang="ts">
import { ICONS } from './icons';
import './Icon.css';
</script>

<!-- One hidden SVG sprite for the whole app; render once in App.vue. -->
<template>
  <svg class="icon-sprite" width="0" height="0" aria-hidden="true">
    <symbol v-for="(p, n) in ICONS" :id="`i-${n}`" :key="n" viewBox="0 0 24 24" v-html="p" />
  </svg>
</template>
