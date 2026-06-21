// src/config/konnect.js
const axios = require('axios');

// Sandbox vs production is purely a base URL switch — same API key works for both
// as long as you generated it from the sandbox dashboard for testing.
const KONNECT_BASE_URL = process.env.NODE_ENV === 'production'
  ? 'https://api.konnect.network/api/v2'
  : 'https://api.preprod.konnect.network/api/v2';

// Konnect authenticates via a single API key header, not Bearer.
// Header name per their docs is 'x-api-key'.
const konnectClient = axios.create({
  baseURL: KONNECT_BASE_URL,
  headers: {
    'x-api-key': process.env.KONNECT_API_KEY,
    'Content-Type': 'application/json',
  },
});

module.exports = { konnectClient };