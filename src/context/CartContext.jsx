import { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { useAuth } from './AuthContext';
import * as cartApi from '../api/cartApi';

const LS_KEY = 'pinz_cart';
const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) {
      const stored = localStorage.getItem(LS_KEY);
      setCartItems(stored ? JSON.parse(stored) : []);
      return;
    }

    const loadBackendCart = async () => {
      const stored = localStorage.getItem(LS_KEY);
      if (stored) {
        const localItems = JSON.parse(stored);
        const failedItems = [];
        for (const item of localItems) {
          try { await cartApi.addItemToCart(item.pin_id, item.quantity); } catch (e) { failedItems.push(item); }
        }
        if (failedItems.length > 0) {
          localStorage.setItem(LS_KEY, JSON.stringify(failedItems));
        } else {
          localStorage.removeItem(LS_KEY);
        }
      }

      setLoading(true);
      try {
        const result = await cartApi.fetchCart();
        setCartItems(result.data?.items || []);
      } catch (error) {
        console.error('Failed to load cart:', error.message);
      } finally {
        setLoading(false);
      }
    };
    loadBackendCart();
  }, [user]);

  const addToCart = async (item, quantity = 1) => {
    const pinId = typeof item === 'object' ? item.id : item;

    if (!user) {
      const stored = JSON.parse(localStorage.getItem(LS_KEY) || '[]');
      const idx = stored.findIndex((i) => i.pin_id === pinId);
      if (idx >= 0) {
        stored[idx].quantity += quantity;
        stored[idx].item_total = stored[idx].price * stored[idx].quantity;
      } else {
        const pinObj = typeof item === 'object' ? item : {};
        stored.push({
          pin_id: pinId,
          quantity,
          label: pinObj.label || `Pin #${pinId}`,
          price: pinObj.price || 0,
          thumbnail: pinObj.thumbnail || '',
          item_total: (pinObj.price || 0) * quantity,
        });
      }
      localStorage.setItem(LS_KEY, JSON.stringify(stored));
      setCartItems(stored);
      return { success: true };
    }

    try {
      await cartApi.addItemToCart(pinId, quantity);
      await refreshCart();
      return { success: true };
    } catch (error) {
      return { success: false, message: error.response?.data?.message || 'Failed to add item.' };
    }
  };

  const updateQuantity = async (pinId, targetQuantity) => {
    if (targetQuantity <= 0) return removeFromCart(pinId);

    if (!user) {
      const stored = JSON.parse(localStorage.getItem(LS_KEY) || '[]');
      const updated = stored.map((i) =>
        i.pin_id === pinId ? { ...i, quantity: targetQuantity, item_total: i.price * targetQuantity } : i
      );
      localStorage.setItem(LS_KEY, JSON.stringify(updated));
      setCartItems(updated);
      return;
    }

    try {
      await cartApi.updateItemQuantity(pinId, targetQuantity);
      setCartItems((prev) =>
        prev.map((i) =>
          i.pin_id === pinId ? { ...i, quantity: targetQuantity, item_total: i.price * targetQuantity } : i
        )
      );
    } catch (error) {
      console.error('Failed to update quantity:', error.message);
    }
  };

  const removeFromCart = async (pinId) => {
    if (!user) {
      const stored = JSON.parse(localStorage.getItem(LS_KEY) || '[]');
      const filtered = stored.filter((i) => i.pin_id !== pinId);
      localStorage.setItem(LS_KEY, JSON.stringify(filtered));
      setCartItems(filtered);
      return;
    }

    try {
      await cartApi.removeItemFromCart(pinId);
      setCartItems((prev) => prev.filter((i) => i.pin_id !== pinId));
    } catch (error) {
      console.error('Failed to remove item:', error.message);
    }
  };

  const clearCart = async () => {
    if (!user) {
      localStorage.removeItem(LS_KEY);
      setCartItems([]);
      return;
    }

    try {
      await cartApi.clearUserCart();
      setCartItems([]);
    } catch (error) {
      console.error('Failed to clear cart:', error.message);
    }
  };

  const refreshCart = async () => {
    try {
      const result = await cartApi.fetchCart();
      setCartItems(result.data?.items || []);
    } catch (error) {
      console.error('Failed to refresh cart:', error.message);
    }
  };

  const getCartCount = () => cartItems.reduce((acc, i) => acc + i.quantity, 0);
  const getCartTotal = () => {
    const totalQty = cartItems.reduce((acc, i) => acc + i.quantity, 0);
    return Math.floor(totalQty / 2) * 5 + (totalQty % 2) * 3;
  };

  const cartCount = useMemo(() => getCartCount(), [cartItems]);
  const cartTotal = useMemo(() => getCartTotal(), [cartItems]);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        loading,
        cartCount,
        cartTotal,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        getCartCount,
        getCartTotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
