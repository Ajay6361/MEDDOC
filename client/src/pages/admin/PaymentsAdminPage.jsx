import { useEffect, useState } from 'react';
import { adminApi } from '../../api/endpoints.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { rupees, dateTime, PAYMENT_LABELS } from '../../utils/format.js';
import StateBox from '../../components/common/StateBox.jsx';

export default function PaymentsAdminPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    setError('');
    adminApi.payments({ page, limit: 20 }).then(setData).catch((e) => setError(e.message));
  }, [page, reload]);

  const refund = async (o) => {
    if (!window.confirm(`Refund the full remaining amount for ${o.orderNumber}?`)) return;
    try {
      await adminApi.refund(o._id, {});
      setMsg(`Refund initiated for ${o.orderNumber}`);
      setReload((n) => n + 1);
    } catch (e) { setMsg(e.message); }
  };

  return (
    <div className="admin-page">
      <header className="admin-head"><h1>Payments and refunds</h1><span className="muted">Razorpay status is updated by webhook</span></header>
      {msg && <div className="alert alert-success" role="status">{msg}</div>}
      {error && <StateBox error={error} onRetry={() => setReload((n) => n + 1)} />}
      {!error && !data && <StateBox loading message="Loading payments..." />}
      {data && data.items.length === 0 && <StateBox empty message="No payment activity yet." />}
      {data && data.items.length > 0 && (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Order</th><th>Amount</th><th>Payment status</th><th>Razorpay payment</th><th>Refunds</th><th>Updated</th><th></th></tr></thead>
              <tbody>
                {data.items.map((o) => (
                  <tr key={o._id}>
                    <td><strong>{o.orderNumber}</strong></td>
                    <td>{rupees(o.totalPaise)}</td>
                    <td><span className={`tag ${o.paymentStatus === 'paid' ? 'tag-green' : o.paymentStatus === 'failed' ? 'tag-red' : ''}`}>{PAYMENT_LABELS[o.paymentStatus]}</span></td>
                    <td className="small">{o.razorpayPaymentId || '—'}</td>
                    <td className="small">{o.refunds?.length ? o.refunds.map((r, i) => <div key={i}>{rupees(r.amountPaise)} · {r.status}</div>) : '—'}</td>
                    <td className="small">{dateTime(o.updatedAt)}</td>
                    <td>
                      {user.role === 'admin' && o.paymentStatus === 'paid' && (
                        <button type="button" className="btn btn--danger btn--small" onClick={() => refund(o)}>Refund</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pager">
            <button type="button" className="btn btn--ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {data.page} of {data.totalPages}</span>
            <button type="button" className="btn btn--ghost" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </>
      )}
    </div>
  );
}
