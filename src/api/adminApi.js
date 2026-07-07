import API from './axios';

export const getAllPinsAdmin = async (params = {}) => {
  const response = await API.get('/pins/all', { params });
  return response.data;
};

export const getAllUsersAdmin = async (params = {}) => {
  const response = await API.get('/users', { params });
  return response.data;
};

export const getAllPaymentsAdmin = async (params = {}) => {
  const response = await API.get('/payments', { params });
  return response.data;
};

export const adminCreateOrder = async (orderData) => {
  const response = await API.post('/orders/admin/create', orderData);
  return response.data;
};

export const getDashboardStats = async () => {
  const response = await API.get('/dashboard/stats');
  return response.data;
};

export const updateUser = async (id, data) => {
  const response = await API.patch(`/users/${id}`, data);
  return response.data;
};
