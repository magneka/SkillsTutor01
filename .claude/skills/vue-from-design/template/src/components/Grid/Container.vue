<script setup lang="ts">
import './Grid.css';
defineProps<{ fluid?: boolean }>();
</script>

<template>
  <div :class="fluid ? 'container-fluid' : 'container-xl'"><slot /></div>
</template>
