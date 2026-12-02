<script setup lang="ts">
/** Page wrapper in the design system's showcase style. */
defineProps<{ title: string; intro?: string }>();
</script>

<template>
  <div class="container-xl page">
    <section class="ds-section">
      <h1>{{ title }}</h1>
      <p v-if="intro" class="lead page-intro">{{ intro }}</p>
      <slot />
    </section>
  </div>
</template>
