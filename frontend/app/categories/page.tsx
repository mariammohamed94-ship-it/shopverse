import Link from 'next/link';
import RenderBadge from '@/components/RenderBadge';
import { serverFetch } from '@/lib/api';

/** SSG - built once at build time (force-static); a static list is the fallback when the API is offline during the build. */
export const dynamic = 'force-static';

const FALLBACK = [
  { name: 'Electronics', icon: '💻', blurb: 'Audio, cameras, wearables and accessories' },
  { name: 'Fashion', icon: '👟', blurb: 'Clothing, shoes and bags' },
  { name: 'Home', icon: '🏠', blurb: 'Kitchen, decor and lighting' },
  { name: 'Books', icon: '📚', blurb: 'Technology and learning' },
  { name: 'Sports', icon: '🧘', blurb: 'Fitness and outdoor gear' },
];

export default async function CategoriesPage() {
  const live = await serverFetch<{ name: string; count: number }[]>('/products/categories', { revalidate: false }, []);
  const counts = new Map((live || []).map((c) => [c.name, c.count]));
  return (
    <>
      <h1>Categories <RenderBadge mode="SSG" note="built at build time" /></h1>
      <p className="hint">This page is pre-rendered once during <code>next build</code> and served as static HTML.</p>
      <div className="grid four">
        {FALLBACK.map((c) => (
          <Link key={c.name} href="/products" className="card feature">
            <div style={{ fontSize: 34 }}>{c.icon}</div><h3>{c.name}</h3><p>{c.blurb}</p>
            {counts.has(c.name) && <span className="tag">{counts.get(c.name)} items at build</span>}
          </Link>
        ))}
      </div>
    </>
  );
}
