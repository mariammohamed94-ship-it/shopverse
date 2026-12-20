import Link from 'next/link';
import RenderBadge from '@/components/RenderBadge';
import StatusBadge from '@/components/StatusBadge';
import { serverFetch } from '@/lib/api';

/** SSR - tracking data changes constantly and the page must be shareable/indexable, so it is rendered per request. */
export const dynamic = 'force-dynamic';

export default async function TrackPage({ params }: { params: { trackingNumber: string } }) {
  const s = await serverFetch<any>(`/shipments/track/${encodeURIComponent(params.trackingNumber)}`, { noStore: true }, null);
  return (
    <>
      <h1>Track {params.trackingNumber} <RenderBadge mode="SSR" /></h1>
      {!s ? <p className="empty">No shipment found for this tracking number. <Link href="/shipping-info">Try again</Link></p> : (
        <div className="split">
          <div className="card pad">
            <p>Status: <StatusBadge status={s.status} /></p>
            <p>Carrier: <strong>{s.carrier}</strong></p>
            <p>Destination: {s.destination}</p>
            <p>Estimated delivery: <strong>{new Date(s.eta).toLocaleDateString('en-GB')}</strong></p>
            <p className="hint">Rendered {new Date().toLocaleTimeString('en-GB')}</p>
          </div>
          <div className="card pad">
            <h3>History</h3>
            <ul className="timeline">{[...s.history].reverse().map((h: any, i: number) => (
              <li key={i}><strong>{h.status.replace(/_/g, ' ')}</strong><div className="hint">{h.note} · {new Date(h.at).toLocaleString('en-GB')}</div></li>
            ))}</ul>
          </div>
        </div>
      )}
    </>
  );
}
