const pool = require('../config/db');

// Create a new tag
const createTag = async (name) => {
  const query = `
    INSERT INTO pin_tags (name) 
    VALUES ($1) 
    RETURNING id, name;
  `;
  const result = await pool.query(query, [name.toLowerCase().trim()]);
  return result.rows[0];
};

// Fetch all tags (For filter dropdowns)
const fetchAllTags = async () => {
  const query = 'SELECT id, name FROM pin_tags ORDER BY name ASC;';
  const result = await pool.query(query);
  return result.rows;
};

// Delete a tag (Cascade handling is built into your DB schema!)
const removeTag = async (id) => {
  const query = 'DELETE FROM pin_tags WHERE id = $1 RETURNING id, name;';
  const result = await pool.query(query, [id]);
  return result.rows[0];
};

// Maps to getPins() in your diagram: Fetch all pins that have a specific tag
const fetchPinsByTagId = async (tagId) => {
  const query = `
    SELECT p.id, p.label, p.price, p.thumbnail, p.img, p.description, p.is_public, p.pack_id
    FROM pins p
    JOIN pin_tags_join ptj ON p.id = ptj.pin_id
    WHERE ptj.tag_id = $1 AND p.is_public = true
    ORDER BY p.id DESC;
  `;
  const result = await pool.query(query, [tagId]);
  return result.rows;
};

const fetchTagsByPinId = async (pinId) => {
  const query = `
    SELECT t.id, t.name
    FROM pin_tags t
    JOIN pin_tags_join ptj ON t.id = ptj.tag_id
    WHERE ptj.pin_id = $1
    ORDER BY t.name ASC;
  `;
  const result = await pool.query(query, [pinId]);
  return result.rows;
};

// Maps to addTag(tagId) on a Pin: Links a pin to a tag in the join table
const addTagToPin = async (pinId, tagId) => {
  const query = `
    INSERT INTO pin_tags_join (pin_id, tag_id)
    VALUES ($1, $2)
    RETURNING pin_id AS "pinId", tag_id AS "tagId";
  `;
  const result = await pool.query(query, [pinId, tagId]);
  return result.rows[0];
};

// Removes a tag link from a specific pin without deleting either actual item
const removeTagFromPin = async (pinId, tagId) => {
  const query = `
    DELETE FROM pin_tags_join 
    WHERE pin_id = $1 AND tag_id = $2 
    RETURNING pin_id, tag_id;
  `;
  const result = await pool.query(query, [pinId, tagId]);
  return result.rows.length > 0;
};

module.exports = {
  createTag,
  fetchAllTags,
  removeTag,
  fetchPinsByTagId,
  fetchTagsByPinId,
  addTagToPin,
  removeTagFromPin
};