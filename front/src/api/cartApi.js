import API from './axios';

// Fetch the authenticated user's current cart items
export const fetchCart = async () => {
  const response = await API.get('/cart');
  return response.data; // Expected: { status: 'success', data: { items: [...] } }
};

// Add a specific pin to the cart
export const addItemToCart = async (pinId, quantity = 1) => {
  const response = await API.post('/cart/items', { pinId, quantity });
  return response.data;
};

// Update an item's quantity (Matches the increment/decrement requirements)
export const updateItemQuantity = async (pinId, quantity) => {
  const response = await API.patch(`/cart/items/${pinId}`, { quantity });
  return response.data;
};

// Remove a single pin from the cart completely
export const removeItemFromCart = async (pinId) => {
  const response = await API.delete(`/cart/items/${pinId}`);
  return response.data;
};

// Clear the entire cart database row clean (Useful post-checkout)
export const clearUserCart = async () => {
  const response = await API.delete('/cart');
  return response.data;
};