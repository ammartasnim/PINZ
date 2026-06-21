// src/api/axios.js
import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000/api',
  withCredentials: true, // REQUIRED — tells the browser to send/receive the httpOnly cookie
});

// No request interceptor needed anymore — the browser attaches the cookie
// automatically on every request. We can't read it in JS, and we don't need to.

// Keep the 401 handling for expired/invalid sessions.
API.interceptors.response.use(
  (response) => response,
  (error) => {
    // Nothing to manually clear here — the cookie is server-controlled.
    // AuthContext just reacts to the failed request by setting user to null.
    return Promise.reject(error);
  }
);

export default API;
// // src/api/axios.js
// import axios from 'axios';

// const API = axios.create({
//   baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000/api',
// });

// // Attach the JWT to every outgoing request automatically
// API.interceptors.request.use((config) => {
//   const token = localStorage.getItem('token');
//   if (token) {
//     config.headers.Authorization = `Bearer ${token}`;
//   }
//   return config;
// });

// // Global 401 handling — if the token is invalid/expired, clear it.
// // We don't force-redirect here; AuthContext reacts to the cleared token instead.
// API.interceptors.response.use(
//   (response) => response,
//   (error) => {
//     if (error.response?.status === 401) {
//       localStorage.removeItem('token');
//     }
//     return Promise.reject(error);
//   }
// );

// export default API;