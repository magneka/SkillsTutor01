<script lang="ts">
  let { children } = $props();
</script>

<nav>
  <a href="/">Home</a>
  <a href="/products">Products</a>
  <a href="/categories">Categories</a>
</nav>

<main>
  {@render children()}
</main>
