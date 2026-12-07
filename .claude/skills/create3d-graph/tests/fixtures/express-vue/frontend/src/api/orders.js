import http from './http';

export const getOrders = () => http.get('/orders').then((res) => res.data);

export const getOrder = (id) => http.get(`/orders/${id}`).then((res) => res.data);

export const createOrder = (customerId, items) =>
  http.post('/orders', { customerId, items }).then((res) => res.data);

export const deleteOrder = (id) => http.delete(`/orders/${id}`);
