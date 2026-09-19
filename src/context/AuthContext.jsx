// src/context/AuthContext.jsx
import { createContext, useContext, useState, useEffect } from 'react';
import API from '../api/axios';
import { forgotPassword as forgotPasswordApi, resetPassword as resetPasswordApi } from '../api/userApi';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkLoginStatus = async () => {
      try {
        const response = await API.get('/users/me');
        setUser(response.data.data);
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkLoginStatus();
  }, []);

  const login = async (identifier, password) => {
    setLoading(true);
    try {
      const response = await API.post('/users/login', { identifier, password });
      const userData = response.data.data;
      setUser(userData);
      setLoading(false);

      const knownAccounts = JSON.parse(localStorage.getItem('pinz_known_accounts') || '[]');
      if (userData.username && !knownAccounts.includes(userData.username)) {
        knownAccounts.push(userData.username);
        localStorage.setItem('pinz_known_accounts', JSON.stringify(knownAccounts));
      }

      return { success: true, user: userData };
    } catch (error) {
      setLoading(false);
      return {
        success: false,
        message: error.response?.data?.message || 'Login failed. Please try again.'
      };
    }
  };

  const register = async (formData) => {
    try {
      await API.post('/users/register', formData);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Registration failed. Please try again.'
      };
    }
  };

  const logout = async () => {
    try {
      await API.post('/users/logout');
    } catch (error) {
      console.error('Logout request failed:', error.message);
    } finally {
      setUser(null);
      setLoading(false);
    }
  };

  const refreshUser = async () => {
    try {
      const response = await API.get('/users/me');
      setUser(response.data.data);
      return true;
    } catch {
      setUser(null);
      return false;
    }
  };

  const forgotPassword = async (email) => {
    try {
      await forgotPasswordApi(email);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to send reset code. Please try again.'
      };
    }
  };

  const resetPassword = async (payload) => {
    try {
      await resetPasswordApi(payload);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Password reset failed. Please try again.'
      };
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser, forgotPassword, resetPassword }}>
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);