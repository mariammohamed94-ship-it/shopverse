'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { clientFetch } from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError('');
    try { const r = await clientFetch('/auth/login', { method: 'POST', body: { email, password } }); login(r.token, r.user); router.push('/'); }
    catch (err: any) { setError(err.message); } finally { setBusy(false); }
  };
  return (
    <form className="card form narrow" onSubmit={submit}>
      <h1>Login</h1>
      <label>Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label>Password<input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      {error && <div className="error">{error}</div>}
      <button className="btn" disabled={busy}>{busy ? 'Signing in…' : 'Login'}</button>
      <p className="hint">No account? <Link href="/register">Sign up</Link> · Demo admin: admin@shopverse.com / Admin123!</p>
    </form>
  );
}
