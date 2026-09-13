// src/controllers/pinController.js
const pinService = require('../services/pinService');
const { persistCustomImages, removeCustomImages } = require('../services/storageService');

const getAllPublicPins = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const search = req.query.search || undefined;
    const tag_ids = req.query.tag_ids || undefined;
    const pack_id = req.query.pack_id || undefined;
    const { rows, total } = await pinService.fetchAllPublicPins({
      page, limit, search, tag_ids, pack_id: pack_id ? parseInt(pack_id, 10) : undefined
    });
    return res.status(200).json({
      status: 'success', results: rows.length, total, page, limit,
      totalPages: Math.ceil(total / limit), data: rows
    });
  } catch (error) {
    console.error('Error inside getAllPublicPins controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error occurred.' });
  }
};

const createPin = async (req, res) => {
  try {
    const { label, price, description, is_public, pack_id } = req.body;

    const thumbnail = req.files?.thumbnail
      ? `/uploads/thumbnails/${req.files.thumbnail[0].filename}`
      : req.body.thumbnail;
    const img = req.files?.img
      ? `/uploads/imgs/${req.files.img[0].filename}`
      : req.body.img;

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

    // Build update payload from text fields + uploaded files
    const payload = { ...req.body };
    if (req.files?.thumbnail) {
      payload.thumbnail = `/uploads/thumbnails/${req.files.thumbnail[0].filename}`;
    }
    if (req.files?.img) {
      payload.img = `/uploads/imgs/${req.files.img[0].filename}`;
    }

    if (Object.keys(payload).length === 0) {
      return res.status(400).json({ status: 'fail', message: 'Patch failed: No modifiable fields were provided.' });
    }

    const updatedPin = await pinService.partialModifyPin(id, payload);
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

// GET /api/pins/all (Admin Only)
const getAllPins = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const is_public = req.query.is_public !== undefined ? req.query.is_public === 'true' : undefined;
    const search = req.query.search || undefined;
    const { rows, total } = await pinService.fetchAllPins({ page, limit, is_public, search });
    return res.status(200).json({
      status: 'success', results: rows.length, total, page, limit,
      totalPages: Math.ceil(total / limit), data: rows
    });
  } catch (error) {
    console.error('Error inside getAllPins controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error occurred.' });
  }
};

// POST /api/pins/custom (Auth) — bulk-create custom pins from uploaded images.
// No label/price from the client: each image becomes a "Custom Pin {id}" at the
// standard 3 TND unit price, kept private. The client then adds them to a cart.
// Images arrive in memory and have already passed Sightengine moderation by this
// point; here we enforce the daily quota and then persist them to uploads/custom/.
const DAILY_CUSTOM_PIN_LIMIT = 20;

const createCustomPins = async (req, res) => {
  try {
    const files = req.files || [];
    if (files.length === 0) {
      return res.status(400).json({ status: 'fail', message: 'Please select at least one image.' });
    }

    const username = req.user?.username || 'Guest';

    const usedToday = await pinService.countCustomPinsToday(username);
    const remaining = Math.max(0, DAILY_CUSTOM_PIN_LIMIT - usedToday);
    if (files.length > remaining) {
      return res.status(400).json({
        status: 'fail',
        message: `Daily limit reached — you have ${remaining} custom-pin image(s) left today.`,
      });
    }

    await persistCustomImages(files);

    const pins = await pinService.createCustomPins(files, username);
    return res.status(201).json({ status: 'success', data: pins });
  } catch (error) {
    console.error('Error inside createCustomPins controller:', error.message);
    await removeCustomImages(req.files || []).catch(() => {});
    return res.status(500).json({ status: 'error', message: 'Internal server error occurred.' });
  }
};

module.exports = {
  getAllPublicPins,
  createPin,
  getPinById,
  getPinsByPack,
  updatePin,
  deletePin,
  getAllPins,
  createCustomPins
};