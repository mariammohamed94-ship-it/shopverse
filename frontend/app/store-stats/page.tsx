import RenderBadge from '@/components/RenderBadge';
import { money, serverFetch } from '@/lib/api';

/** ISR - public statistics, regenerated in the background at most every 30 seconds. */
export const revalidate = 30;

export default async function StoreStats() {
  const s = await serverFetch<any>('/orders/stats/public', { revalidate: 30 }, null);
  return (
    <>
      <h1>Store statistics <RenderBadge mode="ISR" note="revalidate 30s" /></h1>
      <p className="hint">Generated at {new Date().toLocaleTimeString('en-GB')}</p>
      {!s ? <p className="empty">Statistics unavailable - the Order Service is offline.</p> : (
        <>
          <div className="grid four">
            <div className="card stat"><div className="n">{s.totalOrders}</div><div className="l">Total orders</div></div>
            <div className="card stat"><div className="n">{money(s.revenue)}</div><div className="l">Confirmed revenue</div></div>
            <div className="card stat"><div className="n">{s.byStatus?.paid ?? 0}</div><div className="l">Paid orders</div></div>
            <div className="card stat"><div className="n">{s.byStatus?.delivered ?? 0}</div><div className="l">Delivered</div></div>
          </div>
          <h2>Orders by status</h2>
          <table><thead><tr><th>Status</th><th>Count</th></tr></thead><tbody>{Object.entries(s.byStatus || {}).map(([k, v]) => <tr key={k}><td>{k.replace(/_/g, ' ')}</td><td>{String(v)}</td></tr>)}</tbody></table>
        </>
      )}
    </>
  );
}
