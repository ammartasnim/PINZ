const pool = require('../config/db');
const { toPositiveId, clampInt } = require('../utils/validation');

// Validation helpers so bad client input becomes a clean 400 (not a 500 or a negative total)
const badRequest = (message) => Object.assign(new Error(message), { statusCode: 400 });

const toNonNegativeNumber = (value, field) => {
  if (value === undefined || value === null || value === '') return 0;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) {
    throw badRequest(`${field} must be a non-negative number.`);
  }
  return num;
};

const toPositiveIntent = (value, field) => {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw badRequest(`${field} must be a whole number greater than zero.`);
  }
  return num;
};

// 1. Process Checkout (Fixed to handle historical pin_label insertion)
// Order + its PENDING payment row are persisted in ONE transaction so a failed
// payment insert can never leave a standalone order behind.
const createOrder = async (orderData, checkoutItems, paymentMethod) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    const {
      userId, customerName, customerNumber, customerSecondNum,
      customerEmail, deliveryMethod, shippingFee, deliveryAddress,
      gouvernorat, delegation, orderSource
    } = orderData;

    let totalQuantity = 0;
    const itemsWithPrices = [];

    // Fetch BOTH label and price securely from the db
    for (const item of checkoutItems) {
      const pinId = toPositiveIntent(item.pinId, `pinId`);
      const quantity = toPositiveIntent(item.quantity, `Quantity for pin ${pinId}`);

      const pinRes = await client.query('SELECT label, price FROM pins WHERE id = $1;', [pinId]);
      if (pinRes.rows.length === 0) {
        throw badRequest(`Pin with ID ${pinId} does not exist.`);
      }
      
      const pinLabel = pinRes.rows[0].label;
      const priceAtPurchase = 3;
      totalQuantity += quantity;
      
      itemsWithPrices.push({
        pinId,
        quantity,
        priceAtPurchase,
        pinLabel
      });
    }

    const computedTotal = Math.floor(totalQuantity / 2) * 5 + (totalQuantity % 2) * 3;
    const validatedShippingFee = toNonNegativeNumber(shippingFee, 'Shipping fee');
    const grandTotal = computedTotal + validatedShippingFee;

    // Insert Main Order Row
    const orderQuery = `
      INSERT INTO orders (
        user_id, customer_name, customer_number, customer_second_num, customer_email,
        delivery_method, shipping_fee, total, delivery_address, gouvernorat, delegation, order_source
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *;
    `;
    
    const orderValues = [
      userId, customerName, customerNumber, customerSecondNum, customerEmail,
      deliveryMethod, validatedShippingFee, grandTotal, deliveryAddress, gouvernorat, delegation, orderSource || 'WEBSITE'
    ];
    
    const orderResult = await client.query(orderQuery, orderValues);
    const savedOrder = orderResult.rows[0];

    // Insert Order Line Items including the pin_label
    const itemInsertionQuery = `
      INSERT INTO order_items (order_id, pin_id, quantity, price_at_purchase, pin_label)
      VALUES ($1, $2, $3, $4, $5);
    `;

    for (const item of itemsWithPrices) {
      await client.query(itemInsertionQuery, [
        savedOrder.id, 
        item.pinId, 
        item.quantity, 
        item.priceAtPurchase,
        item.pinLabel // Fixed: Pass label parameter here
      ]);
    }

    // Initialize the corresponding payment tracker atomically with the order
    const paymentQuery = `
      INSERT INTO payments (order_id, amount, payment_method, payment_status)
      VALUES ($1, $2, $3, 'PENDING')
      RETURNING *;
    `;
    const paymentResult = await client.query(paymentQuery, [savedOrder.id, grandTotal, paymentMethod]);

    await client.query('COMMIT');
    return { ...savedOrder, items: itemsWithPrices, payment: paymentResult.rows[0] };

  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// 2. Fetch specific order details 
const fetchOrderDetails = async (orderId) => {
  // Non-numeric / non-positive ids are treated as "not found" → 404, not a 500.
  const parsedId = toPositiveId(orderId);
  if (!parsedId) return null;

  const orderQuery = `SELECT * FROM orders WHERE id = $1;`;
  const itemsQuery = `
    SELECT oi.*, p.thumbnail 
    FROM order_items oi
    JOIN pins p ON oi.pin_id = p.id
    WHERE oi.order_id = $1;
  `;
  
  const orderRes = await pool.query(orderQuery, [parsedId]);
  if (orderRes.rows.length === 0) return null;
  
  const itemsRes = await pool.query(itemsQuery, [parsedId]);
  return { ...orderRes.rows[0], items: itemsRes.rows };
};

// 3. Fetch purchase history for a specific customer account
const fetchOrdersByUserId = async (userId, { page = 1, limit = 20 } = {}) => {
  page = clampInt(page, 1);
  limit = clampInt(limit, 20);
  const offset = (page - 1) * limit;
  const countResult = await pool.query('SELECT COUNT(*) FROM orders WHERE user_id = $1;', [userId]);
  const total = parseInt(countResult.rows[0].count, 10);
  const query = `SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3;`;
  const result = await pool.query(query, [userId, limit, offset]);
  return { rows: result.rows, total };
};

// 4. Fetch all orders (Admin dashboard control)
const fetchAllOrders = async ({ page = 1, limit = 20, order_status, order_source } = {}) => {
  page = clampInt(page, 1);
  limit = clampInt(limit, 20);
  const offset = (page - 1) * limit;
  const conditions = [];
  const values = [];
  let paramCount = 0;
  if (order_status) {
    paramCount++;
    conditions.push(`o.order_status = $${paramCount}`);
    values.push(order_status);
  }
  if (order_source) {
    paramCount++;
    conditions.push(`o.order_source = $${paramCount}`);
    values.push(order_source);
  }
  const whereClause = conditions.length > 0 ? ` WHERE ${conditions.join(' AND ')}` : '';
  
  const countQuery = `SELECT COUNT(*) FROM orders o${whereClause};`;
  const countResult = await pool.query(countQuery, values);
  const total = parseInt(countResult.rows[0].count, 10);
  
  const dataQuery = `
    SELECT o.*, p.payment_status, p.payment_method
    FROM orders o
    LEFT JOIN payments p ON o.id = p.order_id
    ${whereClause}
    ORDER BY o.created_at DESC
    LIMIT $${paramCount + 1} OFFSET $${paramCount + 2};
  `;
  const result = await pool.query(dataQuery, [...values, limit, offset]);
  return { rows: result.rows, total };
};

// 5. Update order status flow (PENDING -> CONFIRMED -> DELIVERED)
// Whitelisted so an arbitrary string becomes a clean 400 instead of a Postgres
// enum violation 500.
const ORDER_STATUSES = ['PENDING', 'CONFIRMED', 'DELIVERED', 'CANCELLED'];

const updateStatus = async (orderId, status) => {
  if (!ORDER_STATUSES.includes(status)) {
    throw badRequest('Invalid order status.');
  }
  const query = `UPDATE orders SET order_status = $1 WHERE id = $2 RETURNING *;`;
  const result = await pool.query(query, [status, orderId]);
  return result.rows[0];
};

// 6. Admin: Create custom order with optional new pin creation
const adminCreateOrder = async (orderData, items) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const {
      userId, customerName, customerNumber, customerSecondNum,
      customerEmail, deliveryMethod, shippingFee, deliveryAddress,
      gouvernorat, delegation, orderSource
    } = orderData;

    let totalQuantity = 0;
    const orderItems = [];

    for (const item of items) {
      let pinId = item.pinId;
      if (!pinId) {
        if (!item.label) throw badRequest('Each order item must have a label or pinId.');
        const price = Number(item.price);
        if (!Number.isFinite(price) || price <= 0) {
          throw badRequest(`New pin "${item.label}" must have a positive price.`);
        }
        const createPinQuery = `
          INSERT INTO pins (label, price, is_public, thumbnail, img)
          VALUES ($1, $2, false, $3, $4)
          RETURNING id;
        `;
        const pinResult = await client.query(createPinQuery, [item.label, price, item.thumbnail || null, item.thumbnail || null]);
        pinId = pinResult.rows[0].id;
      } else {
        pinId = toPositiveIntent(pinId, 'pinId');
      }

      let pinLabel;
      if (item.label !== undefined) {
        pinLabel = item.label;
      } else {
        const pinRes = await client.query('SELECT label FROM pins WHERE id = $1;', [pinId]);
        if (pinRes.rows.length === 0) throw badRequest(`Pin with ID ${pinId} does not exist.`);
        pinLabel = pinRes.rows[0].label;
      }

      const quantity = item.quantity === undefined || item.quantity === null || item.quantity === ''
        ? 1
        : toPositiveIntent(item.quantity, `Quantity for pin ${pinId}`);
      const priceAtPurchase = 3;
      totalQuantity += quantity;

      orderItems.push({ pinId, quantity, priceAtPurchase, pinLabel });
    }

    const computedTotal = Math.floor(totalQuantity / 2) * 5 + (totalQuantity % 2) * 3;
    const validatedShippingFee = toNonNegativeNumber(shippingFee || 0, 'Shipping fee');
    const grandTotal = computedTotal + validatedShippingFee;

    const orderQuery = `
      INSERT INTO orders (
        user_id, customer_name, customer_number, customer_second_num, customer_email,
        delivery_method, shipping_fee, total, delivery_address, gouvernorat, delegation, order_source
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *;
    `;

    const orderValues = [
      userId, customerName, customerNumber, customerSecondNum, customerEmail,
      deliveryMethod, validatedShippingFee, grandTotal, deliveryAddress, gouvernorat, delegation, orderSource || 'CUSTOM'
    ];

    const orderResult = await client.query(orderQuery, orderValues);
    const savedOrder = orderResult.rows[0];

    const itemInsertionQuery = `
      INSERT INTO order_items (order_id, pin_id, quantity, price_at_purchase, pin_label)
      VALUES ($1, $2, $3, $4, $5);
    `;

    for (const item of orderItems) {
      await client.query(itemInsertionQuery, [
        savedOrder.id, item.pinId, item.quantity, item.priceAtPurchase, item.pinLabel
      ]);
    }

    const paymentQuery = `
      INSERT INTO payments (order_id, amount, payment_method, payment_status)
      VALUES ($1, $2, 'CASH', 'PENDING')
      RETURNING *;
    `;
    const paymentResult = await client.query(paymentQuery, [savedOrder.id, grandTotal]);

    await client.query('COMMIT');
    return { ...savedOrder, items: orderItems, payment: paymentResult.rows[0] };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

module.exports = {
  createOrder,
  fetchOrderDetails,
  fetchOrdersByUserId,
  fetchAllOrders,
  updateStatus,
  adminCreateOrder
};