import { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { useAuth } from './AuthContext';
import * as cartApi from '../api/cartApi';
import XPToast from '../components/XPToast';

const LS_KEY = 'pinz_cart';
const CartContext = createContext(null);

// Dedupe by pin_id, preferring the server copy for items that exist there
// and keeping any local (un-synced) leftovers visible.
const mergeCartItems = (serverItems, localItems) => {
  const byId = new Map();
  for (const item of serverItems) byId.set(item.pin_id, item);
  for (const item of localItems) {
    if (!byId.has(item.pin_id)) byId.set(item.pin_id, item);
  }
  return Array.from(byId.values());
};

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [cartToast, setCartToast] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) {
      const id = setTimeout(() => {
        const stored = localStorage.getItem(LS_KEY);
        setCartItems(stored ? JSON.parse(stored) : []);
      }, 0);
      return () => clearTimeout(id);
    }

    const loadBackendCart = async () => {
      // Migration: push any locally saved (pre-login) items to the backend.
      // Items that fail stay in LS and are merged back into view below so a
      // transient network/backend error never silently empties the cart.
      let leftover = [];
      const stored = localStorage.getItem(LS_KEY);
      if (stored) {
        const localItems = JSON.parse(stored);
        const failedItems = [];
        for (const item of localItems) {
          try { await cartApi.addItemToCart(item.pin_id, item.quantity); } catch { failedItems.push(item); }
        }
        leftover = failedItems;
        if (failedItems.length > 0) {
          localStorage.setItem(LS_KEY, JSON.stringify(failedItems));
        } else {
          localStorage.removeItem(LS_KEY);
        }
      }

      setLoading(true);
      try {
        const result = await cartApi.fetchCart();
        // Merge server items + anything that couldn't be migrated yet, so no
        // line item disappears mid-availability.
        setCartItems(mergeCartItems(result.data?.items || [], leftover));
      } catch (error) {
        console.error('Failed to load cart:', error.message);
        // Fall back to the saved local items rather than an empty cart.
        setCartItems(leftover);
      } finally {
        setLoading(false);
      }
    };
    loadBackendCart();
  }, [user]);

  const addToCart = async (item, quantity = 1, options = {}) => {
    const pinId = typeof item === 'object' ? item.id : item;
    const label = typeof item === 'object' && item.label ? item.label : `Pin #${pinId}`;
    const notify = (success, message) =>
      setCartToast({
        variant: success ? 'success' : 'error',
        title: success ? 'Added to Cart' : 'Error',
        message: success ? `"${label}" added to cart.` : message,
      });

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
      if (!options.silent) notify(true);
      return { success: true };
    }

    try {
      await cartApi.addItemToCart(pinId, quantity);
      await refreshCart();
      if (!options.silent) notify(true);
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to add item.';
      if (!options.silent) notify(false, message);
      return { success: false, message };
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

  // Retry the sync on the next user change / remount.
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

  const cartCount = useMemo(
    () => cartItems.reduce((acc, i) => acc + i.quantity, 0),
    [cartItems]
  );
  const cartTotal = useMemo(
    () => {
      const totalQty = cartItems.reduce((acc, i) => acc + i.quantity, 0);
      return Math.floor(totalQty / 2) * 5 + (totalQty % 2) * 3;
    },
    [cartItems]
  );

  return (
    <CartContext.Provider
      value={{
        cartItems,
        loading,
        cartCount,
        cartTotal,
        addToCart,
        showCartToast: (title, message, variant = 'success') =>
          setCartToast({ title, message, variant }),
        updateQuantity,
        removeFromCart,
        clearCart,
        getCartCount,
        getCartTotal,
      }}
    >
      {children}
      {cartToast && (
        <XPToast
          title={cartToast.title}
          message={cartToast.message}
          variant={cartToast.variant}
          onClose={() => setCartToast(null)}
        />
      )}
    </CartContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useCart = () => useContext(CartContext);
