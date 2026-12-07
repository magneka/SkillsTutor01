import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { customersApi, type Customer, type Order } from '../api';

export default function CustomerDetailPage() {
  const { id } = useParams();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    if (!id) return;
    Promise.all([customersApi.get(id), customersApi.orders(id)]).then(([c, o]) => {
      setCustomer(c);
      setOrders(o);
    });
  }, [id]);

  if (!customer) return <p>Loading…</p>;

  return (
    <main>
      <h1>{customer.name}</h1>
      <p>{customer.email}</p>
      <h2>Orders ({orders.length})</h2>
      <ul>
        {orders.map((o) => (
          <li key={o.id}>
            #{o.id}: {o.quantity} × product {o.product} — {o.status}
          </li>
        ))}
      </ul>
    </main>
  );
}
