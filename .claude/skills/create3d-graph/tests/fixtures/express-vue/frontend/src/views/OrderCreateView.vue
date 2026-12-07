<script setup>
import { ref, reactive, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { fetchCustomers } from '../api/customers';
import { listProducts } from '../api/products';
import { createOrder } from '../api/orders';

const router = useRouter();
const customers = ref([]);
const products = ref([]);
const draft = reactive({ customerId: null, lines: [] });

onMounted(async () => {
  customers.value = await fetchCustomers();
  products.value = await listProducts();
});

function addLine(product) {
  draft.lines.push({ productId: product.id, quantity: 1 });
}

async function submit() {
  const order = await createOrder(draft.customerId, draft.lines);
  router.push(`/orders/${order.id}`);
}
</script>

<template>
  <section>
    <h1>New order</h1>
    <select v-model="draft.customerId">
      <option v-for="c in customers" :key="c.id" :value="c.id">{{ c.name }}</option>
    </select>
    <ul>
      <li v-for="p in products" :key="p.id">
        {{ p.name }} — {{ p.price }}
        <button type="button" @click="addLine(p)">Add</button>
      </li>
    </ul>
    <button :disabled="!draft.customerId || !draft.lines.length" @click="submit">Place order</button>
  </section>
</template>
