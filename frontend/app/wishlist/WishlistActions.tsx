'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { clientFetch } from '@/lib/api';

export default function WishlistActions({ productId }: { productId: string }) {
  const router = useRouter();
  const [msg, setMsg] = useState('');
  const run = async (fn: () => Promise<any>, ok: string) => {
    try { await fn(); setMsg(ok); router.refresh(); } catch (e: any) { setMsg(e.message); }
  };
  return (
    <div>
      <div className="row">
        <button className="btn small" onClick={() => run(() => clientFetch(`/wishlist/${productId}/move-to-cart`, { method: 'POST', body: {} }), 'Moved to cart ✓')}>Move to cart</button>
        <button className="btn small ghost" onClick={() => run(() => clientFetch(`/wishlist/${productId}`, { method: 'DELETE' }), 'Removed')}>Remove</button>
      </div>
      {msg && <div className="hint">{msg}</div>}
    </div>
  );
}
