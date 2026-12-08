// Date ranges for the accounting dashboard.
// Every range is in AD ISO ("2026-12-01"): "from" is included, "to" is NOT included.
import {
  BS_MONTHS,
  BS_WEEKDAYS,
  addDaysAdIso,
  adIsoToBsParts,
  bsPartsToAdIso,
  weekdayOfAdIso,
} from './nepaliDate.js'

export const VIEWS = [
  { id: 'day', label: 'Day' },
  { id: 'week', label: 'Week' },
  { id: 'month', label: 'Month' },
  { id: 'year', label: 'Year' },
  { id: 'all', label: 'All' },
]

const daysBetween = (a, b) => Math.round((new Date(`${b}T00:00:00Z`) - new Date(`${a}T00:00:00Z`)) / 86400000)

const shortDate = (iso) => {
  const p = adIsoToBsParts(iso)
  return p ? `${p.day} ${BS_MONTHS[p.month]}` : iso
}

const monthStart = (year, month) => {
  if (month < 0) return bsPartsToAdIso(year - 1, 11, 1)
  if (month > 11) return bsPartsToAdIso(year + 1, 0, 1)
  return bsPartsToAdIso(year, month, 1)
}

// The range of the period that contains "anchor"
const rangeFor = (view, anchor) => {
  if (view === 'day') return { from: anchor, to: addDaysAdIso(anchor, 1) }
  if (view === 'week') {
    const from = addDaysAdIso(anchor, -weekdayOfAdIso(anchor)) // weeks start on Sunday
    return { from, to: addDaysAdIso(from, 7) }
  }
  const p = adIsoToBsParts(anchor)
  if (!p) return null
  const from = view === 'month' ? monthStart(p.year, p.month) : bsPartsToAdIso(p.year, 0, 1)
  const to = view === 'month' ? monthStart(p.year, p.month + 1) : bsPartsToAdIso(p.year + 1, 0, 1)
  return from && to ? { from, to } : null
}

// Smaller parts of the period, used for the chart
const slicesFor = (view, range) => {
  if (view === 'week') {
    return Array.from({ length: 7 }, (_, i) => {
      const from = addDaysAdIso(range.from, i)
      const day = BS_WEEKDAYS[i].slice(0, 3)
      return { from, to: addDaysAdIso(from, 1), short: day, label: `${day}, ${shortDate(from)}` }
    })
  }
  if (view === 'month') {
    const slices = []
    const total = daysBetween(range.from, range.to)
    const monthName = BS_MONTHS[adIsoToBsParts(range.from).month]
    for (let start = 0; start < total; start += 7) {
      const end = Math.min(start + 7, total)
      const short = end - start === 1 ? `${start + 1}` : `${start + 1}–${end}`
      slices.push({
        from: addDaysAdIso(range.from, start),
        to: addDaysAdIso(range.from, end),
        short,
        label: `${short} ${monthName}`,
      })
    }
    return slices
  }
  if (view === 'year') {
    const { year } = adIsoToBsParts(range.from)
    return BS_MONTHS.map((name, i) => ({
      from: monthStart(year, i),
      to: monthStart(year, i + 1),
      short: name.slice(0, 3),
      label: name,
    }))
  }
  return []
}

// Day and All time have no smaller parts of their own, so the chart shows the surrounding history:
// the 7 days ending on the selected day, or the last 5 Nepali years.
const historyFor = (view, anchor) => {
  if (view === 'day') {
    const slices = Array.from({ length: 7 }, (_, i) => {
      const from = addDaysAdIso(anchor, i - 6)
      const day = BS_WEEKDAYS[weekdayOfAdIso(from)].slice(0, 3)
      return { from, to: addDaysAdIso(from, 1), short: day, label: `${day}, ${shortDate(from)}` }
    })
    return { slices, chartTitle: 'Last 7 days' }
  }
  const { year } = adIsoToBsParts(anchor)
  const slices = Array.from({ length: 5 }, (_, i) => {
    const y = year - 4 + i
    return { from: monthStart(y, 0), to: monthStart(y + 1, 0), short: String(y), label: String(y) }
  })
  return { slices, chartTitle: 'Last 5 years' }
}

// Everything the page needs to know about the selected period
export const getPeriod = (view, anchor, today) => {
  if (view === 'all') return { view, label: 'All time', range: null, previous: null, ...historyFor(view, anchor) }

  const range = rangeFor(view, anchor)
  if (!range) return { view, label: 'Unknown period', range: null, slices: [], previous: null }

  const p = adIsoToBsParts(range.from)
  let label = String(p.year)
  if (view === 'month') label = `${BS_MONTHS[p.month]} ${p.year}`
  if (view === 'day') label = `${shortDate(range.from)} ${p.year}`
  if (view === 'week') label = `${shortDate(range.from)} – ${shortDate(addDaysAdIso(range.to, -1))}`

  // Compare with the period before. While the current period is still running,
  // compare only the same number of days, so the comparison is fair.
  let previous = null
  if (range.from <= today) {
    const before = rangeFor(view, addDaysAdIso(range.from, -1))
    if (before) {
      const running = today < range.to
      let to = before.to
      if (running) {
        const sameSpan = addDaysAdIso(before.from, daysBetween(range.from, today) + 1)
        if (sameSpan < to) to = sameSpan
      }
      const name = view === 'day' ? 'day before' : `previous ${view}`
      previous = {
        from: before.from,
        to,
        label: running && view !== 'day' ? `same days of ${name}` : name,
      }
    }
  }

  const chart = view === 'day' ? historyFor(view, range.from) : { slices: slicesFor(view, range), chartTitle: label }

  return { view, label, range, previous, ...chart }
}

// A date inside the period before (-1) or after (+1)
export const shiftAnchor = (view, anchor, step) => {
  const range = rangeFor(view, anchor)
  if (!range) return anchor
  const next = step < 0 ? addDaysAdIso(range.from, -1) : range.to
  return adIsoToBsParts(next) ? next : anchor
}