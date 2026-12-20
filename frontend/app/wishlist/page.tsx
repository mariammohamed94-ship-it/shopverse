import Link from 'next/link';
import RenderBadge from '@/components/RenderBadge';
import WishlistActions from './WishlistActions';
import { money, serverFetch } from '@/lib/api';
import { getServerToken } from '@/lib/server-auth';

/** SSR - personalised page: rendered per request on the server using the JWT cookie. */
export const dynamic = 'force-dynamic';

export default async function WishlistPage() {
  const token = getServerToken();
  if (!token) return <p className="empty">Please <Link href="/login">log in</Link> to see your wishlist.</p>;
  const data = await serverFetch<{ items: any[] }>('/wishlist', { token, noStore: true }, null);
  return (
    <>
      <h1>My wishlist <RenderBadge mode="SSR" /></h1>
      {!data ? <p className="error">Could not load wishlist (session expired?). <Link href="/login">Log in again</Link></p>
        : data.items.length === 0 ? <p className="empty">Nothing saved yet. <Link href="/products">Find something you love</Link></p>
        : (
          <div className="grid">
            {data.items.map((i) => (
              <div className="card product" key={i.productId}>
                <img src={i.imageUrl} alt={i.name} />
                <div className="body"><Link className="title" href={`/products/${i.productId}`}>{i.name}</Link><strong>{money(i.price)}</strong>
                  <WishlistActions productId={i.productId} /></div>
              </div>
            ))}
          </div>
        )}
    </>
  );
}
