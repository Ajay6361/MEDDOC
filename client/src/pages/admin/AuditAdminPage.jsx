import { useEffect, useState } from 'react';
import { adminApi } from '../../api/endpoints.js';
import { dateTime } from '../../utils/format.js';
import StateBox from '../../components/common/StateBox.jsx';

export default function AuditAdminPage() {
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');

  useEffect(() => { setError(''); adminApi.audit({ page, limit: 30 }).then(setData).catch((e) => setError(e.message)); }, [page]);

  return (
    <div className="admin-page">
      <header className="admin-head"><h1>Audit log</h1><span className="muted">Every staff change is recorded</span></header>
      {error && <StateBox error={error} />}
      {!error && !data && <StateBox loading message="Loading audit log..." />}
      {data && data.items.length === 0 && <StateBox empty message="No activity yet." />}
      {data && data.items.length > 0 && (
        <>
          <table className="table">
            <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Target</th><th>Details</th></tr></thead>
            <tbody>{data.items.map((a) => (
              <tr key={a._id}><td className="small">{dateTime(a.createdAt)}</td><td className="small">{a.actor?.name || '—'} <span className="muted">({a.actorRole})</span></td><td>{a.action}</td><td className="small">{a.target || '—'}</td><td className="small">{a.meta ? JSON.stringify(a.meta) : ''}</td></tr>
            ))}</tbody>
          </table>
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
