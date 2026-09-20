// src/lib/assetUrl.js
// Backend-hosted files (pins, packs, proofs, custom uploads) are stored as
// relative `/uploads/...` paths. In dev the Vite proxy forwards those to the
// backend, but in production the frontend and backend are different origins,
// so we must prefix the backend origin here.
const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000/api').replace(/\/+$/, '');
const API_ORIGIN = API_BASE.replace(/\/api$/, '');

const assetUrl = (path) => {
  if (!path || typeof path !== 'string') return path;
  if (/^https?:\/\//.test(path)) return path;
  if (path.startsWith('/uploads')) return `${API_ORIGIN}${path}`;
  return path;
};

export default assetUrl;