import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams, useParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, AlertTriangle, PackageSearch, Stethoscope, RefreshCw } from 'lucide-react';
import { getProducts, getBrands } from '../api/products.js';
import CatalogueFilters from '../components/product/CatalogueFilters.jsx';
import ProductCard from '../components/product/ProductCard.jsx';

const FILTER_KEYS = ['q', 'category', 'brand', 'rx', 'priceMin', 'priceMax', 'minDiscount', 'quickDelivery', 'inStock'];
const SORT_LABELS = {
  relevance: 'Relevance',
  price_asc: 'Price: low to high',
  price_desc: 'Price: high to low',
  discount_desc: 'Biggest discount',
  newest: 'Newest',
};

const CATEGORY_TITLES = {
  medicines: 'Medicines',
  'health-products': 'Health Products',
  'personal-care': 'Personal Care',
  'diabetes-care': 'Diabetes Care',
  'baby-care': 'Baby Care',
  ayurveda: 'Ayurveda',
};

export default function ProductCataloguePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { slug: pathCategory } = useParams();

  const [data, setData] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [brands, setBrands] = useState([]);
  const [brandsError, setBrandsError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // All filter state lives in the URL, so filtered views can be shared and reloaded.
  const filters = useMemo(() => {
    const obj = Object.fromEntries(FILTER_KEYS.map((k) => [k, searchParams.get(k) || '']));
    if (!obj.category && pathCategory) obj.category = pathCategory;
    return obj;
  }, [searchParams, pathCategory]);

  const sort = searchParams.get('sort') || 'relevance';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const updateFilters = useCallback((changes) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(changes).forEach(([k, v]) => {
        if (v === '' || v === undefined || v === null) next.delete(k);
        else next.set(k, String(v));
      });
      next.delete('page'); // any filter change returns to the first page
      return next;
    });
  }, [setSearchParams]);

  const clearFilters = () => {
    setSearchParams((prev) => {
      const next = new URLSearchParams();
      if (prev.get('category')) next.set('category', prev.get('category'));
      if (prev.get('q')) next.set('q', prev.get('q'));
      return next;
    });
  };

  // Load the brand list once for the sidebar.
  useEffect(() => {
    getBrands()
      .then(setBrands)
      .catch(() => setBrandsError(true));
  }, []);

  // Fetch products whenever the URL changes.
  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    const params = { ...filters, sort, page, limit: 12 };
    Object.keys(params).forEach((k) => { if (params[k] === '') delete params[k]; });
    getProducts(params)
      .then((res) => { if (!cancelled) { setData(res); setStatus('ready'); } })
      .catch(() => { if (!cancelled) setStatus('error'); });
    return () => { cancelled = true; };
  }, [filters, sort, page, reloadKey]);

  const setPage = (p) => setSearchParams((prev) => {
    const next = new URLSearchParams(prev);
    if (p <= 1) next.delete('page'); else next.set('page', String(p));
    return next;
  });

  const heading = CATEGORY_TITLES[filters.category] || 'Medicines & Healthcare Search';
  const hasFilters = FILTER_KEYS.some((k) => filters[k] && k !== 'category');

  return (
    <main className="catalogue-page">
      <div className="catalogue-container">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <a href="/">Home</a><span>/</span>
          <a href="/products">Medicines</a>
          {filters.category && <><span>/</span><span>{heading}</span></>}
        </nav>

        <header className="catalogue-header">
          <div>
            <h1>{heading}</h1>
            <p>Verified prescription medications, continuous glucose monitors, test strips, and dietary substitutes.</p>
          </div>
          <span className="rx-notice"><Stethoscope size={13} aria-hidden="true" /> Prescription items are verified by a pharmacist before dispatch</span>
        </header>

        <div className="catalogue-layout">
          <CatalogueFilters
            filters={filters}
            onChange={updateFilters}
            onClear={clearFilters}
            brands={brands}
            brandsError={brandsError}
          />

          <section className="catalogue-results" aria-live="polite">
            <div className="results-bar">
              <p className="results-count">
                {status === 'ready' && data && <>Showing <strong>{data.items.length}</strong> of <strong>{data.total}</strong> products</>}
                {status === 'loading' && 'Loading products...'}
              </p>
              <label className="sort-control">
                <span>Sort by</span>
                <select value={sort} onChange={(e) => updateFilters({ sort: e.target.value === 'relevance' ? '' : e.target.value })}>
                  {Object.entries(SORT_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
            </div>

            {status === 'loading' && (
              <div className="product-grid" aria-busy="true">
                {Array.from({ length: 6 }).map((_, i) => <div key={i} className="product-card-skeleton" />)}
              </div>
            )}

            {status === 'error' && (
              <div className="state-box state-error" role="alert">
                <AlertTriangle size={22} aria-hidden="true" />
                <p>We couldn't load products right now.</p>
                <button type="button" className="btn btn--secondary" onClick={() => setReloadKey((k) => k + 1)}>
                  <RefreshCw size={14} aria-hidden="true" /> Try again
                </button>
              </div>
            )}

            {status === 'ready' && data && data.items.length === 0 && (
              <div className="state-box">
                <PackageSearch size={22} aria-hidden="true" />
                <p>No products match these filters.</p>
                {hasFilters && <button type="button" className="btn btn--secondary" onClick={clearFilters}>Clear filters</button>}
              </div>
            )}

            {status === 'ready' && data && data.items.length > 0 && (
              <>
                <div className="product-grid">
                  {data.items.map((p) => <ProductCard key={p.slug} product={p} />)}
                </div>
                {data.totalPages > 1 && (
                  <nav className="pagination" aria-label="Pagination">
                    <button type="button" className="page-btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                      <ChevronLeft size={14} aria-hidden="true" /> Previous
                    </button>
                    <span className="page-indicator">Page {page} of {data.totalPages}</span>
                    <button type="button" className="page-btn" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>
                      Next <ChevronRight size={14} aria-hidden="true" />
                    </button>
                  </nav>
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
