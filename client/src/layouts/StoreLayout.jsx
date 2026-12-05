import { Outlet } from 'react-router-dom';
import Header from '../components/layout/Header.jsx';
import Footer from '../components/layout/Footer.jsx';

export default function StoreLayout() {
  return (
    <div className="store-layout">
      <Header />
      <Outlet />
      <Footer />
    </div>
  );
}
