import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Circle, Clock } from 'lucide-react';
import { orderApi } from '../api/endpoints.js';
import { rupees, dateTime, STATUS_LABELS, PAYMENT_LABELS } from '../utils/format.js';
import StateBox from '../components/common/StateBox.jsx';

const STEPS = ['placed', 'packed', 'dispatched', 'delivered'];

const PAYMENT_NOTICE = {
  paid: { cls: 'alert-success', text: 'Payment received. Thank you for your order.' },
  pending: { cls: 'alert-warn', text: 'Your payment is being processed. This page will update when it is confirmed.' },
  check: { cls: 'alert-warn', text: 'We could not confirm your payment just now. If money was deducted, it will be matched to this order automatically. Refresh in a moment.' },
};

export default function OrderDetailPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const paymentFlag = params.get('payment');

  useEffect(() => {
    setError('');
    orderApi.get(id).then(setOrder).catch((e) => setError(e.message));
  }, [id, reload]);

  const cancel = async () => {
    if (!window.confirm('Cancel this order? If you have paid, our team will refund it.')) return;
    setBusy(true);
    try { setOrder(await orderApi.cancel(id)); } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  if (error) return <main className="page-container"><StateBox error={error} onRetry={() => setReload((n) => n + 1)} /><Link to="/orders">← Back to orders</Link></main>;
  if (!order) return <main className="page-container"><StateBox loading message="Loading order..." /></main>;

  const cancelled = order.status === 'cancelled';
  const currentIdx = STEPS.indexOf(order.status);
  const notice = paymentFlag && PAYMENT_NOTICE[paymentFlag];
  const canCancel = ['placed'].includes(order.status);

  return (
    <main className="order-detail">
      <div className="page-container">
        <Link to="/orders" className="link-button">← All orders</Link>
        <h1 className="page-title">Order {order.orderNumber}</h1>
        {notice && <div className={`alert ${notice.cls}`} role="status">{notice.text}</div>}
        {order.paymentStatus === 'pending' && order.status === 'pending_payment' && (
          <div className="alert alert-warn">This order is not paid yet. Items are held for 30 minutes. Place a new order from your cart to try again.</div>
        )}
        {order.paymentStatus === 'refund_initiated' && <div className="alert alert-warn">A refund has been initiated. It usually reaches your bank within 5–7 working days.</div>}
        {order.paymentStatus === 'refunded' && <div className="alert alert-success">Your refund has been processed.</div>}

        <div className="two-col">
          <section className="card">
            <h2>Tracking</h2>
            {cancelled ? (
              <p className="tag tag-red">This order was cancelled</p>
            ) : (
              <ol className="timeline" aria-label="Order progress">
                {STEPS.map((s, i) => {
                  const done = currentIdx >= i;
                  return (
                    <li key={s} className={done ? 'is-done' : ''}>
                      {done ? <CheckCircle2 size={18} aria-hidden="true" /> : <Circle size={18} aria-hidden="true" />}
                      <span>{STATUS_LABELS[s]}</span>
                    </li>
                  );
                })}
              </ol>
            )}
            <h3 className="sub-heading"><Clock size={14} aria-hidden="true" /> History</h3>
            <ul className="history">
              {order.statusHistory.filter((h) => !h.status.startsWith('note:')).map((h, i) => (
                <li key={i}><span>{STATUS_LABELS[h.status] || h.status.replace(/_/g, ' ')}</span><span className="muted">{dateTime(h.at)}</span></li>
              ))}
            </ul>
            {canCancel && <button type="button" className="btn btn--danger" onClick={cancel} disabled={busy}>{busy ? 'Cancelling...' : 'Cancel order'}</button>}
            {order.status === 'packed' && <p className="muted small">This order is packed and can no longer be cancelled online. Contact support if you need help.</p>}
          </section>

          <section className="card">
            <h2>Delivery</h2>
            {order.address && (
              <p>{order.address.fullName}<br />{order.address.line1}{order.address.line2 ? `, ${order.address.line2}` : ''}<br />{order.address.city}, {order.address.state} {order.address.postalCode}</p>
            )}
            <p className="muted small">Placed {dateTime(order.createdAt)}</p>
            <p><span className="tag">Payment: {PAYMENT_LABELS[order.paymentStatus]}</span></p>
            {order.requiresPrescription && <p className="muted small">This order contains prescription medicines. It is dispatched only after pharmacist approval.</p>}
          </section>
        </div>

        <section className="card">
          <h2>Items</h2>
          <table className="table">
            <thead><tr><th>Medicine</th><th>Qty</th><th>Price</th><th>Total</th></tr></thead>
            <tbody>
              {order.items.map((i) => (
                <tr key={i.slug}>
                  <td><strong>{i.name}</strong><br /><span className="muted small">{i.brand}</span></td>
                  <td>{i.qty}</td>
                  <td>{rupees(i.unitPricePaise)}</td>
                  <td>{rupees(i.lineTotalPaise)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <dl className="summary-rows narrow">
            <div><dt>Subtotal</dt><dd>{rupees(order.subtotalPaise)}</dd></div>
            <div className="is-saving"><dt>MRP discount</dt><dd>−{rupees(order.discountPaise)}</dd></div>
            <div><dt>Delivery</dt><dd>{order.deliveryFeePaise === 0 ? 'Free' : rupees(order.deliveryFeePaise)}</dd></div>
            <div className="summary-total"><dt>Total</dt><dd>{rupees(order.totalPaise)}</dd></div>
          </dl>
        </section>
      </div>
    </main>
  );
}
