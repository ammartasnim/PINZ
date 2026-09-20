// src/utils/upload.js
// Single shared multer setup for every upload route: memory storage (never
// touches disk), a 5 MB default cap, and a JPEG/PNG/WEBP image-type filter so
// no endpoint accepts arbitrary file types.
const multer = require('multer');

const DEFAULT_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

const imageFileFilter = (req, file, cb) => {
  if (ALLOWED_MIME.has(file.mimetype)) return cb(null, true);
  return cb(new Error('Only JPEG, PNG, and WebP images are accepted.'));
};

const memoryUpload = (options = {}) =>
  multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: options.fileSize || DEFAULT_FILE_SIZE,
      files: options.files,
    },
    fileFilter: imageFileFilter,
  });

module.exports = { memoryUpload, DEFAULT_FILE_SIZE, imageFileFilter };