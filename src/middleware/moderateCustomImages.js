// src/middleware/moderateCustomImages.js
const axios = require('axios');
const FormData = require('form-data');

// Stream each Multer in-memory buffer to a Sightengine moderation workflow and
// reject the request if the workflow returns "reject". Every upload only touches
// disk (via the controller's storageService) AFTER every file has passed.
const moderateCustomImages = async (req, res, next) => {
  const files = req.files || [];
  if (files.length === 0) {
    return res.status(400).json({ status: 'fail', message: 'Please select an image file to upload.' });
  }

  if (!process.env.SIGHTENGINE_WORKFLOW_ID) {
    console.warn('[Sightengine Warning]: SIGHTENGINE_WORKFLOW_ID is not set.');
    if (process.env.MODERATION_FAIL_OPEN === 'true') {
      return next();
    }
    return res.status(500).json({ status: 'error', message: 'Image content inspection failed. Please try again later.' });
  }

  try {
    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      const form = new FormData();
      form.append('media', file.buffer, {
        filename: file.originalname || 'upload.jpg',
        contentType: file.mimetype,
        knownLength: file.buffer.length,
      });
      form.append('workflow', process.env.SIGHTENGINE_WORKFLOW_ID);
      form.append('api_user', process.env.SIGHTENGINE_API_USER);
      form.append('api_secret', process.env.SIGHTENGINE_API_SECRET);

      const response = await axios.post('https://api.sightengine.com/1.0/check-workflow.json', form, {
        headers: form.getHeaders(),
        timeout: 20000, // 20-second request timeout
      });

      const data = response.data;
      if (data.status !== 'success') {
        throw new Error(`Sightengine response status: ${data.status}`);
      }

      const action = data.summary && data.summary.action;
      if (action !== 'accept' && action !== 'reject') {
        throw new Error(`Unexpected workflow action: ${action}`);
      }

      if (action === 'reject') {
        return res.status(400).json({
          status: 'fail',
          message: 'Upload rejected: image violates content safety guidelines.',
          details: `File #${i + 1} was flagged by content moderation.`,
        });
      }
    }

    // Passed safety inspection — continue route execution
    console.log(`[Sightengine Workflow] Passed: ${files.length} file(s) cleared.`);
    return next();
  } catch (error) {
    console.error('[Sightengine Moderation Error]:', error.response?.data || error.message);

    // Fail-Open Handling: keep the store functional if the service errors or
    // its daily/monthly limit is hit
    if (process.env.MODERATION_FAIL_OPEN === 'true') {
      console.warn('[Moderation Warning]: Bypassing moderation check due to service failure (FAIL_OPEN=true).');
      return next();
    }

    return res.status(500).json({
      status: 'error',
      message: 'Image content inspection failed. Please try again later.',
    });
  }
};

module.exports = { moderateCustomImages };