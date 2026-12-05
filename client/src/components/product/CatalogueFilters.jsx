import { useEffect, useMemo, useState } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';

const DISCOUNT_OPTIONS = [
  { value: '', label: 'Any discount' },
  { value: '10', label: '10% or more' },
  { value: '25', label: '25% or more' },
  { value: '50', label: '50% or more' },
];

const RX_OPTIONS = [
  { value: 'all', label: 'All products' },
  { value: 'required', label: 'Prescription required' },
  { value: 'otc', label: 'Over the counter' },
];

export default function CatalogueFilters({ filters, onChange, onClear, brands, brandsError }) {
  const [brandSearch, setBrandSearch] = useState('');
  const selectedBrands = filters.brand ? filters.brand.split(',') : [];

  const visibleBrands = useMemo(
    () => brands.filter((b) => b.toLowerCase().includes(brandSearch.trim().toLowerCase())),
    [brands, brandSearch]
  );

  const toggleBrand = (brand) => {
    const next = selectedBrands.includes(brand)
      ? selectedBrands.filter((b) => b !== brand)
      : [...selectedBrands, brand];
    onChange({ brand: next.join(',') });
  };

  return (
    <aside className="catalogue-sidebar" aria-label="Product filters">
      <div className="sidebar-head">
        <span className="sidebar-title"><SlidersHorizontal size={15} aria-hidden="true" /> Filters</span>
        <button type="button" className="link-button" onClick={onClear}>Clear all</button>
      </div>

      <label className="toggle-row">
        <span>Quick delivery only</span>
        <input type="checkbox" checked={filters.quickDelivery === '1'} onChange={(e) => onChange({ quickDelivery: e.target.checked ? '1' : '' })} />
      </label>

      <label className="toggle-row">
        <span>In stock only</span>
        <input type="checkbox" checked={filters.inStock === '1'} onChange={(e) => onChange({ inStock: e.target.checked ? '1' : '' })} />
      </label>

      <fieldset className="filter-group">
        <legend className="filter-label">Prescription requirement</legend>
        {RX_OPTIONS.map((opt) => (
          <label key={opt.value} className="radio-row">
            <input type="radio" name="rx" value={opt.value} checked={(filters.rx || 'all') === opt.value} onChange={() => onChange({ rx: opt.value })} />
            <span>{opt.label}</span>
          </label>
        ))}
      </fieldset>

      <fieldset className="filter-group">
        <legend className="filter-label">Price range (₹)</legend>
        <div className="price-inputs">
          <input type="number" min="0" inputMode="numeric" placeholder="Min" aria-label="Minimum price" value={filters.priceMin || ''} onChange={(e) => onChange({ priceMin: e.target.value })} />
          <span aria-hidden="true">–</span>
          <input type="number" min="0" inputMode="numeric" placeholder="Max" aria-label="Maximum price" value={filters.priceMax || ''} onChange={(e) => onChange({ priceMax: e.target.value })} />
        </div>
      </fieldset>

      <fieldset className="filter-group">
        <legend className="filter-label">Discount</legend>
        {DISCOUNT_OPTIONS.map((opt) => (
          <label key={opt.label} className="radio-row">
            <input type="radio" name="discount" value={opt.value} checked={(filters.minDiscount || '') === opt.value} onChange={() => onChange({ minDiscount: opt.value })} />
            <span>{opt.label}</span>
          </label>
        ))}
      </fieldset>

      <fieldset className="filter-group">
        <legend className="filter-label">Manufacturer / brand</legend>
        <div className="brand-search">
          <Search size={12} aria-hidden="true" />
          <input type="search" placeholder="Search brands..." aria-label="Search brands" value={brandSearch} onChange={(e) => setBrandSearch(e.target.value)} />
        </div>
        {brandsError && <p className="filter-error">Brands could not be loaded.</p>}
        <div className="brand-list">
          {visibleBrands.map((brand) => (
            <label key={brand} className="checkbox-row">
              <input type="checkbox" checked={selectedBrands.includes(brand)} onChange={() => toggleBrand(brand)} />
              <span>{brand}</span>
            </label>
          ))}
          {!brandsError && visibleBrands.length === 0 && <p className="filter-empty">No brands match.</p>}
        </div>
      </fieldset>
    </aside>
  );
}
