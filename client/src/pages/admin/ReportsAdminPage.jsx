import { useEffect, useState } from 'react';
import { adminApi } from '../../api/endpoints.js';
import { rupees } from '../../utils/format.js';
import StateBox from '../../components/common/StateBox.jsx';

export default function ReportsAdminPage() {
  const today = new Date();
  const monthAgo = new Date(Date.now() - 30 * 24 * 3600 * 1000);
  const iso = (d) => d.toISOString().slice(0, 10);
  const [range, setRange] = useState({ from: iso(monthAgo), to: iso(today) });
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    const params = { from: range.from, to: range.to };
    adminApi.salesReport(params).then(setReport).catch((e) => setError(e.message));
  }, [range]);

  return (
    <div className="admin-page">
      <header className="admin-head"><h1>Sales reports</h1><span className="muted">Paid orders only</span></header>
      <div className="filter-bar">
        <label className="field inline"><span>From</span><input type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} /></label>
        <label className="field inline"><span>To</span><input type="date" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} /></label>
      </div>
      {error && <StateBox error={error} />}
      {!error && !report && <StateBox loading message="Building report..." />}
      {report && (
        <>
          <div className="stat-grid">
            <div className="stat-card"><span className="stat-label">Revenue</span><strong className="stat-value">{rupees(report.totals.revenuePaise)}</strong></div>
            <div className="stat-card"><span className="stat-label">Orders</span><strong className="stat-value">{report.totals.orders}</strong></div>
            <div className="stat-card"><span className="stat-label">MRP discounts given</span><strong className="stat-value">{rupees(report.totals.discountPaise)}</strong></div>
          </div>
          <div className="two-col">
            <section className="card">
              <h2>By day</h2>
              {report.byDay.length === 0 ? <p className="muted">No paid orders in this range.</p> : (
                <table className="table compact">
                  <thead><tr><th>Date</th><th>Orders</th><th>Revenue</th></tr></thead>
                  <tbody>{report.byDay.map((d) => <tr key={d.date}><td>{d.date}</td><td>{d.orders}</td><td>{rupees(d.revenuePaise)}</td></tr>)}</tbody>
                </table>
              )}
            </section>
            <section className="card">
              <h2>Top products</h2>
              {report.topProducts.length === 0 ? <p className="muted">No sales in this range.</p> : (
                <table className="table compact">
                  <thead><tr><th>Product</th><th>Units</th><th>Revenue</th></tr></thead>
                  <tbody>{report.topProducts.map((p) => <tr key={p.slug}><td>{p.name}</td><td>{p.qty}</td><td>{rupees(p.revenuePaise)}</td></tr>)}</tbody>
                </table>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
