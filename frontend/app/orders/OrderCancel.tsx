'use client';
import { useRouter } from 'next/navigation';
import { clientFetch } from '@/lib/api';

export default function OrderCancel({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  if (!['pending', 'payment_failed'].includes(status)) return null;
  return <button className="btn small danger" onClick={async () => { await clientFetch(`/orders/${id}/cancel`, { method: 'PATCH' }).catch(() => {}); router.refresh(); }}>Cancel</button>;
}
