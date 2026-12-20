import Link from 'next/link';
import ProductCard, { Product } from '@/components/ProductCard';
import { serverFetch } from '@/lib/api';

export const revalidate = 60;

export default async function Home() {
  const data = await serverFetch<{ items: Product[] }>('/products?limit=4', { revalidate: 60 }, { items: [] });
  const members = [
    ['Lina', 'Product & Inventory', 'SSE live stock', '/products'],
    ['Nosaiba', 'Cart & Wishlist', 'WebSocket live cart', '/cart'],
    ['Mariam', 'Orders & Payments', 'Webhook payments', '/checkout'],
    ['Ahmed', 'Notifications & Shipping', 'Long-polling alerts', '/notifications'],
  ];
  return (
    <>
      <section className="hero">
        <h1>Shop smarter with a service-oriented store</h1>
        <p>Eight NestJS microservices, an API gateway, an authentication service and a Next.js storefront - with live stock, live cart, webhook payments and long-polling notifications.</p>
        <div className="row"><Link className="btn" href="/products">Browse products</Link><Link className="btn ghost" href="/register">Create account</Link></div>
      </section>
      <h2>Featured products</h2>
      {data?.items?.length ? <div className="grid">{data.items.map((p) => <ProductCard key={p._id} p={p} />)}</div> : <p className="empty">Products will appear here when the backend is running.</p>}
      <h2>Team features</h2>
      <div className="grid four">
        {members.map(([n, s, f, href]) => (
          <Link key={n} href={href} className="card feature"><h3>{n}</h3><p>{s}</p><span className="tag">{f}</span></Link>
        ))}
      </div>
    </>
  );
}
