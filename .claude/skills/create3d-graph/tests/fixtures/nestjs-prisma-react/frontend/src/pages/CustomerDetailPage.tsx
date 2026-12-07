import { useParams } from 'react-router-dom';
import { useCustomer } from '../hooks/useCustomers';

export default function CustomerDetailPage() {
  const { customerId } = useParams<{ customerId: string }>();
  const { data: customer, isLoading } = useCustomer(Number(customerId));

  if (isLoading || !customer) return <p>Loading…</p>;

  return (
    <section>
      <h1>{customer.name}</h1>
      <p>{customer.email}</p>
      <h2>Orders</h2>
      <ul>
        {customer.orders.map((o) => (
          <li key={o.id}>
            #{o.id} × {o.quantity} ({o.status})
          </li>
        ))}
      </ul>
    </section>
  );
}
