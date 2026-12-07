<script setup>
import { ref, watchEffect } from 'vue';
import { fetchCustomer } from '../api/customers';
import RecentOrders from '../components/RecentOrders.vue';

const props = defineProps({
  id: { type: String, required: true },
});

const customer = ref(null);

watchEffect(async () => {
  customer.value = await fetchCustomer(props.id);
});
</script>

<template>
  <section v-if="customer">
    <h1>{{ customer.name }}</h1>
    <p>{{ customer.email }}</p>
    <RecentOrders :customer-id="customer.id" />
  </section>
</template>
