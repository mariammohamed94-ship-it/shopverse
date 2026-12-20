import Link from 'next/link';
import RenderBadge from '@/components/RenderBadge';
import StatusBadge from '@/components/StatusBadge';
import OrderCancel from './OrderCancel';
import { money, serverFetch } from '@/lib/api';
import { getServerToken } from '@/lib/server-auth';

/** SSR - the order list is private, so it is rendered on the server per request using the JWT cookie. */
export const dynamic = 'force-dynamic';

export default async function OrdersPage() {
  const token = getServerToken();
  if (!token) return <p className="empty">Please <Link href="/login">log in</Link> to see your orders.</p>;
  const orders = await serverFetch<any[]>('/orders', { token, noStore: true }, null);
  const ships = (await serverFetch<any[]>('/shipments/mine', { token, noStore: true }, [])) || [];
  const track = new Map(ships.map((s) => [s.orderId, s.trackingNumber]));
  return (
    <>
      <h1>My orders <RenderBadge mode="SSR" /></h1>
      {!orders ? <p className="error">Could not load orders. <Link href="/login">Log in again</Link></p>
        : orders.length === 0 ? <p className="empty">No orders yet. <Link href="/products">Start shopping</Link></p>
        : (
          <table>
            <thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th><th>Tracking</th><th /></tr></thead>
            <tbody>{orders.map((o) => (
              <tr key={o._id}>
                <td>#{String(o._id).slice(-6)}</td><td>{new Date(o.createdAt).toLocaleDateString('en-GB')}</td>
                <td>{o.items.map((i: any) => `${i.name} ×${i.quantity}`).join(', ')}</td><td>{money(o.total)}</td>
                <td><StatusBadge status={o.status} /></td>
                <td>{track.get(o._id) ? <Link href={`/track/${track.get(o._id)}`}>{track.get(o._id)}</Link> : '—'}</td>
                <td><OrderCancel id={o._id} status={o.status} /></td>
              </tr>))}</tbody>
          </table>
        )}
    </>
  );
}
