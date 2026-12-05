import { useEffect, useState } from 'react';
import { adminApi, prescriptionApi } from '../../api/endpoints.js';
import { dateTime } from '../../utils/format.js';
import StateBox from '../../components/common/StateBox.jsx';

export default function PrescriptionsAdminPage() {
  const [status, setStatus] = useState('pending');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [notes, setNotes] = useState({});
  const [msg, setMsg] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => {
    setError('');
    adminApi.prescriptions({ status, limit: 30 }).then(setData).catch((e) => setError(e.message));
  }, [status, reload]);

  const review = async (rx, decision) => {
    const reviewNote = (notes[rx._id] || '').trim();
    if (reviewNote.length < 3) return setMsg('Add a short review note first (at least 3 characters).');
    try {
      await adminApi.reviewPrescription(rx._id, { status: decision, reviewNote });
      setMsg(`Prescription ${decision}`);
      setReload((n) => n + 1);
    } catch (e) { setMsg(e.message); }
  };

  return (
    <div className="admin-page">
      <header className="admin-head"><h1>Prescription review</h1></header>
      <div className="filter-bar">
        {['pending', 'approved', 'rejected'].map((s) => (
          <button key={s} type="button" className={`pill ${status === s ? 'is-active' : ''}`} onClick={() => setStatus(s)}>{s}</button>
        ))}
      </div>
      {msg && <div className="alert alert-warn" role="status">{msg}</div>}
      {error && <StateBox error={error} onRetry={() => setReload((n) => n + 1)} />}
      {!error && !data && <StateBox loading message="Loading prescriptions..." />}
      {data && data.items.length === 0 && <StateBox empty message={`No ${status} prescriptions.`} />}
      <div className="rx-review-grid">
        {data?.items.map((rx) => (
          <article key={rx._id} className="card rx-review">
            <header>
              <strong>{rx.originalName}</strong>
              <span className="muted small">{rx.user?.name} · {rx.user?.email}</span>
              <span className="muted small">Uploaded {dateTime(rx.createdAt)}</span>
            </header>
            {rx.note && <p className="small"><strong>Customer note:</strong> {rx.note}</p>}
            <a href={prescriptionApi.fileUrl(rx._id)} target="_blank" rel="noopener noreferrer" className="btn btn--secondary btn--small">Open file</a>
            {rx.status === 'pending' ? (
              <>
                <label className="field"><span>Review note (required)</span>
                  <input value={notes[rx._id] || ''} onChange={(e) => setNotes({ ...notes, [rx._id]: e.target.value })} maxLength={500} />
                </label>
                <div className="action-row">
                  <button type="button" className="btn btn--primary" onClick={() => review(rx, 'approved')}>Approve</button>
                  <button type="button" className="btn btn--danger" onClick={() => review(rx, 'rejected')}>Reject</button>
                </div>
              </>
            ) : (
              <p className="small">{rx.status === 'approved' ? 'Approved' : 'Rejected'} {dateTime(rx.reviewedAt)}: {rx.reviewNote}</p>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
