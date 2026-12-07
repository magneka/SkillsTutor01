import { useState } from 'react';
import { useOrders, usePlaceOrder } from '../hooks/useOrders';
import { useProducts } from '../hooks/useProducts';

export default function OrdersPage() {
  const orders = useOrders();
  const products = useProducts();
  const placeOrder = usePlaceOrder();
  const [customerId, setCustomerId] = useState(1);
  const [productId, setProductId] = useState<number | null>(null);

  return (
    <section>
      <h1>Orders</h1>
      <table>
        <tbody>
          {orders.data?.map((o) => (
            <tr key={o.id}>
              <td>{o.id}</td>
              <td>{o.customer?.name}</td>
              <td>{o.product?.title}</td>
              <td>{o.quantity}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>New order</h2>
      <input type="number" value={customerId} onChange={(e) => setCustomerId(Number(e.target.value))} />
      <select value={productId ?? ''} onChange={(e) => setProductId(Number(e.target.value))}>
        <option value="" disabled>Choose product</option>
        {products.data?.map((p) => (
          <option key={p.id} value={p.id}>{p.title} ({p.stock} left)</option>
        ))}
      </select>
      <button
        disabled={productId === null || placeOrder.isPending}
        onClick={() => productId !== null && placeOrder.mutate({ customerId, productId, quantity: 1 })}
      >
        Place order
      </button>
    </section>
  );
}
