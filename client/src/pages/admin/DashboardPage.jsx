import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../api/endpoints.js';
import { rupees, dateTime, STATUS_LABELS, PAYMENT_LABELS } from '../../utils/format.js';
import StateBox from '../../components/common/StateBox.jsx';

export default function DashboardPage() {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    setError('');
    adminApi.dashboard().then(setD).catch((e) => setError(e.message));
  }, [reload]);

  if (error) return <div className="admin-page"><StateBox error={error} onRetry={() => setReload((n) => n + 1)} /></div>;
  if (!d) return <div className="admin-page"><StateBox loading message="Loading dashboard..." /></div>;

  const awaitingDispatch = d.ordersByStatus.placed || 0;
  const packed = d.ordersByStatus.packed || 0;

  return (
    <div className="admin-page">
      <header className="admin-head"><h1>Dashboard</h1><span className="muted">Live figures from the database</span></header>

      <div className="stat-grid">
        <Stat label="Revenue (paid)" value={rupees(d.revenuePaise)} sub={`${d.paidOrders} paid orders`} />
        <Stat label="Orders today" value={d.todayOrders} sub={`${awaitingDispatch} awaiting packing`} />
        <Stat label="Customers" value={d.customers} />
        <Stat label="Active products" value={d.activeProducts} sub={`${d.lowStock.length} low on stock`} />
      </div>

      <section className="notify-row" aria-label="Notifications">
        <Link to="/admin/prescriptions" className={`notify ${d.pendingPrescriptions ? 'is-hot' : ''}`}>{d.pendingPrescriptions} prescriptions to review</Link>
        <Link to="/admin/orders?status=placed" className={`notify ${awaitingDispatch ? 'is-hot' : ''}`}>{awaitingDispatch} orders to pack</Link>
        <Link to="/admin/orders?status=packed" className="notify">{packed} packed, ready to dispatch</Link>
        <Link to="/admin/contacts" className={`notify ${d.openContacts ? 'is-hot' : ''}`}>{d.openContacts} open messages</Link>
        <Link to="/admin/products?lowStock=1" className={`notify ${d.lowStock.length ? 'is-alert' : ''}`}>{d.lowStock.length} low-stock alerts</Link>
      </section>

      <div className="two-col">
        <section className="card">
          <h2>Low stock</h2>
          {d.lowStock.length === 0 ? <p className="muted">All products are above their stock thresholds.</p> : (
            <table className="table compact">
              <thead><tr><th>Product</th><th>Stock</th><th>Threshold</th></tr></thead>
              <tbody>{d.lowStock.map((p) => (
                <tr key={p._id}><td>{p.name}<br /><span className="muted small">{p.brand}</span></td><td className={p.stock === 0 ? 'text-red' : 'text-amber'}>{p.stock}</td><td>{p.lowStockThreshold}</td></tr>
              ))}</tbody>
            </table>
          )}
        </section>

        <section className="card">
          <h2>Orders by status</h2>
          <ul className="kv-list">
            {Object.entries(STATUS_LABELS).map(([k, label]) => (
              <li key={k}><span>{label}</span><strong>{d.ordersByStatus[k] || 0}</strong></li>
            ))}
          </ul>
        </section>
      </div>

      <div className="two-col">
        <section className="card">
          <h2>Recent orders</h2>
          <table className="table compact">
            <thead><tr><th>Order</th><th>Total</th><th>Status</th><th>Payment</th></tr></thead>
            <tbody>{d.recentOrders.map((o) => (
              <tr key={o._id}>
                <td><Link to={`/admin/orders?search=${o.orderNumber}`}>{o.orderNumber}</Link><br /><span className="muted small">{dateTime(o.createdAt)}</span></td>
                <td>{rupees(o.totalPaise)}</td>
                <td>{STATUS_LABELS[o.status]}</td>
                <td>{PAYMENT_LABELS[o.paymentStatus]}</td>
              </tr>
            ))}</tbody>
          </table>
        </section>

        <section className="card">
          <h2>Revenue, last 14 days</h2>
          {d.dailyRevenue.length === 0 ? <p className="muted">No paid orders in this period.</p> : (
            <table className="table compact">
              <thead><tr><th>Date</th><th>Orders</th><th>Revenue</th></tr></thead>
              <tbody>{d.dailyRevenue.map((r) => <tr key={r.date}><td>{r.date}</td><td>{r.orders}</td><td>{rupees(r.revenuePaise)}</td></tr>)}</tbody>
            </table>
          )}
        </section>
      </div>
    </div>
  );
}

function Stat({ label, value, sub }) {
  return (
    <div className="stat-card">
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{value}</strong>
      {sub && <span className="stat-sub">{sub}</span>}
    </div>
  );
}
