import { useEffect, useState } from 'react';
import { adminApi } from '../../api/endpoints.js';
import { useAuth } from '../../context/AuthContext.jsx';
import StateBox from '../../components/common/StateBox.jsx';

export default function CategoriesAdminPage() {
  const { user } = useAuth();
  const [cats, setCats] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', slug: '' });
  const [msg, setMsg] = useState('');
  const [reload, setReload] = useState(0);

  useEffect(() => { setError(''); adminApi.categories().then(setCats).catch((e) => setError(e.message)); }, [reload]);

  const add = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      await adminApi.createCategory({ name: form.name.trim(), slug: form.slug.trim().toLowerCase() });
      setForm({ name: '', slug: '' });
      setMsg('Category added');
      setReload((n) => n + 1);
    } catch (err) { setMsg(err.message); }
  };

  return (
    <div className="admin-page">
      <header className="admin-head"><h1>Categories</h1></header>
      {msg && <div className="alert alert-warn" role="status">{msg}</div>}
      {user.role === 'admin' && (
        <form className="card inline-form" onSubmit={add}>
          <label className="field"><span>Name</span><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
          <label className="field"><span>Slug</span><input required pattern="[a-z0-9-]{2,60}" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} /></label>
          <button type="submit" className="btn btn--primary">Add category</button>
        </form>
      )}
      {error && <StateBox error={error} onRetry={() => setReload((n) => n + 1)} />}
      {!error && !cats && <StateBox loading message="Loading categories..." />}
      {cats && cats.length === 0 && <StateBox empty message="No categories yet." />}
      {cats && cats.length > 0 && (
        <table className="table">
          <thead><tr><th>Name</th><th>Slug</th><th>Products</th><th>Status</th></tr></thead>
          <tbody>{cats.map((c) => <tr key={c._id}><td>{c.name}</td><td>{c.slug}</td><td>{c.products}</td><td><span className={`tag ${c.isActive ? 'tag-green' : 'tag-red'}`}>{c.isActive ? 'Active' : 'Hidden'}</span></td></tr>)}</tbody>
        </table>
      )}
    </div>
  );
}
