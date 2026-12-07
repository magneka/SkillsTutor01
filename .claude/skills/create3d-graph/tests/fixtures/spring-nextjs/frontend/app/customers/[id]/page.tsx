import Link from 'next/link';
import { apiFetch, type Customer, type Order } from '@/lib/api';

export default async function CustomerDetailPage({ params }: { params: { id: string } }) {
  const customer = await apiFetch<Customer>(`/api/customers/${params.id}`);
  const orders = await apiFetch<Order[]>(`/api/orders/by-customer/${params.id}`);

  return (
    <section>
      <h1>{customer.name}</h1>
      <p>{customer.email}</p>
      <h2>Orders</h2>
      {orders.length === 0 ? (
        <p>No orders.</p>
      ) : (
        <ul>
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/orders/${o.id}`}>#{o.id}</Link> {o.status}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
