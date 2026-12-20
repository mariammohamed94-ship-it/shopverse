'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { clientFetch } from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';

export default function RegisterPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError('');
    try { const r = await clientFetch('/auth/register', { method: 'POST', body: f }); login(r.token, r.user); router.push('/'); }
    catch (err: any) { setError(err.message); }
  };
  return (
    <form className="card form narrow" onSubmit={submit}>
      <h1>Create account</h1>
      <label>Name<input required minLength={2} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
      <label>Email<input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
      <label>Password<input type="password" required minLength={6} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
      {error && <div className="error">{error}</div>}
      <button className="btn">Sign up</button>
    </form>
  );
}
