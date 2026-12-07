import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCreateCustomer, useCustomers, useDeleteCustomer } from '../hooks/useCustomers';

export default function CustomersPage() {
  const { data: customers = [], isLoading, error } = useCustomers();
  const createCustomer = useCreateCustomer();
  const deleteCustomer = useDeleteCustomer();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    createCustomer.mutate({ name, email }, { onSuccess: () => { setName(''); setEmail(''); } });
  };

  if (isLoading) return <p>Loading…</p>;
  if (error) return <p role="alert">{error.message}</p>;

  return (
    <section>
      <h1>Customers</h1>
      <ul>
        {customers.map((c) => (
          <li key={c.id}>
            <Link to={`/customers/${c.id}`}>{c.name}</Link>
            <button onClick={() => deleteCustomer.mutate(c.id)}>Delete</button>
          </li>
        ))}
      </ul>
      <form onSubmit={handleSubmit}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" />
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
        <button type="submit" disabled={createCustomer.isPending}>Add</button>
      </form>
    </section>
  );
}
