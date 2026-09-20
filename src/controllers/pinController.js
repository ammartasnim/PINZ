// src/controllers/pinController.js
const pinService = require('../services/pinService');
const { uploadToSupabase, uploadManyToSupabase, getPublicUrl, removeFromSupabase } = require('../utils/uploadToSupabase');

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
      ? getPublicUrl('pin-images', await uploadToSupabase(req.files.thumbnail[0], 'pin-images', 'thumbnails'))
      : req.body.thumbnail;
    const img = req.files?.img
      ? getPublicUrl('pin-images', await uploadToSupabase(req.files.img[0], 'pin-images', 'imgs'))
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
      payload.thumbnail = getPublicUrl('pin-images', await uploadToSupabase(req.files.thumbnail[0], 'pin-images', 'thumbnails'));
    }
    if (req.files?.img) {
      payload.img = getPublicUrl('pin-images', await uploadToSupabase(req.files.img[0], 'pin-images', 'imgs'));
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
// point; here we enforce the daily quota and then upload them to Supabase.
const DAILY_CUSTOM_PIN_LIMIT = 20;

const createCustomPins = async (req, res) => {
  let uploadedKeys = [];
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

    // Upload the moderated buffers to Supabase, then pass the public URLs to the service.
    uploadedKeys = await uploadManyToSupabase(files, 'pin-images', 'custom');
    files.forEach((file, i) => {
      file.publicUrl = getPublicUrl('pin-images', uploadedKeys[i]);
    });

    const pins = await pinService.createCustomPins(files, username);
    return res.status(201).json({ status: 'success', data: pins });
  } catch (error) {
    console.error('Error inside createCustomPins controller:', error.message);
    await removeFromSupabase('pin-images', uploadedKeys).catch(() => {});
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