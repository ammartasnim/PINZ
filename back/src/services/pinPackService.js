const pool = require('../config/db');
const { toPositiveId } = require('../utils/validation');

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
    SELECT pk.id, pk.name, pk.description, pk.cover_img AS "coverImg", pk.created_at AS "createdAt",
           COUNT(pi.id)::int AS pins_count
    FROM pin_packs pk
    LEFT JOIN pins pi ON pi.pack_id = pk.id
    GROUP BY pk.id
    ORDER BY pk.created_at DESC;
  `;
  const result = await pool.query(query);
  return result.rows;
};

// Get a single pack and automatically nest all its associated pins
const getPackById = async (id) => {
  // Non-numeric / non-positive ids read as "not found" → 404, not a 500.
  const parsedId = toPositiveId(id);
  if (!parsedId) return null;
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
  const result = await pool.query(query, [parsedId]);
  return result.rows[0];
};

// Update pack fields dynamically
const updatePack = async (id, { name, description, coverImg }) => {
  const parsedId = toPositiveId(id);
  if (!parsedId) return null;
  const query = `
    UPDATE pin_packs
    SET name = COALESCE($1, name),
        description = COALESCE($2, description),
        cover_img = COALESCE($3, cover_img)
    WHERE id = $4
    RETURNING id, name, description, cover_img AS "coverImg";
  `;
  const result = await pool.query(query, [name, description, coverImg, parsedId]);
  return result.rows[0];
};

// Delete a pack (Associated pins will automatically have their pack_id set to NULL)
const deletePack = async (id) => {
  const parsedId = toPositiveId(id);
  if (!parsedId) return false;
  const query = 'DELETE FROM pin_packs WHERE id = $1 RETURNING id;';
  const result = await pool.query(query, [parsedId]);
  return result.rows.length > 0;
};

const assignPinsToPack = async (packId, pinIds) => {
  if (!pinIds || pinIds.length === 0) return [];
  const result = await pool.query(
    'UPDATE pins SET pack_id = $1 WHERE id = ANY($2::int[]) RETURNING *;',
    [packId, pinIds]
  );
  return result.rows;
};

module.exports = {
  createPack,
  getAllPacks,
  getPackById,
  updatePack,
  deletePack,
  assignPinsToPack
};