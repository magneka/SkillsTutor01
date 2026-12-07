<script lang="ts">
  let { data } = $props();
</script>

<h1>Categories</h1>
<ul>
  {#each data.categories as category (category.id)}
    <li>{category.name} <small>({category.products_count} products)</small></li>
  {/each}
</ul>
