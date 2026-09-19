const pool = require('../config/db');

// Helper: Find or create a cart for the logged-in user.
// INSERT … ON CONFLICT DO NOTHING eliminates the classic SELECT→INSERT race
// where two concurrent requests for a cart-less user both INSERT and the
// second dies on the user_id UNIQUE constraint.
const getOrCreateCartId = async (userId) => {
  const insertRes = await pool.query(
    `INSERT INTO carts (user_id) VALUES ($1)
     ON CONFLICT (user_id) DO NOTHING
     RETURNING id;`,
    [userId]
  );
  if (insertRes.rows.length > 0) return insertRes.rows[0].id;

  const existing = await pool.query('SELECT id FROM carts WHERE user_id = $1;', [userId]);
  return existing.rows[0].id;
};

// 1. Fetch complete cart data with pin details
const fetchCartByUserId = async (userId) => {
  const cartId = await getOrCreateCartId(userId);
  
  const query = `
    SELECT ci.id AS cart_item_id, ci.pin_id, ci.quantity,
           p.label, p.price, p.thumbnail,
           (p.price * ci.quantity) AS item_total
    FROM cart_items ci
    JOIN pins p ON ci.pin_id = p.id
    WHERE ci.cart_id = $1
    ORDER BY ci.id ASC;
  `;
  const result = await pool.query(query, [cartId]);
  return result.rows;
};

// 2. Add item to cart (Increments quantity if it already exists)
const addItem = async (userId, pinId, quantity) => {
  const cartId = await getOrCreateCartId(userId);

  const query = `
    INSERT INTO cart_items (cart_id, pin_id, quantity)
    VALUES ($1, $2, $3)
    ON CONFLICT (cart_id, pin_id) 
    DO UPDATE SET quantity = cart_items.quantity + EXCLUDED.quantity
    RETURNING id, cart_id, pin_id, quantity;
  `;
  const result = await pool.query(query, [cartId, pinId, quantity]);
  return result.rows[0];
};

// 3. Update an absolute item quantity directly
const updateItemQuantity = async (userId, pinId, quantity) => {
  const cartId = await getOrCreateCartId(userId);

  const query = `
    UPDATE cart_items
    SET quantity = $1
    WHERE cart_id = $2 AND pin_id = $3
    RETURNING id, cart_id, pin_id, quantity;
  `;
  const result = await pool.query(query, [quantity, cartId, pinId]);
  return result.rows[0];
};

// 4. Remove an item completely from the cart
const removeItem = async (userId, pinId) => {
  const cartId = await getOrCreateCartId(userId);

  const query = `
    DELETE FROM cart_items 
    WHERE cart_id = $1 AND pin_id = $2
    RETURNING id;
  `;
  const result = await pool.query(query, [cartId, pinId]);
  return result.rows[0];
};

// 5. Clear entire cart contents (Used after checking out)
const clearCartContents = async (userId) => {
  const cartId = await getOrCreateCartId(userId);
  await pool.query('DELETE FROM cart_items WHERE cart_id = $1;', [cartId]);
  return true;
};

module.exports = {
  fetchCartByUserId,
  addItem,
  updateItemQuantity,
  removeItem,
  clearCartContents
};