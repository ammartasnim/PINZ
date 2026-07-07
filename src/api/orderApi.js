import API from './axios';

// Create a new order checkout submission (Authenticated or Guest pipelines)
export const createOrder = async (orderData) => {
  const response = await API.post('/orders/checkout', orderData);
  return response.data;
};

// Get the authenticated client's personal order historical ledger
export const getMyOrders = async (params = {}) => {
  const response = await API.get('/orders/mine', { params });
  return response.data;
};

// Protected: Get a single order by ID (own order or admin)
export const getSingleOrder = async (orderId) => {
  const response = await API.get(`/orders/${orderId}`);
  return response.data;
};

// Admin Protection: Fetch every order pending inside the marketplace database
export const getAllOrdersAdmin = async (params = {}) => {
  const response = await API.get('/orders', { params });
  return response.data;
};

// Admin Protection: Transition order_status_type updates (PENDING, CONFIRMED, etc.)
export const updateOrderStatus = async (orderId, status) => {
  const response = await API.patch(`/orders/${orderId}/status`, { status });
  return response.data;
};