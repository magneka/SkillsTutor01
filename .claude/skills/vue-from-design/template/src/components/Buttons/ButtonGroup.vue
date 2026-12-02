<script setup lang="ts">
import './Buttons.css';
defineProps<{ label: string }>();
</script>

<template>
  <div class="btn-group" role="group" :aria-label="label"><slot /></div>
</template>
