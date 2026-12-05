import { Routes, Route, Navigate } from 'react-router-dom';
import StoreLayout from './layouts/StoreLayout.jsx';
import { RequireAuth, STAFF_ROLES } from './components/common/RouteGuards.jsx';
import HomePage from './pages/HomePage.jsx';
import ProductCataloguePage from './pages/ProductCataloguePage.jsx';
import ProductDetailPage from './pages/ProductDetailPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import AccountPage from './pages/AccountPage.jsx';
import CartPage from './pages/CartPage.jsx';
import CheckoutPage from './pages/CheckoutPage.jsx';
import OrdersPage from './pages/OrdersPage.jsx';
import OrderDetailPage from './pages/OrderDetailPage.jsx';
import PrescriptionsPage from './pages/PrescriptionsPage.jsx';
import ContactPage from './pages/ContactPage.jsx';
import AdminLoginPage from './pages/admin/AdminLoginPage.jsx';
import AdminLayout from './pages/admin/AdminLayout.jsx';
import DashboardPage from './pages/admin/DashboardPage.jsx';
import OrdersAdminPage from './pages/admin/OrdersAdminPage.jsx';
import PaymentsAdminPage from './pages/admin/PaymentsAdminPage.jsx';
import PrescriptionsAdminPage from './pages/admin/PrescriptionsAdminPage.jsx';
import ProductsAdminPage from './pages/admin/ProductsAdminPage.jsx';
import BulkProductsPage from './pages/admin/BulkProductsPage.jsx';
import InvoiceHistoryPage from './pages/admin/InvoiceHistoryPage.jsx';
import InventoryAdminPage from './pages/admin/InventoryAdminPage.jsx';
import SuppliersAdminPage from './pages/admin/SuppliersAdminPage.jsx';
import SettingsAdminPage from './pages/admin/SettingsAdminPage.jsx';
import CategoriesAdminPage from './pages/admin/CategoriesAdminPage.jsx';
import CustomersAdminPage from './pages/admin/CustomersAdminPage.jsx';
import ContactsAdminPage from './pages/admin/ContactsAdminPage.jsx';
import ReportsAdminPage from './pages/admin/ReportsAdminPage.jsx';
import AuditAdminPage from './pages/admin/AuditAdminPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<StoreLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/products" element={<ProductCataloguePage />} />
        <Route path="/products/category/:slug" element={<ProductCataloguePage />} />
        <Route path="/products/:slug" element={<ProductDetailPage />} />
        <Route path="/search" element={<ProductCataloguePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/account" element={<RequireAuth><AccountPage /></RequireAuth>} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<RequireAuth><CheckoutPage /></RequireAuth>} />
        <Route path="/orders" element={<RequireAuth><OrdersPage /></RequireAuth>} />
        <Route path="/orders/:id" element={<RequireAuth><OrderDetailPage /></RequireAuth>} />
        <Route path="/prescriptions" element={<RequireAuth><PrescriptionsPage /></RequireAuth>} />
        <Route path="/prescriptions/upload" element={<RequireAuth><PrescriptionsPage /></RequireAuth>} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>

      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route path="/admin" element={<RequireAuth roles={STAFF_ROLES} loginPath="/admin/login"><AdminLayout /></RequireAuth>}>
        <Route index element={<DashboardPage />} />
        <Route path="products" element={<ProductsAdminPage />} />
        <Route path="categories" element={<CategoriesAdminPage />} />
        <Route path="orders" element={<OrdersAdminPage />} />
        <Route path="customers" element={<CustomersAdminPage />} />
        <Route path="inventory" element={<InventoryAdminPage />} />
        <Route path="products/bulk" element={<RequireAuth roles={['admin']} loginPath="/admin/login"><BulkProductsPage /></RequireAuth>} />
        <Route path="invoices/history" element={<RequireAuth roles={['admin']} loginPath="/admin/login"><InvoiceHistoryPage /></RequireAuth>} />
        <Route path="invoices" element={<Navigate to="/admin/invoices/history" replace />} />
        <Route path="suppliers" element={<SuppliersAdminPage />} />
        <Route path="settings" element={<SettingsAdminPage />} />

        {/* Additional staff routes */}
        <Route path="payments" element={<PaymentsAdminPage />} />
        <Route path="prescriptions" element={<PrescriptionsAdminPage />} />
        <Route path="contacts" element={<ContactsAdminPage />} />
        <Route path="reports" element={<ReportsAdminPage />} />
        <Route path="audit" element={<RequireAuth roles={['admin']} loginPath="/admin/login"><AuditAdminPage /></RequireAuth>} />
      </Route>
    </Routes>
  );
}
