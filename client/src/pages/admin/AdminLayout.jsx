import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Pill,
  Tags,
  ShoppingBag,
  Users,
  Boxes,
  ScanLine,
  Building2,
  History,
  Settings,
  CreditCard,
  FileText,
  MessageSquare,
  BarChart3,
  ScrollText,
  LogOut,
  Store,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

// Core 10 navigation items requested
const MAIN_LINKS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Pill },
  { to: '/admin/categories', label: 'Categories', icon: Tags },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { to: '/admin/products/bulk', label: 'Bulk add products', icon: Pill, adminOnly: true },
  { to: '/admin/suppliers', label: 'Suppliers', icon: Building2 },
  { to: '/admin/invoices/history', label: 'Invoice History', icon: History, adminOnly: true },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

// Additional staff management links
const EXTRA_LINKS = [
  { to: '/admin/prescriptions', label: 'Prescriptions', icon: FileText },
  { to: '/admin/payments', label: 'Payments & refunds', icon: CreditCard },
  { to: '/admin/contacts', label: 'Messages', icon: MessageSquare },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
  { to: '/admin/audit', label: 'Audit log', icon: ScrollText, adminOnly: true },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const onLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar" aria-label="Admin navigation">
        <div className="admin-brand">
          <Store size={20} aria-hidden="true" />
          <span>MedDoc Admin</span>
        </div>

        <nav>
          {MAIN_LINKS.filter((l) => !l.adminOnly || user?.role === 'admin').map(
            ({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) => `admin-link ${isActive ? 'is-active' : ''}`}
              >
                <Icon size={16} aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            )
          )}

          <div className="admin-nav-divider" />

          {EXTRA_LINKS.filter((l) => !l.adminOnly || user?.role === 'admin').map(
            ({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) => `admin-link admin-link--secondary ${isActive ? 'is-active' : ''}`}
              >
                <Icon size={15} aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            )
          )}
        </nav>

        <div className="admin-user">
          <div>
            <strong>{user?.name}</strong>
            <small className="muted" style={{ display: 'block' }}>{user?.role}</small>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onLogout}
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <Outlet />
      </div>
    </div>
  );
}
