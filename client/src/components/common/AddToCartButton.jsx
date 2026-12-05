import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ShoppingBag, Check } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';

export default function AddToCartButton({ productId, inStock, className = 'btn btn--primary btn--block', size = 14 }) {
  const { user } = useAuth();
  const { add } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [state, setState] = useState('idle'); // idle | busy | added | error
  const [error, setError] = useState('');

  if (!inStock) {
    return <button type="button" className={className} disabled>Out of stock</button>;
  }

  const onClick = async () => {
    if (!user) {
      return navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`);
    }
    setState('busy');
    setError('');
    try {
      await add(productId, 1);
      setState('added');
      setTimeout(() => setState('idle'), 1800);
    } catch (err) {
      setError(err.message);
      setState('error');
    }
  };

  return (
    <>
      <button type="button" className={className} onClick={onClick} disabled={state === 'busy'}>
        {state === 'added' ? <><Check size={size} aria-hidden="true" /> Added to cart</> : <><ShoppingBag size={size} aria-hidden="true" /> {state === 'busy' ? 'Adding...' : 'Add to cart'}</>}
      </button>
      {state === 'error' && <p className="inline-error" role="alert">{error}</p>}
    </>
  );
}
