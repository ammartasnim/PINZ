// src/utils/supabaseStorage.js
// Hosted Supabase Storage driver. Selected with STORAGE_DRIVER=supabase.
const crypto = require('crypto');
const supabase = require('../config/supabase');

const PUBLIC_BUCKET = 'pin-images';
const PRIVATE_BUCKET = 'payment-verifications';

// Upload a multer memory file to a bucket, returning its storage key (e.g.
// "custom/8f3e...png"). Service-role client bypasses RLS, so no public upload
// policies are needed.
const uploadToSupabase = async (file, bucket, folder = '') => {
  const ext = (file.originalname && file.originalname.split('.').pop()) || 'png';
  const key = folder ? `${folder}/${crypto.randomUUID()}.${ext}` : `${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(key, file.buffer, {
    contentType: file.mimetype || 'image/png',
    upsert: false,
  });
  if (error) throw new Error(`Upload failed: ${error.message}`);
  return key;
};

const uploadManyToSupabase = (files, bucket, folder = '') =>
  Promise.all(files.map((file) => uploadToSupabase(file, bucket, folder)));

const getPublicUrl = (bucket, key) =>
  supabase.storage.from(bucket).getPublicUrl(key).data.publicUrl;

// Signed URL for a private-bucket key. Returns null for missing or legacy
// "/uploads/..." values so callers can keep their existing fallback rendering.
const createSignedProofUrl = async (key, expiresIn = 300) => {
  if (!key || typeof key !== 'string' || key.startsWith('/uploads')) return null;
  const { data } = await supabase.storage.from(PRIVATE_BUCKET).createSignedUrl(key, expiresIn);
  return (data && data.signedUrl) || null;
};

// Bulk variant for list endpoints: returns a Map of key -> signed URL (only for
// keys that are private-bucket keys; legacy/missing keys are simply absent).
const createSignedUrls = async (keys, expiresIn = 300) => {
  const valid = (keys || []).filter((k) => k && typeof k === 'string' && !k.startsWith('/uploads'));
  const urlMap = new Map();
  if (valid.length === 0) return urlMap;
  const { data, error } = await supabase.storage.from(PRIVATE_BUCKET).createSignedUrls(valid, expiresIn);
  if (error) {
    console.warn('[Storage] createSignedUrls failed:', error.message);
    return urlMap;
  }
  for (const item of data || []) {
    if (item.signedUrl) urlMap.set(item.path, item.signedUrl);
  }
  return urlMap;
};

// Rollback helper: delete objects that were uploaded but never committed (e.g.
// the DB insert failed downstream). Failures are logged, never thrown.
const removeFromSupabase = async (bucket, keys) => {
  const valid = (keys || []).filter((k) => k && typeof k === 'string');
  if (valid.length === 0) return;
  const { error } = await supabase.storage.from(bucket).remove(valid);
  if (error) console.warn('[Storage] Cleanup failed:', error.message);
};

// Idempotent bucket provisioning so a fresh deploy needs zero dashboard setup.
// Pre-existing buckets (however the project owner created them) pass through
// untouched; only provisioning is attempted here, not reconfiguring flags.
const ensureBucket = async (id, isPublic) => {
  const { error } = await supabase.storage.createBucket(id, { public: isPublic, upsert: true });
  if (error && !(error.message || '').includes('already exists')) {
    throw new Error(`Failed to create bucket ${id}: ${error.message}`);
  }
};

const ensureStorageBuckets = async () => {
  await ensureBucket(PUBLIC_BUCKET, true);
  await ensureBucket(PRIVATE_BUCKET, false);
  console.log(`[Storage] Buckets ready: ${PUBLIC_BUCKET} (public), ${PRIVATE_BUCKET} (private).`);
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
