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

// ----------------------------------------------------------------------------
// Calendar helpers (added for the Calendar and Appointments feature).
// "AD ISO" means an English date written as "2026-12-01". In every function below
// a BS month is a number from 0 (Baisakh) to 11 (Chaitra).
// ----------------------------------------------------------------------------

export const BS_MIN_YEAR = 2000
// The converter supports up to 2090. The calendar stops one year earlier so that
// "the first day of next month" can always be worked out.
export const BS_MAX_YEAR = 2089

// Index 0 = Sunday ... 6 = Saturday (the calendar week starts on Sunday)
export const BS_WEEKDAYS = ['Sunday', 'Monday', 'Tuesady', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const BS_WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wedn', 'Thur', 'Fri', 'Sat']

const AD_ISO_PATTERN = /^\d{4}-\d{2}-\d{2}$/

// Backend date ("2026-12-01T00:00:00.000Z") or "2026-12-01" -> "2026-12-01". null if invalid.
export const toAdIsoDate = (value) => {
  if (!value) return null
  if (typeof value === 'string' && AD_ISO_PATTERN.test(value)) return value
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return null
  return d.toISOString().slice(0, 10)
}

// Nepal's today as an AD ISO date. Correct whatever the time zone of the browser is (Nepal is UTC+5:45).
export const nepalTodayAdIso = () => {
  const n = new Date(Date.now() + (5 * 60 + 45) * 60 * 1000)
  return `${n.getUTCFullYear()}-${pad(n.getUTCMonth() + 1)}-${pad(n.getUTCDate())}`
}

// "2026-12-01" + 1 -> "2026-12-02" (works across month and year ends)
export const addDaysAdIso = (iso, days) => {
  const d = new Date(`${iso}T00:00:00.000Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

// Weekday of an AD ISO date: 0 = Sunday ... 6 = Saturday
export const weekdayOfAdIso = (iso) => new Date(`${iso}T00:00:00.000Z`).getUTCDay()

// "2026-12-01" -> { year: 2083, month: 7, day: 15 } (month 7 = Mangsir). null on failure.
export const adIsoToBsParts = (iso) => {
  if (!AD_ISO_PATTERN.test(String(iso || ''))) return null
  try {
    const [y, m, d] = iso.split('-').map(Number)
    const bs = new NepaliDate(new Date(y, m - 1, d)).format('YYYY-MM-DD')
    const [year, month, day] = bs.split('-').map(Number)
    return { year, month: month - 1, day }
  } catch {
    return null
  }
}

// BS year, month (0-11) and day -> AD ISO date. null if that Nepali date does not exist.
export const bsPartsToAdIso = (year, month, day) => {
  try {
    const nepali = new NepaliDate(year, month, day)
    if (nepali.format('YYYY-MM-DD') !== `${year}-${pad(month + 1)}-${pad(day)}`) return null
    return toAdIso(nepali.toJsDate())
  } catch {
    return null
  }
}

// Nepal's today as BS parts: { year, month, day }
export const nepalTodayBsParts = () => adIsoToBsParts(nepalTodayAdIso())

// Number of days in a BS month (28 to 32). Worked out from the library's own data:
// the distance between the 1st of this month and the 1st of the next month. null if it cannot be found.
export const daysInBsMonth = (year, month) => {
  const first = bsPartsToAdIso(year, month, 1)
  const nextFirst = month === 11 ? bsPartsToAdIso(year + 1, 0, 1) : bsPartsToAdIso(year, month + 1, 1)
  if (!first || !nextFirst) return null
  return Math.round((new Date(`${nextFirst}T00:00:00.000Z`) - new Date(`${first}T00:00:00.000Z`)) / 86400000)
}

// Weekday (0 = Sunday) of the 1st day of a BS month. null if it cannot be found.
export const bsMonthStartWeekday = (year, month) => {
  const first = bsPartsToAdIso(year, month, 1)
  return first ? weekdayOfAdIso(first) : null
}

// "14:30" -> "2:30 PM". Returns '' if the time is not HH:mm.
export const formatTime12 = (time) => {
  const match = /^(\d{2}):(\d{2})$/.exec(String(time || ''))
  if (!match) return ''
  const hour = Number(match[1])
  return `${hour % 12 === 0 ? 12 : hour % 12}:${match[2]} ${hour >= 12 ? 'PM' : 'AM'}`
}