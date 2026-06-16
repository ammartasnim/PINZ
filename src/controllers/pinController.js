// src/controllers/pinController.js
const pinService = require('../services/pinService');

const getAllPublicPins = async (req, res) => {
  try {
    const pins = await pinService.fetchAllPublicPins();
    return res.status(200).json({ status: 'success', count: pins.length, data: pins });
  } catch (error) {
    console.error('Error inside getAllPublicPins controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error occurred.' });
  }
};

const createPin = async (req, res) => {
  try {
    const { label, price, thumbnail, img, description, is_public, pack_id } = req.body;

    if (!label || !price || !thumbnail || !img) {
      return res.status(400).json({ status: 'fail', message: 'Missing required fields.' });
    }

    const newPin = await pinService.createNewPin({ label, price, thumbnail, img, description, is_public, pack_id });
    return res.status(201).json({ status: 'success', data: newPin });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ 
        status: 'fail', 
        message: 'A pin with this label already exists in your inventory.' 
      });
    }
    console.error('Error inside createPin controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error occurred.' });
  }
};

const getPinById = async (req, res) => {
  try {
    // FIX: Parse and check ID format validity
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ status: 'fail', message: 'Invalid ID format. Must be an integer.' });
    }

    const pin = await pinService.fetchPinById(id);
    if (!pin) {
      return res.status(404).json({ status: 'fail', message: `Pin with ID ${id} could not be found.` });
    }

    return res.status(200).json({ status: 'success', data: pin });
  } catch (error) {
    console.error('Error inside getPinById controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error occurred.' });
  }
};

// const updatePin = async (req, res) => {
//   try {
//     // FIX: Parse and check ID format validity
//     const id = parseInt(req.params.id, 10);
//     if (isNaN(id)) {
//       return res.status(400).json({ status: 'fail', message: 'Invalid ID format. Must be an integer.' });
//     }

//     const { label, price, thumbnail, img, description, is_public, pack_id } = req.body;

//     if (!label || !price || !thumbnail || !img) {
//       return res.status(400).json({
//         status: 'fail',
//         message: 'Full replacement (PUT) requires: label, price, thumbnail, and img fields.'
//       });
//     }

//     const updatedPin = await pinService.modifyPin(id, { label, price, thumbnail, img, description, is_public, pack_id });
//     if (!updatedPin) {
//       return res.status(404).json({ status: 'fail', message: `Update failed: Pin with ID ${id} does not exist.` });
//     }

//     return res.status(200).json({ status: 'success', data: updatedPin });
//   } catch (error) {
//     console.error('Error inside updatePin controller:', error.message);
//     return res.status(500).json({ status: 'error', message: 'Internal server error occurred.' });
//   }
// };

// FIX: New Controller for Partial Updates (PATCH)
const updatePin = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ status: 'fail', message: 'Invalid ID format. Must be an integer.' });
    }

    // Ensure they didn't send an empty body payload {}
    if (Object.keys(req.body).length === 0) {
      return res.status(400).json({ status: 'fail', message: 'Patch failed: No modifiable fields were provided.' });
    }

    const updatedPin = await pinService.partialModifyPin(id, req.body);
    if (!updatedPin) {
      return res.status(404).json({ status: 'fail', message: `Patch failed: Pin with ID ${id} does not exist.` });
    }

    return res.status(200).json({ status: 'success', data: updatedPin });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ 
        status: 'fail', 
        message: 'A pin with this label already exists in your inventory.' 
      });
    }
    console.error('Error inside patchPin controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error occurred.' });
  }
};

const deletePin = async (req, res) => {
  try {
    // FIX: Parse and check ID format validity
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      return res.status(400).json({ status: 'fail', message: 'Invalid ID format. Must be an integer.' });
    }

    const deletedPin = await pinService.removePin(id);
    if (!deletedPin) {
      return res.status(404).json({ status: 'fail', message: `Deletion failed: Pin with ID ${id} does not exist.` });
    }

    return res.status(200).json({
      status: 'success',
      message: `Pin '${deletedPin.label}' was successfully removed from the catalog.`
    });
  } catch (error) {
    console.error('Error inside deletePin controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error occurred.' });
  }
};

const getPinsByPack = async (req, res) => {
  try {
    const { packId } = req.params;

    // Call the service method you just added
    const pins = await pinService.fetchPinsByPackId(packId);

    return res.status(200).json({
      status: 'success',
      results: pins.length,
      data: pins
    });
  } catch (error) {
    console.error('Error inside getPinsByPack controller:', error.message);
    return res.status(500).json({ 
      status: 'error', 
      message: 'Internal server error occurred.' 
    });
  }
};

module.exports = {
  getAllPublicPins,
  createPin,
  getPinById,
  getPinsByPack,
  updatePin,
  deletePin
};