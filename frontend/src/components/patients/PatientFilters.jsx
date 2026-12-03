import { Hash, Phone, Search, X } from 'lucide-react'
import BsDateInput from '../common/BsDateInput.jsx'
import { BS_MONTHS, getBsYearOptions } from '../../utils/nepaliDate.js'

export const CATEGORIES = ['Regular', 'Ortho', 'Surgery', 'Prostho']

const field =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400'
const label = 'mb-1 block text-xs font-medium text-slate-600'

const PatientFilters = ({
  searchInput,
  onSearchChange,
  regInput,
  onRegChange,
  contactInput,
  onContactChange,
  dateInput,
  onDateInputChange,
  filters,
  onChange,
  onClear,
  hasActiveFilters,
}) => {

  const MIN_BS_YEAR = 2077
const years = getBsYearOptions(30).filter((y) => Number(y) >= MIN_BS_YEAR)
  const dateSelected = Boolean(filters.date)

  return (
    <div className="space-y-4 p-4">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchInput}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search by patient name or address"
          className={`${field} pl-9`}
          aria-label="Search patients by name or address"
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="relative">
          <Hash className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={regInput}
            onChange={(e) => onRegChange(e.target.value)}
            placeholder="Filter by registration number"
            className={`${field} pl-9`}
            aria-label="Filter by registration number"
          />
        </div>

        <div className="relative">
          <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={contactInput}
            onChange={(e) => onContactChange(e.target.value)}
            placeholder="Filter by phone number"
            className={`${field} pl-9`}
            aria-label="Filter by phone number"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label className={label} htmlFor="f-category">Category</label>
          <select id="f-category" className={field} value={filters.category} onChange={(e) => onChange({ category: e.target.value })}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div>
          <label className={label} htmlFor="f-date">Specific date (B.S.)</label>
          <BsDateInput id="f-date" value={dateInput} onChange={onDateInputChange} className={field} />
        </div>

        <div>
          <label className={label} htmlFor="f-month">Month (B.S.)</label>
          <select
            id="f-month"
            className={field}
            value={filters.month}
            disabled={dateSelected || !filters.year}
            onChange={(e) => onChange({ month: e.target.value })}
          >
            <option value="">{filters.year ? 'All months' : 'Select year first'}</option>
            {BS_MONTHS.map((m, i) => (
              <option key={m} value={i + 1}>{m}</option>
            ))}
          </select>
        </div>

        <div>
          <label className={label} htmlFor="f-year">Year (B.S.)</label>
          <select
            id="f-year"
            className={field}
            value={filters.year}
            disabled={dateSelected}
            onChange={(e) => onChange(e.target.value ? { year: e.target.value } : { year: '', month: '' })}
          >
            <option value="">All years</option>
            {years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>

        <div className="flex items-end">
          <button
            type="button"
            onClick={onClear}
            disabled={!hasActiveFilters}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="h-4 w-4" /> Clear filters
          </button>
        </div>
      </div>
    </div>
  )
}

export default PatientFilters