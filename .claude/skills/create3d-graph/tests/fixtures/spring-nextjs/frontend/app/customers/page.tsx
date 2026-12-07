import Link from 'next/link';
import { apiFetch, type Customer } from '@/lib/api';
import CustomerSearch from './CustomerSearch';

export default async function CustomersPage() {
  const customers = await apiFetch<Customer[]>('/api/customers', { next: { revalidate: 60 } });

  return (
    <div>
      <h1>Customers</h1>
      <CustomerSearch />
      <h2>All customers ({customers.length})</h2>
      <ul>
        {customers.map((c) => (
          <li key={c.id}>
            <Link href={`/customers/${c.id}`}>{c.name}</Link> &lt;{c.email}&gt;
          </li>
        ))}
      </ul>
    </div>
  );
}
