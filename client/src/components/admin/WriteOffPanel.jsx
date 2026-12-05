import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { adminApi } from '../../api/endpoints.js';
import { dateOnly } from '../../utils/format.js';

const REASONS = {
  expired: 'Expired',
  damaged: 'Damaged or broken',
  returned_to_supplier: 'Returned to supplier',
  other: 'Other',
};

// Removes unwanted units from a batch (or from stock that has no batch). The server checks every count.
export default function WriteOffPanel({ product, onDone }) {
  const [batches, setBatches] = useState(null);
  const [batchId, setBatchId] = useState('');
  const [qty, setQty] = useState('');
  const [reason, setReason] = useState('expired');
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = () => adminApi.batches(product._id)
    .then(setBatches)
    .catch((e) => setMsg({ type: 'error', text: e.message }));
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [product._id]);

  const batchedUnits = (batches || []).reduce((n, b) => n + b.quantity, 0);
  const unbatchedUnits = Math.max(0, product.stock - batchedUnits);
  const selected = batches?.find((b) => b._id === batchId);
  const available = batchId ? (selected ? selected.quantity : 0) : unbatchedUnits;
  const today = new Date();

  const submit = async (e) => {
    e.preventDefault();
    setMsg(null);
    const q = Number(qty);
    if (!Number.isInteger(q) || q < 1) return setMsg({ type: 'error', text: 'Enter a quantity of at least 1.' });
    if (q > available) return setMsg({ type: 'error', text: `Only ${available} unit(s) available here.` });
    if (!window.confirm(`Remove ${q} unit(s) from stock? This is logged and cannot be undone.`)) return;
    setBusy(true);
    try {
      const updated = await adminApi.writeOff(product._id, {
        ...(batchId && { batchId }),
        quantity: q,
        reason,
        ...(note.trim() && { note: note.trim() }),
      });
      setMsg({ type: 'ok', text: `Removed ${q} unit(s).` });
      setQty('');
      setNote('');
      onDone(updated);
      await load();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="writeoff" aria-labelledby="writeoff-title">
      <h3 id="writeoff-title" className="sub-heading"><Trash2 size={14} aria-hidden="true" /> Remove unwanted stock</h3>

      {batches === null && <p className="muted small">Loading batches…</p>}
      {batches && batches.length > 0 && (
        <table className="table compact">
          <thead><tr><th>Batch</th><th>Expiry</th><th>Units</th></tr></thead>
          <tbody>
            {batches.map((b) => {
              const expired = new Date(b.expiryDate) < today;
              return (
                <tr key={b._id}>
                  <td className="mono">{b.batchNumber}</td>
                  <td>{dateOnly(b.expiryDate)} {expired && <span className="tag tag-red">Expired</span>}</td>
                  <td>{b.quantity}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      {batches && unbatchedUnits > 0 && (
        <p className="small muted">{unbatchedUnits} unit(s) are not linked to a batch.</p>
      )}

      {msg && <div className={`alert ${msg.type === 'error' ? 'alert-error' : 'alert-success'}`} role="status">{msg.text}</div>}

      <form className="stack" onSubmit={submit}>
        <label className="field">
          <span>Where to remove from</span>
          <select value={batchId} onChange={(e) => { setBatchId(e.target.value); setQty(''); }}>
            <option value="">Unbatched stock ({unbatchedUnits} available)</option>
            {(batches || []).map((b) => (
              <option key={b._id} value={b._id}>Batch {b.batchNumber} · {b.quantity} available</option>
            ))}
          </select>
        </label>
        <div className="form-grid">
          <label className="field">
            <span>Units to remove (max {available})</span>
            <input inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, ''))} disabled={available < 1} />
          </label>
          <label className="field">
            <span>Reason</span>
            <select value={reason} onChange={(e) => setReason(e.target.value)}>
              {Object.entries(REASONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label className="field field-wide">
            <span>Note (optional)</span>
            <input maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Found broken during count" />
          </label>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn--danger" disabled={busy || available < 1 || !qty}>
            {busy ? 'Removing…' : 'Remove stock'}
          </button>
        </div>
      </form>
    </section>
  );
}
