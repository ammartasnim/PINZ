const pool = require('../config/db');

// 1. Process Checkout (Fixed to handle historical pin_label insertion)
const createOrder = async (orderData, checkoutItems) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    const {
      userId, customerName, customerNumber, customerSecondNum,
      customerEmail, deliveryMethod, shippingFee, deliveryAddress,
      gouvernorat, delegation, orderSource
    } = orderData;

    let computedTotal = 0;
    const itemsWithPrices = [];

    // Fetch BOTH label and price securely from the db
    for (const item of checkoutItems) {
      const pinRes = await client.query('SELECT label, price FROM pins WHERE id = $1;', [item.pinId]);
      if (pinRes.rows.length === 0) {
        throw new Error(`Pin with ID ${item.pinId} does not exist.`);
      }
      
      const pinLabel = pinRes.rows[0].label;
      const priceAtPurchase = parseFloat(pinRes.rows[0].price);
      computedTotal += priceAtPurchase * parseInt(item.quantity);
      
      itemsWithPrices.push({
        pinId: item.pinId,
        quantity: item.quantity,
        priceAtPurchase,
        pinLabel // Keep track of the historical label snapshot
      });
    }

    const grandTotal = computedTotal + parseFloat(shippingFee);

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
      deliveryMethod, shippingFee, grandTotal, deliveryAddress, gouvernorat, delegation, orderSource || 'WEBSITE'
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

    await client.query('COMMIT');
    return { ...savedOrder, items: itemsWithPrices };

  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

// 2. Fetch specific order details 
const fetchOrderDetails = async (orderId) => {
  const orderQuery = `SELECT * FROM orders WHERE id = $1;`;
  const itemsQuery = `
    SELECT oi.*, p.thumbnail 
    FROM order_items oi
    JOIN pins p ON oi.pin_id = p.id
    WHERE oi.order_id = $1;
  `;
  
  const orderRes = await pool.query(orderQuery, [orderId]);
  if (orderRes.rows.length === 0) return null;
  
  const itemsRes = await pool.query(itemsQuery, [orderId]);
  return { ...orderRes.rows[0], items: itemsRes.rows };
};

// 3. Fetch purchase history for a specific customer account
const fetchOrdersByUserId = async (userId) => {
  const query = `SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC;`;
  const result = await pool.query(query, [userId]);
  return result.rows;
};

// 4. Fetch all orders (Admin dashboard control)
const fetchAllOrders = async () => {
  const query = `SELECT * FROM orders ORDER BY created_at DESC;`;
  const result = await pool.query(query);
  return result.rows;
};

// 5. Update order status flow (PENDING -> CONFIRMED -> DELIVERED)
const updateStatus = async (orderId, status) => {
  const query = `UPDATE orders SET order_status = $1 WHERE id = $2 RETURNING *;`;
  const result = await pool.query(query, [status, orderId]);
  return result.rows[0];
};

module.exports = {
  createOrder,
  fetchOrderDetails,
  fetchOrdersByUserId,
  fetchAllOrders,
  updateStatus
};