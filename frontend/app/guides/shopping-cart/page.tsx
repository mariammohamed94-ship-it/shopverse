import RenderBadge from '@/components/RenderBadge';

/** SSG - purely static help content, generated at build time. */
export const dynamic = 'force-static';

export default function CartGuide() {
  const steps = [
    ['Add items', 'Press “Add to cart” on any product. Prices are copied from the catalogue at that moment.'],
    ['Stay in sync', 'Your cart is connected through a WebSocket - change it on your phone and your laptop updates instantly.'],
    ['Save for later', 'Use the ♥ Wishlist button, then “Move to cart” whenever you are ready.'],
    ['Checkout', 'Go to the cart, review quantities (max 20 per product) and press Checkout.'],
  ];
  return (
    <>
      <h1>Shopping cart guide <RenderBadge mode="SSG" /></h1>
      <div className="grid four">{steps.map(([t, d], i) => <div key={t} className="card feature"><span className="tag">Step {i + 1}</span><h3 style={{ marginTop: 8 }}>{t}</h3><p>{d}</p></div>)}</div>
    </>
  );
}
