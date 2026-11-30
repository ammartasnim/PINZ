import API from './axios';

export const updateMyInfo = async (data) => {
  const response = await API.patch('/users/me', data);
  return response.data;
};

export const changeMyPassword = async (oldPassword, newPassword) => {
  const response = await API.patch('/users/me/password', { old_password: oldPassword, new_password: newPassword });
  return response.data;
};

export const forgotPassword = async (email) => {
  const response = await API.post('/users/forgot-password', { email });
  return response.data;
};

export const resetPassword = async (payload) => {
  const response = await API.post('/users/reset-password', payload);
  return response.data;
};

export const verifyResetCode = async (code) => {
  const response = await API.post('/users/verify-reset-code', { code });
  return response.data;
};
