import { useEffect, useState } from 'react';
import { ordersApi, productsApi, type Order, type Product } from '../api';

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customerId, setCustomerId] = useState('');
  const [productId, setProductId] = useState('');

  useEffect(() => {
    ordersApi.list().then(setOrders);
    productsApi.list().then(setProducts);
  }, []);

  const placeOrder = async () => {
    const order = await ordersApi.create({
      customer: Number(customerId),
      product: Number(productId),
      quantity: 1,
    });
    setOrders((prev) => [order, ...prev]);
  };

  const cancelOrder = async (id: number) => {
    await ordersApi.remove(id);
    setOrders((prev) => prev.filter((o) => o.id !== id));
  };

  return (
    <main>
      <h1>Orders</h1>
      <div>
        <input value={customerId} onChange={(e) => setCustomerId(e.target.value)} placeholder="Customer id" />
        <select value={productId} onChange={(e) => setProductId(e.target.value)}>
          <option value="">Select product</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        <button onClick={placeOrder} disabled={!customerId || !productId}>Order</button>
      </div>
      <ul>
        {orders.map((o) => (
          <li key={o.id}>
            #{o.id} customer {o.customer} — {o.status}{' '}
            <button onClick={() => cancelOrder(o.id)}>Delete</button>
          </li>
        ))}
      </ul>
    </main>
  );
}
