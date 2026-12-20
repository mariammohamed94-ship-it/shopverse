'use client';
import { useEffect, useRef, useState } from 'react';
import RenderBadge from '@/components/RenderBadge';
import { useAuth } from '@/components/AuthProvider';
import { API, clientFetch } from '@/lib/api';

type Row = { productId: string; quantity: number; lowStockThreshold: number };
type Product = { _id: string; name: string };

/** CSR - everything is fetched in the browser after hydration (admin-only dashboard, no SEO need). */
export default function InventoryDashboard() {
  const { user, ready } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [edit, setEdit] = useState<Record<string, string>>({});
  const [log, setLog] = useState<string[]>([]);
  const [live, setLive] = useState(false);
  const [error, setError] = useState('');
  const names_ = useRef<Record<string, string>>({});

  const load = async () => {
    try {
      const [inv, prods] = await Promise.all([clientFetch<Row[]>('/inventory'), clientFetch<{ items: Product[] }>('/products?limit=100')]);
      const map: Record<string, string> = {}; prods.items.forEach((p) => (map[p._id] = p.name));
      names_.current = map; setNames(map); setRows(inv);
    } catch (e: any) { setError(e.message); }
  };

  useEffect(() => { if (ready && user?.role === 'admin') load(); }, [ready, user]);

  useEffect(() => {
    const es = new EventSource(`${API}/inventory/stream`);
    es.onopen = () => setLive(true); es.onerror = () => setLive(false);
    es.addEventListener('stock', (ev) => {
      const d = JSON.parse((ev as MessageEvent).data);
      setRows((rs) => rs.map((r) => (r.productId === d.productId ? { ...r, quantity: d.quantity } : r)));
      setLog((l) => [`${new Date(d.at).toLocaleTimeString('en-GB')} · ${names_.current[d.productId] || d.productId} → ${d.quantity} (${d.reason})`, ...l].slice(0, 8));
    });
    return () => es.close();
  }, []);

  const save = async (productId: string) => {
    try { await clientFetch(`/inventory/${productId}`, { method: 'PUT', body: { quantity: Number(edit[productId]) } }); setEdit((e) => ({ ...e, [productId]: '' })); }
    catch (e: any) { setError(e.message); }
  };

  if (ready && user?.role !== 'admin') return <p className="error">Admin access only. Log in as admin@shopverse.com.</p>;
  return (
    <>
      <h1>Inventory dashboard <RenderBadge mode="CSR" /></h1>
      <p><span className="live"><span className={`dot ${live ? 'on' : ''}`} />{live ? 'Live stream connected (SSE)' : 'Connecting…'}</span></p>
      {error && <div className="error">{error}</div>}
      <div className="split" style={{ gridTemplateColumns: '2fr 1fr', alignItems: 'start' }}>
        <table>
          <thead><tr><th>Product</th><th>Stock</th><th>Set quantity</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.productId}>
                <td>{names[r.productId] || r.productId}</td>
                <td><span className={`status ${r.quantity <= r.lowStockThreshold ? 's-failed' : 's-paid'}`}>{r.quantity}</span></td>
                <td><div className="row"><input type="number" min={0} style={{ width: 90 }} value={edit[r.productId] ?? ''} onChange={(e) => setEdit({ ...edit, [r.productId]: e.target.value })} />
                  <button className="btn small" disabled={!edit[r.productId]} onClick={() => save(r.productId)}>Save</button></div></td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="card pad"><h3>Live event log</h3>{log.length ? log.map((l, i) => <div key={i} className="hint">{l}</div>) : <p className="hint">Waiting for stock events…</p>}</div>
      </div>
    </>
  );
}
