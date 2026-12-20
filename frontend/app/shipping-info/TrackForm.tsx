'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function TrackForm() {
  const [n, setN] = useState('');
  const router = useRouter();
  return (
    <form className="form" style={{ padding: 0 }} onSubmit={(e) => { e.preventDefault(); if (n.trim()) router.push(`/track/${n.trim().toUpperCase()}`); }}>
      <label>Tracking number<input placeholder="SVXXXXXXXX" value={n} onChange={(e) => setN(e.target.value)} /></label>
      <button className="btn">Track</button>
    </form>
  );
}
