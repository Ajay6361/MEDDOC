import { useNavigate } from 'react-router-dom';
import HeroSection from '../components/home/HeroSection.jsx';

export default function HomePage() {
  const navigate = useNavigate();
  return (
    <main className="page-container">
      <HeroSection
        onShopClick={() => navigate('/products')}
        onExploreClick={() => navigate('/products?category=health-products')}
        onUploadClick={() => navigate('/prescriptions/upload')}
      />
      {/* Remaining homepage sections (categories, featured products, trust, FAQ, checkup banner) follow in the next pass. */}
    </main>
  );
}
