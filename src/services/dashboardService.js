const pool = require('../config/db');

const getDashboardStats = async () => {
  const [ordersRes, pinsRes, contactsRes, usersRes, paymentsRes, revenueRes] = await Promise.all([
    pool.query('SELECT COUNT(*), order_status FROM orders GROUP BY order_status'),
    pool.query('SELECT COUNT(*) FROM pins WHERE is_public = true'),
    pool.query(`SELECT COUNT(*) FROM contact_entries WHERE status = 'UNREAD'`),
    pool.query("SELECT COUNT(*) FROM users WHERE role IN ('CLIENT', 'GUEST')"),
    pool.query("SELECT COUNT(*) FROM payments WHERE payment_status = 'PENDING'"),
    pool.query('SELECT COALESCE(SUM(total), 0) AS revenue FROM orders'),
    pool.query('SELECT * FROM orders ORDER BY created_at DESC LIMIT 5'),
  ]);

  const orderCounts = { PENDING: 0, CONFIRMED: 0, DELIVERED: 0, CANCELLED: 0 };
  for (const row of ordersRes.rows) orderCounts[row.order_status] = parseInt(row.count, 10);
  const totalOrders = Object.values(orderCounts).reduce((a, b) => a + b, 0);

  return {
    totalOrders,
    totalRevenue: parseFloat(revenueRes.rows[0].revenue),
    pendingOrders: orderCounts.PENDING,
    confirmedOrders: orderCounts.CONFIRMED,
    deliveredOrders: orderCounts.DELIVERED,
    cancelledOrders: orderCounts.CANCELLED,
    publicPins: parseInt(pinsRes.rows[0].count, 10),
    unreadContacts: parseInt(contactsRes.rows[0].count, 10),
    pendingPayments: parseInt(paymentsRes.rows[0].count, 10),
    clientCount: parseInt(usersRes.rows[0].count, 10),
    recentOrders: revenueRes.rows,
  };
};

module.exports = { getDashboardStats };
