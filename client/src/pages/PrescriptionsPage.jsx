import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getProduct } from '../api/products.js';
import { prescriptionApi } from '../api/endpoints.js';
import { dateOnly } from '../utils/format.js';
import StateBox from '../components/common/StateBox.jsx';

const STATUS = {
  pending: { label: 'Under review', cls: 'tag-amber' },
  approved: { label: 'Approved', cls: 'tag-green' },
  rejected: { label: 'Rejected', cls: 'tag-red' },
};

export default function PrescriptionsPage() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState('');
  const [file, setFile] = useState(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [ok, setOk] = useState('');
  const [searchParams] = useSearchParams();
  const forSlug = searchParams.get('for');
  const [forProduct, setForProduct] = useState(null);

  useEffect(() => {
    if (!forSlug) return;
    getProduct(forSlug)
      .then((p) => {
        setForProduct(p);
        setNote((current) => current || `Prescription for ${p.name}`);
      })
      .catch(() => setForProduct(null));
  }, [forSlug]);

  const load = () => prescriptionApi.list().then(setItems).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setOk('');
    if (!file) return setError('Choose a JPG, PNG or PDF file');
    if (file.size > 10 * 1024 * 1024) return setError('File must be 10MB or smaller');
    const form = new FormData();
    form.append('prescription', file);
    if (note) form.append('note', note);
    setBusy(true);
    try {
      await prescriptionApi.upload(form);
      setFile(null);
      setNote('');
      e.target.reset();
      setOk('Prescription uploaded. A pharmacist will review it shortly.');
      load();
    } catch (ex) {
      setError(ex.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="prescriptions-page">
      <div className="page-container">
        <h1 className="page-title">Prescriptions</h1>
        <p className="muted">Upload a valid prescription for Schedule H medicines. Our licensed pharmacists verify every prescription before dispatch. Files are stored privately and only pharmacy staff can view them.</p>

        {forProduct && (
          <div className="alert alert-warn" role="status">
            Uploading a prescription for <strong>{forProduct.name}</strong>. A pharmacist will check it before this medicine can be dispatched.{' '}
            <Link to={`/products/${forSlug}`} className="link-button">Back to medicine</Link>
          </div>
        )}
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        {ok && <div className="alert alert-success" role="status">{ok}</div>}

        <div className="two-col">
          <form className="card stack" onSubmit={onSubmit}>
            <h2>Upload a prescription</h2>
            <label className="field">
              <span>File (JPG, PNG or PDF, up to 10MB)</span>
              <input type="file" accept="image/jpeg,image/png,application/pdf" onChange={(e) => setFile(e.target.files[0] || null)} required />
            </label>
            <label className="field">
              <span>Note for the pharmacist (optional)</span>
              <textarea rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
            </label>
            <button type="submit" className="btn btn--primary" disabled={busy}>{busy ? 'Uploading...' : 'Upload prescription'}</button>
          </form>

          <section className="card">
            <h2>Your prescriptions</h2>
            {!items && !error && <StateBox loading message="Loading..." />}
            {items && items.length === 0 && <StateBox empty message="No prescriptions uploaded yet." />}
            {items && items.length > 0 && (
              <ul className="rx-list">
                {items.map((p) => (
                  <li key={p._id}>
                    <div>
                      <strong>{p.originalName}</strong>
                      <p className="muted small">Uploaded {dateOnly(p.createdAt)}</p>
                      {p.status === 'rejected' && p.reviewNote && <p className="rx-note">Reason: {p.reviewNote}</p>}
                    </div>
                    <div className="rx-side">
                      <span className={`tag ${STATUS[p.status].cls}`}>{STATUS[p.status].label}</span>
                      <a href={prescriptionApi.fileUrl(p._id)} target="_blank" rel="noopener noreferrer" className="link-button">View file</a>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
