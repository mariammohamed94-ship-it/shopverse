'use client';
import { useEffect, useState } from 'react';
import { API } from '@/lib/api';

/** Real-time feature (SSE): browser EventSource subscribed to GET /api/inventory/stream. */
export default function LiveStock({ productId, initial }: { productId: string; initial: number }) {
  const [qty, setQty] = useState(initial);
  const [connected, setConnected] = useState(false);
  const [flash, setFlash] = useState(0);

  useEffect(() => {
    const es = new EventSource(`${API}/inventory/stream`);
    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false);
    es.addEventListener('stock', (ev) => {
      const d = JSON.parse((ev as MessageEvent).data);
      if (d.productId === productId) { setQty(d.quantity); setFlash((n) => n + 1); }
    });
    return () => es.close();
  }, [productId]);

  const label = qty <= 0 ? 'Out of stock' : qty <= 5 ? `Only ${qty} left!` : `${qty} in stock`;
  return (
    <div className="live" key={flash}>
      <span className={`dot ${connected ? 'on' : ''}`} />
      <span className={flash ? 'flash' : ''}>{label}</span>
      <span className="hint">{connected ? 'live (SSE)' : 'connecting…'}</span>
    </div>
  );
}
