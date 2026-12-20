import Link from 'next/link';
export default function Footer() {
  return (
    <footer className="footer">
      <div>© ShopVerse · CS425 Service-Oriented Computing</div>
      <div className="links">
        <Link href="/guides/shopping-cart">Cart guide</Link>
        <Link href="/payment-methods">Payment methods</Link>
        <Link href="/shipping-info">Shipping info</Link>
        <Link href="/store-stats">Store stats</Link>
        <Link href="/wishlist/trending">Trending</Link>
      </div>
    </footer>
  );
}
