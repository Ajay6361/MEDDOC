import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

export default function AdminLoginPage() {
  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await login(form.email, form.password);
      if (!['admin', 'pharmacist'].includes(user.role)) {
        await logout();
        setError('This account does not have staff access.');
        return;
      }
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-page admin-auth">
      <form className="auth-card" onSubmit={onSubmit} noValidate>
        <p className="admin-badge"><ShieldCheck size={14} aria-hidden="true" /> Staff access</p>
        <h1>MedDoc admin</h1>
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <label className="field"><span>Staff email</span><input type="email" autoComplete="username" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></label>
        <label className="field"><span>Password</span><input type="password" autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></label>
        <button type="submit" className="btn btn--primary btn--block" disabled={busy}>{busy ? 'Signing in...' : 'Sign in'}</button>
        <p className="muted small">Access is logged. Only authorised pharmacy staff may sign in here.</p>
      </form>
    </main>
  );
}
