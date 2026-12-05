import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { adminApi } from '../../api/endpoints.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { rupees, dateTime } from '../../utils/format.js';
import StateBox from '../../components/common/StateBox.jsx';
import WriteOffPanel from '../../components/admin/WriteOffPanel.jsx';

const BLANK = { name: '', slug: '', brand: '', category: '', composition: '', packSize: '', description: '', price: '', mrp: '', stock: 0, lowStockThreshold: 10, requiresPrescription: false, quickDelivery: false, imageUrl: '', isActive: true };

export default function ProductsAdminPage() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const lowStock = params.get('lowStock') === '1';
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [editing, setEditing] = useState(null); // null | 'new' | product
  const [stockFor, setStockFor] = useState(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    setError('');
    adminApi.products({ search, page, limit: 20, lowStock: lowStock ? '1' : undefined })
      .then(setData).catch((e) => setError(e.message));
  }, [search, page, lowStock, reload]);

  const toggleLowStock = () => {
    const n = new URLSearchParams(params);
    if (lowStock) n.delete('lowStock'); else n.set('lowStock', '1');
    setPage(1);
    setParams(n);
  };

  const removeForever = async (p) => {
    if (!window.confirm(`Delete ${p.name} permanently? This also removes its batches. Products that appear in past orders cannot be deleted.`)) return;
    try {
      const res = await adminApi.deleteProduct(p._id);
      setMsg(`Deleted ${res.name}${res.unitsRemoved ? ` (${res.unitsRemoved} units removed from stock)` : ''}`);
      setReload((n) => n + 1);
    } catch (e) { setMsg(e.message); }
  };

  const archive = async (p) => {
    if (!window.confirm(`Archive ${p.name}? It will be hidden from customers.`)) return;
    try { await adminApi.archiveProduct(p._id); setMsg('Product archived'); setReload((n) => n + 1); } catch (e) { setMsg(e.message); }
  };

  return (
    <div className="admin-page">
      <header className="admin-head">
        <h1>Products and stock</h1>
        {isAdmin && <button type="button" className="btn btn--primary" onClick={() => setEditing('new')}>+ New product</button>}
      </header>

      <div className="filter-bar">
        <input type="search" placeholder="Search name, brand or slug" value={search} onChange={(e) => { setPage(1); setSearch(e.target.value); }} aria-label="Search products" />
        <button type="button" className={`pill ${lowStock ? 'is-active' : ''}`} onClick={toggleLowStock}>Low stock only</button>
      </div>
      {msg && <div className="alert alert-success" role="status">{msg}</div>}
      {error && <StateBox error={error} onRetry={() => setReload((n) => n + 1)} />}
      {!error && !data && <StateBox loading message="Loading products..." />}
      {data && data.items.length === 0 && <StateBox empty message="No products found." />}

      {data && data.items.length > 0 && (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Rx</th><th>Status</th><th>Updated</th><th></th></tr></thead>
              <tbody>
                {data.items.map((p) => {
                  const low = p.stock <= p.lowStockThreshold;
                  return (
                    <tr key={p._id}>
                      <td><strong>{p.name}</strong><br /><span className="muted small">{p.brand} · {p.slug}</span></td>
                      <td>{p.category}</td>
                      <td>{rupees(p.price * 100)}{p.mrp > p.price && <><br /><span className="price-mrp">{rupees(p.mrp * 100)}</span></>}</td>
                      <td className={p.stock === 0 ? 'text-red' : low ? 'text-amber' : ''}><strong>{p.stock}</strong>{low && <><br /><span className="small">low (≤{p.lowStockThreshold})</span></>}</td>
                      <td>{p.requiresPrescription ? 'Yes' : 'No'}</td>
                      <td><span className={`tag ${p.isActive ? 'tag-green' : 'tag-red'}`}>{p.isActive ? 'Active' : 'Archived'}</span></td>
                      <td className="small">{dateTime(p.updatedAt)}</td>
                      <td className="row-actions">
                        <button type="button" className="link-button" onClick={() => setStockFor(p)}>Stock</button>
                        {isAdmin && <button type="button" className="link-button" onClick={() => setEditing(p)}>Edit</button>}
                        {isAdmin && p.isActive && <button type="button" className="link-button link-button--danger" onClick={() => archive(p)}>Archive</button>}
                        {isAdmin && <button type="button" className="link-button link-button--danger" onClick={() => removeForever(p)}>Delete</button>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="pager">
            <button type="button" className="btn btn--ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {data.page} of {data.totalPages}</span>
            <button type="button" className="btn btn--ghost" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </>
      )}

      {editing && <ProductForm product={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onRemoveStock={(p) => { setEditing(null); setStockFor(p); }} onSaved={(t) => { setEditing(null); setMsg(t); setReload((n) => n + 1); }} />}
      {stockFor && <StockModal product={stockFor} canAdjust={isAdmin} onClose={() => setStockFor(null)} onChanged={() => setReload((n) => n + 1)} />}
    </div>
  );
}

function ProductForm({ product, onClose, onSaved, onRemoveStock }) {
  const [form, setForm] = useState(() => (product ? {
    ...BLANK, ...product, price: product.price ?? '', mrp: product.mrp ?? '', imageUrl: product.imageUrl || '',
  } : { ...BLANK }));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const body = {
      name: form.name.trim(),
      slug: form.slug.trim().toLowerCase(),
      brand: form.brand.trim(),
      category: form.category.trim(),
      composition: form.composition.trim() || undefined,
      packSize: form.packSize.trim() || undefined,
      description: form.description.trim() || undefined,
      price: Number(form.price),
      mrp: form.mrp === '' ? undefined : Number(form.mrp),
      lowStockThreshold: Number(form.lowStockThreshold),
      requiresPrescription: form.requiresPrescription,
      quickDelivery: form.quickDelivery,
      imageUrl: form.imageUrl.trim() || undefined,
      isActive: form.isActive,
    };
    if (!product) body.stock = Number(form.stock);
    setBusy(true);
    try {
      if (product) await adminApi.updateProduct(product._id, body);
      else await adminApi.createProduct(body);
      onSaved(product ? 'Product updated. Use Stock to change quantities.' : 'Product created');
    } catch (err) {
      setError(err.details?.length ? err.details.map((d) => `${d.field}: ${d.message}`).join(' · ') : err.message);
    } finally { setBusy(false); }
  };

  return (
    <Modal title={product ? 'Edit product' : 'New product'} onClose={onClose}>
      <form className="form-grid" onSubmit={submit}>
        {error && <div className="alert alert-error field-wide" role="alert">{error}</div>}
        <label className="field"><span>Name</span><input required value={form.name} onChange={set('name')} /></label>
        <label className="field"><span>Slug (URL)</span><input required pattern="[a-z0-9-]{2,120}" value={form.slug} onChange={set('slug')} /></label>
        <label className="field"><span>Brand</span><input required value={form.brand} onChange={set('brand')} /></label>
        <label className="field"><span>Category slug</span><input required value={form.category} onChange={set('category')} placeholder="diabetes-care" /></label>
        <label className="field field-wide"><span>Composition</span><input value={form.composition} onChange={set('composition')} /></label>
        <label className="field"><span>Pack size</span><input value={form.packSize} onChange={set('packSize')} /></label>
        <label className="field"><span>Image URL</span><input type="url" value={form.imageUrl} onChange={set('imageUrl')} /></label>
        <label className="field"><span>Price (₹)</span><input type="number" min="0" step="0.01" required value={form.price} onChange={set('price')} /></label>
        <label className="field"><span>MRP (₹)</span><input type="number" min="0" step="0.01" value={form.mrp} onChange={set('mrp')} /></label>
        {!product && <label className="field"><span>Opening stock</span><input type="number" min="0" required value={form.stock} onChange={set('stock')} /></label>}
        <label className="field"><span>Low-stock alert at</span><input type="number" min="0" value={form.lowStockThreshold} onChange={set('lowStockThreshold')} /></label>
        <label className="field field-wide"><span>Description</span><textarea rows={3} maxLength={2000} value={form.description} onChange={set('description')} /></label>
        <label className="checkbox-row"><input type="checkbox" checked={form.requiresPrescription} onChange={set('requiresPrescription')} /> Prescription required</label>
        <label className="checkbox-row"><input type="checkbox" checked={form.quickDelivery} onChange={set('quickDelivery')} /> Quick delivery</label>
        <label className="checkbox-row"><input type="checkbox" checked={form.isActive} onChange={set('isActive')} /> Visible to customers</label>
        <div className="form-actions field-wide">
          {product && onRemoveStock && (
            <button type="button" className="btn btn--danger" onClick={() => onRemoveStock(product)}>Remove unwanted stock</button>
          )}
          <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn--primary" disabled={busy}>{busy ? 'Saving...' : 'Save product'}</button>
        </div>
      </form>
    </Modal>
  );
}

function StockModal({ product, canAdjust, onClose, onChanged }) {
  const [current, setCurrent] = useState(product);
  const [change, setChange] = useState('');
  const [note, setNote] = useState('');
  const [movements, setMovements] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => { adminApi.movements(product._id).then(setMovements).catch(() => setMovements([])); }, [product._id]);

  const adjust = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const updated = await adminApi.adjustStock(product._id, { change: Number(change), note });
      setCurrent(updated);
      setChange('');
      setNote('');
      onChanged();
      adminApi.movements(product._id).then(setMovements);
    } catch (err) { setError(err.message); }
  };

  return (
    <Modal title={`Stock: ${current.name}`} onClose={onClose}>
      <p>Current stock: <strong className="stat-value-inline">{current.stock}</strong></p>
      <WriteOffPanel product={current} onDone={(p) => { setCurrent(p); onChanged(); }} />
      {canAdjust && (
        <form className="stack" onSubmit={adjust}>
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          <label className="field"><span>Change (use a negative number to remove stock)</span><input type="number" required value={change} onChange={(e) => setChange(e.target.value)} /></label>
          <label className="field"><span>Reason (required, logged)</span><input required minLength={3} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Received delivery, damaged stock" /></label>
          <button type="submit" className="btn btn--primary">Apply change</button>
        </form>
      )}
      <h3 className="sub-heading">Recent movements</h3>
      {!movements && <StateBox loading message="Loading history..." />}
      {movements && movements.length === 0 && <p className="muted">No stock movements yet.</p>}
      {movements && movements.length > 0 && (
        <table className="table compact">
          <thead><tr><th>When</th><th>Change</th><th>Reason</th></tr></thead>
          <tbody>{movements.map((m) => <tr key={m._id}><td className="small">{dateTime(m.createdAt)}</td><td className={m.change < 0 ? 'text-red' : 'text-green'}>{m.change > 0 ? `+${m.change}` : m.change}</td><td className="small">{m.reason.replace(/_/g, ' ')}{m.note ? ` · ${m.note}` : ''}</td></tr>)}</tbody>
        </table>
      )}
    </Modal>
  );
}

export function Modal({ title, onClose, children }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <header className="modal-head"><h2>{title}</h2><button type="button" className="icon-button" onClick={onClose} aria-label="Close">×</button></header>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}
