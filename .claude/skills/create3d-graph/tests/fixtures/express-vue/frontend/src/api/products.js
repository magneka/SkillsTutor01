import http from './http';

export async function listProducts() {
  const response = await http.get('/products');
  return response.data;
}
