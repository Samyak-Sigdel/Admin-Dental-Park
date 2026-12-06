// NPR amount with Nepali-style commas, e.g. 150000 -> "NPR 1,50,000"
export const formatNpr = (value) =>
  `NPR ${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`

// A money amount typed by the admin: digits with at most 2 decimals
export const AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/