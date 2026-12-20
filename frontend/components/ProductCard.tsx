'use client';
import Link from 'next/link';
import { useState } from 'react';
import { clientFetch, money } from '@/lib/api';
import { useAuth } from './AuthProvider';

export type Product = { _id: string; name: string; price: number; category: string; imageUrl: string; rating: number; description?: string; tags?: string[] };

export function ActionButtons({ productId }: { productId: string }) {
  const { user } = useAuth();
  const [msg, setMsg] = useState('');
  const act = async (kind: 'cart' | 'wish') => {
    if (!user) { setMsg('Please log in first'); return; }
    try {
      if (kind === 'cart') await clientFetch('/cart/items', { method: 'POST', body: { productId, quantity: 1 } });
      else await clientFetch('/wishlist', { method: 'POST', body: { productId } });
      setMsg(kind === 'cart' ? 'Added to cart ✓' : 'Saved to wishlist ♥');
    } catch (e: any) { setMsg(e.message); }
    setTimeout(() => setMsg(''), 2500);
  };
  return (
    <div>
      <div className="row">
        <button className="btn small" onClick={() => act('cart')}>Add to cart</button>
        <button className="btn small ghost" onClick={() => act('wish')}>♥ Wishlist</button>
      </div>
      {msg && <div className="hint">{msg}</div>}
    </div>
  );
}

export default function ProductCard({ p }: { p: Product }) {
  return (
    <div className="card product">
      <Link href={`/products/${p._id}`}>
        <img src={p.imageUrl} alt={p.name} loading="lazy" />
      </Link>
      <div className="body">
        <span className="tag">{p.category}</span>
        <Link href={`/products/${p._id}`} className="title">{p.name}</Link>
        <div className="meta"><strong>{money(p.price)}</strong><span>★ {p.rating?.toFixed?.(1) ?? p.rating}</span></div>
        <ActionButtons productId={p._id} />
      </div>
    </div>
  );
}
