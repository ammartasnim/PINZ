const orderService = require('../services/orderService');
const cartService = require('../services/cartService');
const notificationService = require('../services/notificationService');
const emailService = require('../services/emailService');
const pool = require('../config/db'); // Required to pull client lists for global alerts
const { uploadToSupabase, getPublicUrl } = require('../utils/uploadToSupabase');

// POST /api/orders/checkout
const checkout = async (req, res) => {
  try {
    const {
      customerName, customerNumber, customerSecondNum, customerEmail,
      deliveryMethod, shippingFee, deliveryAddress, gouvernorat, delegation,
      items, orderSource,
      paymentMethod // 👈 1. Added paymentMethod parameter from frontend
    } = req.body;

    const userId = req.user ? req.user.id : null;

    const isHandToHand = deliveryMethod === 'HAND_TO_HAND';

    if (!customerName || !customerNumber || !customerEmail || !deliveryMethod || !items || items.length === 0 || !paymentMethod) {
      return res.status(400).json({ status: 'fail', message: 'Missing mandatory customer, items, or payment method parameters.' });
    }

    if (!isHandToHand && (!deliveryAddress || !gouvernorat || !delegation)) {
      return res.status(400).json({ status: 'fail', message: 'Missing mandatory shipping metadata parameters.' });
    }

    // Payment method must match the delivery method: Rapid Poste is pre-paid
    // (D17 transfer only), delivery service & hand-to-hand accept either cash
    // or D17.
    if (deliveryMethod === 'RAPID_POSTE' && paymentMethod !== 'D17_MANUAL') {
      return res.status(400).json({ status: 'fail', message: 'Rapid Poste orders must be paid via D17 bank transfer.' });
    }
    if (deliveryMethod === 'DELIVERY_SERVICE' && !['CASH', 'D17_MANUAL'].includes(paymentMethod)) {
      return res.status(400).json({ status: 'fail', message: 'Delivery service orders can be paid cash or via D17 bank transfer.' });
    }
    if (isHandToHand && !['CASH', 'D17_MANUAL'].includes(paymentMethod)) {
      return res.status(400).json({ status: 'fail', message: 'Hand-to-hand orders can be paid cash or via D17 bank transfer.' });
    }

    const orderPayload = {
      userId, customerName, customerNumber, customerSecondNum, customerEmail,
      deliveryMethod,
      shippingFee: isHandToHand ? 3 : (shippingFee || 0),
      deliveryAddress: isHandToHand ? (deliveryAddress || 'Meetup to be agreed') : deliveryAddress,
      gouvernorat: isHandToHand ? 'Tunis' : gouvernorat,
      delegation: isHandToHand ? 'Meetup' : delegation,
      orderSource
    };

    // 2. Persist order structures (order + payment) atomically in the database
    const completedOrder = await orderService.createOrder(orderPayload, items, paymentMethod);

    // Notify the store inbox about the new website order (fire-and-forget)
    emailService.sendNewOrderAlert(completedOrder);

    // If logged in, automatically wipe their online cart clean post-purchase
    if (userId) {
      await cartService.clearCartContents(userId);
    }

    // 4. Handle custom logic responses depending on selected platform method
    let redirectUrl = null;
    let paymentInstructions = "Order placed successfully.";

    if (paymentMethod === 'D17_MANUAL') {
      paymentInstructions = "Please transfer the total amount to D17 number: XX-XXX-XX and upload your receipt photo.";
    } else if (paymentMethod === 'CASH') {
      paymentInstructions = "Pay in cash upon delivery.";
    }

    return res.status(201).json({
      status: 'success',
      data: {
        order: completedOrder,
        payment: completedOrder.payment,
        redirectUrl,
        paymentInstructions
      }
    });
  } catch (error) {
    console.error('Error in checkout controller:', error.message);
    const statusCode = error.statusCode || 500;
    const message = error.statusCode ? error.message : 'Internal server error.';
    return res.status(statusCode).json({ status: 'error', message });
  }
};

// GET /api/orders/my-orders
const getMyOrders = async (req, res) => {
  try {
    const userId = req.user.id;
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const { rows, total } = await orderService.fetchOrdersByUserId(userId, { page, limit });
    return res.status(200).json({
      status: 'success', results: rows.length, total, page, limit,
      totalPages: Math.ceil(total / limit), data: rows
    });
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
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const { order_status, order_source } = req.query;
    const { rows, total } = await orderService.fetchAllOrders({ page, limit, order_status, order_source });
    return res.status(200).json({
      status: 'success', results: rows.length, total, page, limit,
      totalPages: Math.ceil(total / limit), data: rows
    });
  } catch (error) {
    console.error('Error in getAllOrders controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

// PATCH /api/orders/:id/status (Admin Only)
const changeStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ status: 'fail', message: 'Status property is required.' });
    }

    const updatedOrder = await orderService.updateStatus(id, status);
    if (updatedOrder) {
      if (status === 'CONFIRMED') {
        await notificationService.createNotification(
          updatedOrder.user_id,
          'ORDER_CONFIRMED',
          `📦 Your order #${id} has been confirmed and is being packed!`,
          id,
          `/orders/${id}`
        );
      } else if (status === 'DELIVERED') {
        await notificationService.createNotification(
          updatedOrder.user_id,
          'ORDER_DELIVERED',
          `✅ Your order has been delivered. Thank you for purchasing!!`,
          id,
          `/orders/${id}`
        );
      }

      // Email the customer about the status change (respects their email prefs)
      await notificationService.maybeEmailOrderUpdate(updatedOrder, status);
    }
    else{
      return res.status(404).json({ status: 'fail', message: 'Order record not found.' });
    }

    return res.status(200).json({ status: 'success', data: updatedOrder });
  } catch (error) {
    console.error('Error in changeStatus controller:', error.message);
    const statusCode = error.statusCode || 500;
    const message = error.statusCode ? error.message : 'Internal server error.';
    return res.status(statusCode).json({ status: 'error', message });
  }
};

// POST /api/orders/admin/create (Admin Only — Custom Orders)
const adminCreateOrder = async (req, res) => {
  try {
    const {
      customerName, customerNumber, customerSecondNum,
      deliveryMethod, shippingFee, deliveryAddress, gouvernorat, delegation,
      items
    } = req.body;

    const chosenDelivery = deliveryMethod || 'HAND_TO_HAND';
    const isHandToHand = chosenDelivery === 'HAND_TO_HAND';

    if (!customerName || !customerNumber) {
      return res.status(400).json({ status: 'fail', message: 'Missing mandatory customer fields.' });
    }

    if (!isHandToHand && (!deliveryAddress || !gouvernorat || !delegation)) {
      return res.status(400).json({ status: 'fail', message: 'Missing mandatory shipping metadata fields.' });
    }

    const parsedItems = typeof items === 'string' ? JSON.parse(items) : (items || []);

    // Map uploaded files to custom pin items by index (async: each custom image
    // is uploaded to Supabase and its public URL stored on the item).
    const files = req.files || [];
    const itemsWithImages = [];
    for (let idx = 0; idx < parsedItems.length; idx++) {
      const item = parsedItems[idx];
      if (item.type === 'custom') {
        const file = files.find((f) => f.fieldname === `itemImage_${idx}`);
        if (file) {
          const key = await uploadToSupabase(file, 'pin-images', 'custom');
          item.thumbnail = getPublicUrl('pin-images', key);
        }
      }
      itemsWithImages.push(item);
    }

    // Find or create a GUEST user for this customer
    const userService = require('../services/userService');
    const guestUser = await userService.findOrCreateGuestUser(customerName, '', customerNumber);

    const orderPayload = {
      userId: guestUser.id,
      customerName, customerNumber, customerSecondNum,
      customerEmail: '',
      deliveryMethod: chosenDelivery,
      shippingFee: isHandToHand ? 3 : (shippingFee || 0),
      deliveryAddress: isHandToHand ? (deliveryAddress || 'Meetup to be agreed') : deliveryAddress,
      gouvernorat: isHandToHand ? 'Tunis' : gouvernorat,
      delegation: isHandToHand ? 'Meetup' : delegation,
      orderSource: 'CUSTOM'
    };

    const completedOrder = await orderService.adminCreateOrder(orderPayload, itemsWithImages);

    return res.status(201).json({ status: 'success', data: completedOrder });
  } catch (error) {
    console.error('Error in adminCreateOrder controller:', error.message);
    const statusCode = error.statusCode || 500;
    const message = error.statusCode ? error.message : 'Internal server error.';
    return res.status(statusCode).json({ status: 'error', message });
  }
};

module.exports = {
  checkout,
  getMyOrders,
  getSingleOrder,
  getAllOrders,
  changeStatus,
  adminCreateOrder
};