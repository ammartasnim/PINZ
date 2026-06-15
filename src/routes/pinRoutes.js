// src/routes/pinRoutes.js
const express = require('express');
const router = express.Router();
const pinController = require('../controllers/pinController');

router.get('/', pinController.getAllPublicPins);
router.post('/', pinController.createPin);

router.get('/:id', pinController.getPinById);
router.patch('/:id', pinController.updatePin);
// router.patch('/:id', pinController.patchPin); // Linked cleanly right here
router.delete('/:id', pinController.deletePin);

module.exports = router;