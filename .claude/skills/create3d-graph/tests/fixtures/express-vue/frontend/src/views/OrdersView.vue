<script setup>
import { ref, onMounted } from 'vue';
import { getOrders, deleteOrder } from '../api/orders';
import { fetchTopCustomers } from '../api/customers';

const orders = ref([]);
const topCustomers = ref([]);

onMounted(async () => {
  const [orderList, totals] = await Promise.all([getOrders(), fetchTopCustomers()]);
  orders.value = orderList;
  topCustomers.value = totals;
});

async function cancel(order) {
  if (!confirm(`Cancel order #${order.id}?`)) return;
  await deleteOrder(order.id);
  orders.value = orders.value.filter((o) => o.id !== order.id);
}
</script>

<template>
  <div class="orders-layout">
    <section>
      <h1>Orders</h1>
      <table>
        <tr v-for="order in orders" :key="order.id">
          <td><RouterLink :to="`/orders/${order.id}`">#{{ order.id }}</RouterLink></td>
          <td>{{ order.customer_name }}</td>
          <td>{{ order.status }}</td>
          <td><button @click="cancel(order)">Cancel</button></td>
        </tr>
      </table>
    </section>
    <aside>
      <h2>Top customers</h2>
      <ol>
        <li v-for="t in topCustomers" :key="t.customer_id">
          {{ t.customer_name }} ({{ t.lifetime_value }})
        </li>
      </ol>
    </aside>
  </div>
</template>
