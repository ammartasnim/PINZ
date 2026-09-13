const contactService = require('../services/contactEntryService');
const emailService = require('../services/emailService');

// POST /api/contact (Public - Anyone can submit)
const submitContact = async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;
    // Optional: If a user is logged in, grab their ID from token
    const userId = req.user ? req.user.id : null;

    if (!name || !email || !subject || !message) {
      return res.status(400).json({ status: 'fail', message: 'All fields are required.' });
    }

    const entry = await contactService.createEntry(name, email, subject, message, userId);

    // Notify the store inbox about the new contact entry (fire-and-forget)
    emailService.sendNewContactAlert(entry);

    return res.status(201).json({ status: 'success', data: entry });
  } catch (error) {
    console.error('Error in submitContact:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

// GET /api/contact (Admin Only)
const getContacts = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const { status } = req.query;
    const { rows, total } = await contactService.fetchAllEntries({ page, limit, status });
    return res.status(200).json({
      status: 'success', results: rows.length, total, page, limit,
      totalPages: Math.ceil(total / limit), data: rows
    });
  } catch (error) {
    console.error('Error in getContacts:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

// PATCH /api/contact/:id/toggle-read (Admin Only)
const toggleRead = async (req, res) => {
  try {
    const { id } = req.params;
    const entry = await contactService.fetchEntryById(id);
    
    if (!entry) {
      return res.status(404).json({ status: 'fail', message: 'Contact entry not found.' });
    }

    // Toggle logic between READ and UNREAD
    const nextStatus = entry.status === 'UNREAD' ? 'READ' : 'UNREAD';
    const updated = await contactService.updateStatus(id, nextStatus);
    
    return res.status(200).json({ status: 'success', data: updated });
  } catch (error) {
    console.error('Error in toggleRead:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

// PATCH /api/contact/:id/archive (Admin Only)
const archiveEntry = async (req, res) => {
  try {
    const { id } = req.params;
    const entry = await contactService.fetchEntryById(id);
    
    if (!entry) {
      return res.status(404).json({ status: 'fail', message: 'Contact entry not found.' });
    }

    const updated = await contactService.updateStatus(id, 'ARCHIVED');
    return res.status(200).json({ status: 'success', data: updated });
  } catch (error) {
    console.error('Error in archiveEntry:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

// POST /api/contact/:id/reply (Admin Only)
const replyToContact = async (req, res) => {
  try {
    const { id } = req.params;
    const { replyMessage } = req.body;

    if (!replyMessage) {
      return res.status(400).json({ status: 'fail', message: 'Reply message text is required.' });
    }

    const entry = await contactService.fetchEntryById(id);
    if (!entry) {
      return res.status(404).json({ status: 'fail', message: 'Contact entry not found.' });
    }

    // Email the customer's reply (fire-and-forget — failures are logged, never 500)
    emailService.sendContactReply(entry, replyMessage);

    // Mark as read automatically when replied to
    await contactService.updateStatus(id, 'READ');

    return res.status(200).json({ 
      status: 'success', 
      message: `Reply successfully dispatched to ${entry.email}.` 
    });
  } catch (error) {
    console.error('Error in replyToContact:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

// DELETE /api/contact/:id (Admin Only)
const deleteContact = async (req, res) => {
  try {
    const { id } = req.params;
    const entry = await contactService.fetchEntryById(id);
    
    if (!entry) {
      return res.status(404).json({ status: 'fail', message: 'Contact entry not found.' });
    }

    await contactService.removeEntry(id);
    return res.status(200).json({ status: 'success', message: 'Contact entry deleted successfully.' });
  } catch (error) {
    console.error('Error in deleteContact:', error.message);
    return res.status(500).json({ status: 'error', message: 'Internal server error.' });
  }
};

module.exports = {
  submitContact,
  getContacts,
  toggleRead,
  archiveEntry,
  replyToContact,
  deleteContact
};