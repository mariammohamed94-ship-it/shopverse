'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAuth } from './AuthProvider';
import { clientFetch } from '@/lib/api';

export default function Navbar() {
  const { user, logout, ready } = useAuth();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!user) { setUnread(0); return; }
    clientFetch('/notifications/unread-count').then((r) => setUnread(r.count)).catch(() => {});
  }, [user]);

  return (
    <header className="nav">
      <Link href="/" className="brand">🛍️ ShopVerse</Link>
      <nav>
        <Link href="/products">Products</Link>
        <Link href="/categories">Categories</Link>
        <Link href="/wishlist">Wishlist</Link>
        <Link href="/cart">Cart</Link>
        <Link href="/orders">Orders</Link>
        <Link href="/shipping">Shipping</Link>
        <Link href="/notifications">Alerts{unread > 0 && <span className="badge">{unread}</span>}</Link>
        {user?.role === 'admin' && (
          <span className="dropdown">
            <span className="dropbtn">Admin ▾</span>
            <span className="dropcontent">
              <Link href="/admin/inventory">Inventory</Link>
              <Link href="/admin/shipping">Shipping</Link>
            </span>
          </span>
        )}
      </nav>
      <div className="auth">
        {!ready ? null : user ? (
          <><span className="hello">Hi, {user.name.split(' ')[0]}</span><button className="btn small ghost" onClick={logout}>Logout</button></>
        ) : (
          <><Link className="btn small ghost" href="/login">Login</Link><Link className="btn small" href="/register">Sign up</Link></>
        )}
      </div>
    </header>
  );
}
