import http from './http';

export async function fetchCustomers() {
  const { data } = await http.get('/customers');
  return data;
}

export async function fetchCustomer(id) {
  const { data } = await http.get(`/customers/${id}`);
  return data;
}

export async function fetchCustomerOrders(id) {
  const { data } = await http.get(`/customers/${id}/orders`);
  return data;
}

export async function fetchTopCustomers() {
  const { data } = await http.get('/customers/totals');
  return data;
}

export async function createCustomer(payload) {
  const { data } = await http.post('/customers', payload);
  return data;
}
