import API from './axios';

// Public: Submit a contact form entry
// Captures userId automatically if user is logged in (token in cookie)
// Error 400: name, email, subject, and message fields are required
export const submitContact = async ({ name, email, subject, message }) => {
  const response = await API.post('/contact', { name, email, subject, message });
  return response.data; // Shape: { status: 'success', data: { id, name, email, subject, message, status, user_id, created_at } }
};

// Admin Protected: Get all contact form submissions
export const getAllContacts = async (params = {}) => {
  const response = await API.get('/contact', { params });
  return response.data; // Shape: { status: 'success', results: N, data: [ { id, name, email, subject, message, status, created_at }, ... ] }
};

// Admin Protected: Toggle read/unread status on a contact entry
// Error 404: Contact entry not found
export const toggleRead = async (contactId) => {
  const response = await API.patch(`/contact/${contactId}/toggle-read`);
  return response.data; // Shape: { status: 'success', data: { id, name, email, subject, message, status, created_at } }
};

// Admin Protected: Archive a contact entry
// Error 404: Contact entry not found
export const archiveEntry = async (contactId) => {
  const response = await API.patch(`/contact/${contactId}/archive`);
  return response.data; // Shape: { status: 'success', data: { id, name, email, subject, message, status, created_at } }
};

// Admin Protected: Reply to a contact entry via email (Nodemailer integration point)
// Error 400: Reply message text is required | Error 404: Entry not found
export const replyToContact = async (contactId, replyMessage) => {
  const response = await API.post(`/contact/${contactId}/reply`, { replyMessage });
  return response.data; // Shape: { status: 'success', message: 'Reply successfully dispatched to email.' }
};

// Admin Protected: Delete a contact entry permanently
// Error 404: Contact entry not found
export const deleteContact = async (contactId) => {
  const response = await API.delete(`/contact/${contactId}`);
  return response.data; // Shape: { status: 'success', message: 'Contact entry deleted successfully.' }
};
