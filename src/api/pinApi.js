import API from './axios';

// ═══════════════════════════════════════════════════════════════════
//  PINS
// ═══════════════════════════════════════════════════════════════════

// Public: Fetch all active pins inventory (paginated)
export const getAllPins = async (params = {}) => {
  const response = await API.get('/pins', { params });
  // Shape: { status:'success', results, total, page, limit, totalPages, data: [...] }
  return response.data;
};

// Public: Fetch a single detailed pin profile
export const getPinDetails = async (pinId) => {
  const response = await API.get(`/pins/${pinId}`);
  return response.data; // Shape: { status: 'success', data: { id, label, ... } }
};

// Public: Fetch all pins in a specific pack
// Error 404: Pack not found
export const getPinsByPack = async (packId) => {
  const response = await API.get(`/pins/pack/${packId}`);
  // Shape: { status:'success', results: N, data: [ { id, label, price }, ... ] }
  return response.data;
};

// Admin Protected: Create a new pin in the catalog
// Error 400: Missing required fields | Error 409: Duplicate entry
export const createPin = async (pinData) => {
  const response = await API.post('/pins', pinData);
  return response.data; // Shape: { status: 'success', data: { id, label, ... } }
};

// Public: Upload one or more images to create custom pins
// Each image becomes a "Custom Pin {id}" at the standard unit price.
export const createCustomPins = async (formData) => {
  const response = await API.post('/pins/custom', formData);
  return response.data; // Shape: { status: 'success', data: [ { id, label, ... }, ... ] }
};

// Admin Protected: Update an existing pin's details
// Error 404: Pin not found
export const updatePin = async (pinId, pinData) => {
  const response = await API.patch(`/pins/${pinId}`, pinData);
  return response.data; // Shape: { status: 'success', data: { id, label, ... } }
};

// Admin Protected: Remove a pin from the catalog permanently
// Error 404: Pin not found
export const deletePin = async (pinId) => {
  const response = await API.delete(`/pins/${pinId}`);
  return response.data; // Shape: { status: 'success', message: '...' }
};

// ═══════════════════════════════════════════════════════════════════
//  LIKES
// ═══════════════════════════════════════════════════════════════════

// Protected: Toggle a like on a pin (like/unlike)
export const togglePinLike = async (pinId) => {
  const response = await API.post(`/likes/${pinId}/toggle`);
  return response.data; // Shape: { status: 'success', message: '...', data: { isLiked, likeCount } }
};

// Protected: Get all pins the current user has liked
export const getMyLikedPins = async () => {
  const response = await API.get('/likes/mine');
  return response.data; // Shape: { status: 'success', results: N, data: { pins: [...] } }
};

// Admin Protected: Get analytics overview of all pins' like counts
// Error 403: Not an admin
export const getPinsLikesOverview = async () => {
  const response = await API.get('/likes/overview');
  return response.data; // Shape: { status: 'success', data: { analytics: [...] } }
};

// ═══════════════════════════════════════════════════════════════════
//  FAVORITES (WISHLIST)
// ═══════════════════════════════════════════════════════════════════

// Protected: Toggle a pin in/out of the user's wishlist
export const togglePinFavorite = async (pinId) => {
  const response = await API.post(`/favorites/${pinId}/toggle`);
  return response.data; // Shape: { status: 'success', message: '...', data: { isFavorited } }
};

// Protected: Get pins in the current user's wishlist.
// Pass { page, limit } for the paginated list page; omit them to get every
// favorited pin back (legacy shape, used by heart-state seeders).
export const getMyFavorites = async (params = {}) => {
  const response = await API.get('/favorites/mine', { params });
  return response.data; // Shape: { status, results, total?, page?, limit?, totalPages?, data: { pins: [...] } }
};

// ═══════════════════════════════════════════════════════════════════
//  PIN PACKS
// ═══════════════════════════════════════════════════════════════════

// Public: List all pin packs
export const getAllPacks = async () => {
  const response = await API.get('/packs');
  return response.data; // Shape: { status: 'success', data: [ { id, name, description, coverImg }, ... ] }
};

// Public: Get a single pin pack by ID
// Error 404: Pack not found
export const getPackById = async (packId) => {
  const response = await API.get(`/packs/${packId}`);
  return response.data; // Shape: { status: 'success', data: { id, name, description, coverImg, pins: [...] } }
};

// Admin Protected: Create a new pin pack
// Error 400: Name required | Error 409: Duplicate name
export const createPack = async (packData) => {
  const response = await API.post('/packs', packData);
  return response.data; // Shape: { status: 'success', data: { id, name, ... } }
};

// Admin Protected: Update a pin pack
// Error 404: Pack not found | Error 409: Duplicate name
export const updatePack = async (packId, packData) => {
  const response = await API.patch(`/packs/${packId}`, packData);
  return response.data; // Shape: { status: 'success', data: { id, name, ... } }
};

// Admin Protected: Delete a pin pack
// Error 404: Pack not found
export const deletePack = async (packId) => {
  const response = await API.delete(`/packs/${packId}`);
  return response.data; // Shape: { status: 'success', message: '...' }
};

// Admin Protected: Assign pins to a pack
export const assignPinsToPack = async (packId, pinIds) => {
  const response = await API.post(`/packs/${packId}/pins`, { pinIds });
  return response.data;
};

// ═══════════════════════════════════════════════════════════════════
//  PIN TAGS
// ═══════════════════════════════════════════════════════════════════

// Public: List all available tags
export const getAllTags = async () => {
  const response = await API.get('/tags');
  return response.data; // Shape: { status: 'success', data: [ { id, name }, ... ] }
};

// Public: Get all pins associated with a specific tag
// Error 404: Tag not found
export const getPinsByTag = async (tagId) => {
  const response = await API.get(`/tags/${tagId}/pins`);
  return response.data; // Shape: { status: 'success', results: N, data: [ { id, label, ... }, ... ] }
};

// Public: Get all tags attached to a specific pin
// Error 404: Pin not found
export const getTagsByPin = async (pinId) => {
  const response = await API.get(`/pins/${pinId}/tags`);
  return response.data; // Shape: { status: 'success', data: [ { id, name }, ... ] }
};

// Admin Protected: Create a new tag
// Error 400: Name required | Error 409: Duplicate name
export const createTag = async (name) => {
  const response = await API.post('/tags', { name });
  return response.data; // Shape: { status: 'success', data: { id, name } }
};

// Admin Protected: Delete a tag permanently
// Error 404: Tag not found
export const deleteTag = async (tagId) => {
  const response = await API.delete(`/tags/${tagId}`);
  return response.data; // Shape: { status: 'success', message: '...' }
};

// Admin Protected: Link a tag to a pin
// Error 400: tagId required | Error 409: Already linked
export const addTag = async (pinId, tagId) => {
  const response = await API.post(`/pins/${pinId}/tags`, { tagId });
  return response.data; // Shape: { status: 'success', message: '...', data: { ... } }
};

// Admin Protected: Unlink a tag from a pin
// Error 404: Association not found
export const removeTag = async (pinId, tagId) => {
  const response = await API.delete(`/pins/${pinId}/tags/${tagId}`);
  return response.data; // Shape: { status: 'success', message: '...' }
};
