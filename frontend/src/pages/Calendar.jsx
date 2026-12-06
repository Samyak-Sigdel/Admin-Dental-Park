import { useContext, useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Plus, Search, X } from 'lucide-react'
import { AdminContext } from '../context/AdminContext.jsx'
import Spinner from '../components/common/Spinner.jsx'
import BsDateInput from '../components/common/BsDateInput.jsx'
import AppointmentSummaryCards from '../components/calendar/AppointmentSummaryCards.jsx'
import MonthView from '../components/calendar/MonthView.jsx'
import WeekView from '../components/calendar/WeekView.jsx'
import DayView from '../components/calendar/DayView.jsx'
import AppointmentItem from '../components/calendar/AppointmentItem.jsx'
import AppointmentFormModal from '../components/calendar/AppointmentFormModal.jsx'
import AppointmentDetailsModal from '../components/calendar/AppointmentDetailsModal.jsx'
import { STATUS_OPTIONS } from '../components/calendar/calendarUtils.js'
import {
  BS_MAX_YEAR,
  BS_MIN_YEAR,
  BS_MONTHS,
  BS_WEEKDAYS,
  addDaysAdIso,
  adIsoToBsParts,
  adToBs,
  bsPartsToAdIso,
  bsToAdIso,
  formatAd,
  formatBsLong,
  nepalTodayAdIso,
  nepalTodayBsParts,
  toAdIsoDate,
  weekdayOfAdIso,
} from '../utils/nepaliDate.js'

const inputClass =
  'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600'

const navButtonClass =
  'inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40'

const MODES = [
  { value: 'month', label: 'Month' },
  { value: 'week', label: 'Week' },
  { value: 'day', label: 'Day' },
]

const Calendar = () => {
  const { getAppointments, getAppointmentSummary } = useContext(AdminContext)

  const [mode, setMode] = useState('month')
  // The one date the whole calendar is built around (AD "YYYY-MM-DD").
  // The Nepali month, the week and the day are all worked out from it.
  const [selectedIso, setSelectedIso] = useState(() => nepalTodayAdIso())

  const [filters, setFilters] = useState({ search: '', contact: '', status: '' })
  const [debounced, setDebounced] = useState(filters)

  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [summary, setSummary] = useState(null)
  const [results, setResults] = useState([])
  const [resultsLoading, setResultsLoading] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  const [booking, setBooking] = useState(null)
  const [detail, setDetail] = useState(null)
  const [goTo, setGoTo] = useState('')
  const [goToError, setGoToError] = useState('')

  const todayIso = nepalTodayAdIso()

  // Nepali year and month (0-11) of the selected date
  const view = useMemo(() => adIsoToBsParts(selectedIso) || { year: 2083, month: 0, day: 1 }, [selectedIso])

  // The AD dates covering the Nepali month ("to" is the first day AFTER the month)
  const monthRange = useMemo(() => {
    const first = bsPartsToAdIso(view.year, view.month, 1)
    const nextFirst = view.month === 11 ? bsPartsToAdIso(view.year + 1, 0, 1) : bsPartsToAdIso(view.year, view.month + 1, 1)
    return first && nextFirst ? { from: first, to: nextFirst } : null
  }, [view.year, view.month])
  const monthFrom = monthRange ? monthRange.from : null
  const monthTo = monthRange ? monthRange.to : null

  // The week (Sunday to Saturday) that contains the selected date
  const weekStartIso = addDaysAdIso(selectedIso, -weekdayOfAdIso(selectedIso))
  const weekEndIso = addDaysAdIso(weekStartIso, 6)

  // Which dates to load for the view that is open
  let fetchFrom = null
  let fetchTo = null
  if (mode === 'month') {
    fetchFrom = monthFrom
    fetchTo = monthTo
  } else if (mode === 'week') {
    fetchFrom = weekStartIso
    fetchTo = addDaysAdIso(weekStartIso, 7)
  } else {
    fetchFrom = selectedIso
    fetchTo = addDaysAdIso(selectedIso, 1)
  }

  const monthLabel = `${BS_MONTHS[view.month]} ${view.year}`

  // Title and small English-date line above the calendar
  let title = ''
  let subtitle = ''
  if (mode === 'month') {
    title = monthLabel
    subtitle = monthRange ? `${formatAd(monthRange.from)} – ${formatAd(addDaysAdIso(monthRange.to, -1))}` : ''
  } else if (mode === 'week') {
    const a = adIsoToBsParts(weekStartIso)
    const b = adIsoToBsParts(weekEndIso)
    if (a && b) {
      if (a.year === b.year && a.month === b.month) title = `${BS_MONTHS[a.month]} ${a.day} – ${b.day}, ${a.year}`
      else if (a.year === b.year) title = `${BS_MONTHS[a.month]} ${a.day} – ${BS_MONTHS[b.month]} ${b.day}, ${a.year}`
      else title = `${BS_MONTHS[a.month]} ${a.day}, ${a.year} – ${BS_MONTHS[b.month]} ${b.day}, ${b.year}`
    }
    subtitle = `${formatAd(weekStartIso)} – ${formatAd(weekEndIso)}`
  } else {
    title = `${BS_WEEKDAYS[weekdayOfAdIso(selectedIso)]}, ${formatBsLong(selectedIso)}`
    subtitle = formatAd(selectedIso)
  }

  // Wait a moment after typing before searching
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(filters), 300)
    return () => clearTimeout(timer)
  }, [filters])

  const searchText = debounced.search.trim()
  const contactText = debounced.contact.trim()
  const searching = Boolean(searchText || contactText)

  // Appointments of the dates being viewed (the filters apply here too)
  useEffect(() => {
    if (!fetchFrom || !fetchTo) return
    let ignore = false
    const load = async () => {
      setLoading(true)
      setError('')
      const params = { from: fetchFrom, to: fetchTo, limit: 1000 }
      if (debounced.status) params.status = debounced.status
      if (searchText) params.search = searchText
      if (contactText) params.contact = contactText
      const res = await getAppointments(params)
      if (ignore) return
      if (res.success) setAppointments(res.appointments)
      else {
        setAppointments([])
        setError(res.message || 'Could not load appointments.')
      }
      setLoading(false)
    }
    load()
    return () => {
      ignore = true
    }
  }, [fetchFrom, fetchTo, debounced.status, searchText, contactText, refreshKey, getAppointments])

  // Summary cards (Completed and Cancelled are counted for the Nepali month of the selected date)
  useEffect(() => {
    if (!monthFrom || !monthTo) return
    let ignore = false
    const load = async () => {
      const res = await getAppointmentSummary({ from: monthFrom, to: monthTo })
      if (!ignore && res.success) setSummary(res.summary)
    }
    load()
    return () => {
      ignore = true
    }
  }, [monthFrom, monthTo, refreshKey, getAppointmentSummary])

  // While searching: matching appointments from ALL dates
  useEffect(() => {
    if (!searching) return
    let ignore = false
    const load = async () => {
      setResultsLoading(true)
      const params = { limit: 200 }
      if (searchText) params.search = searchText
      if (contactText) params.contact = contactText
      if (debounced.status) params.status = debounced.status
      const res = await getAppointments(params)
      if (ignore) return
      setResults(res.success ? res.appointments : [])
      setResultsLoading(false)
    }
    load()
    return () => {
      ignore = true
    }
  }, [searching, searchText, contactText, debounced.status, refreshKey, getAppointments])

  // AD date -> that day's appointments
  const byDate = useMemo(() => {
    const map = new Map()
    appointments.forEach((a) => {
      const iso = toAdIsoDate(a.appointmentDate)
      if (!iso) return
      if (!map.has(iso)) map.set(iso, [])
      map.get(iso).push(a)
    })
    return map
  }, [appointments])

  const dayList = byDate.get(selectedIso) || []

  const jumpToIso = (iso) => {
    if (!adIsoToBsParts(iso)) return
    setSelectedIso(iso)
  }

  const openDay = (iso) => {
    jumpToIso(iso)
    setMode('day')
  }

  // Can the previous (-1) or next (+1) button move in the open view?
  const canShift = (dir) => {
    if (mode === 'month') {
      const month = view.month + dir
      if (month < 0) return view.year - 1 >= BS_MIN_YEAR
      if (month > 11) return view.year + 1 <= BS_MAX_YEAR
      return true
    }
    const parts = adIsoToBsParts(addDaysAdIso(selectedIso, dir * (mode === 'week' ? 7 : 1)))
    return Boolean(parts) && parts.year >= BS_MIN_YEAR && parts.year <= BS_MAX_YEAR
  }

  // Month view moves one Nepali month, week view 7 days, day view 1 day
  const shift = (dir) => {
    if (!canShift(dir)) return
    if (mode === 'month') {
      let year = view.year
      let month = view.month + dir
      if (month < 0) {
        month = 11
        year -= 1
      } else if (month > 11) {
        month = 0
        year += 1
      }
      const t = nepalTodayBsParts()
      const iso = t && t.year === year && t.month === month ? todayIso : bsPartsToAdIso(year, month, 1)
      if (iso) setSelectedIso(iso)
      return
    }
    setSelectedIso(addDaysAdIso(selectedIso, dir * (mode === 'week' ? 7 : 1)))
  }

  const handleGoTo = (e) => {
    e.preventDefault()
    const ad = bsToAdIso(goTo)
    const parts = ad ? adIsoToBsParts(ad) : null
    if (!parts || parts.year < BS_MIN_YEAR || parts.year > BS_MAX_YEAR) {
      setGoToError('Enter a valid Nepali date as YYYY-MM-DD')
      return
    }
    jumpToIso(ad)
    setGoTo('')
    setGoToError('')
  }

  const setFilter = (name, value) => setFilters((f) => ({ ...f, [name]: value }))
  const filtersActive = Boolean(filters.search || filters.contact || filters.status)

  const openBooking = () => {
    const iso = selectedIso >= todayIso ? selectedIso : todayIso
    setBooking({ bsDate: adToBs(iso) || '' })
  }

  const handleSaved = (appointment, ad) => {
    setBooking(null)
    jumpToIso(ad)
    setRefreshKey((k) => k + 1)
  }

  // After the admin completes, cancels, recalls or reschedules in the details window
  const handleChanged = (updated) => {
    setDetail(updated)
    const iso = toAdIsoDate(updated.appointmentDate)
    if (iso && !searching) jumpToIso(iso)
    setRefreshKey((k) => k + 1)
  }

  // Search results (all dates). In the month view they sit in the side panel, in the week and day views below the calendar.
  const resultsPanel = (
    <>
      <h3 className="text-sm font-semibold text-slate-900">Search results{resultsLoading ? '' : ` (${results.length})`}</h3>
      <p className="mb-3 text-xs text-slate-500">All dates. Click a date to open it in the calendar.</p>
      {resultsLoading ? (
        <Spinner label="Searching..." className="py-4" />
      ) : results.length === 0 ? (
        <p className="text-sm text-slate-500">No appointments match your search.</p>
      ) : (
        <ul className={mode === 'month' ? 'space-y-2' : 'grid gap-2 sm:grid-cols-2 xl:grid-cols-3'}>
          {results.map((a) => (
            <AppointmentItem key={a._id} appointment={a} showDate onPickDate={jumpToIso} onOpen={setDetail} />
          ))}
        </ul>
      )}
    </>
  )

  // The selected day (month view side panel)
  const dayPanel = (
    <>
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">
          {BS_WEEKDAYS[weekdayOfAdIso(selectedIso)]}, {formatBsLong(selectedIso)}
        </h3>
        <button type="button" onClick={() => setMode('day')} className="shrink-0 text-xs font-medium text-teal-700 hover:underline">
          Open day view
        </button>
      </div>
      <p className="mb-3 text-xs text-slate-500">
        {formatAd(selectedIso)} • {dayList.length} appointment{dayList.length === 1 ? '' : 's'}
      </p>
      {dayList.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-4 text-center">
          <p className="text-sm text-slate-500">No appointments on this date.</p>
          <button type="button" onClick={openBooking} className="mt-2 text-sm font-medium text-teal-700 hover:underline">
            Book one
          </button>
        </div>
      ) : (
        <ul className="space-y-2">
          {dayList.map((a) => (
            <AppointmentItem key={a._id} appointment={a} onOpen={setDetail} />
          ))}
        </ul>
      )}
    </>
  )

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Calendar</h1>
          <p className="text-sm text-slate-500">Patient appointments in the Nepali (B.S.) calendar</p>
        </div>
        <button
          type="button"
          onClick={openBooking}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
        >
          <Plus className="h-4 w-4" /> Book appointment
        </button>
      </div>

      <AppointmentSummaryCards summary={summary} periodLabel={`In ${monthLabel}`} />

      {/* Search and filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={filters.search}
              onChange={(e) => setFilter('search', e.target.value)}
              placeholder="Search patient name"
              aria-label="Search by patient name"
              className={`${inputClass} pl-9`}
            />
          </div>
          <input
            value={filters.contact}
            onChange={(e) => setFilter('contact', e.target.value)}
            placeholder="Search contact number"
            aria-label="Search by contact number"
            inputMode="tel"
            className={inputClass}
          />
          <select
            value={filters.status}
            onChange={(e) => setFilter('status', e.target.value)}
            aria-label="Filter by status"
            className={inputClass}
          >
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <form onSubmit={handleGoTo} noValidate className="flex gap-2">
            <BsDateInput
              id="goTo"
              name="goTo"
              value={goTo}
              onChange={(v) => {
                setGoTo(v)
                setGoToError('')
              }}
              className={inputClass}
              aria-label="Go to a Nepali date"
            />
            <button
              type="submit"
              className="shrink-0 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Go
            </button>
          </form>
        </div>
        {goToError && <p className="mt-2 text-xs text-red-600">{goToError}</p>}
        {filtersActive && (
          <button
            type="button"
            onClick={() => setFilters({ search: '', contact: '', status: '' })}
            className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline"
          >
            <X className="h-3 w-3" /> Clear filters
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          {error}
        </div>
      )}

      <div>
        {/* Navigation and the Month / Week / Day switcher */}
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => shift(-1)} disabled={!canShift(-1)} aria-label="Previous" className={navButtonClass}>
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => shift(1)} disabled={!canShift(1)} aria-label="Next" className={navButtonClass}>
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => jumpToIso(todayIso)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Today
          </button>
          <div className="ml-1">
            <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
            {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
          </div>

          <div className="ml-auto inline-flex rounded-lg border border-slate-300 bg-white p-0.5" role="tablist" aria-label="Calendar view">
            {MODES.map((m) => (
              <button
                key={m.value}
                type="button"
                role="tab"
                aria-selected={mode === m.value}
                onClick={() => setMode(m.value)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  mode === m.value ? 'bg-teal-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {loading && <Spinner label="Loading appointments..." className="py-2" />}

        {mode === 'month' && (
          <div className="grid gap-5 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <MonthView
                year={view.year}
                month={view.month}
                byDate={byDate}
                selectedIso={selectedIso}
                todayIso={todayIso}
                onSelect={setSelectedIso}
              />
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">{searching ? resultsPanel : dayPanel}</div>
          </div>
        )}

        {mode === 'week' && (
          <WeekView
            weekStartIso={weekStartIso}
            byDate={byDate}
            selectedIso={selectedIso}
            todayIso={todayIso}
            onOpenDay={openDay}
            onOpen={setDetail}
          />
        )}

        {mode === 'day' && <DayView list={dayList} onOpen={setDetail} onBook={openBooking} />}

        {mode !== 'month' && searching && <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">{resultsPanel}</div>}
      </div>

      {booking && <AppointmentFormModal defaultBsDate={booking.bsDate} onClose={() => setBooking(null)} onSaved={handleSaved} />}

      {detail && <AppointmentDetailsModal appointment={detail} onClose={() => setDetail(null)} onChanged={handleChanged} />}
    </div>
  )
}

export default Calendar