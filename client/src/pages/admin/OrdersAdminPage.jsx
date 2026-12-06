import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { adminApi, prescriptionApi } from '../../api/endpoints.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { rupees, dateTime, STATUS_LABELS, PAYMENT_LABELS } from '../../utils/format.js';
import StateBox from '../../components/common/StateBox.jsx';

// Mirrors the server's transition rules for display only. The server enforces them.
const NEXT = {
  pending_payment: ['cancelled'],
  placed: ['packed', 'cancelled'],
  packed: ['dispatched', 'cancelled'],
  dispatched: ['delivered'],
  delivered: [],
  cancelled: [],
};

export default function OrdersAdminPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [note, setNote] = useState('');
  const [refundAmt, setRefundAmt] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);

  const status = params.get('status') || '';
  const paymentStatus = params.get('paymentStatus') || '';
  const search = params.get('search') || '';
  const page = Number(params.get('page')) || 1;

  useEffect(() => {
    setError('');
    adminApi.orders({ status, paymentStatus, search, page, limit: 20 })
      .then(setData).catch((e) => setError(e.message));
  }, [status, paymentStatus, search, page, reload]);

  const setFilter = (k, v) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v); else next.delete(k);
    next.delete('page');
    setParams(next);
  };

  const open = async (id) => {
    setMsg('');
    try { setSelected(await adminApi.order(id)); setNote(''); setRefundAmt(''); } catch (e) { setMsg(e.message); }
  };

  const act = async (fn, okText) => {
    setBusy(true);
    setMsg('');
    try {
      const updated = await fn();
      setSelected(updated);
      setMsg(okText);
      setReload((n) => n + 1);
    } catch (e) { setMsg(e.message); } finally { setBusy(false); }
  };

  const changeStatus = (next) => {
    if (next === 'cancelled' && !window.confirm('Cancel this order and release its stock?')) return;
    act(() => adminApi.updateOrderStatus(selected._id, { status: next, ...(note && { note }) }), `Order moved to ${STATUS_LABELS[next]}`);
  };

  const refund = () => {
    const amountPaise = refundAmt ? Math.round(Number(refundAmt) * 100) : undefined;
    if (!window.confirm(`Start a refund of ${amountPaise ? rupees(amountPaise) : 'the full remaining amount'}?`)) return;
    act(() => adminApi.refund(selected._id, amountPaise ? { amountPaise } : {}), 'Refund initiated with the payment gateway');
  };

  return (
    <div className="admin-page">
      <header className="admin-head"><h1>Orders</h1></header>

      <div className="filter-bar">
        <select value={status} onChange={(e) => setFilter('status', e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select value={paymentStatus} onChange={(e) => setFilter('paymentStatus', e.target.value)} aria-label="Filter by payment">
          <option value="">All payments</option>
          {Object.entries(PAYMENT_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <input type="search" placeholder="Order number" defaultValue={search} onKeyDown={(e) => { if (e.key === 'Enter') setFilter('search', e.currentTarget.value.trim()); }} aria-label="Search by order number" />
      </div>

      {error && <StateBox error={error} onRetry={() => setReload((n) => n + 1)} />}
      {!error && !data && <StateBox loading message="Loading orders..." />}
      {data && data.items.length === 0 && <StateBox empty message="No orders match these filters." />}

      {data && data.items.length > 0 && (
        <div className="split">
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th><th>Payment</th><th>Placed</th></tr></thead>
              <tbody>
                {data.items.map((o) => (
                  <tr key={o._id} className={selected?._id === o._id ? 'is-selected' : ''} onClick={() => open(o._id)}>
                    <td><button type="button" className="link-button">{o.orderNumber}</button></td>
                    <td>{o.user?.name}<br /><span className="muted small">{o.user?.phone}</span></td>
                    <td>{rupees(o.totalPaise)}</td>
                    <td>{STATUS_LABELS[o.status]}{o.requiresPrescription && <span className="tag tag-amber">Rx</span>}</td>
                    <td>{PAYMENT_LABELS[o.paymentStatus]}</td>
                    <td className="small">{dateTime(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="pager">
              <button type="button" className="btn btn--ghost" disabled={page <= 1} onClick={() => { const n = new URLSearchParams(params); n.set('page', String(page - 1)); setParams(n); }}>Previous</button>
              <span>Page {data.page} of {data.totalPages}</span>
              <button type="button" className="btn btn--ghost" disabled={page >= data.totalPages} onClick={() => { const n = new URLSearchParams(params); n.set('page', String(page + 1)); setParams(n); }}>Next</button>
            </div>
          </div>

          {selected && (
            <aside className="card detail-panel" aria-label="Order details">
              <h2>{selected.orderNumber}</h2>
              <p className="muted small">{selected.user?.name} · {selected.user?.email} · {selected.user?.phone}</p>
              <p><span className="tag">{STATUS_LABELS[selected.status]}</span> <span className="tag">Payment: {PAYMENT_LABELS[selected.paymentStatus]}</span></p>
              {selected.requiresPrescription && <p className="alert alert-warn small">Contains prescription items. Dispatch is blocked until the prescription is approved.</p>}
              {selected.status === 'cancelled' && selected.paymentStatus === 'paid' && <p className="alert alert-warn small">Cancelled after payment. Start a refund below.</p>}

              <ul className="mini-lines">
                {selected.items.map((i) => <li key={i.slug}><span>{i.name} × {i.qty}</span><span>{rupees(i.lineTotalPaise)}</span></li>)}
              </ul>
              <p className="small"><strong>Total:</strong> {rupees(selected.totalPaise)}</p>
              {selected.requiresPrescription && (
                <section className="rx-panel small">
                  <strong>Prescription for this order</strong>
                  {selected.prescription ? (
                    <>
                      <p className="small">{selected.prescription.originalName} · {selected.prescription.status} · uploaded {dateTime(selected.prescription.createdAt)}</p>
                      <a href={prescriptionApi.fileUrl(selected.prescription._id)} target="_blank" rel="noopener noreferrer" className="btn btn--secondary btn--small">Open file</a>
                    </>
                  ) : (
                    <p className="alert alert-warn small">No prescription is linked to this order.</p>
                  )}
                </section>
              )}
              {selected.address && <p className="small">Deliver to: {selected.address.fullName}, {selected.address.line1}, {selected.address.city} {selected.address.postalCode}, {selected.address.phone}</p>}

              {NEXT[selected.status]?.length > 0 && (
                <>
                  <label className="field"><span>Note (optional)</span><input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} /></label>
                  <div className="action-row">
                    {NEXT[selected.status].map((s) => (
                      <button key={s} type="button" className={`btn ${s === 'cancelled' ? 'btn--danger' : 'btn--primary'}`} disabled={busy} onClick={() => changeStatus(s)}>
                        Mark {STATUS_LABELS[s].toLowerCase()}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {user.role === 'admin' && ['paid', 'refund_initiated'].includes(selected.paymentStatus) && (
                <div className="refund-box">
                  <h3>Refund</h3>
                  <p className="muted small">Already refunded: {rupees(selected.refunds?.reduce((s, r) => s + (r.amountPaise || 0), 0) || 0)} of {rupees(selected.totalPaise)}</p>
                  <label className="field"><span>Amount in ₹ (leave blank for full remaining)</span><input inputMode="decimal" value={refundAmt} onChange={(e) => setRefundAmt(e.target.value)} /></label>
                  <button type="button" className="btn btn--danger" disabled={busy} onClick={refund}>Initiate refund</button>
                </div>
              )}

              {msg && <p className="alert alert-success small" role="status">{msg}</p>}
              <ol className="history">
                {selected.statusHistory.map((h, i) => <li key={i}><span>{h.status}</span><span className="muted small">{h.by} · {dateTime(h.at)}</span></li>)}
              </ol>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}