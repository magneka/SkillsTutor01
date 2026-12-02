<script setup lang="ts">
import { computed } from 'vue';
import { colClasses, type ColSpans } from './grid';
import './Grid.css';

/** Bootstrap-compatible column: <Col :xs="12" :md="6" :lg="4" :offset-md="3">. `true` = auto-width equal column (.col). */
const props = defineProps<ColSpans>();
const cls = computed(() => colClasses(props));
</script>

<template>
  <div :class="cls"><slot /></div>
</template>
