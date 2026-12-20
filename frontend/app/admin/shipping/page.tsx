'use client';
import { useEffect, useState } from 'react';
import RenderBadge from '@/components/RenderBadge';
import StatusBadge from '@/components/StatusBadge';
import { useAuth } from '@/components/AuthProvider';
import { clientFetch, money } from '@/lib/api';

const STATUSES = ['label_created', 'picked_up', 'in_transit', 'out_for_delivery', 'delivered'];

/** CSR - admin console to create shipments for paid orders and advance their status (each change notifies the customer). */
export default function AdminShipping() {
  const { user, ready } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [ships, setShips] = useState<any[]>([]);
  const [msg, setMsg] = useState('');
  const [carrier, setCarrier] = useState('standard');

  const load = async () => {
    try { setOrders(await clientFetch('/orders?all=true')); setShips(await clientFetch('/shipments')); } catch (e: any) { setMsg(e.message); }
  };
  useEffect(() => { if (ready && user?.role === 'admin') load(); }, [ready, user]);

  const create = async (orderId: string) => { try { await clientFetch('/shipments', { method: 'POST', body: { orderId, carrier } }); setMsg('Shipment created'); load(); } catch (e: any) { setMsg(e.message); } };
  const advance = async (id: string, status: string) => { try { await clientFetch(`/shipments/${id}/status`, { method: 'PATCH', body: { status, note: `Package ${status.replace(/_/g, ' ')}` } }); load(); } catch (e: any) { setMsg(e.message); } };

  if (ready && user?.role !== 'admin') return <p className="error">Admin access only. Log in as admin@shopverse.com.</p>;
  const shippedIds = new Set(ships.map((s) => s.orderId));
  const ready_ = orders.filter((o) => o.status === 'paid' && !shippedIds.has(o._id));
  return (
    <>
      <h1>Shipping console <RenderBadge mode="CSR" /></h1>
      {msg && <div className="ok">{msg}</div>}
      <h2>Paid orders waiting for shipment</h2>
      <div className="row" style={{ marginBottom: 8 }}><label>Carrier <select value={carrier} onChange={(e) => setCarrier(e.target.value)}><option>standard</option><option>express</option><option>overnight</option></select></label></div>
      {ready_.length === 0 ? <p className="empty">No paid orders are waiting.</p> : (
        <table><thead><tr><th>Order</th><th>Total</th><th>Ship to</th><th /></tr></thead><tbody>
          {ready_.map((o) => <tr key={o._id}><td>#{o._id.slice(-6)}</td><td>{money(o.total)}</td><td>{o.shippingAddress?.city}</td><td><button className="btn small" onClick={() => create(o._id)}>Create shipment</button></td></tr>)}
        </tbody></table>
      )}
      <h2>Shipments</h2>
      <table><thead><tr><th>Tracking</th><th>Order</th><th>Status</th><th>Advance to</th></tr></thead><tbody>
        {ships.map((s) => <tr key={s._id}><td>{s.trackingNumber}</td><td>#{s.orderId.slice(-6)}</td><td><StatusBadge status={s.status} /></td>
          <td><select value="" onChange={(e) => e.target.value && advance(s._id, e.target.value)}><option value="">Select…</option>{STATUSES.map((st) => <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>)}</select></td></tr>)}
      </tbody></table>
    </>
  );
}
