import { useEffect, useState } from 'react';
import { fetchSalesByCustomer, type CustomerSales } from '../api';

export default function ReportsPage() {
  const [rows, setRows] = useState<CustomerSales[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchSalesByCustomer()
      .then(setRows)
      .catch((err: Error) => setError(err.message));
  }, []);

  if (error) return <p role="alert">{error}</p>;

  return (
    <main>
      <h1>Sales by customer</h1>
      <table>
        <thead>
          <tr><th>Customer</th><th>Orders</th><th>Revenue</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>{r.name}</td>
              <td>{r.order_count}</td>
              <td>{r.revenue}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
