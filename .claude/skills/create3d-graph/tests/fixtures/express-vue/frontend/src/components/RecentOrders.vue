<script setup>
import { ref, watch } from 'vue';
import { fetchCustomerOrders } from '../api/customers';

const props = defineProps({
  customerId: { type: [Number, String], required: true },
  limit: { type: Number, default: 5 },
});

const orders = ref([]);

watch(
  () => props.customerId,
  async (id) => {
    const all = await fetchCustomerOrders(id);
    orders.value = all.slice(0, props.limit);
  },
  { immediate: true }
);
</script>

<template>
  <div class="recent-orders">
    <h2>Recent orders</h2>
    <p v-if="!orders.length">No orders yet.</p>
    <ul v-else>
      <li v-for="o in orders" :key="o.id">
        <RouterLink :to="{ name: 'order-detail', params: { id: o.id } }">#{{ o.id }}</RouterLink>
        — {{ o.status }}
      </li>
    </ul>
  </div>
</template>
