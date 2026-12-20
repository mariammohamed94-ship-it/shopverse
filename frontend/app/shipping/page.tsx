import RenderBadge from '@/components/RenderBadge';
import { money, serverFetch } from '@/lib/api';

/** ISR - shipping rates rarely change; regenerated in the background at most once per hour. */
export const revalidate = 3600;

const FALLBACK = [
  { carrier: 'standard', label: 'Standard (3-5 days)', price: 4.99, days: 5 },
  { carrier: 'express', label: 'Express (1-2 days)', price: 12.99, days: 2 },
  { carrier: 'overnight', label: 'Overnight', price: 24.99, days: 1 },
];

export default async function ShippingRates() {
  const rates = (await serverFetch<any[]>('/shipments/rates', { revalidate: 3600 }, FALLBACK)) || FALLBACK;
  return (
    <>
      <h1>Shipping rates <RenderBadge mode="ISR" note="revalidate 1h" /></h1>
      <p className="hint">Generated at {new Date().toLocaleTimeString('en-GB')}</p>
      <table><thead><tr><th>Service</th><th>Delivery time</th><th>Price</th></tr></thead>
        <tbody>{rates.map((r) => <tr key={r.carrier}><td>{r.label}</td><td>~{r.days} day(s)</td><td>{money(r.price)}</td></tr>)}</tbody></table>
    </>
  );
}
