// src/utils/cityLookup.js
import citiesData from '../assets/cities.json';

// Normalize a string for fuzzy comparison:
// lowercase + strip accents so "médina" matches "medina", "sidi boüsaid" matches "sidi bousaid"
const normalize = (str) =>
  str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, ''); // strip diacritics

// Build a flat map once at module load time (not on every keystroke):
// normalized_city_name → { gouvernorat, delegation }
// If the same city name appears in multiple delegations (rare but possible),
// the last one wins — acceptable tradeoff for this use case.
const buildCityMap = () => {
  const map = new Map();

  const tunisie = citiesData?.FR?.Tunisie;
  if (!tunisie?.governorates) return map;

  for (const gov of tunisie.governorates) {
    for (const del of gov.delegations || []) {
      // Index the delegation name itself as a recognizable place name
      map.set(normalize(del.nom), {
        gouvernorat: gov.nom,
        delegation: del.nom,
      });

      for (const city of del.cites || []) {
        map.set(normalize(city), {
          gouvernorat: gov.nom,
          delegation: del.nom,
        });
      }
    }
  }

  return map;
};

// Built once, reused on every lookup call
const CITY_MAP = buildCityMap();

// Extracts all governorate names for the dropdown
export const getGovernorates = () => {
  const tunisie = citiesData?.FR?.Tunisie;
  return (tunisie?.governorates || []).map((g) => g.nom);
};

// Extracts delegations for a given governorate name
export const getDelegations = (gouvernorat) => {
  const tunisie = citiesData?.FR?.Tunisie;
  const gov = (tunisie?.governorates || []).find((g) => g.nom === gouvernorat);
  return (gov?.delegations || []).map((d) => d.nom);
};

// Core detection function: scan the address text for any known city/delegation name.
// Returns { gouvernorat, delegation } on first match, or null if nothing found.
// Strategy: split the address into word-boundary tokens and check each token
// (and combinations of consecutive tokens for multi-word city names) against
// the map. This avoids "La" matching "La Médina" when someone types "La Marsa".
export const detectLocationFromAddress = (address) => {
  if (!address || address.trim().length < 3) return null;

  const normalizedAddress = normalize(address);

  // Try longest matches first to avoid partial word false positives.
  // We check substrings of up to 5 words since most city names are 1-3 words.
  const words = normalizedAddress.split(/\s+/);

  for (let windowSize = 5; windowSize >= 1; windowSize--) {
    for (let i = 0; i <= words.length - windowSize; i++) {
      const candidate = words.slice(i, i + windowSize).join(' ');

      // Only match if candidate is at least 4 chars — avoids "el", "la", "bab"
      // matching as standalone tokens when they appear as common prefixes.
      if (candidate.length < 4) continue;

      const match = CITY_MAP.get(candidate);
      if (match) return match;
    }
  }

  return null;
};