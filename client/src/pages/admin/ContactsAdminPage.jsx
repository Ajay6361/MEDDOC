import { useEffect, useState } from 'react';
import { adminApi } from '../../api/endpoints.js';
import { dateTime } from '../../utils/format.js';
import StateBox from '../../components/common/StateBox.jsx';

export default function ContactsAdminPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => { setError(''); adminApi.contacts({ limit: 50 }).then(setData).catch((e) => setError(e.message)); }, [reload]);

  const close = async (id) => {
    try { await adminApi.closeContact(id); setReload((n) => n + 1); } catch (e) { setError(e.message); }
  };

  return (
    <div className="admin-page">
      <header className="admin-head"><h1>Customer messages</h1><span className="muted">Open messages</span></header>
      {error && <StateBox error={error} onRetry={() => setReload((n) => n + 1)} />}
      {!error && !data && <StateBox loading message="Loading messages..." />}
      {data && data.items.length === 0 && <StateBox empty message="No open messages. Nice work." />}
      <div className="rx-review-grid">
        {data?.items.map((m) => (
          <article key={m._id} className="card">
            <header><strong>{m.subject}</strong><span className="muted small">{m.name} · {m.email}{m.phone ? ` · ${m.phone}` : ''}</span><span className="muted small">{dateTime(m.createdAt)}</span></header>
            <p className="pre-wrap">{m.message}</p>
            <button type="button" className="btn btn--secondary btn--small" onClick={() => close(m._id)}>Mark closed</button>
          </article>
        ))}
      </div>
    </div>
  );
}
