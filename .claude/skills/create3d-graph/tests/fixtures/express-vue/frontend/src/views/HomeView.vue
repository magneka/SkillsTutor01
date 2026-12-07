<script setup>
const year = new Date().getFullYear();
</script>

<template>
  <section class="home">
    <h1>Shop admin</h1>
    <p>Manage customers, products and orders.</p>
    <ul>
      <li><RouterLink to="/customers">Browse customers</RouterLink></li>
      <li><RouterLink to="/orders">Browse orders</RouterLink></li>
    </ul>
    <footer>&copy; {{ year }}</footer>
  </section>
</template>
