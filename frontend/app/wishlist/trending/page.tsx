import Link from 'next/link';
import RenderBadge from '@/components/RenderBadge';
import { money, serverFetch } from '@/lib/api';

/** ISR - public aggregate that changes slowly; regenerated in the background every 60 seconds. */
export const revalidate = 60;

export default async function Trending() {
  const rows = await serverFetch<any[]>('/wishlist/trending?limit=8', { revalidate: 60 }, []);
  return (
    <>
      <h1>Trending on wishlists <RenderBadge mode="ISR" note="revalidate 60s" /></h1>
      <p className="hint">Most wishlisted products across all customers · generated {new Date().toLocaleTimeString('en-GB')}</p>
      {rows?.length ? (
        <div className="grid">
          {rows.map((r, idx) => (
            <Link key={r.productId} href={`/products/${r.productId}`} className="card product">
              <img src={r.imageUrl} alt={r.name} />
              <div className="body"><span className="tag">#{idx + 1} · ♥ {r.count}</span><span className="title">{r.name}</span><strong>{money(r.price)}</strong></div>
            </Link>
          ))}
        </div>
      ) : <p className="empty">No wishlist activity yet.</p>}
    </>
  );
}
