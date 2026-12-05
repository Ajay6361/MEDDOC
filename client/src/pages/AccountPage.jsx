import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Package, FileText, LogOut, Trash2, MapPin, Star } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { addressApi, authApi } from '../api/endpoints.js';
import StateBox from '../components/common/StateBox.jsx';

const EMPTY_ADDRESS = { label: '', fullName: '', phone: '', line1: '', line2: '', city: '', state: '', postalCode: '', isDefault: false };

export default function AccountPage() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();
  const [addresses, setAddresses] = useState(user?.addresses || []);
  const [profile, setProfile] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [addr, setAddr] = useState(null); // null = closed, object = form open
  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    addressApi.list().then(setAddresses).catch(() => {});
  }, []);

  const flash = (text) => { setMsg(text); setErr(''); setTimeout(() => setMsg(''), 3000); };
  const fail = (e) => { setErr(e.message); setMsg(''); };

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      const updated = await authApi.updateMe({ name: profile.name, phone: profile.phone || undefined });
      setUser(updated);
      flash('Profile updated');
    } catch (ex) { fail(ex); }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    try {
      await authApi.changePassword(pwd);
      setPwd({ currentPassword: '', newPassword: '' });
      flash('Password changed');
    } catch (ex) { fail(ex); }
  };

  const saveAddress = async (e) => {
    e.preventDefault();
    try {
      const list = addr.id
        ? await addressApi.update(addr.id, stripId(addr))
        : await addressApi.add(stripId(addr));
      setAddresses(list);
      setAddr(null);
      flash('Address saved');
    } catch (ex) { fail(ex); }
  };

  const removeAddress = async (id) => {
    if (!window.confirm('Remove this address?')) return;
    try { setAddresses(await addressApi.remove(id)); flash('Address removed'); } catch (ex) { fail(ex); }
  };

  const makeDefault = async (a) => {
    try { setAddresses(await addressApi.update(a.id || a._id, { isDefault: true })); flash('Default address updated'); } catch (ex) { fail(ex); }
  };

  const onLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <main className="account-page">
      <div className="page-container">
        <h1 className="page-title">My account</h1>
        <div className="quick-links">
          <Link to="/orders" className="quick-link"><Package size={18} aria-hidden="true" /> My orders</Link>
          <Link to="/prescriptions" className="quick-link"><FileText size={18} aria-hidden="true" /> Prescriptions</Link>
          {user.role !== 'customer' && <Link to="/admin" className="quick-link"><Star size={18} aria-hidden="true" /> Staff dashboard</Link>}
          <button type="button" className="quick-link quick-link--button" onClick={onLogout}><LogOut size={18} aria-hidden="true" /> Sign out</button>
        </div>

        {msg && <div className="alert alert-success" role="status">{msg}</div>}
        {err && <div className="alert alert-error" role="alert">{err}</div>}

        <div className="two-col">
          <section className="card">
            <h2>Profile</h2>
            <form onSubmit={saveProfile} className="stack">
              <label className="field"><span>Full name</span><input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} required minLength={2} /></label>
              <label className="field"><span>Email</span><input value={user.email} disabled /></label>
              <label className="field"><span>Mobile</span><input inputMode="numeric" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} placeholder="10-digit mobile" /></label>
              <button type="submit" className="btn btn--primary">Save profile</button>
            </form>
          </section>

          <section className="card">
            <h2>Change password</h2>
            <form onSubmit={savePassword} className="stack">
              <label className="field"><span>Current password</span><input type="password" autoComplete="current-password" value={pwd.currentPassword} onChange={(e) => setPwd({ ...pwd, currentPassword: e.target.value })} required /></label>
              <label className="field"><span>New password</span><input type="password" autoComplete="new-password" value={pwd.newPassword} onChange={(e) => setPwd({ ...pwd, newPassword: e.target.value })} required minLength={8} /></label>
              <button type="submit" className="btn btn--secondary">Update password</button>
            </form>
          </section>
        </div>

        <section className="card">
          <div className="card-head">
            <h2><MapPin size={18} aria-hidden="true" /> Saved addresses</h2>
            {!addr && <button type="button" className="btn btn--secondary" onClick={() => setAddr({ ...EMPTY_ADDRESS })}>Add address</button>}
          </div>

          {addr && (
            <form onSubmit={saveAddress} className="address-form">
              <AddressFields value={addr} onChange={setAddr} />
              <div className="form-actions">
                <button type="button" className="btn btn--ghost" onClick={() => setAddr(null)}>Cancel</button>
                <button type="submit" className="btn btn--primary">Save address</button>
              </div>
            </form>
          )}

          {!addr && addresses.length === 0 && <StateBox empty message="No saved addresses yet. Add one to check out faster." />}

          <div className="address-grid">
            {addresses.map((a) => {
              const id = a.id || a._id;
              return (
                <article key={id} className="address-card">
                  {a.isDefault && <span className="tag tag-green">Default</span>}
                  <strong>{a.fullName}</strong>
                  <p>{a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />{a.city}, {a.state} {a.postalCode}</p>
                  <p className="muted">{a.phone}</p>
                  <div className="address-actions">
                    <button type="button" className="link-button" onClick={() => setAddr({ ...a, id })}>Edit</button>
                    {!a.isDefault && <button type="button" className="link-button" onClick={() => makeDefault({ ...a, id })}>Make default</button>}
                    <button type="button" className="link-button link-button--danger" onClick={() => removeAddress(id)}><Trash2 size={13} aria-hidden="true" /> Remove</button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}

function stripId(a) {
  const { id, _id, createdAt, updatedAt, ...rest } = a;
  return rest;
}

export function AddressFields({ value, onChange }) {
  const set = (k) => (e) => onChange({ ...value, [k]: e.target.value });
  return (
    <div className="form-grid">
      <label className="field"><span>Label (optional)</span><input value={value.label || ''} onChange={set('label')} placeholder="Home, Work" /></label>
      <label className="field"><span>Full name</span><input value={value.fullName} onChange={set('fullName')} required /></label>
      <label className="field"><span>Mobile</span><input inputMode="numeric" value={value.phone} onChange={set('phone')} required pattern="[6-9][0-9]{9}" title="10-digit mobile number" /></label>
      <label className="field field-wide"><span>Address line 1</span><input value={value.line1} onChange={set('line1')} required minLength={5} /></label>
      <label className="field field-wide"><span>Address line 2 (optional)</span><input value={value.line2 || ''} onChange={set('line2')} /></label>
      <label className="field"><span>City</span><input value={value.city} onChange={set('city')} required /></label>
      <label className="field"><span>State</span><input value={value.state} onChange={set('state')} required /></label>
      <label className="field"><span>Pincode</span><input inputMode="numeric" value={value.postalCode} onChange={set('postalCode')} required pattern="[1-9][0-9]{5}" title="6-digit pincode" /></label>
    </div>
  );
}
