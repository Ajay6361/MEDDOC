import { Link } from 'react-router-dom';
import { Pill, Truck, FileText, Percent, CheckCircle2, XCircle } from 'lucide-react';
import AddToCartButton from '../common/AddToCartButton.jsx';

const rupees = (n) => `₹${Number(n).toLocaleString('en-IN')}`;

export default function ProductCard({ product }) {
  const { _id, name, slug, brand, composition, packSize, price, mrp, discountPercent, requiresPrescription, quickDelivery, inStock, imageUrl } = product;

  return (
    <article className="product-card">
      <div className="product-card-badges">
        {requiresPrescription ? (
          <span className="badge badge-rx"><FileText size={10} aria-hidden="true" /> Rx required</span>
        ) : (
          <span className="badge badge-otc">OTC</span>
        )}
        {discountPercent > 0 && (
          <span className="badge badge-discount"><Percent size={10} aria-hidden="true" />{discountPercent}% off</span>
        )}
      </div>

      <Link to={`/products/${slug}`} className="product-card-image" aria-label={`View ${name}`}>
        {imageUrl ? <img src={imageUrl} alt={name} loading="lazy" /> : <Pill size={40} aria-hidden="true" />}
      </Link>

      <p className="product-card-brand">{brand}</p>
      <Link to={`/products/${slug}`} className="product-card-name">{name}</Link>
      {composition && <p className="product-card-composition">{composition}</p>}
      {packSize && <p className="product-card-pack"><Truck size={11} aria-hidden="true" className={quickDelivery ? 'is-fast' : 'is-muted'} /> {packSize}{quickDelivery ? ' · Quick delivery' : ''}</p>}

      <div className="product-card-footer">
        <div className="product-price">
          <span className="price-current">{rupees(price)}</span>
          {mrp > price && <span className="price-mrp">{rupees(mrp)}</span>}
        </div>
        <span className={`stock-status ${inStock ? 'is-in' : 'is-out'}`}>
          {inStock ? <><CheckCircle2 size={11} aria-hidden="true" /> In stock</> : <><XCircle size={11} aria-hidden="true" /> Out of stock</>}
        </span>
      </div>

      {requiresPrescription && (
        <Link to={`/prescriptions?for=${encodeURIComponent(slug)}`} className="btn btn--secondary btn--block">
          <FileText size={14} aria-hidden="true" /> Upload prescription
        </Link>
      )}
      <AddToCartButton productId={_id} inStock={inStock} />
    </article>
  );
}
