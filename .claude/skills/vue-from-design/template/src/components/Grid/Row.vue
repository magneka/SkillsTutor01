<script setup lang="ts">
import { computed } from 'vue';
import './Grid.css';

type Gutter = 0 | 1 | 2 | 3 | 4 | 5;
const props = defineProps<{ g?: Gutter; gx?: Gutter; gy?: Gutter }>();
const cls = computed(() => ['row', props.g !== undefined && `g-${props.g}`, props.gx !== undefined && `gx-${props.gx}`, props.gy !== undefined && `gy-${props.gy}`]);
</script>

<template>
  <div :class="cls"><slot /></div>
</template>
