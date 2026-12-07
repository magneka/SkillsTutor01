<script lang="ts">
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
</script>

<h1>Products ({data.total})</h1>

<form method="GET">
  <input name="q" value={data.q} placeholder="Search…" />
</form>

<ul>
  {#each data.products as product (product.id)}
    <li>
      <a href="/products/{product.id}">{product.name}</a>
      <span>{product.category?.name}</span>
      <span>{product.price}</span>
    </li>
  {:else}
    <li>No products found.</li>
  {/each}
</ul>
