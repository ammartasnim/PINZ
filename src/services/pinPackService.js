const pool = require('../config/db');

// Create a new PinPack
const createPack = async ({ name, description, coverImg }) => {
  const query = `
    INSERT INTO pin_packs (name, description, cover_img)
    VALUES ($1, $2, $3)
    RETURNING id, name, description, cover_img AS "coverImg", created_at AS "createdAt";
  `;
  const result = await pool.query(query, [name, description, coverImg]);
  return result.rows[0];
};

// Get all PinPacks (Summary list)
const getAllPacks = async () => {
  const query = `
    SELECT id, name, description, cover_img AS "coverImg", created_at AS "createdAt"
    FROM pin_packs
    ORDER BY created_at DESC;
  `;
  const result = await pool.query(query);
  return result.rows;
};

// Get a single pack and automatically nest all its associated pins
const getPackById = async (id) => {
  const query = `
    SELECT p.id, p.name, p.description, p.cover_img AS "coverImg", p.created_at AS "createdAt",
           COALESCE(
               JSON_AGG(
                   JSON_BUILD_OBJECT(
                       'id', pi.id, 
                       'label', pi.label, 
                       'price', pi.price, 
                       'thumbnail', pi.thumbnail
                   )
               ) FILTER (WHERE pi.id IS NOT NULL), '[]'
           ) AS pins
    FROM pin_packs p
    LEFT JOIN pins pi ON pi.pack_id = p.id
    WHERE p.id = $1
    GROUP BY p.id;
  `;
  const result = await pool.query(query, [id]);
  return result.rows[0];
};

// Update pack fields dynamically
const updatePack = async (id, { name, description, coverImg }) => {
  const query = `
    UPDATE pin_packs
    SET name = COALESCE($1, name),
        description = COALESCE($2, description),
        cover_img = COALESCE($3, cover_img)
    WHERE id = $4
    RETURNING id, name, description, cover_img AS "coverImg";
  `;
  const result = await pool.query(query, [name, description, coverImg, id]);
  return result.rows[0];
};

// Delete a pack (Associated pins will automatically have their pack_id set to NULL)
const deletePack = async (id) => {
  const query = 'DELETE FROM pin_packs WHERE id = $1 RETURNING id;';
  const result = await pool.query(query, [id]);
  return result.rows.length > 0;
};

module.exports = {
  createPack,
  getAllPacks,
  getPackById,
  updatePack,
  deletePack
};