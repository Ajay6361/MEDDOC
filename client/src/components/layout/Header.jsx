import { Link, useNavigate, useLocation } from 'react-router-dom';
import { MapPin, Headset, Upload, Search, Menu, User, Heart, ShoppingBag, Smartphone, ChevronDown, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';

// Placeholder values copied from the Figma design. Replace with live data before launch.
const DEFAULT_PINCODE = '400001';
const HELPLINE = '1800-123-4567';

const NAV_LINKS = [
  { label: 'Medicines', to: '/products?category=medicines' },
  { label: 'Health Products', to: '/products?category=health-products' },
  { label: 'Lab Tests', to: '/lab-tests' },
  { label: 'Personal Care', to: '/products?category=personal-care' },
  { label: 'Baby Care', to: '/products?category=baby-care' },
  { label: 'Diabetes Care', to: '/products?category=diabetes-care' },
  { label: 'Ayurveda', to: '/products?category=ayurveda' },
  { label: 'Offers & Deals', to: '/offers', accent: true },
];

export default function Header() {
  const navigate = useNavigate();
  const location = useLocation();

  // A category link is active only when its page and its category both match the current URL.
  const isLinkActive = (to) => {
    const [path, queryString = ''] = to.split('?');
    if (location.pathname !== path) return false;
    const wanted = new URLSearchParams(queryString).get('category');
    if (wanted === null) return true;
    return new URLSearchParams(location.search).get('category') === wanted;
  };
  const { user } = useAuth();
  const { count: cartCount } = useCart();
  const wishlistCount = 0; // Wishlist is not part of this release.
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  const onSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/products');
  };

  return (
    <header className="site-header">
      

      <div className="header-main">
        <div className="header-container header-main-row">
          <Link to="/" className="brand" aria-label="MedDoc Pharmacy home">
            <span className="brand-logo" aria-hidden="true">
              <Sparkles size={18} />
            </span>
            <span className="brand-text">
              <span className="brand-name">Med-Doc</span>
            </span>
          </Link>

          <form className="search-bar" role="search" onSubmit={onSearch}>
            <button type="button" className="search-category" aria-label="Browse all categories">
              <Menu size={13} aria-hidden="true" />
              <span>All Categories</span>
              <ChevronDown size={12} aria-hidden="true" />
            </button>
            <span className="search-divider" aria-hidden="true" />
            <Search size={14} className="search-icon" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search medicines, health products, OTC, brands..."
              aria-label="Search medicines and health products"
            />
            <button type="submit" className="search-submit">Search</button>
          </form>

          <div className="header-actions">
            <Link to={user ? '/account' : '/login'} className="action-account">
              <span className="action-icon-circle"><User size={14} aria-hidden="true" /></span>
              <span className="action-text">
                <span className="action-small">{user ? `Hello, ${user.name.split(' ')[0]}` : 'Hello, Sign In'}</span>
                <span className="action-label">My Account</span>
              </span>
            </Link>
            <Link to="/wishlist" className="action-wishlist">
              <span className="wishlist-icon-wrap">
                <Heart size={20} aria-hidden="true" />
                {wishlistCount > 0 && <span className="count-dot">{wishlistCount}</span>}
              </span>
              <span className="action-label">Wishlist</span>
            </Link>
            <Link to="/cart" className="cart-button">
              <ShoppingBag size={16} aria-hidden="true" />
              <span>Cart</span>
              <span className="cart-count">{cartCount}</span>
            </Link>
            <button type="button" className="menu-toggle" aria-label="Open menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((v) => !v)}>
              <Menu size={20} />
            </button>
          </div>
        </div>
      </div>

      <nav className={`header-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Main categories">
        <div className="header-container header-nav-row">
          <ul className="nav-list">
            {NAV_LINKS.map((link, i) => (
              <li key={link.label}>
                <Link
                    to={link.to}
                    className={`nav-link ${isLinkActive(link.to) ? 'is-active' : ''} ${link.accent ? 'is-accent' : ''}`}
                    aria-current={isLinkActive(link.to) ? 'page' : undefined}
                    onClick={() => setMenuOpen(false)}
                  >
                    {link.label}
                  </Link>
              </li>
            ))}
          </ul>
          
        </div>
      </nav>
    </header>
  );
}
