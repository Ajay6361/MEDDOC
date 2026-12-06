import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CreditCard, FileText, ShieldCheck } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { addressApi, orderApi, prescriptionApi } from '../api/endpoints.js';
import { rupees } from '../utils/format.js';
import StateBox from '../components/common/StateBox.jsx';
import { AddressFields } from './AccountPage.jsx';
import { loadRazorpayScript } from '../utils/razorpay.js';

const EMPTY_ADDRESS = { label: '', fullName: '', phone: '', line1: '', line2: '', city: '', state: '', postalCode: '' };

export default function CheckoutPage() {
  const { cart, refresh } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState(null);
  const [addressId, setAddressId] = useState('');
  const [newAddr, setNewAddr] = useState(null);
  // The prescription uploaded for THIS order only. Earlier prescriptions are never listed here.
  const [rx, setRx] = useState(null);
  const [rxUploading, setRxUploading] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    addressApi.list().then((list) => {
      setAddresses(list);
      const def = list.find((a) => a.isDefault) || list[0];
      if (def) setAddressId(def.id || def._id);
    }).catch((e) => setError(e.message));
  }, []);


  const uploadRx = async (file) => {
    setError('');
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) return setError('The prescription file is too large. Maximum size is 10 MB.');
    const form = new FormData();
    form.append('prescription', file);
    setRxUploading(true);
    try {
      const created = await prescriptionApi.upload(form);
      setRx({ id: created._id || created.id, name: created.originalName || file.name });
    } catch (e) {
      setError(e.message);
    } finally {
      setRxUploading(false);
    }
  };

  if (!cart) return <main className="page-container"><StateBox loading message="Preparing checkout..." /></main>;
  if (cart.lines.filter((l) => !l.removed).length === 0) {
    return (
      <main className="page-container">
        <StateBox empty message="Your cart is empty." action={<Link to="/products" className="btn btn--primary">Browse medicines</Link>} />
      </main>
    );
  }
  if (!cart.canCheckout) {
    return (
      <main className="page-container">
        <div className="alert alert-warn">Some items in your cart need attention before you can check out.</div>
        <Link to="/cart" className="btn btn--primary">Review cart</Link>
      </main>
    );
  }

  const saveNewAddress = async () => {
    setError('');
    try {
      const list = await addressApi.add(newAddr);
      setAddresses(list);
      const added = list[list.length - 1];
      setAddressId(added.id || added._id);
      setNewAddr(null);
    } catch (e) { setError(e.message); }
  };

  const pay = async () => {
    setError('');
    setNotice('');
    if (!addressId) return setError('Choose a delivery address');
    if (cart.hasPrescriptionItems && !rx) return setError('Upload a prescription for this order before paying');
    setPlacing(true);
    try {
      const { order, payment } = await orderApi.create({
        addressId,
        ...(cart.hasPrescriptionItems && { prescriptionId: rx.id }),
      });
      await loadRazorpayScript();
      if (!window.Razorpay) throw new Error('Payment window could not load. Check your connection and try again.');

      const rzp = new window.Razorpay({
        key: payment.keyId,
        amount: payment.amountPaise,
        currency: payment.currency,
        name: 'MedDoc Pharmacy',
        description: `Order ${order.orderNumber}`,
        order_id: payment.razorpayOrderId,
        prefill: { name: user.name, email: user.email, contact: user.phone || '' },
        theme: { color: '#00685f' },
        handler: async (resp) => {
          try {
            const result = await orderApi.confirmPayment(order.id, {
              razorpay_order_id: resp.razorpay_order_id,
              razorpay_payment_id: resp.razorpay_payment_id,
              razorpay_signature: resp.razorpay_signature,
            });
            await refresh().catch(() => {});
            navigate(`/orders/${order.id}?payment=${result.status}`, { replace: true });
          } catch (e) {
            navigate(`/orders/${order.id}?payment=check`, { replace: true });
          }
        },
        modal: {
          ondismiss: () => {
            setPlacing(false);
            setNotice('Payment was not completed. Your items are held for 30 minutes. Try again from your cart.');
          },
        },
      });
      rzp.on('payment.failed', () => {
        setPlacing(false);
        setError('The payment did not go through. You can try again.');
      });
      rzp.open();
    } catch (e) {
      setError(e.message);
      setPlacing(false);
      refresh().catch(() => {});
    }
  };

  const summary = cart.summary;

  return (
    <main className="checkout-page">
      <div className="page-container">
        <h1 className="page-title">Checkout</h1>
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        {notice && <div className="alert alert-warn" role="status">{notice}</div>}

        <div className="cart-layout">
          <div className="stack">
            <section className="card">
              <h2>Delivery address</h2>
              {addresses === null && <StateBox loading message="Loading addresses..." />}
              {addresses && addresses.length === 0 && !newAddr && <StateBox empty message="Add a delivery address to continue." />}
              {addresses && addresses.length > 0 && !newAddr && (
                <div className="radio-stack">
                  {addresses.map((a) => {
                    const id = a.id || a._id;
                    return (
                      <label key={id} className={`address-option ${addressId === id ? 'is-selected' : ''}`}>
                        <input type="radio" name="address" checked={addressId === id} onChange={() => setAddressId(id)} />
                        <span>
                          <strong>{a.fullName}</strong> · {a.phone}<br />
                          {a.line1}{a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} {a.postalCode}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
              {newAddr ? (
                <div className="stack">
                  <AddressFields value={newAddr} onChange={setNewAddr} />
                  <div className="form-actions">
                    <button type="button" className="btn btn--ghost" onClick={() => setNewAddr(null)}>Cancel</button>
                    <button type="button" className="btn btn--primary" onClick={saveNewAddress}>Use this address</button>
                  </div>
                </div>
              ) : (
                <button type="button" className="btn btn--secondary" onClick={() => setNewAddr({ ...EMPTY_ADDRESS })}>+ Add new address</button>
              )}
            </section>

            {cart.hasPrescriptionItems && (
              <section className="card">
                <h2><FileText size={18} aria-hidden="true" /> Prescription for this order</h2>
                <p className="muted">Your cart has prescription medicines. Upload a prescription for this order. A pharmacist reviews it before we pack these medicines.</p>
                {rx ? (
                  <div className="action-row">
                    <span className="tag">{rx.name}</span>
                    <button type="button" className="btn btn--ghost btn--small" onClick={() => setRx(null)}>Remove</button>
                  </div>
                ) : (
                  <label className="field">
                    <span>Choose prescription file (JPG, PNG or PDF, up to 10 MB)</span>
                    <input type="file" accept="image/jpeg,image/png,application/pdf" disabled={rxUploading} onChange={(e) => uploadRx(e.target.files?.[0])} />
                  </label>
                )}
                {rxUploading && <StateBox loading message="Uploading prescription..." />}
              </section>
            )}

            <section className="card">
              <h2><CreditCard size={18} aria-hidden="true" /> Payment</h2>
              <p className="muted">Pay securely with cards, UPI or netbanking through Razorpay. We never see or store your card details.</p>
            </section>
          </div>

          <aside className="summary-card">
            <h2>Order summary</h2>
            <ul className="mini-lines">
              {cart.lines.filter((l) => !l.removed).map((l) => (
                <li key={l.productId}><span>{l.name} × {l.qty}</span><span>{rupees(l.lineTotalPaise)}</span></li>
              ))}
            </ul>
            <dl className="summary-rows">
              <div><dt>Subtotal</dt><dd>{rupees(summary.subtotalPaise)}</dd></div>
              <div className="is-saving"><dt>MRP discount</dt><dd>−{rupees(summary.discountPaise)}</dd></div>
              <div><dt>Delivery</dt><dd>{summary.deliveryFeePaise === 0 ? 'Free' : rupees(summary.deliveryFeePaise)}</dd></div>
              <div className="summary-total"><dt>Total payable</dt><dd>{rupees(summary.totalPaise)}</dd></div>
            </dl>
            <button type="button" className="btn btn--primary btn--block" onClick={pay} disabled={placing || !addressId}>
              {placing ? 'Opening payment...' : `Pay ${rupees(summary.totalPaise)}`}
            </button>
            <p className="secure-note"><ShieldCheck size={13} aria-hidden="true" /> Totals are calculated on our server and checked again at payment.</p>
          </aside>
        </div>
      </div>
    </main>
  );
}
