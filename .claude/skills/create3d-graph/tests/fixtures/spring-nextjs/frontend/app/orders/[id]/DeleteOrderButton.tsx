'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { apiFetch } from '@/lib/api';

export default function DeleteOrderButton({ orderId }: { orderId: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const onClick = () => {
    if (!window.confirm('Delete this order?')) return;
    startTransition(async () => {
      await apiFetch<void>(`/api/orders/${orderId}`, { method: 'DELETE' });
      router.push('/orders');
      router.refresh();
    });
  };

  return (
    <button type="button" onClick={onClick} disabled={pending}>
      {pending ? 'Deleting…' : 'Delete order'}
    </button>
  );
}
