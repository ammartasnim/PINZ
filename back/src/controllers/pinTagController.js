const pinTagService = require('../services/pinTagService');

const createTag = async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) {
      return res.status(400).json({ status: 'fail', message: 'Tag name is required.' });
    }

    const newTag = await pinTagService.createTag(name);
    return res.status(201).json({ status: 'success', data: newTag });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ status: 'fail', message: 'A tag with this name already exists.' });
    }
    console.error('Error in createTag controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

const getAllTags = async (req, res) => {
  try {
    const tags = await pinTagService.fetchAllTags();
    return res.status(200).json({ status: 'success', data: tags });
  } catch (error) {
    console.error('Error in getAllTags controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

const deleteTag = async (req, res) => {
  try {
    const deletedTag = await pinTagService.removeTag(req.params.id);
    if (!deletedTag) {
      return res.status(404).json({ status: 'fail', message: 'Tag not found.' });
    }
    return res.status(200).json({ status: 'success', message: `Tag '${deletedTag.name}' deleted successfully.` });
  } catch (error) {
    console.error('Error in deleteTag controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

const getPinsByTag = async (req, res) => {
  try {
    const pins = await pinTagService.fetchPinsByTagId(req.params.tagId);
    return res.status(200).json({ status: 'success', results: pins.length, data: pins });
  } catch (error) {
    console.error('Error in getPinsByTag controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

const getTagsByPin = async (req, res) => {
  try {
    const { pinId } = req.params;
    const tags = await pinTagService.fetchTagsByPinId(pinId);
    return res.status(200).json({ status: 'success', data: tags });
  } catch (error) {
    console.error('Error in getTagsByPin controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

const addTag = async (req, res) => {
  try {
    const { pinId } = req.params;
    const { tagId } = req.body; // URL handles target pin, request body specifies chosen tag configuration

    if (!tagId) {
      return res.status(400).json({ status: 'fail', message: 'tagId parameter is required in request body.' });
    }

    const connection = await pinTagService.addTagToPin(pinId, tagId);
    return res.status(201).json({ status: 'success', message: 'Tag linked successfully.', data: connection });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({ status: 'fail', message: 'This pin already has this tag assigned.' });
    }
    console.error('Error in addTag controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

const removeTag = async (req, res) => {
  try {
    const { pinId, tagId } = req.params; // Fully localized clear out via clean REST URL mapping
    const success = await pinTagService.removeTagFromPin(pinId, tagId);
    if (!success) {
      return res.status(404).json({ status: 'fail', message: 'Specified tag association not found for this pin.' });
    }
    return res.status(200).json({ status: 'success', message: 'Tag unlinked from pin successfully.' });
  } catch (error) {
    console.error('Error in removeTag controller:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

module.exports = {
  createTag,
  getAllTags,
  deleteTag,
  getPinsByTag,
  getTagsByPin,
  addTag,
  removeTag
};