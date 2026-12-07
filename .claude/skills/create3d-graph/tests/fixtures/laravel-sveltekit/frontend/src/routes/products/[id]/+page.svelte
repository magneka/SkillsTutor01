<script lang="ts">
  import { goto } from '$app/navigation';
  import { deleteProduct } from '$lib/api';
  import type { PageData } from './$types';

  let { data }: { data: PageData } = $props();
  let deleting = $state(false);

  async function remove() {
    if (!confirm(`Delete ${data.product.name}?`)) return;
    deleting = true;
    await deleteProduct(data.product.id);
    await goto('/products');
  }
</script>

<article>
  <h1>{data.product.name}</h1>
  <p>SKU {data.product.sku} · {data.product.category?.name}</p>
  <p class="price">{data.product.price}</p>

  <h2>Reviews</h2>
  {#each data.product.reviews ?? [] as review (review.id)}
    <blockquote>
      <strong>{review.author}</strong> ({review.rating}/5)
      <p>{review.body}</p>
    </blockquote>
  {/each}

  <button onclick={remove} disabled={deleting}>Delete product</button>
</article>
