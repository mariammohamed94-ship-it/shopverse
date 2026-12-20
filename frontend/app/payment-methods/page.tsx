import RenderBadge from '@/components/RenderBadge';

/** SSG - static information page, generated at build time. */
export const dynamic = 'force-static';

export default function PaymentMethods() {
  return (
    <>
      <h1>Payment methods <RenderBadge mode="SSG" /></h1>
      <div className="grid four">
        <div className="card feature"><h3>💳 Credit / debit card</h3><p>Visa, MasterCard. Card details are never stored - only the last 4 digits.</p></div>
        <div className="card feature"><h3>🔔 Webhook confirmation</h3><p>The payment provider confirms every payment through a signed webhook; your order updates automatically.</p></div>
        <div className="card feature"><h3>🔒 Secure</h3><p>Webhooks are verified with an HMAC-SHA256 signature and processed idempotently.</p></div>
      </div>
      <h2>Demo cards</h2>
      <table><thead><tr><th>Number</th><th>Result</th></tr></thead><tbody>
        <tr><td>4242 4242 4242 4242</td><td>Payment succeeds</td></tr>
        <tr><td>Any number ending in 0000</td><td>Payment declined</td></tr>
      </tbody></table>
    </>
  );
}
