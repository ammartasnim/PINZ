// Central pair-pricing model shared by Cart / Checkout / CustomPin.
// Standard unit price 3 TND; every 2 pins bundle into a 5 TND pair,
// so 2 pins cost 5 dt (not 6), 3 pins cost 8 dt, 4 cost 10 dt, etc.
export const UNIT_PRICE = 3;

export const pairPrice = (quantity) => Math.floor(quantity / 2) * 5 + (quantity % 2) * 3;

// Raw per-unit sum (3 × quantity for every line).
export const pairRawTotal = (items) => items.reduce((sum, i) => sum + (i.quantity || 0) * UNIT_PRICE, 0);

// Pair-priced subtotal across the whole cart.
export const pairItemsSubtotal = (items) => pairPrice(items.reduce((sum, i) => sum + (i.quantity || 0), 0));