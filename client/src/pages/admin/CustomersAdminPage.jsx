import { useEffect, useState } from 'react';
import { adminApi } from '../../api/endpoints.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { rupees, dateOnly } from '../../utils/format.js';
import StateBox from '../../components/common/StateBox.jsx';

export default function CustomersAdminPage() {
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    setError('');
    adminApi.customers({ search, page, limit: 20 }).then(setData).catch((e) => setError(e.message));
  }, [search, page, reload]);

  const toggle = async (c) => {
    const verb = c.isActive ? 'disable' : 'enable';
    if (!window.confirm(`${verb[0].toUpperCase() + verb.slice(1)} ${c.name}'s account?`)) return;
    try {
      await adminApi.setCustomerActive(c._id, !c.isActive);
      setMsg(`Account ${c.isActive ? 'disabled' : 'enabled'}`);
      setReload((n) => n + 1);
    } catch (e) { setMsg(e.message); }
  };

  return (
    <div className="admin-page">
      <header className="admin-head"><h1>Customers</h1></header>
      <div className="filter-bar">
        <input type="search" placeholder="Search name, email or phone" value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} aria-label="Search customers" />
      </div>
      {msg && <div className="alert alert-success" role="status">{msg}</div>}
      {error && <StateBox error={error} onRetry={() => setReload((n) => n + 1)} />}
      {!error && !data && <StateBox loading message="Loading customers..." />}
      {data && data.items.length === 0 && <StateBox empty message="No customers match." />}
      {data && data.items.length > 0 && (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Name</th><th>Contact</th><th>Joined</th><th>Orders</th><th>Paid value</th><th>Status</th><th></th></tr></thead>
              <tbody>{data.items.map((c) => (
                <tr key={c._id}>
                  <td><strong>{c.name}</strong></td>
                  <td className="small">{c.email}<br />{c.phone || '—'}</td>
                  <td className="small">{dateOnly(c.createdAt)}</td>
                  <td>{c.orders}</td>
                  <td>{rupees(c.spentPaise)}</td>
                  <td><span className={`tag ${c.isActive ? 'tag-green' : 'tag-red'}`}>{c.isActive ? 'Active' : 'Disabled'}</span></td>
                  <td>{user.role === 'admin' && <button type="button" className="link-button" onClick={() => toggle(c)}>{c.isActive ? 'Disable' : 'Enable'}</button>}</td>
                </tr>
              ))}</tbody>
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
