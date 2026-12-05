import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { orderApi } from '../api/endpoints.js';
import { rupees, dateOnly, STATUS_LABELS, PAYMENT_LABELS } from '../utils/format.js';
import StateBox from '../components/common/StateBox.jsx';

export default function OrdersPage() {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    setError('');
    orderApi.list().then(setOrders).catch((e) => setError(e.message));
  }, [reload]);

  return (
    <main className="orders-page">
      <div className="page-container">
        <h1 className="page-title">My orders</h1>
        {error && <StateBox error={error} onRetry={() => setReload((n) => n + 1)} />}
        {!error && orders === null && <StateBox loading message="Loading your orders..." />}
        {orders && orders.length === 0 && (
          <StateBox empty message="You haven't placed any orders yet." action={<Link to="/products" className="btn btn--primary">Shop medicines</Link>} />
        )}
        {orders && orders.length > 0 && (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th><th>Payment</th><th></th></tr></thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td><strong>{o.orderNumber}</strong></td>
                    <td>{dateOnly(o.createdAt)}</td>
                    <td>{o.items.reduce((n, i) => n + i.qty, 0)}</td>
                    <td>{rupees(o.totalPaise)}</td>
                    <td><span className={`tag ${o.status === 'cancelled' ? 'tag-red' : 'tag-green'}`}>{STATUS_LABELS[o.status]}</span></td>
                    <td>{PAYMENT_LABELS[o.paymentStatus]}</td>
                    <td><Link to={`/orders/${o.id}`} className="link-button">View</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
