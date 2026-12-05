import { useState } from 'react';
import { contactApi } from '../api/endpoints.js';
import { Phone, Mail, Clock } from 'lucide-react';

const EMPTY = { name: '', email: '', phone: '', subject: '', message: '' };

export default function ContactPage() {
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState('');
  const [error, setError] = useState('');

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      setDone(await contactApi.submit(form));
      setForm(EMPTY);
    } catch (ex) {
      setError(ex.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="contact-page">
      <div className="page-container">
        <h1 className="page-title">Contact and support</h1>
        <div className="two-col">
          <section className="card stack">
            <h2>Talk to a pharmacist</h2>
            <p><Phone size={15} aria-hidden="true" /> <a href="tel:18001234567">1800-123-4567</a> (toll-free, 24/7)</p>
            <p><Mail size={15} aria-hidden="true" /> <a href="mailto:care@meddocpharmacy.in">care@meddocpharmacy.in</a></p>
            <p><Clock size={15} aria-hidden="true" /> Pharmacists are available 24/7</p>
          </section>

          <form className="card stack" onSubmit={onSubmit} noValidate>
            <h2>Send us a message</h2>
            {done && <div className="alert alert-success" role="status">{done}</div>}
            {error && <div className="alert alert-error" role="alert">{error}</div>}
            <label className="field"><span>Name</span><input required minLength={2} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
            <label className="field"><span>Email</span><input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label>
            <label className="field"><span>Mobile (optional)</span><input inputMode="numeric" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
            <label className="field"><span>Subject</span><input required minLength={3} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></label>
            <label className="field"><span>Message</span><textarea rows={5} required minLength={10} maxLength={2000} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></label>
            <button type="submit" className="btn btn--primary" disabled={busy}>{busy ? 'Sending...' : 'Send message'}</button>
          </form>
        </div>
      </div>
    </main>
  );
}
