import { useContext, useEffect, useMemo, useRef, useState } from 'react'
import { CalendarPlus, ChevronLeft, ChevronRight, Plus, Search, SlidersHorizontal, X } from 'lucide-react'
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
import { btnPrimary, btnSecondary, iconBtn, inputClass } from '../components/calendar/calendarUi.jsx'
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
  const [showFilters, setShowFilters] = useState(false)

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

  // Swipe left / right on a phone to go to the next / previous period
  const touchStart = useRef(null)
  const onTouchStart = (e) => {
    const t = e.touches[0]
    touchStart.current = { x: t.clientX, y: t.clientY }
  }
  const onTouchEnd = (e) => {
    const s = touchStart.current
    touchStart.current = null
    if (!s) return
    const t = e.changedTouches[0]
    const dx = t.clientX - s.x
    const dy = t.clientY - s.y
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8) shift(dx < 0 ? 1 : -1)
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
  const advancedCount = [filters.contact, filters.status].filter(Boolean).length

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

  // A follow-up was booked: close the window and show its date. Filters are cleared so it is not hidden.
  const handleFollowUp = (appointment, ad) => {
    const empty = { search: '', contact: '', status: '' }
    setDetail(null)
    setFilters(empty)
    setDebounced(empty)
    jumpToIso(ad)
    setRefreshKey((k) => k + 1)
  }

  // Search results (all dates). In the month view they sit in the side panel, in the week and day views below the calendar.
  const resultsPanel = (
    <>
      <h3 className="text-base font-semibold text-slate-900">Search results{resultsLoading ? '' : ` (${results.length})`}</h3>
      <p className="mb-3 text-xs text-slate-500">All dates. Tap a date to open it in the calendar.</p>
      {resultsLoading ? (
        <Spinner label="Searching..." className="py-4" />
      ) : results.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center text-sm text-slate-500">No appointments match your search.</p>
      ) : (
        <ul className={mode === 'month' ? 'space-y-2.5' : 'grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3'}>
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
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-slate-900">
            {BS_WEEKDAYS[weekdayOfAdIso(selectedIso)]}, {formatBsLong(selectedIso)}
          </h3>
          <p className="text-xs text-slate-500">
            {formatAd(selectedIso)} • {dayList.length} appointment{dayList.length === 1 ? '' : 's'}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={openBooking}
            aria-label="Book appointment on this date"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-teal-700 transition-colors hover:bg-teal-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <Plus className="h-5 w-5" />
          </button>
          <button type="button" onClick={() => setMode('day')} className="rounded-lg px-2 py-1.5 text-xs font-medium text-teal-700 hover:bg-teal-100">
            Day view
          </button>
        </div>
      </div>
      <div className="mt-3">
        {dayList.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center">
            <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              <CalendarPlus className="h-5 w-5" />
            </span>
            <p className="mt-2 text-sm text-slate-500">No appointments on this date.</p>
            <button type="button" onClick={openBooking} className="mt-1 text-sm font-medium text-teal-700 hover:underline">
              Book one
            </button>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {dayList.map((a) => (
              <AppointmentItem key={a._id} appointment={a} onOpen={setDetail} />
            ))}
          </ul>
        )}
      </div>
    </>
  )

  return (
    <div className="mx-auto max-w-7xl space-y-4 sm:space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 sm:text-2xl">Calendar</h1>
          <p className="text-sm text-slate-500">Patient appointments in the Nepali (B.S.) calendar</p>
        </div>
        <button type="button" onClick={openBooking} className={`${btnPrimary} hidden sm:inline-flex`}>
          <Plus className="h-4 w-4" /> Book appointment
        </button>
      </div>

      <AppointmentSummaryCards summary={summary} periodLabel={`In ${monthLabel}`} />

      {/* Search and filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
          <div className="flex gap-2 lg:w-72 lg:shrink-0">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={filters.search}
                onChange={(e) => setFilter('search', e.target.value)}
                placeholder="Search patient name"
                aria-label="Search by patient name"
                className={`${inputClass} pl-10`}
              />
            </div>
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              aria-expanded={showFilters}
              className={`relative inline-flex h-[46px] items-center gap-2 rounded-xl border px-3 text-sm font-medium transition-colors lg:hidden ${
                showFilters ? 'border-teal-600 bg-teal-50 text-teal-700' : 'border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span className="hidden min-[400px]:inline">Filters</span>
              {advancedCount > 0 && (
                <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-teal-600 px-1 text-[11px] font-semibold text-white">{advancedCount}</span>
              )}
            </button>
          </div>

          <div className={`${showFilters ? 'grid' : 'hidden'} gap-3 sm:grid-cols-2 lg:grid lg:flex-1 lg:grid-cols-3`}>
            <input
              value={filters.contact}
              onChange={(e) => setFilter('contact', e.target.value)}
              placeholder="Search contact number"
              aria-label="Search by contact number"
              inputMode="tel"
              className={inputClass}
            />
            <select value={filters.status} onChange={(e) => setFilter('status', e.target.value)} aria-label="Filter by status" className={inputClass}>
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <form onSubmit={handleGoTo} noValidate className="flex gap-2 sm:col-span-2 lg:col-span-1">
              <div className="min-w-0 flex-1">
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
              </div>
              <button type="submit" className={`${btnSecondary} shrink-0`}>
                Go to date
              </button>
            </form>
          </div>
        </div>
        {goToError && <p className="mt-2 text-xs font-medium text-red-600">{goToError}</p>}
        {filtersActive && (
          <button
            type="button"
            onClick={() => setFilters({ search: '', contact: '', status: '' })}
            className="mt-3 inline-flex items-center gap-1 rounded-lg text-xs font-medium text-teal-700 hover:underline"
          >
            <X className="h-3.5 w-3.5" /> Clear filters
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          {error}
        </div>
      )}

      <div>
        {/* Navigation and the Month / Week / Day switcher */}
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={() => shift(-1)} disabled={!canShift(-1)} aria-label="Previous" className={iconBtn}>
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button type="button" onClick={() => shift(1)} disabled={!canShift(1)} aria-label="Next" className={iconBtn}>
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-semibold leading-tight text-slate-900 sm:text-xl">{title}</h2>
            {subtitle && <p className="truncate text-xs text-slate-500">{subtitle}</p>}
          </div>

          <button type="button" onClick={() => jumpToIso(todayIso)} className={`${btnSecondary} !min-h-[40px]`}>
            Today
          </button>

          <div className="order-last grid w-full grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 sm:order-none sm:w-auto" role="tablist" aria-label="Calendar view">
            {MODES.map((m) => (
              <button
                key={m.value}
                type="button"
                role="tab"
                aria-selected={mode === m.value}
                onClick={() => setMode(m.value)}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                  mode === m.value ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {loading && <Spinner label="Loading appointments..." className="py-2" />}

        <div onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} aria-busy={loading}>
          {mode === 'month' && (
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
              <MonthView
                year={view.year}
                month={view.month}
                byDate={byDate}
                selectedIso={selectedIso}
                todayIso={todayIso}
                onSelect={setSelectedIso}
              />
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 lg:sticky lg:top-20">{searching ? resultsPanel : dayPanel}</div>
            </div>
          )}

          {mode === 'week' && (
            <WeekView
              weekStartIso={weekStartIso}
              byDate={byDate}
              selectedIso={selectedIso}
              todayIso={todayIso}
              onSelect={setSelectedIso}
              onOpenDay={openDay}
              onOpen={setDetail}
            />
          )}

          {mode === 'day' && <DayView list={dayList} onOpen={setDetail} onBook={openBooking} />}
        </div>

        {mode !== 'month' && searching && <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">{resultsPanel}</div>}
      </div>

      {/* Phones: the booking button floats above the bottom bar */}
      <button
        type="button"
        onClick={openBooking}
        aria-label="Book appointment"
        className="fixed bottom-20 right-4 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-teal-600 text-white shadow-lg shadow-teal-900/20 transition-colors hover:bg-teal-700 active:bg-teal-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 sm:hidden"
      >
        <Plus className="h-6 w-6" />
      </button>

      {booking && <AppointmentFormModal defaultBsDate={booking.bsDate} onClose={() => setBooking(null)} onSaved={handleSaved} />}

      {detail && (
        <AppointmentDetailsModal appointment={detail} onClose={() => setDetail(null)} onChanged={handleChanged} onFollowUp={handleFollowUp} />
      )}
    </div>
  )
}

export default Calendar