<script setup>
import { ref, onMounted } from 'vue';
import { fetchCustomers, createCustomer } from '../api/customers';

const customers = ref([]);
const loading = ref(true);
const form = ref({ name: '', email: '' });

async function load() {
  loading.value = true;
  try {
    customers.value = await fetchCustomers();
  } finally {
    loading.value = false;
  }
}

async function onSubmit() {
  const created = await createCustomer(form.value);
  customers.value.push(created);
  form.value = { name: '', email: '' };
}

onMounted(load);
</script>

<template>
  <section>
    <h1>Customers</h1>
    <p v-if="loading">Loading…</p>
    <table v-else>
      <thead>
        <tr><th>Name</th><th>Email</th></tr>
      </thead>
      <tbody>
        <tr v-for="c in customers" :key="c.id">
          <td><RouterLink :to="`/customers/${c.id}`">{{ c.name }}</RouterLink></td>
          <td>{{ c.email }}</td>
        </tr>
      </tbody>
    </table>

    <form @submit.prevent="onSubmit">
      <input v-model="form.name" placeholder="Name" required />
      <input v-model="form.email" type="email" placeholder="Email" required />
      <button type="submit">Add customer</button>
    </form>
  </section>
</template>
