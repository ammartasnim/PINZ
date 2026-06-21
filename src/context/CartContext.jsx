// src/context/CartContext.jsx
import { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import * as cartApi from '../api/cartApi';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();

  // Automatically fetch the cart whenever an authenticated user logs in
  useEffect(() => {
    const loadCart = async () => {
      if (!user) {
        setCartItems([]); // Wipe state if user logged out
        return;
      }

      setLoading(true);
      try {
        const result = await cartApi.fetchCart();
        // Backend returns flat rows: { cart_item_id, pin_id, quantity, label, price, thumbnail, item_total }
        setCartItems(result.data?.items || []);
      } catch (error) {
        console.error('Failed to load database cart:', error.message);
      } finally {
        setLoading(false);
      }
    };

    loadCart();
  }, [user]);

  // Add item handler
  // NOTE: we always re-fetch from the backend after a write instead of
  // hand-rolling an optimistic merge. Your addItem() service returns
  // { id, cart_id, pin_id, quantity } only — no label/price/thumbnail —
  // so there isn't enough data to build a correct flat row on the client.
  // A re-fetch keeps the shape consistent everywhere (no nested vs flat bugs).
  const addToCart = async (pin, quantity = 1) => {
    if (!user) return { success: false, message: 'Authentication required to buy.' };

    try {
      await cartApi.addItemToCart(pin.id, quantity);
      await refreshCart();
      return { success: true };
    } catch (error) {
      return { success: false, message: error.response?.data?.message || 'Failed to add item.' };
    }
  };

  // Modify quantity handler (handles increment / decrement flows)
  const updateQuantity = async (pinId, targetQuantity) => {
    if (targetQuantity <= 0) {
      return removeFromCart(pinId);
    }

    try {
      await cartApi.updateItemQuantity(pinId, targetQuantity);
      setCartItems((prev) =>
        prev.map((item) =>
          item.pin_id === pinId
            ? { ...item, quantity: targetQuantity, item_total: item.price * targetQuantity }
            : item
        )
      );
    } catch (error) {
      console.error('Failed to sync updated quantity:', error.message);
    }
  };

  // Delete item handler
  const removeFromCart = async (pinId) => {
    try {
      await cartApi.removeItemFromCart(pinId);
      setCartItems((prev) => prev.filter((item) => item.pin_id !== pinId));
    } catch (error) {
      console.error('Failed to remove item from database:', error.message);
    }
  };

  const clearCart = async () => {
    try {
      await cartApi.clearUserCart();
      setCartItems([]);
    } catch (error) {
      console.error('Failed to clear cart:', error.message);
    }
  };

  // Re-fetch the cart fresh from the backend — used after addToCart
  // since the add endpoint doesn't return enough data to merge locally.
  const refreshCart = async () => {
    try {
      const result = await cartApi.fetchCart();
      setCartItems(result.data?.items || []);
    } catch (error) {
      console.error('Failed to refresh cart:', error.message);
    }
  };

  // Total accumulators — using the flat shape (label/price/thumbnail directly on the item)
  const getCartCount = () => cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const getCartTotal = () =>
    cartItems.reduce((acc, item) => acc + parseFloat(item.item_total ?? item.price * item.quantity), 0);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        loading,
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