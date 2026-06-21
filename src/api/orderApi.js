import API from './axios';

// Create a new order checkout submission (Authenticated or Guest pipelines)
export const createOrder = async (orderData) => {
  const response = await API.post('/orders', orderData);
  return response.data;
};

// Get the authenticated client's personal order historical ledger
export const getMyOrders = async () => {
  const response = await API.get('/orders/mine');
  return response.data;
};

// Admin Protection: Fetch every order pending inside the marketplace database
export const getAllOrdersAdmin = async () => {
  const response = await API.get('/orders');
  return response.data;
};

// Admin Protection: Transition order_status_type updates (PENDING, CONFIRMED, etc.)
export const updateOrderStatus = async (orderId, status) => {
  const response = await API.patch(`/orders/${orderId}/status`, { status });
  return response.data;
};