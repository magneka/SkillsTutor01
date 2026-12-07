import { notFound } from 'next/navigation';
import { ApiError, apiFetch, type OrderDetails } from '@/lib/api';
import DeleteOrderButton from './DeleteOrderButton';

type Props = { params: { id: string } };

async function getOrder(id: string): Promise<OrderDetails | null> {
  try {
    return await apiFetch<OrderDetails>(`/api/orders/${id}`);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
}

export default async function OrderDetailPage({ params }: Props) {
  const details = await getOrder(params.id);
  if (!details) notFound();

  const { order, items } = details;
  const total = items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);

  return (
    <article>
      <h1>Order #{order.id}</h1>
      <p>Status: {order.status}</p>
      <table>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>{item.productName}</td>
              <td>{item.quantity}</td>
              <td>{item.unitPrice}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>Total: {total.toFixed(2)}</p>
      <DeleteOrderButton orderId={order.id} />
    </article>
  );
}
