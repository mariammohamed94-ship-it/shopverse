import ProductCard, { Product } from '@/components/ProductCard';
import RenderBadge from '@/components/RenderBadge';
import ProductFilter from './ProductFilter';
import { serverFetch } from '@/lib/api';

/** ISR - the catalogue is generated once and re-generated in the background at most every 30 seconds. */
export const revalidate = 30;

export default async function ProductsPage() {
  const data = await serverFetch<{ items: Product[]; total: number }>('/products?limit=100', { revalidate: 30 }, { items: [], total: 0 });
  return (
    <>
      <h1>Products <RenderBadge mode="ISR" note="revalidate 30s" /></h1>
      <p className="hint">Generated at {new Date().toLocaleTimeString('en-GB')} (server time) · {data?.total ?? 0} products</p>
      {data?.items?.length ? <ProductFilter items={data.items} /> : <p className="empty">No products yet - start the Product Service.</p>}
    </>
  );
}
