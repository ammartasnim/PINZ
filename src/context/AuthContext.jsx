// src/context/AuthContext.jsx
import { createContext, useContext, useState, useEffect } from 'react';
import API from '../api/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // No more localStorage check — we don't know if a session exists until
  // we actually ask the backend. The browser sends the cookie automatically
  // if one exists; if not, this 401s and we just stay logged out.
  useEffect(() => {
    const checkLoginStatus = async () => {
      try {
        const response = await API.get('/users/me');
        setUser(response.data.data);
      } catch (error) {
        setUser(null); // No valid session cookie — that's fine, not an error to log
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
      // This call is no longer optional / best-effort — it's the ONLY way
      // to actually clear the cookie now, since JS can't delete it itself.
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
    } catch (error) {
      console.error('Failed to refresh user:', error.message);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
// // src/context/AuthContext.jsx
// import { createContext, useContext, useState, useEffect } from 'react';
// import API from '../api/axios';

// const AuthContext = createContext(null);

// export const AuthProvider = ({ children }) => {
//   const [user, setUser] = useState(null);
//   const [loading, setLoading] = useState(true);

//   // Check if a user session exists on boot
//   useEffect(() => {
//     const checkLoginStatus = async () => {
//       const token = localStorage.getItem('token');
//       if (!token) {
//         setLoading(false);
//         return;
//       }

//       try {
//         // GET /users/me -> { status: 'success', data: <user object> }
//         const response = await API.get('/users/me');
//         setUser(response.data.data); // NOT response.data.data.user — your backend returns the user directly
//       } catch (error) {
//         console.error('Session restoration failed:', error.message);
//         logout();
//       } finally {
//         setLoading(false);
//       }
//     };

//     checkLoginStatus();
//   }, []);

//   // identifier = username OR email, matches your updated login controller
//   const login = async (identifier, password) => {
//     setLoading(true);
//     try {
//       // POST /users/login -> { status: 'success', token, data: <user object> }
//       const response = await API.post('/users/login', { identifier, password });
//       const { token, data: loggedInUser } = response.data;

//       localStorage.setItem('token', token);
//       setUser(loggedInUser);
//       setLoading(false);
//       return { success: true };
//     } catch (error) {
//       setLoading(false);
//       return {
//         success: false,
//         message: error.response?.data?.message || 'Login failed. Please try again.'
//       };
//     }
//   };

//   const register = async (formData) => {
//     try {
//       // POST /users/register -> { status: 'success', data: <user object> }
//       // Registration does NOT log the user in automatically (no token returned),
//       // so we just report success and let the UI redirect to /login.
//       await API.post('/users/register', formData);
//       return { success: true };
//     } catch (error) {
//       return {
//         success: false,
//         message: error.response?.data?.message || 'Registration failed. Please try again.'
//       };
//     }
//   };

//   const logout = async () => {
//     // Best-effort call to the backend logout contract endpoint.
//     // JWT is stateless so this doesn't invalidate anything server-side yet,
//     // but it keeps the frontend/backend contract honest.
//     try {
//       if (localStorage.getItem('token')) {
//         await API.post('/users/logout');
//       }
//     } catch {
//       // Ignore — we're clearing the session locally regardless
//     } finally {
//       localStorage.removeItem('token');
//       setUser(null);
//       setLoading(false);
//     }
//   };

//   const refreshUser = async () => {
//     try {
//       const response = await API.get('/users/me');
//       setUser(response.data.data);
//     } catch (error) {
//       console.error('Failed to refresh user:', error.message);
//     }
//   };

//   return (
//     <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
//       {children}
//     </AuthContext.Provider>
//   );
// };

// export const useAuth = () => useContext(AuthContext);