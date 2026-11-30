const express = require('express');
const router = express.Router();

const cartController = require('../controllers/cartController');
const { authenticate } = require('../middleware/auth');

// Apply authentication universally to all shopping cart utilities
router.use(authenticate);

router.route('/')
  .get(cartController.getCart)
  .delete(cartController.emptyCart);

router.route('/items')
  .post(cartController.addItemToCart);

router.route('/items/:pinId')
  .patch(cartController.updateCartItemQuantity)
  .delete(cartController.removeCartItem);

module.exports = router;