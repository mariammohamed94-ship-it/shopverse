import { notFound } from 'next/navigation';
import RenderBadge from '@/components/RenderBadge';
import { ActionButtons, Product } from '@/components/ProductCard';
import LiveStock from './LiveStock';
import { money, serverFetch } from '@/lib/api';

/** SSR - rendered on the server for every request so price/stock are always current (and SEO friendly). */
export const dynamic = 'force-dynamic';

export default async function ProductDetail({ params }: { params: { id: string } }) {
  const p = await serverFetch<Product>(`/products/${params.id}`, { noStore: true });
  if (!p) notFound();
  const stock = await serverFetch<{ quantity: number }>(`/inventory/${params.id}`, { noStore: true }, { quantity: 0 });
  return (
    <div className="split detail">
      <img src={p.imageUrl} alt={p.name} />
      <div>
        <h1>{p.name} <RenderBadge mode="SSR" /></h1>
        <span className="tag">{p.category}</span>
        <p className="price">{money(p.price)}</p>
        <p>{p.description}</p>
        <p className="hint">★ {p.rating} · rendered {new Date().toLocaleTimeString('en-GB')}</p>
        <LiveStock productId={params.id} initial={stock?.quantity ?? 0} />
        <div style={{ marginTop: 16 }}><ActionButtons productId={params.id} /></div>
      </div>
    </div>
  );
}
