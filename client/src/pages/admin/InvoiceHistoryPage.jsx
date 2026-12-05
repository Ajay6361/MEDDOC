import { useEffect, useState } from 'react';
import {
  FileText,
  Search,
  Calendar,
  Download,
  Eye,
  X,
  ExternalLink,
  Receipt,
  Building2,
  CheckCircle2,
  Filter,
} from 'lucide-react';
import { invoiceApi } from '../../api/endpoints.js';
import { rupees, dateOnly, dateTime } from '../../utils/format.js';
import StateBox from '../../components/common/StateBox.jsx';

export default function InvoiceHistoryPage() {
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const fetchHistory = (p = page) => {
    setData((prev) => (prev ? { ...prev, loading: true } : null));
    const params = { page: p, limit: 12 };
    if (search.trim()) params.search = search.trim();
    if (fromDate) params.from = fromDate;
    if (toDate) params.to = toDate;

    invoiceApi
      .list(params)
      .then((res) => setData(res))
      .catch((e) => setData({ items: [], totalPages: 1, error: e.message }));
  };

  useEffect(() => {
    fetchHistory(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchHistory(1);
  };

  const clearFilters = () => {
    setSearch('');
    setFromDate('');
    setToDate('');
    setPage(1);
    invoiceApi.list({ page: 1, limit: 12 }).then(setData).catch((e) => setData({ items: [], totalPages: 1, error: e.message }));
  };

  const openDetail = async (id) => {
    setLoadingDetail(true);
    try {
      const inv = await invoiceApi.get(id);
      setSelectedInvoice(inv);
    } catch (err) {
      alert(`Could not load invoice details: ${err.message}`);
    } finally {
      setLoadingDetail(false);
    }
  };

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div>
          <div className="admin-badge">
            <Receipt size={13} /> Records &amp; Invoices
          </div>
          <h1>Supplier Invoice History</h1>
          <p className="muted small">
            Browse, search, and audit all wholesale invoices imported into MedDoc Pharmacy.
          </p>
        </div>
      </header>

      {/* Filter and Search Bar */}
      <div className="card inv-filter-card">
        <form onSubmit={handleSearchSubmit} className="inv-search-form">
          <div className="inv-search-input-wrap">
            <Search size={16} className="muted" />
            <input
              type="search"
              placeholder="Search by invoice number, supplier name, or GSTIN…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="inv-date-inputs">
            <div className="inv-date-field">
              <Calendar size={14} className="muted" />
              <input
                type="date"
                title="From Date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>
            <span className="muted small">to</span>
            <div className="inv-date-field">
              <Calendar size={14} className="muted" />
              <input
                type="date"
                title="To Date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>
          </div>

          <div className="inv-search-actions">
            <button type="submit" className="btn btn--secondary small">
              <Filter size={14} /> Filter
            </button>
            {(search || fromDate || toDate) && (
              <button type="button" className="btn btn--ghost small" onClick={clearFilters}>
                Clear
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Invoices Table */}
      <section className="card">
        {!data && <StateBox loading message="Loading invoice history…" />}
        {data?.error && <StateBox error={data.error} onRetry={() => fetchHistory(page)} />}
        {data && !data.error && data.items.length === 0 && (
          <StateBox empty message="No supplier invoices match your search." />
        )}

        {data && !data.error && data.items.length > 0 && (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Invoice No.</th>
                    <th>Supplier / Distributor</th>
                    <th>Invoice Date</th>
                    <th>Medicines</th>
                    <th>Total Qty</th>
                    <th>Invoice Amount</th>
                    <th>Imported At</th>
                    <th>Imported By</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((h) => (
                    <tr key={h._id}>
                      <td className="mono">
                        <strong>{h.invoiceNumber || '—'}</strong>
                        {h.fileName && <div className="muted small">{h.fileName}</div>}
                      </td>
                      <td>
                        <strong>{h.supplier?.name || 'Unknown Supplier'}</strong>
                        <div className="muted small mono">{h.supplier?.gstin || 'GSTIN not available'}</div>
                      </td>
                      <td>{h.invoiceDate ? dateOnly(h.invoiceDate) : '—'}</td>
                      <td>
                        <span className="badge badge--pill">{h.itemCount || (h.lines ? h.lines.length : 0)} items</span>
                      </td>
                      <td><strong>{h.totalQuantity || '—'}</strong></td>
                      <td className="strong-val">
                        {h.totalPaise != null ? rupees(h.totalPaise) : '—'}
                      </td>
                      <td className="small">{dateTime(h.importedAt || h.createdAt)}</td>
                      <td className="small">{h.importedBy?.name || 'Admin'}</td>
                      <td>
                        <span className="badge badge--success">
                          <CheckCircle2 size={11} /> Imported
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div className="row-actions" style={{ justifyContent: 'flex-end', gap: '6px' }}>
                          <button
                            type="button"
                            className="btn btn--outline small"
                            onClick={() => openDetail(h._id)}
                            title="View extracted items & batch details"
                          >
                            <Eye size={13} /> View
                          </button>
                          {h.storagePath && (
                            <a
                              href={invoiceApi.fileUrl(h._id)}
                              target="_blank"
                              rel="noreferrer"
                              className="btn btn--ghost small"
                              title="Download or view original uploaded document"
                            >
                              <Download size={13} />
                            </a>
                          )}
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

      {/* Invoice Detail Modal */}
      {selectedInvoice && (
        <div className="modal-backdrop" onClick={() => setSelectedInvoice(null)}>
          <div className="modal inv-detail-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <h2>Invoice {selectedInvoice.invoiceNumber || 'Details'}</h2>
                <span className="muted small">
                  Imported on {dateTime(selectedInvoice.importedAt)} by {selectedInvoice.importedBy?.name || 'Administrator'}
                </span>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={() => setSelectedInvoice(null)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <div className="modal-body">
              {/* Supplier info banner */}
              <div className="inv-modal-meta-grid">
                <div>
                  <span className="stat-label">Supplier Name</span>
                  <strong>{selectedInvoice.supplier?.name || '—'}</strong>
                </div>
                <div>
                  <span className="stat-label">Supplier GSTIN</span>
                  <strong className="mono">{selectedInvoice.supplier?.gstin || '—'}</strong>
                </div>
                <div>
                  <span className="stat-label">Invoice Date</span>
                  <strong>{selectedInvoice.invoiceDate ? dateOnly(selectedInvoice.invoiceDate) : '—'}</strong>
                </div>
                <div>
                  <span className="stat-label">Total Amount</span>
                  <strong className="text-primary">
                    {selectedInvoice.totalPaise != null ? rupees(selectedInvoice.totalPaise) : '—'}
                  </strong>
                </div>
              </div>

              {selectedInvoice.supplier?.address && (
                <p className="small muted">
                  <strong>Address:</strong> {selectedInvoice.supplier.address}
                </p>
              )}

              {/* Original document link */}
              {selectedInvoice.storagePath && (
                <div className="inv-modal-file-banner">
                  <FileText size={18} />
                  <span>Original Document: <strong>{selectedInvoice.fileName || 'invoice'}</strong></span>
                  <a
                    href={invoiceApi.fileUrl(selectedInvoice._id)}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn--secondary small"
                  >
                    <Download size={13} /> Download Original <ExternalLink size={11} />
                  </a>
                </div>
              )}

              {/* Imported lines table */}
              <div className="table-wrap" style={{ marginTop: '14px' }}>
                <table className="table compact">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Medicine Name</th>
                      <th>Pack</th>
                      <th>Batch No.</th>
                      <th>Expiry</th>
                      <th>Billed Qty</th>
                      <th>Free Qty</th>
                      <th>Purchase Price</th>
                      <th>MRP</th>
                      <th>GST %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedInvoice.lines || []).map((l, idx) => (
                      <tr key={idx}>
                        <td>{l.rowNo || idx + 1}</td>
                        <td>
                          <strong>{l.medicineName}</strong>
                          {l.genericName && <div className="muted small">{l.genericName}</div>}
                        </td>
                        <td>{l.packSize || '—'}</td>
                        <td className="mono"><strong>{l.batchNumber}</strong></td>
                        <td>{l.expiryDate ? dateOnly(l.expiryDate) : '—'}</td>
                        <td>{l.quantity}</td>
                        <td>{l.freeQuantity || 0}</td>
                        <td>{l.purchasePricePaise != null ? rupees(l.purchasePricePaise) : '—'}</td>
                        <td>{rupees(l.mrpPaise)}</td>
                        <td>{l.gstPercent != null ? `${l.gstPercent}%` : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="modal-foot" style={{ display: 'flex', justifyContent: 'flex-end', padding: '14px 20px', borderTop: '1px solid #f1f5f9' }}>
              <button type="button" className="btn btn--secondary" onClick={() => setSelectedInvoice(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
