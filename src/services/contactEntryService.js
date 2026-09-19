const pool = require('../config/db');
const { toPositiveId, clampInt } = require('../utils/validation');

// 1. Submit a contact form entry (userId is optional)
const createEntry = async (name, email, subject, message, userId = null) => {
  const query = `
    INSERT INTO contact_entries (name, email, subject, message, user_id)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING id, name, email, subject, message, status, user_id, created_at;
  `;
  const result = await pool.query(query, [name, email, subject, message, userId]);
  return result.rows[0];
};

// 2. Get all contact messages (Admin dashboard feed)
const fetchAllEntries = async ({ page = 1, limit = 20, status } = {}) => {
  page = clampInt(page, 1);
  limit = clampInt(limit, 20);
  const offset = (page - 1) * limit;
  const values = [];
  let paramCount = 0;
  let whereClause = '';
  if (status) {
    paramCount++;
    whereClause = ` WHERE status = $${paramCount}`;
    values.push(status);
  }
  const countQuery = `SELECT COUNT(*) FROM contact_entries${whereClause};`;
  const countResult = await pool.query(countQuery, values);
  const total = parseInt(countResult.rows[0].count, 10);
  
  const dataQuery = `
    SELECT id, name, email, subject, message, status, user_id, created_at 
    FROM contact_entries 
    ${whereClause}
    ORDER BY created_at DESC
    LIMIT $${paramCount + 1} OFFSET $${paramCount + 2};
  `;
  const result = await pool.query(dataQuery, [...values, limit, offset]);
  return { rows: result.rows, total };
};

// 3. Get single entry by ID
const fetchEntryById = async (id) => {
  // Non-numeric ids are treated as "not found" → 404, not a 500.
  const parsedId = toPositiveId(id);
  if (!parsedId) return null;
  const query = `SELECT * FROM contact_entries WHERE id = $1;`;
  const result = await pool.query(query, [parsedId]);
  return result.rows[0];
};

// 4. Update status (Handles reading, unreading, and archiving)
const updateStatus = async (id, status) => {
  const query = `
    UPDATE contact_entries 
    SET status = $1 
    WHERE id = $2
    RETURNING id, name, email, subject, message, status, created_at;
  `;
  const result = await pool.query(query, [status, id]);
  return result.rows[0];
};

// 5. Delete an entry completely
const removeEntry = async (id) => {
  const query = `DELETE FROM contact_entries WHERE id = $1 RETURNING id;`;
  const result = await pool.query(query, [id]);
  return result.rows[0];
};

module.exports = {
  createEntry,
  fetchAllEntries,
  fetchEntryById,
  updateStatus,
  removeEntry
};