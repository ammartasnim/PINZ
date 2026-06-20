const orderService = require('../services/orderService');
const paymentService = require('../services/paymentService');
const cartService = require('../services/cartService');
const notificationService = require('../services/notificationService');
const pool = require('../config/db'); // Required to pull client lists for global alerts

// POST /api/orders/checkout
// const checkout = async (req, res) => {
//   try {
//     const {
//       customerName, customerNumber, customerSecondNum, customerEmail,
//       deliveryMethod, shippingFee, deliveryAddress, gouvernorat, delegation,
//       items, orderSource
//     } = req.body;

//     // Optional user ID context if client is authenticated
//     const userId = req.user ? req.user.id : null;

//     if (!customerName || !customerNumber || !customerEmail || !deliveryMethod || !deliveryAddress || !gouvernorat || !delegation || !items || items.length === 0) {
//       return res.status(400).json({ status: 'fail', message: 'Missing mandatory shipping metadata or items details.' });
//     }

//     const orderPayload = {
//       userId, customerName, customerNumber, customerSecondNum, customerEmail,
//       deliveryMethod, shippingFee: shippingFee || 0, deliveryAddress, gouvernorat, delegation, orderSource
//     };

//     const completedOrder = await orderService.createOrder(orderPayload, items);

//     // If logged in, automatically wipe their online cart clean post-purchase
//     if (userId) {
//       await cartService.clearCartContents(userId);
//     }

//     return res.status(201).json({ status: 'success', data: completedOrder });
//   } catch (error) {
//     console.error('Error in checkout controller:', error.message);
//     return res.status(500).json({ status: 'error', message: error.message || 'Internal server error.' });
//   }
// };
const checkout = async (req, res) => {
  try {
    const {
      customerName, customerNumber, customerSecondNum, customerEmail,
      deliveryMethod, shippingFee, deliveryAddress, gouvernorat, delegation,
      items, orderSource,
      paymentMethod // 👈 1. Added paymentMethod parameter from frontend
    } = req.body;

    const userId = req.user ? req.user.id : null;

    if (!customerName || !customerNumber || !customerEmail || !deliveryMethod || !deliveryAddress || !gouvernorat || !delegation || !items || items.length === 0 || !paymentMethod) {
      return res.status(400).json({ status: 'fail', message: 'Missing mandatory shipping metadata, items, or payment method parameters.' });
    }

    const orderPayload = {
      userId, customerName, customerNumber, customerSecondNum, customerEmail,
      deliveryMethod, shippingFee: shippingFee || 0, deliveryAddress, gouvernorat, delegation, orderSource
    };

    // 2. Persist order structures inside the database
    const completedOrder = await orderService.createOrder(orderPayload, items);

    // 3. Initialize the corresponding payment tracker record automatically
    const paymentRecord = await paymentService.createPayment(completedOrder.id, completedOrder.total, paymentMethod);

    // If logged in, automatically wipe their online cart clean post-purchase
    if (userId) {
      await cartService.clearCartContents(userId);
    }

    // 4. Handle custom logic responses depending on selected platform method
    let redirectUrl = null;
    let paymentInstructions = "Order placed successfully.";

    if (paymentMethod === 'KONNECT') {
      // 💡 Integration point: Hit Konnect API here to get an authentic checkout token link
      // E.g., const session = await initKonnectSession(completedOrder.total); redirectUrl = session.payUrl;
      redirectUrl = `https://gateway.konnect.network/checkout/mock-session-token-${completedOrder.id}`;
    } else if (paymentMethod === 'D17_MANUAL') {
      paymentInstructions = "Please transfer the total amount to D17 number: XX-XXX-XX and upload your receipt photo.";
    }

    return res.status(201).json({
      status: 'success',
      data: {
        order: completedOrder,
        payment: paymentRecord,
        redirectUrl,
        paymentInstructions
      }
    });
  } catch (error) {
    console.error('Error in checkout controller:', error.message);
    return res.status(500).json({ status: 'error', message: error.message || 'Internal server error.' });
  }
};

// GET /api/orders/my-orders
const getMyOrders = async (req, res) => {
  try {
    const userId = req.user.id;
    const records = await orderService.fetchOrdersByUserId(userId);
    return res.status(200).json({ status: 'success', results: records.length, data: records });
  } catch (error) {
    console.error('Error in getMyOrders controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

// GET /api/orders/:id
const getSingleOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const order = await orderService.fetchOrderDetails(id);

    if (!order) {
      return res.status(404).json({ status: 'fail', message: 'Order reference not found.' });
    }

    // Protection Shield: Only the customer who placed it OR an Admin can view it
    if (req.user.role !== 'ADMIN' && order.user_id !== req.user.id) {
      return res.status(403).json({ status: 'fail', message: 'Unauthorized access to this order details profile.' });
    }

    return res.status(200).json({ status: 'success', data: order });
  } catch (error) {
    console.error('Error in getSingleOrder controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

// GET /api/orders (Admin Only)
const getAllOrders = async (req, res) => {
  try {
    const log = await orderService.fetchAllOrders();
    return res.status(200).json({ status: 'success', results: log.length, data: log });
  } catch (error) {
    console.error('Error in getAllOrders controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

// PATCH /api/orders/:id/status (Admin Only)
const changeStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ status: 'fail', message: 'Status property is required.' });
    }

    const updatedOrder = await orderService.updateStatus(orderId, status);
    if (updatedOrder) {
      if (status === 'CONFIRMED') {
        await notificationService.createNotification(
          updatedOrder.user_id,
          'ORDER_CONFIRMED',
          `📦 Your order #${orderId} has been confirmed and is being packed!`,
          orderId,
          `/orders/${orderId}`
        );
      } else if (status === 'DELIVERED') {
        await notificationService.createNotification(
          updatedOrder.user_id,
          'ORDER_DELIVERED',
          `🎉 Good news! Your order #${orderId} has been delivered successfully.`,
          orderId,
          `/orders/${orderId}`
        );
      }
    }
    else{
      return res.status(404).json({ status: 'fail', message: 'Order record not found.' });
    }

    return res.status(200).json({ status: 'success', data: updatedOrder });
  } catch (error) {
    console.error('Error in changeStatus controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

module.exports = {
  checkout,
  getMyOrders,
  getSingleOrder,
  getAllOrders,
  changeStatus
};