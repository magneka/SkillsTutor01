<script setup>
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { getOrder } from '../api/orders';

const route = useRoute();
const order = ref(null);

onMounted(async () => {
  order.value = await getOrder(route.params.id);
});
</script>

<template>
  <section v-if="order">
    <h1>Order #{{ order.id }}</h1>
    <p>Status: {{ order.status }}</p>
    <ul>
      <li v-for="item in order.items" :key="item.id">
        {{ item.quantity }} × {{ item.product_name }} @ {{ item.unit_price }}
      </li>
    </ul>
    <p><strong>Total: {{ order.total }}</strong></p>
  </section>
</template>
