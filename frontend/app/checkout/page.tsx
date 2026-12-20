'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import RenderBadge from '@/components/RenderBadge';
import StatusBadge from '@/components/StatusBadge';
import { useAuth } from '@/components/AuthProvider';
import { clientFetch, money } from '@/lib/api';

type Cart = { items: { productId: string; name: string; price: number; quantity: number }[]; total: number };

/**
 * CSR - checkout is an interactive, authenticated flow, rendered in the browser.
 * Step 1: address -> POST /orders.  Step 2: card -> POST /payments/:id/pay.
 * Step 3: the provider calls our WEBHOOK; the page refreshes the order until the webhook has updated its status.
 */
export default function CheckoutPage() {
  const { user, ready } = useAuth();
  const [cart, setCart] = useState<Cart | null>(null);
  const [addr, setAddr] = useState({ fullName: '', street: '', city: '', country: 'Egypt', phone: '' });
  const [card, setCard] = useState({ cardNumber: '4242424242424242', cardHolder: '' });
  const [order, setOrder] = useState<any>(null);
  const [payment, setPayment] = useState<any>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const timer = useRef<any>(null);

  useEffect(() => { if (ready && user) clientFetch<Cart>('/cart').then(setCart).catch((e) => setError(e.message)); }, [ready, user]);
  useEffect(() => () => clearInterval(timer.current), []);

  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError('');
    try { const r = await clientFetch('/orders', { method: 'POST', body: { shippingAddress: addr } }); setOrder(r.order); setPayment(r.payment); }
    catch (err: any) { setError(err.message); } finally { setBusy(false); }
  };

  const watch = (orderId: string, paymentId: string) => {
    clearInterval(timer.current);
    let n = 0;
    timer.current = setInterval(async () => {
      n++;
      try {
        const [o, p] = await Promise.all([clientFetch(`/orders/${orderId}`), clientFetch(`/payments/${paymentId}`)]);
        setOrder(o); setPayment(p);
        if (o.status !== 'pending' || n > 20) clearInterval(timer.current);
      } catch { /* keep trying */ }
    }, 1500);
  };

  const pay = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError('');
    try { await clientFetch(`/payments/${payment._id}/pay`, { method: 'POST', body: card }); setPayment({ ...payment, status: 'processing' }); watch(order._id, payment._id); }
    catch (err: any) { setError(err.message); } finally { setBusy(false); }
  };

  if (ready && !user) return <p className="empty">Please <Link href="/login">log in</Link> to check out.</p>;
  return (
    <>
      <h1>Checkout <RenderBadge mode="CSR" note="webhook payment" /></h1>
      {error && <div className="error">{error}</div>}

      {!order && (cart && cart.items.length ? (
        <div className="split">
          <form className="card form" onSubmit={placeOrder}>
            <h3>1 · Shipping address</h3>
            <label>Full name<input required value={addr.fullName} onChange={(e) => setAddr({ ...addr, fullName: e.target.value })} /></label>
            <label>Street<input required value={addr.street} onChange={(e) => setAddr({ ...addr, street: e.target.value })} /></label>
            <div className="row"><label style={{ flex: 1 }}>City<input required value={addr.city} onChange={(e) => setAddr({ ...addr, city: e.target.value })} /></label>
              <label style={{ flex: 1 }}>Country<input required value={addr.country} onChange={(e) => setAddr({ ...addr, country: e.target.value })} /></label></div>
            <label>Phone<input value={addr.phone} onChange={(e) => setAddr({ ...addr, phone: e.target.value })} /></label>
            <button className="btn" disabled={busy}>{busy ? 'Placing order…' : 'Place order'}</button>
          </form>
          <div className="card pad"><h3>Order summary</h3>
            {cart.items.map((i) => <div key={i.productId} className="row" style={{ justifyContent: 'space-between' }}><span>{i.name} × {i.quantity}</span><span>{money(i.price * i.quantity)}</span></div>)}
            <hr /><strong>Total {money(cart.total)}</strong></div>
        </div>
      ) : <p className="empty">Your cart is empty. <Link href="/products">Browse products</Link></p>)}

      {order && (
        <div className="split">
          <div className="card pad">
            <h3>Order #{String(order._id).slice(-6)} <StatusBadge status={order.status} /></h3>
            <p>Total <strong>{money(order.total)}</strong></p>
            <p>Payment: {payment && <StatusBadge status={payment.status} />}</p>
            {order.status === 'paid' && <div className="ok">Payment confirmed by webhook 🎉 - <Link href="/orders">view my orders</Link></div>}
            {order.status === 'payment_failed' && <div className="error">Payment was declined. Try another card number (not ending in 0000).</div>}
          </div>
          {(payment?.status === 'requires_payment' || payment?.status === 'failed') && order.status !== 'paid' && (
            <form className="card form" onSubmit={pay}>
              <h3>2 · Pay by card</h3>
              <label>Card number<input required value={card.cardNumber} onChange={(e) => setCard({ ...card, cardNumber: e.target.value.replace(/\D/g, '') })} /></label>
              <label>Card holder<input required value={card.cardHolder} onChange={(e) => setCard({ ...card, cardHolder: e.target.value })} /></label>
              <p className="hint">Demo provider: any number is approved, numbers ending in <code>0000</code> are declined.</p>
              <button className="btn" disabled={busy}>Pay {money(order.total)}</button>
            </form>
          )}
          {payment?.status === 'processing' && <div className="card pad"><h3>Processing…</h3><p className="hint">Waiting for the payment provider’s webhook to reach the Payment Service and then the Order Service.</p></div>}
        </div>
      )}
    </>
  );
}
