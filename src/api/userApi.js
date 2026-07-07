import API from './axios';

export const updateMyInfo = async (data) => {
  const response = await API.patch('/users/me', data);
  return response.data;
};

export const changeMyPassword = async (oldPassword, newPassword) => {
  const response = await API.patch('/users/me/password', { old_password: oldPassword, new_password: newPassword });
  return response.data;
};
