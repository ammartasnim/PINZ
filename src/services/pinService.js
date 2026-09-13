// src/services/pinService.js
const pool = require('../config/db');

const fetchAllPublicPins = async ({ page = 1, limit = 20, search, tag_ids, pack_id } = {}) => {
  const offset = (page - 1) * limit;
  const values = [];
  // Public catalog only: private (custom) pins must never surface here.
  const conditions = ['p.is_public = true'];
  let paramCount = 0;

  if (search) {
    paramCount++;
    conditions.push(`(p.label ILIKE $${paramCount} OR p.description ILIKE $${paramCount})`);
    values.push(`%${search}%`);
  }

  if (pack_id) {
    paramCount++;
    conditions.push(`p.pack_id = $${paramCount}`);
    values.push(parseInt(pack_id, 10));
  }

  if (tag_ids) {
    const arr = typeof tag_ids === 'string'
      ? tag_ids.split(',').map(Number).filter((n) => !isNaN(n))
      : tag_ids;
    if (arr.length > 0) {
      paramCount++;
      const tagPlaceholder = `$${paramCount}`;
      paramCount++;
      const countPlaceholder = `$${paramCount}`;
      conditions.push(`p.id IN (
        SELECT ptj.pin_id FROM pin_tags_join ptj
        WHERE ptj.tag_id = ANY(${tagPlaceholder})
        GROUP BY ptj.pin_id
        HAVING COUNT(*) = ${countPlaceholder}
      )`);
      values.push(arr);
      values.push(arr.length);
    }
  }

  const whereClause = conditions.length > 0
    ? `WHERE ${conditions.join(' AND ')}`
    : '';

  const countResult = await pool.query(`SELECT COUNT(*) FROM pins p ${whereClause};`, values);
  const total = parseInt(countResult.rows[0].count, 10);

  paramCount++;
  const limitPlaceholder = `$${paramCount}`;
  paramCount++;
  const offsetPlaceholder = `$${paramCount}`;

  const dataQuery = `
    SELECT p.id, p.label, p.price, p.thumbnail, p.img, p.description, p.pack_id, pk.name AS pack_name
    FROM pins p
    LEFT JOIN pin_packs pk ON p.pack_id = pk.id
    ${whereClause}
    ORDER BY p.id DESC
    LIMIT ${limitPlaceholder} OFFSET ${offsetPlaceholder};
  `;

  const result = await pool.query(dataQuery, [...values, limit, offset]);
  return { rows: result.rows, total };
};

const createNewPin = async (pinData) => {
  const { label, price, thumbnail, img, description, is_public, pack_id } = pinData;

  const query = `
    INSERT INTO pins (label, price, thumbnail, img, description, is_public, pack_id)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING *;
  `;

  const values = [
    label, 
    parseFloat(price), 
    thumbnail, 
    img, 
    description ?? null, 
    is_public ?? true, 
    pack_id || null
  ];

  const result = await pool.query(query, values);
  return result.rows[0];
};

const fetchPinById = async (id) => {
  const query = `
    SELECT id, label, price, thumbnail, img, description, is_public, pack_id 
    FROM pins 
    WHERE id = $1;
  `;
  const result = await pool.query(query, [id]);
  return result.rows[0];
};

// Full replacement (PUT) - Keeps the strict fallback behavior
// const modifyPin = async (id, pinData) => {
//   const { label, price, thumbnail, img, description, is_public, pack_id } = pinData;

//   const query = `
//     UPDATE pins 
//     SET label = $1, 
//         price = $2, 
//         thumbnail = $3, 
//         img = $4, 
//         description = $5, 
//         is_public = $6, 
//         pack_id = $7
//     WHERE id = $8
//     RETURNING *;
//   `;

//   const values = [
//     label, 
//     parseFloat(price), 
//     thumbnail, 
//     img, 
//     description ?? null, 
//     is_public ?? true, 
//     pack_id ?? null,
//     id
//   ];

//   const result = await pool.query(query, values);
//   return result.rows[0];
// };

// FIX: New Method for Partial Updates (PATCH)
const partialModifyPin = async (id, pinData) => {
  const fields = [];
  const values = [];
  let index = 1;

  // Explicitly map allowed catalog fields to avoid query injection
  const allowedUpdates = {
    label: (val) => val,
    price: (val) => parseFloat(val),
    thumbnail: (val) => val,
    img: (val) => val,
    description: (val) => val ?? null,
    is_public: (val) => val ?? true,
    pack_id: (val) => val || null
  };

  for (const [key, sanitize] of Object.entries(allowedUpdates)) {
    if (pinData[key] !== undefined) {
      fields.push(`${key} = $${index}`);
      values.push(sanitize(pinData[key]));
      index++;
    }
  }

  // If no valid update fields were provided, exit early
  if (fields.length === 0) return null;

  // Append ID as the final parameter placeholder
  values.push(id);
  const query = `
    UPDATE pins 
    SET ${fields.join(', ')} 
    WHERE id = $${index}
    RETURNING *;
  `;

  const result = await pool.query(query, values);
  return result.rows[0];
};

const removePin = async (id) => {
  const query = `
    DELETE FROM pins 
    WHERE id = $1 
    RETURNING *;
  `;
  const result = await pool.query(query, [id]);
  return result.rows[0];
};

// 6b. Bulk-create custom pins from client uploads (shopping-cart flow).
// Each uploaded image becomes one pin, auto-named "Custom Pin {id}", priced
// at the standard unit price and kept private (is_public = false) so they
// never clutter the public catalog. Images are isolated in uploads/custom/.
const createCustomPins = async (files, username) => {
  if (!Array.isArray(files) || files.length === 0) {
    throw new Error('At least one image is required.');
  }
  const safeName = (typeof username === 'string' && username.trim()) ? username.trim() : 'Guest';
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const created = [];
    const stamp = Date.now();
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const url = `/uploads/custom/${file.filename}`;
      const tempLabel = `custom-pin-${stamp}-${i}`;
      const insertRes = await client.query(
        `INSERT INTO pins (label, price, thumbnail, img, is_public, description)
         VALUES ($1, $2, $3, $4, false, '')
         RETURNING *;`,
        [tempLabel, 3, url, url]
      );
      const pin = insertRes.rows[0];
      const label = `Custom Pin ${pin.id}`;
      const updateRes = await client.query(
        'UPDATE pins SET label = $1, description = $2 WHERE id = $3 RETURNING *;',
        [label, `${safeName}'s custom pin ${pin.id}`, pin.id]
      );
      created.push(updateRes.rows[0]);
    }
    await client.query('COMMIT');
    return created;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// Count how many custom pins this user has already created today, so the
// daily custom-pin quota (enforced in the controller) can be checked before
// persisting anything. Counts the private "X's custom pin N" rows by prefix.
const countCustomPinsToday = async (username) => {
  const safeName = (typeof username === 'string' && username.trim()) ? username.trim() : 'Guest';
  const result = await pool.query(
    `SELECT COUNT(*)::int AS used
     FROM pins
     WHERE description LIKE $1
       AND created_at >= date_trunc('day', now())`,
    [`${safeName}'s custom pin%`]
  );
  return result.rows[0].used;
};

const fetchPinsByPackId = async (packId) => {
  const query = `
    SELECT id, label, price, thumbnail, img, description, is_public, pack_id
    FROM pins
    WHERE pack_id = $1
    ORDER BY id DESC;
  `;
  const result = await pool.query(query, [packId]);
  return result.rows;
};

// 7. Admin: Fetch ALL pins (including non-public)
const fetchAllPins = async ({ page = 1, limit = 20, is_public, search } = {}) => {
  const offset = (page - 1) * limit;
  const values = [];
  const conditions = [];
  let paramCount = 0;
  if (is_public !== undefined) {
    paramCount++;
    conditions.push(`p.is_public = $${paramCount}`);
    values.push(is_public);
  }
  if (search) {
    paramCount++;
    conditions.push(`(p.label ILIKE $${paramCount} OR pk.name ILIKE $${paramCount})`);
    values.push(`%${search}%`);
  }
  const whereClause = conditions.length > 0 ? ` WHERE ${conditions.join(' AND ')}` : '';
  const countQuery = `SELECT COUNT(*) FROM pins p LEFT JOIN pin_packs pk ON p.pack_id = pk.id${whereClause};`;
  const countResult = await pool.query(countQuery, values);
  const total = parseInt(countResult.rows[0].count, 10);
  const dataQuery = `
    SELECT p.*, pk.name AS pack_name
    FROM pins p
    LEFT JOIN pin_packs pk ON p.pack_id = pk.id
    ${whereClause}
    ORDER BY p.id DESC
    LIMIT $${paramCount + 1} OFFSET $${paramCount + 2};
  `;
  const result = await pool.query(dataQuery, [...values, limit, offset]);
  return { rows: result.rows, total };
};

module.exports = {
  fetchAllPublicPins,
  createNewPin,
  createCustomPins,
  countCustomPinsToday,
  fetchPinById,
  fetchPinsByPackId,
  partialModifyPin,
  removePin,
  fetchAllPins
};