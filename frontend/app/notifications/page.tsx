'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import RenderBadge from '@/components/RenderBadge';
import { useAuth } from '@/components/AuthProvider';
import { clientFetch } from '@/lib/api';

type N = { _id: string; title: string; message: string; read: boolean; createdAt: string; type: string };

/** CSR + real-time (long polling): the browser keeps ONE request open; the server answers as soon as a notification exists. */
export default function NotificationsPage() {
  const { user, ready } = useAuth();
  const [items, setItems] = useState<N[]>([]);
  const [polling, setPolling] = useState(false);
  const [polls, setPolls] = useState(0);
  const active = useRef(true);
  const since = useRef(new Date().toISOString());

  const loop = useCallback(async () => {
    while (active.current) {
      try {
        setPolling(true);
        const r = await clientFetch<{ notifications: N[]; timestamp: string }>(`/notifications/poll?since=${encodeURIComponent(since.current)}&timeout=25`);
        setPolls((n) => n + 1);
        if (r.notifications.length) { since.current = r.timestamp; setItems((cur) => [...r.notifications.reverse(), ...cur]); }
      } catch { await new Promise((r) => setTimeout(r, 3000)); }
    }
  }, []);

  useEffect(() => {
    if (!ready || !user) return;
    active.current = true;
    clientFetch<N[]>('/notifications').then((list) => { setItems(list); if (list[0]) since.current = list[0].createdAt; loop(); }).catch(() => loop());
    return () => { active.current = false; setPolling(false); };
  }, [ready, user, loop]);

  const markAll = async () => { await clientFetch('/notifications/read-all', { method: 'PATCH' }); setItems((l) => l.map((n) => ({ ...n, read: true }))); };
  const markOne = async (id: string) => { await clientFetch(`/notifications/${id}/read`, { method: 'PATCH' }); setItems((l) => l.map((n) => (n._id === id ? { ...n, read: true } : n))); };

  if (ready && !user) return <p className="empty">Please <Link href="/login">log in</Link> to see notifications.</p>;
  return (
    <>
      <h1>Notifications <RenderBadge mode="CSR" note="long polling" /></h1>
      <p><span className="live"><span className={`dot ${polling ? 'on' : ''}`} />{polling ? 'Long-poll request open' : 'Idle'}</span>
        <span className="hint"> &nbsp;completed polls: {polls} · new alerts arrive without refreshing</span></p>
      <div className="row" style={{ marginBottom: 10 }}><button className="btn small ghost" onClick={markAll}>Mark all as read</button></div>
      <div className="card">
        {items.length === 0 && <p className="empty">No notifications yet. Place an order to receive some.</p>}
        {items.map((n) => (
          <div key={n._id} className={`notice ${n.read ? '' : 'unread'}`}>
            <div style={{ flex: 1 }}><h4>{n.title}</h4><div>{n.message}</div><div className="hint">{new Date(n.createdAt).toLocaleString('en-GB')} · {n.type}</div></div>
            {!n.read && <button className="btn small ghost" onClick={() => markOne(n._id)}>Mark read</button>}
          </div>
        ))}
      </div>
    </>
  );
}
