import { Link, useNavigate } from 'react-router-dom';
import { Trash2, AlertTriangle, ShoppingBag } from 'lucide-react';
import { useState } from 'react';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { rupees } from '../utils/format.js';
import StateBox from '../components/common/StateBox.jsx';

const ISSUE_TEXT = { out_of_stock: 'Out of stock', insufficient_stock: 'Not enough stock' };

export default function CartPage() {
  const { cart, update, remove, refresh } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  if (!cart) return <main className="page-container"><StateBox loading message="Loading your cart..." /></main>;

  const act = async (id, fn) => {
    setBusyId(id);
    setError('');
    try { await fn(); } catch (e) { setError(e.message); await refresh().catch(() => {}); } finally { setBusyId(null); }
  };

  const live = cart.lines.filter((l) => !l.removed);
  const removed = cart.lines.filter((l) => l.removed);

  if (cart.lines.length === 0) {
    return (
      <main className="page-container">
        <h1 className="page-title">Your cart</h1>
        <StateBox empty message="Your cart is empty." action={<Link to="/products" className="btn btn--primary">Browse medicines</Link>} />
      </main>
    );
  }

  const checkout = () => navigate(user ? '/checkout' : '/login?next=/checkout');

  return (
    <main className="cart-page">
      <div className="page-container">
        <h1 className="page-title">Your cart <span className="muted">({live.reduce((n, l) => n + l.qty, 0)} items)</span></h1>
        {error && <div className="alert alert-error" role="alert">{error}</div>}

        <div className="cart-layout">
          <section className="cart-lines">
            {live.map((l) => (
              <article key={l.productId} className={`cart-line ${l.issues.length ? 'has-issue' : ''}`}>
                <div className="cart-line-main">
                  <p className="product-card-brand">{l.brand}</p>
                  <Link to={`/products/${l.slug}`} className="cart-line-name">{l.name}</Link>
                  {l.requiresPrescription && <span className="tag tag-amber">Prescription required</span>}
                  {l.issues.map((i) => (
                    <p key={i} className="issue"><AlertTriangle size={13} aria-hidden="true" /> {ISSUE_TEXT[i]}{i === 'insufficient_stock' ? ` (only ${l.stock} left)` : ''}</p>
                  ))}
                </div>
                <div className="cart-line-controls">
                  <label className="qty-select">
                    <span className="sr-only">Quantity</span>
                    <select value={l.qty} disabled={busyId === l.productId || l.maxQty === 0} onChange={(e) => act(l.productId, () => update(l.productId, Number(e.target.value)))}>
                      {Array.from({ length: Math.max(1, Math.min(10, l.maxQty || l.qty)) }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
                    </select>
                  </label>
                  <div className="line-price">
                    <strong>{rupees(l.lineTotalPaise)}</strong>
                    {l.mrpPaise > l.unitPricePaise && <span className="price-mrp">{rupees(l.mrpPaise * l.qty)}</span>}
                  </div>
                  <button type="button" className="link-button link-button--danger" onClick={() => act(l.productId, () => remove(l.productId))} disabled={busyId === l.productId}>
                    <Trash2 size={13} aria-hidden="true" /> Remove
                  </button>
                </div>
              </article>
            ))}

            {removed.length > 0 && (
              <div className="alert alert-warn">
                {removed.length} item(s) are no longer available and were not counted.
                <button type="button" className="link-button" onClick={() => removed.forEach((r) => remove(r.productId).catch(() => {}))}>Remove them</button>
              </div>
            )}
          </section>

          <aside className="summary-card" aria-label="Order summary">
            <h2>Order summary</h2>
            <dl className="summary-rows">
              <div><dt>Subtotal</dt><dd>{rupees(cart.summary.subtotalPaise)}</dd></div>
              <div className="is-saving"><dt>You save (MRP discount)</dt><dd>−{rupees(cart.summary.discountPaise)}</dd></div>
              <div><dt>Delivery</dt><dd>{cart.summary.deliveryFeePaise === 0 ? 'Free' : rupees(cart.summary.deliveryFeePaise)}</dd></div>
              <div className="summary-total"><dt>Total</dt><dd>{rupees(cart.summary.totalPaise)}</dd></div>
            </dl>
            <p className="muted small">Delivery is free on orders of ₹499 or more. Prices are checked again at payment.</p>
            <button type="button" className="btn btn--primary btn--block" onClick={checkout} disabled={!cart.canCheckout}>
              <ShoppingBag size={15} aria-hidden="true" /> {cart.canCheckout ? 'Proceed to checkout' : 'Resolve items to checkout'}
            </button>
          </aside>
        </div>
      </div>
    </main>
  );
}
