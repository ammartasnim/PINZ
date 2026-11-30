// src/utils/localStorage.js
// Local disk storage driver. Selected with STORAGE_DRIVER=local (the default).
// Files are written to backend/uploads/<folder>/ and served from /uploads.
const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');

const UPLOADS_ROOT = path.join(__dirname, '..', '..', 'uploads');
const PUBLIC_BUCKET = 'pin-images';
const PRIVATE_BUCKET = 'payment-verifications';
const KNOWN_FOLDERS = ['thumbnails', 'imgs', 'custom', 'covers', 'proofs'];

const safeFolder = (folder) => {
  if (folder && /^[a-z0-9_-]+$/i.test(folder)) return folder;
  return 'misc';
};

const safeExtension = (file) => {
  const fromName = (file.originalname || '').split('.').pop();
  if (fromName && /^[a-z0-9]+$/i.test(fromName) && fromName.length <= 10) {
    return fromName.toLowerCase();
  }
  const byMime = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  };
  return byMime[file.mimetype] || 'png';
};

// Store a multer memory file on disk. Returns the relative URL stored in the DB.
const uploadToSupabase = async (file, bucket, folder = '') => {
  const dir = safeFolder(folder);
  const filename = `${crypto.randomUUID()}.${safeExtension(file)}`;
  const absoluteDir = path.join(UPLOADS_ROOT, dir);
  await fs.mkdir(absoluteDir, { recursive: true });
  await fs.writeFile(path.join(absoluteDir, filename), file.buffer);
  return `/uploads/${dir}/${filename}`;
};

const uploadManyToSupabase = (files, bucket, folder = '') =>
  Promise.all(files.map((file) => uploadToSupabase(file, bucket, folder)));

// Local keys are already public relative URLs like "/uploads/thumbnails/x.png".
const getPublicUrl = (bucket, key) => key;

// Proof files live under /uploads/proofs and are rendered through the frontend's
// assetUrl() helper, so no signed URL is needed (or possible) locally.
const createSignedProofUrl = async () => null;

// List endpoints expect a Map of key -> signed URL. Returning an empty map makes
// callers fall back to assetUrl(proof), which points at the local backend.
const createSignedUrls = async () => new Map();

const resolveKeyPath = (key) => {
  const rel = String(key)
    .replace(/^\/?uploads[\\/]/, '')
    .replace(/^\/+/, '');
  const absolute = path.resolve(UPLOADS_ROOT, rel);
  if (!absolute.startsWith(UPLOADS_ROOT + path.sep)) return null;
  return absolute;
};

// Rollback helper: delete files that were written but never committed.
const removeFromSupabase = async (bucket, keys) => {
  for (const key of keys || []) {
    if (!key || typeof key !== 'string') continue;
    const absolute = resolveKeyPath(key);
    if (!absolute) continue;
    try {
      await fs.unlink(absolute);
    } catch (error) {
      if (error.code !== 'ENOENT') {
        console.warn('[Storage] Cleanup failed:', error.message);
      }
    }
  }
};

const ensureStorageBuckets = async () => {
  await Promise.all(
    KNOWN_FOLDERS.map((folder) => fs.mkdir(path.join(UPLOADS_ROOT, folder), { recursive: true }))
  );
  console.log(`[Storage] Local upload dirs ready under ${UPLOADS_ROOT}`);
};

module.exports = {
  PUBLIC_BUCKET,
  PRIVATE_BUCKET,
  uploadToSupabase,
  uploadManyToSupabase,
  getPublicUrl,
  createSignedProofUrl,
  createSignedUrls,
  removeFromSupabase,
  ensureStorageBuckets,
};
