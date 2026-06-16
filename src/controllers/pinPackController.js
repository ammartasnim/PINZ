const pinPackService = require('../services/pinPackService');

const createPack = async (req, res) => {
  try {
    const { name, description, coverImg } = req.body;
    if (!name) {
      return res.status(400).json({ status: 'fail', message: 'Pack name field is required.' });
    }

    const newPack = await pinPackService.createPack({ name, description, coverImg });
    return res.status(201).json({ status: 'success', data: newPack });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ status: 'fail', message: 'A pin pack with this name already exists.' });
    }
    console.error('Error creating pin pack:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

const getAllPacks = async (req, res) => {
  try {
    const packs = await pinPackService.getAllPacks();
    return res.status(200).json({ status: 'success', data: packs });
  } catch (error) {
    console.error('Error fetching pin packs:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

const getPackById = async (req, res) => {
  try {
    const pack = await pinPackService.getPackById(req.params.id);
    if (!pack) {
      return res.status(404).json({ status: 'fail', message: 'Pin pack not found.' });
    }
    return res.status(200).json({ status: 'success', data: pack });
  } catch (error) {
    console.error('Error fetching pin pack:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

const updatePack = async (req, res) => {
  try {
    const updatedPack = await pinPackService.updatePack(req.params.id, req.body);
    if (!updatedPack) {
      return res.status(404).json({ status: 'fail', message: 'Pin pack not found.' });
    }
    return res.status(200).json({ status: 'success', data: updatedPack });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ status: 'fail', message: 'A pin pack with this name already exists.' });
    }
    console.error('Error updating pin pack:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

const deletePack = async (req, res) => {
  try {
    const executed = await pinPackService.deletePack(req.params.id);
    if (!executed) {
      return res.status(404).json({ status: 'fail', message: 'Pin pack not found.' });
    }
    return res.status(200).json({ status: 'success', message: 'Pin pack removed successfully.' });
  } catch (error) {
    console.error('Error deleting pin pack:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

module.exports = {
  createPack,
  getAllPacks,
  getPackById,
  updatePack,
  deletePack
};