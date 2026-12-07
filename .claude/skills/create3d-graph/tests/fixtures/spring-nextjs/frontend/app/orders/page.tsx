import Link from 'next/link';
import { apiFetch, type CustomerRevenue, type Order } from '@/lib/api';

export const dynamic = 'force-dynamic';

export default async function OrdersPage() {
  const [orders, topCustomers] = await Promise.all([
    apiFetch<Order[]>('/api/orders'),
    apiFetch<CustomerRevenue[]>('/api/orders/stats/top-customers?limit=5'),
  ]);

  return (
    <div>
      <h1>Orders</h1>
      <ul>
        {orders.map((order) => (
          <li key={order.id}>
            <Link href={`/orders/${order.id}`}>Order #{order.id}</Link> – {order.status}
          </li>
        ))}
      </ul>

      <h2>Top customers</h2>
      <ol>
        {topCustomers.map((c) => (
          <li key={c.customerId}>
            <Link href={`/customers/${c.customerId}`}>{c.customerName}</Link>: {c.revenue}
          </li>
        ))}
      </ol>
    </div>
  );
}
