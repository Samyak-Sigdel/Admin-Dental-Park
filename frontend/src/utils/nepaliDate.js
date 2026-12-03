import NepaliDate from 'nepali-date-converter'

// The database stores every registration date as an English (AD) date at UTC midnight.
// This file is the ONE place that converts between that and Nepali (BS / Bikram Sambat) dates.
// The converter library supports BS years 2000 to 2090.

export const BS_MONTHS = [
  'Baisakh',
  'Jestha',
  'Asar',
  'Shrawan',
  'Bhadra',
  'Aswin',
  'Kartik',
  'Mangsir',
  'Poush',
  'Magh',
  'Falgun',
  'Chaitra',
]

const BS_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const pad = (n) => String(n).padStart(2, '0')

// The library returns a JS Date at LOCAL midnight, so read the LOCAL parts (not the UTC parts).
const toAdIso = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

// "2083-08-15" (BS) -> "2026-12-01" (AD). Returns null if the BS date does not exist.
// The library silently rolls impossible dates forward (2083-08-40 becomes 2083-09-11),
// so we convert back and check that we get exactly what was typed.
export const bsToAdIso = (bs) => {
  const text = String(bs || '').trim()
  if (!BS_PATTERN.test(text)) return null
  try {
    const nepali = new NepaliDate(text)
    if (nepali.format('YYYY-MM-DD') !== text) return null
    return toAdIso(nepali.toJsDate())
  } catch {
    return null
  }
}

export const isValidBs = (bs) => bsToAdIso(bs) !== null

// Date from the backend (e.g. "2026-12-01T00:00:00.000Z") -> "2083-08-15" (BS). Returns null on failure.
export const adToBs = (value) => {
  if (!value) return null
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return null
  try {
    // Dates are stored at UTC midnight, so take the UTC parts and rebuild a local date from them.
    const local = new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())
    return new NepaliDate(local).format('YYYY-MM-DD')
  } catch {
    return null
  }
}

// Today's Nepali date, e.g. "2083-08-15"
export const todayBs = () => {
  const now = new Date()
  const local = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  try {
    return new NepaliDate(local).format('YYYY-MM-DD')
  } catch {
    return ''
  }
}

// Backend date -> "15 Mangsir 2083". Returns '' if it cannot be converted.
export const formatBsLong = (value) => {
  const bs = adToBs(value)
  if (!bs) return ''
  const [year, month, day] = bs.split('-')
  return `${Number(day)} ${BS_MONTHS[Number(month) - 1]} ${year}`
}

// Backend date -> "01 Dec 2026" (English date, shown as a small reference)
export const formatAd = (value) => {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

// Turns typing like 20830815 into 2083-08-15 as the user types.
export const maskBsInput = (value) => {
  const digits = String(value || '').replace(/\D/g, '').slice(0, 8)
  let out = digits.slice(0, 4)
  if (digits.length > 4) out += `-${digits.slice(4, 6)}`
  if (digits.length > 6) out += `-${digits.slice(6, 8)}`
  return out
}

// A BS year (and optionally a BS month 1-12) -> the AD range that covers it.
// "from" is included, "to" is NOT included (it is the first day after the period).
export const bsPeriodToAdRange = (year, month) => {
  const y = Number(year)
  const m = month ? Number(month) : 0
  if (!Number.isInteger(y) || y < 2000) return null
  try {
    const start = new NepaliDate(y, m ? m - 1 : 0, 1)
    const end = m && m < 12 ? new NepaliDate(y, m, 1) : new NepaliDate(y + 1, 0, 1)
    return { from: toAdIso(start.toJsDate()), to: toAdIso(end.toJsDate()) }
  } catch {
    return null
  }
}

// BS years for the filter dropdown: next year first, then going back.
export const getBsYearOptions = (count = 20) => {
  const current = Number((todayBs() || '2083').slice(0, 4))
  return Array.from({ length: count }, (_, i) => current + 1 - i)
}