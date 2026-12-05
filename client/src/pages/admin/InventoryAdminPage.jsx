import { useEffect, useState } from 'react';
import {
  Boxes,
  AlertTriangle,
  Clock,
  Search,
  ChevronDown,
  ChevronRight,
  TrendingUp,
  RefreshCw,
  PlusCircle,
  FileMinus2,
} from 'lucide-react';
import { inventoryApi } from '../../api/endpoints.js';
import { rupees, dateOnly } from '../../utils/format.js';
import StateBox from '../../components/common/StateBox.jsx';

export default function InventoryAdminPage() {
  const [activeTab, setActiveTab] = useState('all'); // all | low-stock | expiring
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [expandedProduct, setExpandedProduct] = useState(null);

  const fetchInventory = (tab = activeTab, p = page) => {
    setData((prev) => (prev ? { ...prev, loading: true } : null));

    if (tab === 'low-stock') {
      inventoryApi
        .lowStock({ page: p, limit: 15 })
        .then(setData)
        .catch((e) => setData({ items: [], totalPages: 1, error: e.message }));
    } else if (tab === 'expiring') {
      inventoryApi
        .expiring({ days: 90, page: p, limit: 15 })
        .then((res) => setData(res))
        .catch((e) => setData({ items: [], totalPages: 1, error: e.message }));
    } else {
      const params = { page: p, limit: 15 };
      if (search.trim()) params.search = search.trim();
      if (category && category !== 'all') params.category = category;
      inventoryApi
        .overview(params)
        .then(setData)
        .catch((e) => setData({ items: [], totalPages: 1, error: e.message }));
    }
  };

  useEffect(() => {
    fetchInventory(activeTab, page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, page]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchInventory(activeTab, 1);
  };

  const toggleExpand = (id) => {
    setExpandedProduct(expandedProduct === id ? null : id);
  };

  const stats = data?.stats || {};

  return (
    <div className="admin-page">
      <header className="admin-head">
        <div>
          <div className="admin-badge">
            <Boxes size={13} /> Real-Time Pharmacy Stock
          </div>
          <h1>Medicine Inventory &amp; Batch Management</h1>
          <p className="muted small">
            Monitor real-time pharmacy stock, track individual medicine batches, and stay ahead of low-stock and expiry risks.
          </p>
        </div>
      </header>

      {/* KPI Stats Cards */}
      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-label">Total Medicine SKUs</span>
          <span className="stat-value">{stats.totalProducts ?? '—'}</span>
          <span className="stat-sub">Active pharmacy catalog</span>
        </div>

        <div className="stat-card">
          <span className="stat-label">Total Units in Stock</span>
          <span className="stat-value text-primary">{stats.totalUnits ?? '—'}</span>
          <span className="stat-sub">Across all batches</span>
        </div>

        <div
          className={`stat-card clickable ${activeTab === 'low-stock' ? 'is-active-card' : ''}`}
          onClick={() => {
            setActiveTab('low-stock');
            setPage(1);
          }}
          title="Click to view low stock medicines"
        >
          <span className="stat-label">Low Stock Alerts</span>
          <span className="stat-value text-warn">{stats.lowStockCount ?? '—'}</span>
          <span className="stat-sub">At or below threshold</span>
        </div>

        <div
          className={`stat-card clickable ${activeTab === 'expiring' ? 'is-active-card' : ''}`}
          onClick={() => {
            setActiveTab('expiring');
            setPage(1);
          }}
          title="Click to view expiring batches"
        >
          <span className="stat-label">Expiring Soon (&lt; 90 Days)</span>
          <span className="stat-value text-danger">{stats.expiringBatchesCount ?? '—'}</span>
          <span className="stat-sub">Batches approaching expiry</span>
        </div>

        <div className="stat-card">
          <span className="stat-label">Total Retail Inventory Value</span>
          <span className="stat-value">{stats.totalMrpValue ? `₹${stats.totalMrpValue.toLocaleString('en-IN')}` : '—'}</span>
          <span className="stat-sub">Calculated at MRP</span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="inv-tabs-bar">
        <button
          type="button"
          className={`pill ${activeTab === 'all' ? 'is-active' : ''}`}
          onClick={() => {
            setActiveTab('all');
            setPage(1);
          }}
        >
          <Boxes size={14} /> All Medicine Stock
        </button>

        <button
          type="button"
          className={`pill ${activeTab === 'low-stock' ? 'is-active' : ''}`}
          onClick={() => {
            setActiveTab('low-stock');
            setPage(1);
          }}
        >
          <AlertTriangle size={14} /> Low Stock ({stats.lowStockCount ?? 0})
        </button>

        <button
          type="button"
          className={`pill ${activeTab === 'expiring' ? 'is-active' : ''}`}
          onClick={() => {
            setActiveTab('expiring');
            setPage(1);
          }}
        >
          <Clock size={14} /> Expiring Batches ({stats.expiringBatchesCount ?? 0})
        </button>
      </div>

      {/* Filter / Search input (for All Stock tab) */}
      {activeTab === 'all' && (
        <div className="card inv-filter-card">
          <form onSubmit={handleSearch} className="inv-search-form">
            <div className="inv-search-input-wrap">
              <Search size={16} className="muted" />
              <input
                type="search"
                placeholder="Search medicine name, brand, composition, or HSN code…"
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
                  fetchInventory('all', 1);
                }}
              >
                Clear
              </button>
            )}
          </form>
        </div>
      )}

      {/* Tab 1 & 2: Products & Batches View */}
      {(activeTab === 'all' || activeTab === 'low-stock') && (
        <section className="card">
          {!data && <StateBox loading message="Loading stock inventory…" />}
          {data?.error && <StateBox error={data.error} onRetry={() => fetchInventory(activeTab, page)} />}
          {data && !data.error && data.items.length === 0 && (
            <StateBox empty message="No products match your inventory filter." />
          )}

          {data && !data.error && data.items.length > 0 && (
            <>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th style={{ width: '32px' }} />
                      <th>Medicine Name</th>
                      <th>Category</th>
                      <th>Brand</th>
                      <th>Current Stock</th>
                      <th>Min Threshold</th>
                      <th>Active Batches</th>
                      <th>Earliest Expiry</th>
                      <th>Selling Price</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((p) => {
                      const isExpanded = expandedProduct === p._id;
                      const isLow = p.stock <= (p.lowStockThreshold || 10);
                      return (
                        <>
                          <tr
                            key={p._id}
                            className={`clickable-row ${isExpanded ? 'is-row-expanded' : ''}`}
                            onClick={() => toggleExpand(p._id)}
                          >
                            <td>
                              <button
                                type="button"
                                className="icon-button"
                                aria-label="Toggle batch breakdown"
                              >
                                {isExpanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                              </button>
                            </td>
                            <td>
                              <strong>{p.name}</strong>
                              {p.composition && <div className="muted small">{p.composition}</div>}
                            </td>
                            <td>
                              <span className="badge badge--neutral">{p.category}</span>
                            </td>
                            <td>{p.brand}</td>
                            <td>
                              <strong className={isLow ? 'text-warn' : ''}>{p.stock} units</strong>
                            </td>
                            <td>{p.lowStockThreshold || 10}</td>
                            <td>
                              <span className="badge badge--pill">{p.batches?.length || 0} batch(es)</span>
                            </td>
                            <td>
                              {p.earliestExpiry ? (
                                <span className={p.isExpired ? 'text-danger' : p.isExpiringSoon ? 'text-warn' : ''}>
                                  {dateOnly(p.earliestExpiry)}
                                </span>
                              ) : (
                                '—'
                              )}
                            </td>
                            <td>{rupees(p.price * 100)}</td>
                            <td>
                              {isLow ? (
                                <span className="badge badge--warn">Low Stock</span>
                              ) : p.stock === 0 ? (
                                <span className="badge badge--danger">Out of Stock</span>
                              ) : (
                                <span className="badge badge--success">In Stock</span>
                              )}
                            </td>
                          </tr>

                          {/* Expanded Batch Details */}
                          {isExpanded && (
                            <tr key={`${p._id}-batches`} className="expanded-detail-row">
                              <td colSpan={10} style={{ padding: '0 0 16px 48px', background: '#fafbfc' }}>
                                <div className="inv-batch-breakdown">
                                  <div className="inv-batch-head">
                                    <strong>Batch Breakdown for {p.name}:</strong>
                                    <span className="muted small">Total {p.batches?.length || 0} batch record(s)</span>
                                  </div>
                                  {p.batches && p.batches.length > 0 ? (
                                    <table className="table compact" style={{ background: '#fff', borderRadius: '8px' }}>
                                      <thead>
                                        <tr>
                                          <th>Batch No.</th>
                                          <th>Available Qty</th>
                                          <th>Initial Qty</th>
                                          <th>Expiry Date</th>
                                          <th>Purchase Price</th>
                                          <th>Batch MRP</th>
                                          <th>Supplier</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {p.batches.map((b) => (
                                          <tr key={b._id}>
                                            <td className="mono"><strong>{b.batchNumber}</strong></td>
                                            <td><strong>{b.quantity}</strong> units</td>
                                            <td>{b.quantityReceived || b.quantity} units</td>
                                            <td>{b.expiryDate ? dateOnly(b.expiryDate) : '—'}</td>
                                            <td>{b.purchasePricePaise != null ? rupees(b.purchasePricePaise) : '—'}</td>
                                            <td>{b.mrpPaise != null ? rupees(b.mrpPaise) : '—'}</td>
                                            <td>{b.supplier?.name || '—'}</td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  ) : (
                                    <p className="muted small" style={{ margin: '8px 0' }}>
                                      No batch records logged for this product. Add batches with the bulk product form.
                                    </p>
                                  )}
                                </div>
                              </td>
                            </tr>
                          )}
                        </>
                      );
                    })}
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
      )}

      {/* Tab 3: Expiring Batches View */}
      {activeTab === 'expiring' && (
        <section className="card">
          {!data && <StateBox loading message="Loading expiring batches…" />}
          {data?.error && <StateBox error={data.error} onRetry={() => fetchInventory(activeTab, page)} />}
          {data && !data.error && data.items.length === 0 && (
            <StateBox empty message="Great news! No batches are expiring in the next 90 days." />
          )}

          {data && !data.error && data.items.length > 0 && (
            <>
              <div className="alert alert-warn" style={{ marginBottom: '16px' }}>
                <Clock size={16} />
                <span>
                  The following medicine batches expire within the next 90 days. Plan clearance or supplier returns accordingly.
                </span>
              </div>

              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Medicine Name</th>
                      <th>Batch No.</th>
                      <th>Remaining Qty</th>
                      <th>Expiry Date</th>
                      <th>Days Left</th>
                      <th>Purchase Rate</th>
                      <th>MRP</th>
                      <th>Supplier</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((b) => {
                      const daysLeft = b.expiryDate
                        ? Math.ceil((new Date(b.expiryDate) - new Date()) / (1000 * 60 * 60 * 24))
                        : null;
                      const isExpired = daysLeft !== null && daysLeft <= 0;

                      return (
                        <tr key={b._id}>
                          <td>
                            <strong>{b.product?.name || 'Unknown Product'}</strong>
                            <div className="muted small">{b.product?.brand} · {b.product?.category}</div>
                          </td>
                          <td className="mono"><strong>{b.batchNumber}</strong></td>
                          <td><strong>{b.quantity}</strong> units</td>
                          <td>
                            <strong className={isExpired ? 'text-danger' : 'text-warn'}>
                              {b.expiryDate ? dateOnly(b.expiryDate) : '—'}
                            </strong>
                          </td>
                          <td>
                            {isExpired ? (
                              <span className="badge badge--danger">Expired</span>
                            ) : (
                              <span className="badge badge--warn">{daysLeft} days</span>
                            )}
                          </td>
                          <td>{b.purchasePricePaise != null ? rupees(b.purchasePricePaise) : '—'}</td>
                          <td>{b.mrpPaise != null ? rupees(b.mrpPaise) : '—'}</td>
                          <td>{b.supplier?.name || '—'}</td>
                        </tr>
                      );
                    })}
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
      )}
    </div>
  );
}
