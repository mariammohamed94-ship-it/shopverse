'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { io, Socket } from 'socket.io-client';
import RenderBadge from '@/components/RenderBadge';
import { useAuth } from '@/components/AuthProvider';
import { WS_URL, clientFetch, money } from '@/lib/api';

type Line = { productId: string; name: string; price: number; imageUrl: string; quantity: number };
type Cart = { items: Line[]; itemCount: number; total: number };

/** CSR + real-time (WebSockets): the cart is loaded in the browser and kept in sync by socket.io events. */
export default function CartPage() {
  const { user, token, ready } = useAuth();
  const [cart, setCart] = useState<Cart>({ items: [], itemCount: 0, total: 0 });
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!ready || !token) return;
    clientFetch<Cart>('/cart').then(setCart).catch((e) => setError(e.message));
    const socket: Socket = io(WS_URL, { auth: { token }, transports: ['websocket', 'polling'] });
    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('cart:updated', (c: Cart) => setCart(c));
    return () => { socket.close(); };
  }, [ready, token]);

  const setQty = (id: string, q: number) => clientFetch(`/cart/items/${id}`, { method: 'PATCH', body: { quantity: q } }).catch((e) => setError(e.message));
  const remove = (id: string) => clientFetch(`/cart/items/${id}`, { method: 'DELETE' }).catch((e) => setError(e.message));

  if (ready && !user) return <p className="empty">Please <Link href="/login">log in</Link> to see your cart.</p>;
  return (
    <>
      <h1>Your cart <RenderBadge mode="CSR" note="WebSocket" /></h1>
      <p><span className="live"><span className={`dot ${connected ? 'on' : ''}`} />{connected ? 'Live sync connected (WebSocket)' : 'Connecting…'}</span>
        <span className="hint"> &nbsp;Open this page in two tabs - changes appear instantly in both.</span></p>
      {error && <div className="error">{error}</div>}
      {cart.items.length === 0 ? <p className="empty">Your cart is empty. <Link href="/products">Browse products</Link></p> : (
        <div className="card">
          {cart.items.map((i) => (
            <div className="cart-line" key={i.productId}>
              <img src={i.imageUrl} alt="" />
              <div><strong>{i.name}</strong><div className="hint">{money(i.price)} each</div></div>
              <div className="qty"><button onClick={() => setQty(i.productId, Math.max(1, i.quantity - 1))}>−</button><span>{i.quantity}</span><button onClick={() => setQty(i.productId, Math.min(20, i.quantity + 1))}>+</button></div>
              <div><strong>{money(i.price * i.quantity)}</strong> <button className="btn small ghost" onClick={() => remove(i.productId)}>✕</button></div>
            </div>
          ))}
          <div className="pad row" style={{ justifyContent: 'space-between' }}>
            <span>{cart.itemCount} items · Total <strong>{money(cart.total)}</strong></span>
            <Link className="btn" href="/checkout">Checkout →</Link>
          </div>
        </div>
      )}
    </>
  );
}
