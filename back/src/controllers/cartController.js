const cartService = require('../services/cartService');

// GET /api/cart
const getCart = async (req, res) => {
  try {
    const userId = req.user.id;
    const items = await cartService.fetchCartByUserId(userId);

    // Dynamic Calculation: calculateCartTotal() implementation
    const cartTotal = items.reduce((sum, item) => sum + parseFloat(item.item_total), 0);

    return res.status(200).json({
      status: 'success',
      data: {
        items,
        cartTotal: parseFloat(cartTotal.toFixed(2))
      }
    });
  } catch (error) {
    console.error('Error in getCart:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

// POST /api/cart/items
const addItemToCart = async (req, res) => {
  try {
    const userId = req.user.id;
    const { pinId, quantity } = req.body;

    if (!pinId || !quantity || quantity <= 0) {
      return res.status(400).json({ status: 'fail', message: 'Valid pinId and quantity are required.' });
    }

    const updatedItem = await cartService.addItem(userId, pinId, parseInt(quantity));
    return res.status(200).json({ status: 'success', data: updatedItem });
  } catch (error) {
    console.error('Error in addItemToCart:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

// PATCH /api/cart/items/:pinId
const updateCartItemQuantity = async (req, res) => {
  try {
    const userId = req.user.id;
    const { pinId } = req.params;
    const { quantity } = req.body;

    if (!quantity || quantity <= 0) {
      return res.status(400).json({ status: 'fail', message: 'Quantity must be greater than zero.' });
    }

    const updatedItem = await cartService.updateItemQuantity(userId, parseInt(pinId), parseInt(quantity));
    
    if (!updatedItem) {
      return res.status(404).json({ status: 'fail', message: 'Item not found in your cart.' });
    }

    return res.status(200).json({ status: 'success', data: updatedItem });
  } catch (error) {
    console.error('Error in updateCartItemQuantity:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

// DELETE /api/cart/items/:pinId
const removeCartItem = async (req, res) => {
  try {
    const userId = req.user.id;
    const { pinId } = req.params;

    const removed = await cartService.removeItem(userId, parseInt(pinId));

    if (!removed) {
      return res.status(404).json({ status: 'fail', message: 'Item not found in your cart.' });
    }

    return res.status(200).json({ status: 'success', message: 'Item removed from cart.' });
  } catch (error) {
    console.error('Error in removeCartItem:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

// DELETE /api/cart
const emptyCart = async (req, res) => {
  try {
    const userId = req.user.id;
    await cartService.clearCartContents(userId);
    return res.status(200).json({ status: 'success', message: 'Cart cleared successfully.' });
  } catch (error) {
    console.error('Error in emptyCart:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

module.exports = {
  getCart,
  addItemToCart,
  updateCartItemQuantity,
  removeCartItem,
  emptyCart
};