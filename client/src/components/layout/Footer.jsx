import { Link } from 'react-router-dom';
import { Sparkles, FileBadge, Building2, Phone, Mail, Clock, Lock } from 'lucide-react';

// Business details below are placeholders from the Figma design. Replace with verified values before launch.
const CATEGORIES = [
  { label: 'Medicines', to: '/products?category=medicines', accent: true },
  { label: 'Health Products', to: '/products?category=health-products' },
  { label: 'Lab Tests', to: '/lab-tests' },
  { label: 'Personal Care', to: '/products?category=personal-care' },
  { label: 'Diabetes Care', to: '/products?category=diabetes-care' },
];

const POLICIES = [
  { label: 'Privacy Policy', to: '/policies/privacy' },
  { label: 'Prescription Policy', to: '/policies/prescription' },
  { label: 'Returns & Refunds', to: '/policies/returns' },
  { label: 'Terms & Conditions', to: '/policies/terms' },
  { label: 'Shipping & SLAs', to: '/policies/shipping' },
];

const PAYMENT_PARTNERS = ['Razorpay', 'UPI', 'NetBanking', 'Cards'];

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-container">
        <div className="footer-grid">
          <div className="footer-brand">
            <div className="footer-logo-row">
              <span className="footer-logo" aria-hidden="true"><Sparkles size={18} /></span>
              <span className="footer-brand-name">Med-Doc</span>
            </div>
            <p className="footer-about">
              Authoritative, modern pharmaceutical care platform bridging clinical rigor and instant doorstep delivery across India. Verified medicines backed by expert consultations.
            </p>
            <p className="footer-legal"><FileBadge size={13} aria-hidden="true" /> Drug License: <strong>DL-28491/2024 &amp; DL-28492/2024</strong></p>
          </div>

          <div className="footer-col">
            <h4>Categories</h4>
            <ul>
              {CATEGORIES.map((c) => (
                <li key={c.label}><Link to={c.to} className={c.accent ? 'is-accent' : ''}>{c.label}</Link></li>
              ))}
            </ul>
          </div>

          <div className="footer-col">
            <h4>Policies &amp; Care</h4>
            <ul>
              {POLICIES.map((p) => (
                <li key={p.label}><Link to={p.to}>{p.label}</Link></li>
              ))}
            </ul>
          </div>

          <div className="footer-col">
            <h4>Helpline &amp; Support</h4>
            <ul className="footer-contact">
              <li><Phone size={12} aria-hidden="true" /> <a href="tel:9994873891">9994873891</a></li>
               <li><Phone size={12} aria-hidden="true" /> <a href="tel:6381616933">6381616933</a></li>
              <li><Mail size={12} aria-hidden="true" /> <a href="mailto:care@meddocpharmacy.in">care@meddocpharmacy.in</a></li>
             
            </ul>
            <p className="payment-label">Payment Partners</p>
            <div className="payment-chips">
              {PAYMENT_PARTNERS.map((p) => <span key={p} className="payment-chip">{p}</span>)}
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <p>                     © 2024 Med-Doc Pharmacy Pvt Ltd. All rights reserved. Complies with Drugs and Cosmetics Act, 1940.</p>
        </div>
      </div>
    </footer>
  );
}
