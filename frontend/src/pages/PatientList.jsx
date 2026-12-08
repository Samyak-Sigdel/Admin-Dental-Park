import { useContext, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, ArrowDownAZ, ArrowUpAZ, Inbox, RefreshCw, UserPlus, Users } from 'lucide-react'
import { AdminContext } from '../context/AdminContext.jsx'
import PatientFilters from '../components/patients/PatientFilters.jsx'
import PatientTable from '../components/patients/PatientTable.jsx'
import Pagination from '../components/common/Pagination.jsx'
import Spinner from '../components/common/Spinner.jsx'
import { bsPeriodToAdRange, bsToAdIso, isValidBs } from '../utils/nepaliDate.js'

const PAGE_SIZE = 100

// date, month and year are all NEPALI (B.S.) values here.
// They are converted to English (AD) dates just before the request is sent.
const DEFAULT_FILTERS = {
  search: '',
  regNumber: '',
  contact: '',
  category: '',
  date: '',
  month: '',
  year: '',
  order: 'desc',
  page: 1,
  limit: PAGE_SIZE,
}

const PatientList = () => {
  const { getPatients } = useContext(AdminContext)
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [searchInput, setSearchInput] = useState('')
  const [regInput, setRegInput] = useState('')
  const [contactInput, setContactInput] = useState('')
  const [dateInput, setDateInput] = useState('')
  const [patients, setPatients] = useState([])
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: PAGE_SIZE, totalPages: 1 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Wait 400ms after the admin stops typing before searching
  useEffect(() => {
    const t = setTimeout(() => {
      setFilters((f) => (f.search === searchInput.trim() ? f : { ...f, search: searchInput.trim(), page: 1 }))
    }, 400)
    return () => clearTimeout(t)
  }, [searchInput])

  // Same debounce for the registration number filter
  useEffect(() => {
    const t = setTimeout(() => {
      setFilters((f) => (f.regNumber === regInput.trim() ? f : { ...f, regNumber: regInput.trim(), page: 1 }))
    }, 400)
    return () => clearTimeout(t)
  }, [regInput])

  // Same debounce for the phone number filter
  useEffect(() => {
    const t = setTimeout(() => {
      setFilters((f) => (f.contact === contactInput.trim() ? f : { ...f, contact: contactInput.trim(), page: 1 }))
    }, 400)
    return () => clearTimeout(t)
  }, [contactInput])

  // The Nepali date filter only applies once a complete, real date is typed (e.g. 2083-08-15).
  // While it is half typed, or not a real date, no date filter is applied.
  useEffect(() => {
    const t = setTimeout(() => {
      const next = isValidBs(dateInput.trim()) ? dateInput.trim() : ''
      setFilters((f) => {
        if (f.date === next) return f
        // A specific date replaces the month and year filters
        return next ? { ...f, date: next, month: '', year: '', page: 1 } : { ...f, date: '', page: 1 }
      })
    }, 400)
    return () => clearTimeout(t)
  }, [dateInput])

  // Fetch whenever any filter, the order or the page changes
  useEffect(() => {
    let ignore = false
    const load = async () => {
      setLoading(true)
      setError('')
      const params = {
        page: filters.page,
        limit: filters.limit,
        sortBy: 'registrationNumber',
        order: filters.order,
      }
      if (filters.search) params.search = filters.search
      if (filters.regNumber) params.regNumber = filters.regNumber
      if (filters.contact) params.contact = filters.contact
      if (filters.category) params.category = filters.category

      // Turn the Nepali date / month / year into English (AD) dates for the backend
      if (filters.date) {
        const ad = bsToAdIso(filters.date)
        if (ad) params.date = ad
      } else if (filters.year) {
        const range = bsPeriodToAdRange(filters.year, filters.month)
        if (range) {
          params.from = range.from
          params.to = range.to
        }
      }

      const res = await getPatients(params)
      if (ignore) return
      if (res.success) {
        setPatients(res.patients)
        setPagination(res.pagination)
      } else {
        setPatients([])
        setError(res.message || 'Could not load patients.')
      }
      setLoading(false)
    }
    load()
    return () => {
      ignore = true
    }
  }, [filters, getPatients])

  const handleChange = (changes) => setFilters((f) => ({ ...f, ...changes, page: 1 }))
  const handleClear = () => {
    setSearchInput('')
    setRegInput('')
    setContactInput('')
    setDateInput('')
    setFilters(DEFAULT_FILTERS)
  }
  const toggleOrder = () =>
    setFilters((f) => ({ ...f, order: f.order === 'asc' ? 'desc' : 'asc', page: 1 }))

  const isAscending = filters.order === 'asc'

  const hasActiveFilters = Boolean(
    filters.search ||
      searchInput ||
      filters.regNumber ||
      regInput ||
      filters.contact ||
      contactInput ||
      filters.category ||
      filters.date ||
      dateInput ||
      filters.month ||
      filters.year
  )

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 px-0 sm:space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600 ring-1 ring-teal-100">
            <Users className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">Patients</h1>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-500">
              <span>Total patients</span>
              <span className="inline-flex items-center rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700 ring-1 ring-inset ring-teal-100">
                {pagination.total}
              </span>
              {hasActiveFilters && <span className="text-xs text-slate-400">matching filters</span>}
            </p>
          </div>
        </div>
        <Link
          to="/patients/add"
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 sm:w-auto"
        >
          <UserPlus className="h-4 w-4" /> Add Patient
        </Link>
      </div>

      {/* Main card */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {/* Filters */}
        <div className="bg-slate-50/60">
          <PatientFilters
            searchInput={searchInput}
            onSearchChange={setSearchInput}
            regInput={regInput}
            onRegChange={setRegInput}
            contactInput={contactInput}
            onContactChange={setContactInput}
            dateInput={dateInput}
            onDateInputChange={setDateInput}
            filters={filters}
            onChange={handleChange}
            onClear={handleClear}
            hasActiveFilters={hasActiveFilters}
          />
        </div>

        {/* Sort control */}
        <div className="flex flex-col gap-2 border-t border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Reg. Number order</span>
          <button
            type="button"
            role="switch"
            aria-checked={isAscending}
            onClick={toggleOrder}
            className="inline-flex min-h-[44px] w-full items-center justify-between gap-3 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 sm:min-h-0 sm:w-auto sm:justify-start"
          >
            <span className="inline-flex items-center gap-2 text-slate-700">
              {isAscending ? (
                <ArrowUpAZ className="h-4 w-4 text-teal-600" />
              ) : (
                <ArrowDownAZ className="h-4 w-4 text-teal-600" />
              )}
              {isAscending ? 'Ascending' : 'Descending'}
            </span>
            <span
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                isAscending ? 'bg-teal-600' : 'bg-slate-400'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                  isAscending ? 'translate-x-4' : 'translate-x-0.5'
                }`}
              />
            </span>
          </button>
        </div>

        {/* Results */}
        <div className="border-t border-slate-200">
          {loading ? (
            <div className="flex items-center justify-center px-4 py-16">
              <Spinner label="Loading patients..." />
            </div>
          ) : error ? (
            <div className="flex flex-col items-center gap-3 px-4 py-14 text-center" role="alert">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-500 ring-1 ring-red-100">
                <AlertCircle className="h-6 w-6" />
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-900">Something went wrong</p>
                <p className="mt-1 max-w-sm text-sm text-red-600">{error}</p>
              </div>
              <button
                onClick={() => setFilters((f) => ({ ...f }))}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 sm:min-h-0"
              >
                <RefreshCw className="h-4 w-4" /> Try again
              </button>
            </div>
          ) : patients.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-4 py-14 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <Inbox className="h-6 w-6" />
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-900">No patients found</p>
                <p className="mt-1 text-sm text-slate-500">
                  {hasActiveFilters ? 'Try changing or clearing your filters.' : 'Add your first patient to get started.'}
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* overflow-x-auto keeps any wide table scrolling inside the card, never the page */}
              <div className="w-full max-w-full overflow-x-auto">
                <PatientTable patients={patients} />
              </div>
              <div className="border-t border-slate-200 bg-slate-50/60 px-2 py-2 sm:px-4">
                <Pagination
                  page={pagination.page}
                  totalPages={pagination.totalPages}
                  total={pagination.total}
                  limit={pagination.limit}
                  onPageChange={(page) => setFilters((f) => ({ ...f, page }))}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default PatientList