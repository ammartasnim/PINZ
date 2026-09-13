// src/services/storageService.js
const fs = require('fs/promises');
const path = require('path');

// Custom pins are isolated in uploads/custom/, served at /uploads/custom/*.
const CUSTOM_UPLOADS_DIR = path.join(__dirname, '..', '..', 'uploads', 'custom');

// Persist in-memory uploads (that already passed moderation) to disk, assigning
// each file the timestamp+random filename scheme the multer disk-storage used.
// Returns the number of files written.
const persistCustomImages = async (files) => {
  if (!Array.isArray(files) || files.length === 0) return 0;
  await fs.mkdir(CUSTOM_UPLOADS_DIR, { recursive: true });
  let count = 0;
  for (const file of files) {
    if (!file || !Buffer.isBuffer(file.buffer)) continue;
    const ext =
      path.extname(file.originalname) ||
      `.${(file.mimetype || 'png').split('/')[1]}` ||
      '.png';
    const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    await fs.writeFile(path.join(CUSTOM_UPLOADS_DIR, filename), file.buffer);
    file.filename = filename;
    count++;
  }
  return count;
};

// Rollback helper: delete the files written by persistCustomImages when a
// downstream step (e.g. the DB insert) fails.
const removeCustomImages = async (files) => {
  if (!Array.isArray(files)) return;
  await Promise.all(
    files
      .filter((f) => f && f.filename)
      .map((f) => fs.unlink(path.join(CUSTOM_UPLOADS_DIR, f.filename)).catch(() => {}))
  );
};

module.exports = { persistCustomImages, removeCustomImages };