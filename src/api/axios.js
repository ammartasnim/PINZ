// src/api/axios.js
import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000/api',
  withCredentials: true, // sends/receives httpOnly cookies automatically
});

// ── AUTO-REFRESH ON 401 ────────────────────────────────────────────────────────
// If a request fails because the (short-lived) access token expired, silently
// call /users/refresh, then retry the original request once. The user never
// notices their 15-minute access token expired — it just works.
//
// `isRefreshing` + `pendingQueue` exist to handle the case where SEVERAL
// requests 401 at the same moment (e.g. a page loads and fires 4 API calls
// at once, all using the same expired token). Without this, you'd fire 4
// simultaneous refresh calls, and the rotation logic would make 3 of them
// fail with "reused_token" since only the first rotation actually succeeds.
let isRefreshing = false;
let pendingQueue = [];

const processQueue = (error) => {
  pendingQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve();
  });
  pendingQueue = [];
};

API.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Only handle 401s, only retry once per request (avoid infinite loops),
    // and never try to refresh the refresh-call itself. The Supabase verify
    // endpoint is also excluded: during the OAuth handoff there is no cookie
    // session yet, so its 401 is expected and a refresh attempt is pointless.
    if (
      error.response?.status === 401 &&
      originalRequest?.url &&
      !originalRequest._retry &&
      !originalRequest.url.includes('/users/refresh') &&
      !originalRequest.url.includes('/users/login') &&
      !originalRequest.url.includes('/users/auth/supabase/verify')
    ) {
      if (isRefreshing) {
        // A refresh is already in flight — queue this request and wait
        return new Promise((resolve, reject) => {
          pendingQueue.push({ resolve, reject });
        })
          .then(() => API(originalRequest))
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        await API.post('/users/refresh');
        processQueue(null);
        return API(originalRequest); // retry the original request with the new token
      } catch (refreshError) {
        processQueue(refreshError);
        // Refresh itself failed — the session is genuinely over.
        // Let AuthContext's own /users/me check (or this rejection bubbling
        // up) handle showing the logged-out state. We don't redirect here
        // directly to keep this file UI-agnostic.
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default API;