<script setup lang="ts">
import { computed } from 'vue';
import { config } from '../../theme/config';

const props = defineProps<{ footer?: boolean }>();
const file = computed(() => (props.footer ? config.brand.logoFooter || config.brand.logo : config.brand.logo));
const base = import.meta.env.BASE_URL;
</script>

<template>
  <img v-if="file" :src="`${base}${file}`" :alt="config.brand.name" />
  <span v-else class="wordmark">{{ config.brand.name }}</span>
</template>
