import { useEffect, useState } from 'react';
import {
  Building2,
  Plus,
  Search,
  Phone,
  Mail,
  Receipt,
  Edit2,
  X,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { supplierApi } from '../../api/endpoints.js';
import { rupees } from '../../utils/format.js';
import StateBox from '../../components/common/StateBox.jsx';

export default function SuppliersAdminPage() {
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [form, setForm] = useState({
    name: '',
    gstin: '',
    phone: '',
    email: '',
    dlNo: '',
    address: '',
    contactPerson: '',
    notes: '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchSuppliers = (p = page) => {
    setData((prev) => (prev ? { ...prev, loading: true } : null));
    const params = { page: p, limit: 12 };
    if (search.trim()) params.search = search.trim();

    supplierApi
      .list(params)
      .then(setData)
      .catch((e) => setData({ items: [], totalPages: 1, error: e.message }));
  };

  useEffect(() => {
    fetchSuppliers(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchSuppliers(1);
  };

  const openAddModal = () => {
    setEditingSupplier(null);
    setForm({
      name: '',
      gstin: '',
      phone: '',
      email: '',
      dlNo: '',
      address: '',
      contactPerson: '',
      notes: '',
    });
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (s) => {
    setEditingSupplier(s);
    setForm({
      name: s.name || '',
      gstin: s.gstin || '',
      phone: s.phone || '',
      email: s.email || '',
      dlNo: s.dlNo || '',
      address: s.address || '',
      contactPerson: s.contactPerson || '',
      notes: s.notes || '',
    });
    setError('');
    setModalOpen(true);
  };

  const saveSupplier = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      return setError('Supplier name is required');
    }
    setSaving(true);
    setError('');
    try {
      if (editingSupplier) {
        await supplierApi.update(editingSupplier._id, form);
      } else {
        await supplierApi.create(form);
      }
      setModalOpen(false);
      fetchSuppliers(page);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div>
          <div className="admin-badge">
            <Building2 size={13} /> Wholesale Distributors
          </div>
          <h1>Pharmaceutical Suppliers &amp; Distributors</h1>
          <p className="muted small">
            Manage authorized pharmaceutical distributors, verify GSTIN and Drug License numbers, and track purchase history.
          </p>
        </div>
        <button type="button" className="btn btn--primary" onClick={openAddModal}>
          <Plus size={15} /> Add New Supplier
        </button>
      </header>

      {/* Filter / Search Bar */}
      <div className="card inv-filter-card">
        <form onSubmit={handleSearch} className="inv-search-form">
          <div className="inv-search-input-wrap">
            <Search size={16} className="muted" />
            <input
              type="search"
              placeholder="Search by supplier name, GSTIN, phone, or Drug License No…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn--secondary small">
            Search
          </button>
          {search && (
            <button
              type="button"
              className="btn btn--ghost small"
              onClick={() => {
                setSearch('');
                setPage(1);
                supplierApi.list({ page: 1, limit: 12 }).then(setData);
              }}
            >
              Clear
            </button>
          )}
        </form>
      </div>

      {/* Suppliers Table */}
      <section className="card">
        {!data && <StateBox loading message="Loading suppliers list…" />}
        {data?.error && <StateBox error={data.error} onRetry={() => fetchSuppliers(page)} />}
        {data && !data.error && data.items.length === 0 && (
          <StateBox empty message="No suppliers found. Click '+ Add New Supplier' or add a product with a supplier." />
        )}

        {data && !data.error && data.items.length > 0 && (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Supplier / Distributor</th>
                    <th>GSTIN</th>
                    <th>Drug License No.</th>
                    <th>Contact Info</th>
                    <th>Address</th>
                    <th>Invoices</th>
                    <th>Total Purchases</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((s) => (
                    <tr key={s._id}>
                      <td>
                        <strong>{s.name}</strong>
                        {s.contactPerson && <div className="muted small">Contact: {s.contactPerson}</div>}
                      </td>
                      <td className="mono">{s.gstin || '—'}</td>
                      <td>{s.dlNo || '—'}</td>
                      <td>
                        {s.phone && (
                          <div className="small">
                            <Phone size={11} style={{ display: 'inline', marginRight: 4 }} />
                            {s.phone}
                          </div>
                        )}
                        {s.email && (
                          <div className="small muted">
                            <Mail size={11} style={{ display: 'inline', marginRight: 4 }} />
                            {s.email}
                          </div>
                        )}
                        {!s.phone && !s.email && '—'}
                      </td>
                      <td className="small" style={{ maxWidth: '240px' }}>
                        {s.address || '—'}
                      </td>
                      <td>
                        <span className="badge badge--pill">{s.invoiceCount || 0} invoice(s)</span>
                      </td>
                      <td className="strong-val">
                        {s.totalPurchaseRupees ? rupees(s.totalPurchaseRupees * 100) : '—'}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div className="row-actions" style={{ justifyContent: 'flex-end', gap: '6px' }}>
                          <button
                            type="button"
                            className="btn btn--outline small"
                            onClick={() => openEditModal(s)}
                            title="Edit supplier details"
                          >
                            <Edit2 size={13} /> Edit
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {data.totalPages > 1 && (
              <div className="pager" style={{ marginTop: '16px' }}>
                <button
                  type="button"
                  className="btn btn--ghost"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                >
                  Previous
                </button>
                <span>
                  Page {data.page} of {data.totalPages} ({data.total} total)
                </span>
                <button
                  type="button"
                  className="btn btn--ghost"
                  disabled={page >= data.totalPages}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* Add / Edit Supplier Modal */}
      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '620px' }}>
            <div className="modal-head">
              <h2>{editingSupplier ? 'Edit Supplier Details' : 'Add New Pharmaceutical Supplier'}</h2>
              <button
                type="button"
                className="icon-button"
                onClick={() => setModalOpen(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={saveSupplier}>
              <div className="modal-body">
                {error && (
                  <div className="alert alert-error" role="alert">
                    <AlertTriangle size={15} /> {error}
                  </div>
                )}

                <div className="form-grid">
                  <label className="field" style={{ gridColumn: 'span 2' }}>
                    <span>Supplier / Distributor Name *</span>
                    <input
                      required
                      placeholder="e.g. Bhakyam Pharma Distributors LLP"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                  </label>

                  <label className="field">
                    <span>GSTIN</span>
                    <input
                      className="mono"
                      placeholder="33XXXXXXXXXX1ZX"
                      maxLength={15}
                      value={form.gstin}
                      onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
                    />
                  </label>

                  <label className="field">
                    <span>Drug License No.</span>
                    <input
                      placeholder="e.g. TN/Z03/20B/00871"
                      value={form.dlNo}
                      onChange={(e) => setForm({ ...form, dlNo: e.target.value })}
                    />
                  </label>

                  <label className="field">
                    <span>Contact Phone</span>
                    <input
                      placeholder="e.g. 9876543210"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    />
                  </label>

                  <label className="field">
                    <span>Email Address</span>
                    <input
                      type="email"
                      placeholder="e.g. sales@distributor.in"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                  </label>

                  <label className="field" style={{ gridColumn: 'span 2' }}>
                    <span>Registered Address</span>
                    <input
                      placeholder="e.g. No. 106, Sudarsan Plaza, Guindy, Chennai - 600032"
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                    />
                  </label>

                  <label className="field">
                    <span>Contact Person</span>
                    <input
                      placeholder="e.g. Mr. Muthu"
                      value={form.contactPerson}
                      onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
                    />
                  </label>

                  <label className="field">
                    <span>Notes</span>
                    <input
                      placeholder="Payment terms, delivery schedules, etc."
                      value={form.notes}
                      onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    />
                  </label>
                </div>
              </div>

              <div className="modal-foot" style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', padding: '16px 20px', borderTop: '1px solid #f1f5f9' }}>
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn--primary" disabled={saving}>
                  {saving ? 'Saving…' : editingSupplier ? 'Save Changes' : 'Create Supplier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
