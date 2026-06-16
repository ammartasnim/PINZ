// src/services/pinService.js
const pool = require('../config/db');

const fetchAllPublicPins = async () => {
  const query = `
    SELECT id, label, price, thumbnail, img, description, pack_id 
    FROM pins 
    WHERE is_public = true 
    ORDER BY id DESC;
  `;
  const result = await pool.query(query);
  return result.rows;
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
    pack_id ?? null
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
    pack_id: (val) => val ?? null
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

module.exports = {
  fetchAllPublicPins,
  createNewPin,
  fetchPinById,
  fetchPinsByPackId,
  // modifyPin,
  partialModifyPin,
  removePin
};