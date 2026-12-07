import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { customersApi, type Customer } from '../api';

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  useEffect(() => {
    customersApi.list().then(setCustomers);
  }, []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const created = await customersApi.create({ name, email });
    setCustomers((prev) => [...prev, created]);
    setName('');
    setEmail('');
  }

  return (
    <main>
      <h1>Customers</h1>
      <ul>
        {customers.map((customer) => (
          <li key={customer.id}>
            <Link to={`/customers/${customer.id}`}>{customer.name}</Link>
          </li>
        ))}
      </ul>
      <form onSubmit={handleSubmit}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" required />
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" type="email" required />
        <button type="submit">Create</button>
      </form>
    </main>
  );
}
