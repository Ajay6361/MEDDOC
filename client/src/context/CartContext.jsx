import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { cartApi } from '../api/endpoints.js';
import { useAuth } from './AuthContext.jsx';

const CartContext = createContext(null);

// Cart state comes from the server. Local state is only a cache of the last server response.
export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState(null);

  const refresh = useCallback(async () => {
    if (!user) { setCart(null); return null; }
    const c = await cartApi.get();
    setCart(c);
    return c;
  }, [user]);

  useEffect(() => { refresh().catch(() => setCart(null)); }, [refresh]);

  const run = useCallback(async (fn) => {
    const c = await fn();
    setCart(c);
    return c;
  }, []);

  const value = useMemo(() => {
    const count = cart ? cart.lines.filter((l) => !l.removed).reduce((n, l) => n + l.qty, 0) : 0;
    return {
      cart,
      count,
      refresh,
      add: (productId, qty = 1) => run(() => cartApi.add(productId, qty)),
      update: (productId, qty) => run(() => cartApi.update(productId, qty)),
      remove: (productId) => run(() => cartApi.remove(productId)),
    };
  }, [cart, refresh, run]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
