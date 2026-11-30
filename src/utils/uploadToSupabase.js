// src/utils/uploadToSupabase.js
// Storage driver selector. All controllers import from this module so the
// backend can switch between local disk and Supabase Storage without touching
// call sites:
//   STORAGE_DRIVER=local     -> backend/uploads (default, local development)
//   STORAGE_DRIVER=supabase  -> hosted Supabase buckets (deployment)
const driver =
  process.env.STORAGE_DRIVER === 'supabase'
    ? require('./supabaseStorage')
    : require('./localStorage');

module.exports = driver;
