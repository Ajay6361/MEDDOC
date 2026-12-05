import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import AddToCartButton from '../components/common/AddToCartButton.jsx';
import { Pill, FileText, Truck, CheckCircle2, XCircle, AlertTriangle, RefreshCw, ShieldCheck, Stethoscope } from 'lucide-react';
import { getProduct } from '../api/products.js';

const rupees = (n) => `₹${Number(n).toLocaleString('en-IN')}`;

export default function ProductDetailPage() {
  const { slug } = useParams();
  const [product, setProduct] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | notfound | error
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    getProduct(slug)
      .then((p) => { if (!cancelled) { setProduct(p); setStatus('ready'); } })
      .catch((err) => {
        if (cancelled) return;
        setStatus(err.status === 404 ? 'notfound' : 'error');
      });
    return () => { cancelled = true; };
  }, [slug, reloadKey]);

  if (status === 'loading') {
    return (
      <main className="detail-page">
        <div className="detail-container">
          <div className="detail-skeleton" aria-busy="true" />
        </div>
      </main>
    );
  }

  if (status === 'notfound') {
    return (
      <main className="detail-page">
        <div className="detail-container">
          <div className="state-box">
            <Pill size={22} aria-hidden="true" />
            <p>We couldn't find that product. It may have been removed or renamed.</p>
            <Link to="/products" className="btn btn--secondary">Browse medicines</Link>
          </div>
        </div>
      </main>
    );
  }

  if (status === 'error') {
    return (
      <main className="detail-page">
        <div className="detail-container">
          <div className="state-box state-error" role="alert">
            <AlertTriangle size={22} aria-hidden="true" />
            <p>We couldn't load this product right now.</p>
            <button type="button" className="btn btn--secondary" onClick={() => setReloadKey((k) => k + 1)}>
              <RefreshCw size={14} aria-hidden="true" /> Try again
            </button>
          </div>
        </div>
      </main>
    );
  }

  const { _id, name, brand, category, composition, packSize, description, price, mrp, discountPercent, requiresPrescription, quickDelivery, inStock, imageUrl } = product;

  return (
    <main className="detail-page">
      <div className="detail-container">
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <Link to="/">Home</Link><span>/</span>
          <Link to="/products">Medicines</Link>
          {category && <><span>/</span><Link to={`/products?category=${encodeURIComponent(category)}`}>{category.replace(/-/g, ' ')}</Link></>}
          <span>/</span><span className="breadcrumb-current">{name}</span>
        </nav>

        <div className="detail-layout">
          <div className="detail-visual">
            {imageUrl ? <img src={imageUrl} alt={name} /> : <Pill size={72} aria-hidden="true" />}
          </div>

          <section className="detail-info" aria-labelledby="product-name">
            <div className="detail-badges">
              {requiresPrescription ? (
                <span className="badge badge-rx"><FileText size={10} aria-hidden="true" /> Prescription required</span>
              ) : (
                <span className="badge badge-otc">Over the counter</span>
              )}
              {discountPercent > 0 && <span className="badge badge-discount">{discountPercent}% off</span>}
            </div>

            <p className="detail-brand">{brand}</p>
            <h1 id="product-name">{name}</h1>
            {composition && <p className="detail-composition">{composition}</p>}

            <div className="detail-price">
              <span className="detail-price-current">{rupees(price)}</span>
              {mrp > price && <span className="detail-price-mrp">MRP {rupees(mrp)}</span>}
            </div>

            <ul className="detail-meta">
              {packSize && <li><Pill size={14} aria-hidden="true" /> {packSize}</li>}
              <li className={inStock ? 'is-in' : 'is-out'}>
                {inStock ? <><CheckCircle2 size={14} aria-hidden="true" /> In stock</> : <><XCircle size={14} aria-hidden="true" /> Currently out of stock</>}
              </li>
              {quickDelivery && <li className="is-in"><Truck size={14} aria-hidden="true" /> Quick delivery available</li>}
            </ul>

            {requiresPrescription && (
              <div className="rx-callout">
                <Stethoscope size={16} aria-hidden="true" />
                <p>This medicine needs a valid prescription. A licensed pharmacist verifies it before the order is dispatched.</p>
              </div>
            )}

            <div className="detail-cart-wrap">
              {requiresPrescription && (
                <Link to={`/prescriptions?for=${encodeURIComponent(slug)}`} className="btn btn--secondary detail-cart">
                  <FileText size={16} aria-hidden="true" /> Upload prescription for this medicine
                </Link>
              )}
              <AddToCartButton productId={_id} inStock={inStock} className="btn btn--primary detail-cart" />
            </div>
            <p className="detail-note"><ShieldCheck size={12} aria-hidden="true" /> Genuine, batch-coded stock from authorised suppliers.</p>

            {description && (
              <div className="detail-description">
                <h2>About this medicine</h2>
                <p>{description}</p>
              </div>
            )}
          </section>
        </div>

        <p className="detail-disclaimer">Information here is for reference only. Follow your doctor's advice and read the label before use.</p>
        <div className="detail-back"><Link to="/products" className="link-button">← Back to all medicines</Link></div>
      </div>
    </main>
  );
}
