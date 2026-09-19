// src/utils/validation.js
// Shared sanitizers for numeric route params and pagination so bad client
// input becomes a clean 404/fallback instead of a Postgres type-error 500.

// Returns a positive integer, or null for anything that isn't one (NaN,
// fractions, zero, negatives, empty strings, junk like "1abc" or "-3").
const toPositiveId = (value) => {
  if (value === undefined || value === null || value === '') return null;
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
};

// Coerce a raw page/limit query value to an integer >= 1, falling back to the
// caller's default when it's missing / zero / negative / not a number.
const clampInt = (value, fallback) => {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isInteger(num) || num < 1) return fallback;
  return num;
};

module.exports = { toPositiveId, clampInt };