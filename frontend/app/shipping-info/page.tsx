import RenderBadge from '@/components/RenderBadge';
import TrackForm from './TrackForm';

/** SSG - static shipping policy; the tracking form is a small client island. */
export const dynamic = 'force-static';

export default function ShippingInfo() {
  return (
    <>
      <h1>Shipping information <RenderBadge mode="SSG" /></h1>
      <div className="split">
        <div className="card pad">
          <h3>How shipping works</h3>
          <ol><li>Your payment is confirmed (webhook).</li><li>The store creates a shipment and you get a tracking number.</li>
            <li>Each status change creates a notification that reaches you instantly.</li><li>Delivered orders are closed automatically.</li></ol>
          <p className="hint">Orders ship within 24 hours after payment confirmation.</p>
        </div>
        <div className="card pad"><h3>Track a package</h3><TrackForm /></div>
      </div>
    </>
  );
}
