'use client';
import { useMemo, useState } from 'react';
import ProductCard, { Product } from '@/components/ProductCard';

export default function ProductFilter({ items }: { items: Product[] }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');
  const cats = useMemo(() => ['All', ...Array.from(new Set(items.map((i) => i.category)))], [items]);
  const shown = items.filter((p) => (cat === 'All' || p.category === cat) && p.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <div className="row" style={{ marginBottom: 16 }}>
        <input placeholder="Search products…" value={q} onChange={(e) => setQ(e.target.value)} style={{ flex: 1, minWidth: 200 }} />
        <select value={cat} onChange={(e) => setCat(e.target.value)}>{cats.map((c) => <option key={c}>{c}</option>)}</select>
      </div>
      {shown.length ? <div className="grid">{shown.map((p) => <ProductCard key={p._id} p={p} />)}</div> : <p className="empty">No matching products.</p>}
    </>
  );
}
