import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);
const STORAGE_KEY = 'nour_cart_v1';

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const value = useMemo(() => {
    const add = (product, qty = 1) => {
      setItems((current) => {
        const existing = current.find((item) => item.id === product.id);
        const max = Math.max(1, product.stock || 1);
        if (existing) {
          return current.map((item) =>
            item.id === product.id ? { ...item, qty: Math.min(max, item.qty + qty) } : item
          );
        }
        return [
          ...current,
          {
            id: product.id,
            name: product.name,
            slug: product.slug,
            price: product.price,
            image_url: product.image_url,
            stock: product.stock,
            qty: Math.min(max, qty)
          }
        ];
      });
    };
    const setQty = (id, qty) =>
      setItems((current) =>
        current.map((item) =>
          item.id === id ? { ...item, qty: Math.max(1, Math.min(item.stock || 1, qty)) } : item
        )
      );
    const remove = (id) => setItems((current) => current.filter((item) => item.id !== id));
    const clear = () => setItems([]);
    const count = items.reduce((sum, item) => sum + item.qty, 0);
    const subtotal = items.reduce((sum, item) => sum + item.qty * item.price, 0);
    return { items, add, setQty, remove, clear, count, subtotal };
  }, [items]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
};
