import { useContext, useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import {
  AlertCircle,
  CalendarDays,
  CreditCard,
  Hash,
  Inbox,
  Plus,
  RotateCcw,
  User,
  Wallet,
} from 'lucide-react'
import { AdminContext } from '../context/AdminContext.jsx'
import Spinner from '../components/common/Spinner.jsx'
import ReasonModal from '../components/common/ReasonModal.jsx'
import ExpenseModal from '../components/expenses/ExpenseModal.jsx'
import { inputClass, labelClass, primaryBtn, secondaryBtn } from '../components/common/formStyles.js'
import { BS_MONTHS, adToBs, bsPeriodToAdRange, getBsYearOptions, todayBs } from '../utils/nepaliDate.js'
import { formatNpr } from '../utils/money.js'

const PAGE_SIZE = 20

// Shown until the real list (including custom categories) arrives from the backend
const DEFAULT_CATEGORIES = [
  'Salaries',
  'Rent',
  'Utilities',
  'Dental Materials',
  'Equipment Purchase',
  'Equipment Maintenance',
  'Marketing',
  'Miscellaneous',
]

const Expenses = () => {
  const { getExpenses, getExpenseCategories, reverseExpense } = useContext(AdminContext)

  const [expenses, setExpenses] = useState([])
  const [summary, setSummary] = useState({ totalAmount: 0, count: 0, byCategory: [] })
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 })
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState('') // '' = all, 'valid', 'reversed'
  const [year, setYear] = useState(String((todayBs() || '2083').slice(0, 4)))
  const [month, setMonth] = useState('') // '' = whole year
  const [page, setPage] = useState(1)

  const [reloadKey, setReloadKey] = useState(0)
  const [showAdd, setShowAdd] = useState(false)
  const [reversing, setReversing] = useState(null)

  const yearOptions = getBsYearOptions(20)

  // Wait 400ms after the admin stops typing before searching
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 400)
    return () => clearTimeout(t)
  }, [searchInput])

  // The category list (ready-made + custom ones used before)
  useEffect(() => {
    let ignore = false
    const loadCategories = async () => {
      const res = await getExpenseCategories()
      if (!ignore && res.success && Array.isArray(res.categories)) setCategories(res.categories)
    }
    loadCategories()
    return () => {
      ignore = true
    }
  }, [getExpenseCategories, reloadKey])

  useEffect(() => {
    let ignore = false
    const load = async () => {
      setLoading(true)
      setError('')
      const params = { page, limit: PAGE_SIZE }
      if (search) params.search = search
      if (category) params.category = category
      if (status) params.status = status
      if (year) {
        const range = bsPeriodToAdRange(year, month)
        if (range) {
          params.from = range.from
          params.to = range.to
        }
      }
      const res = await getExpenses(params)
      if (ignore) return
      if (res.success) {
        setExpenses(res.expenses)
        setSummary(res.summary)
        setPagination(res.pagination)
      } else {
        setExpenses([])
        setError(res.message || 'Could not load expenses.')
      }
      setLoading(false)
    }
    load()
    return () => {
      ignore = true
    }
  }, [getExpenses, search, category, status, year, month, page, reloadKey])

  const card = 'rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5'
  // 16px text on phones stops iOS zooming into fields; text-sm from sm up
  const field =
    'block w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-800 shadow-sm placeholder:text-slate-400 transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 sm:py-2 sm:text-sm'
  const fieldLabel = 'mb-1 block text-xs font-medium text-slate-600'
  const reverseBtn =
    'inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 md:min-h-0 md:border-0 md:px-0 md:hover:bg-transparent md:hover:underline'

  const periodLabel = year ? `${month ? `${BS_MONTHS[Number(month) - 1]} ` : ''}${year}` : 'All time'
  const topCategory = summary.byCategory[0]

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600 ring-1 ring-teal-100">
            <Wallet className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">Expenses</h1>
            <p className="mt-0.5 text-sm text-slate-500">
              Clinic running costs. A wrong entry is reversed and stays in the history.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className={`${primaryBtn} min-h-[44px] w-full justify-center sm:min-h-0 sm:w-auto`}
        >
          <Plus className="h-4 w-4" /> Add Expense
        </button>
      </div>

      {/* Summary: total is the hero on phones, the other two share a row beneath it */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className={`${card} col-span-2 sm:col-span-1`}>
          <p className="text-sm text-slate-500">Total expenses ({periodLabel})</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900 sm:mt-2">
            {formatNpr(summary.totalAmount)}
          </p>
        </div>
        <div className={card}>
          <p className="text-sm text-slate-500">Number of expenses</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-slate-900 sm:mt-2 sm:text-2xl">{summary.count}</p>
        </div>
        <div className={`${card} min-w-0`}>
          <p className="text-sm text-slate-500">Biggest category</p>
          <p className="mt-1 truncate text-xl font-semibold text-slate-900 sm:mt-2 sm:text-2xl">
            {topCategory ? topCategory.category : '-'}
          </p>
          {topCategory && <p className="text-sm tabular-nums text-slate-500">{formatNpr(topCategory.total)}</p>}
        </div>
      </div>

      {/* By category: a tight ruled list on phones, columns on larger screens */}
      {summary.byCategory.length > 0 && (
        <div className={card}>
          <p className="mb-2 text-sm font-semibold text-slate-900 sm:mb-3">By category ({periodLabel})</p>
          <div className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-2 sm:gap-x-8 sm:divide-y-0 lg:grid-cols-3">
            {summary.byCategory.map((c) => (
              <div
                key={c.category}
                className="flex items-center justify-between gap-3 py-1.5 text-sm sm:py-1"
              >
                <span className="min-w-0 truncate text-slate-600">{c.category}</span>
                <span className="shrink-0 font-medium tabular-nums text-slate-900">{formatNpr(c.total)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters + list */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="grid grid-cols-2 gap-3 bg-slate-50/60 p-4 sm:grid-cols-3 sm:p-5 lg:grid-cols-6">
          <div className="col-span-2 min-w-0 sm:col-span-3 lg:col-span-2">
            <label htmlFor="exp-search" className={fieldLabel}>
              Search paid to, reference or note
            </label>
            <input
              id="exp-search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search expenses"
              className={field}
            />
          </div>
          <div className="col-span-2 min-w-0 sm:col-span-1">
            <label htmlFor="exp-category" className={fieldLabel}>
              Category
            </label>
            <select
              id="exp-category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value)
                setPage(1)
              }}
              className={field}
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-0">
            <label htmlFor="exp-year" className={fieldLabel}>
              Year (B.S.)
            </label>
            <select
              id="exp-year"
              value={year}
              onChange={(e) => {
                setYear(e.target.value)
                if (!e.target.value) setMonth('')
                setPage(1)
              }}
              className={field}
            >
              <option value="">All years</option>
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-0">
            <label htmlFor="exp-month" className={fieldLabel}>
              Month
            </label>
            <select
              id="exp-month"
              value={month}
              disabled={!year}
              onChange={(e) => {
                setMonth(e.target.value)
                setPage(1)
              }}
              className={field}
            >
              <option value="">Whole year</option>
              {BS_MONTHS.map((m, i) => (
                <option key={m} value={i + 1}>
                  {m}
                </option>
              ))}
            </select>
          </div>
          <div className="col-span-2 min-w-0 sm:col-span-1">
            <label htmlFor="exp-status" className={fieldLabel}>
              Show
            </label>
            <select
              id="exp-status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value)
                setPage(1)
              }}
              className={field}
            >
              <option value="">All entries</option>
              <option value="valid">Valid only</option>
              <option value="reversed">Reversed only</option>
            </select>
          </div>
        </div>

        <div className="border-t border-slate-200">
          {loading ? (
            <div className="flex items-center justify-center px-4 py-16">
              <Spinner label="Loading expenses..." />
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
            </div>
          ) : expenses.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-4 py-14 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <Inbox className="h-6 w-6" />
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-900">No expenses found</p>
                <p className="mt-1 text-sm text-slate-500">Change the filters or click “Add Expense”.</p>
              </div>
            </div>
          ) : (
            <>
              {/* Mobile: compact expense cards (below md) */}
              <ul className="divide-y divide-slate-100 md:hidden">
                {expenses.map((x) => {
                  const reversed = x.status === 'reversed'
                  return (
                    <li key={x._id} className={`px-4 py-3 ${reversed ? 'bg-slate-50 text-slate-400' : ''}`}>
                      {/* Row 1: category left, amount right */}
                      <div className="flex items-baseline justify-between gap-3">
                        <p
                          className={`min-w-0 flex-1 truncate text-base font-semibold ${
                            reversed ? 'text-slate-500' : 'text-slate-900'
                          }`}
                        >
                          {x.category}
                        </p>
                        <p
                          className={`shrink-0 text-base font-semibold tabular-nums ${
                            reversed ? 'line-through' : 'text-slate-900'
                          }`}
                        >
                          {formatNpr(x.amount)}
                        </p>
                      </div>

                      {/* Row 2: paid to + note */}
                      <p className={`mt-0.5 text-sm ${reversed ? '' : 'text-slate-700'}`}>
                        {x.payee || '-'}
                        {x.note && <span className="block text-xs text-slate-400">{x.note}</span>}
                      </p>

                      {/* Row 3: date, method, reference, recorded by share one wrapping line */}
                      <dl
                        className={`mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm ${
                          reversed ? '' : 'text-slate-600'
                        }`}
                      >
                        <div className="flex items-center gap-1">
                          <CalendarDays className="h-4 w-4 shrink-0 text-slate-400" />
                          <dt className="sr-only">Date</dt>
                          <dd className="font-mono">{adToBs(x.expenseDate) || '-'}</dd>
                        </div>
                        <div className="flex items-center gap-1">
                          <CreditCard className="h-4 w-4 shrink-0 text-slate-400" />
                          <dt className="sr-only">Method</dt>
                          <dd>{x.method}</dd>
                        </div>
                        <div className="flex min-w-0 items-center gap-1">
                          <Hash className="h-4 w-4 shrink-0 text-slate-400" />
                          <dt className="sr-only">Reference</dt>
                          <dd className="min-w-0 break-words">{x.reference || '-'}</dd>
                        </div>
                        <div className="flex items-center gap-1">
                          <User className="h-4 w-4 shrink-0 text-slate-400" />
                          <dt className="sr-only">Recorded by</dt>
                          <dd>{x.createdBy?.name || '-'}</dd>
                        </div>
                      </dl>

                      {/* Row 4: status */}
                      <div className="mt-2 flex items-center justify-between gap-3">
                        {reversed ? (
                          <div className="min-w-0 text-xs">
                            <span className="rounded-full bg-slate-200 px-2 py-0.5 font-semibold text-slate-600">
                              Reversed
                            </span>
                            <span className="ml-2 break-words">
                              {x.reversalReason}
                              {x.reversedAt ? ` (${adToBs(x.reversedAt) || ''})` : ''}
                            </span>
                          </div>
                        ) : (
                          <>
                            <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-700 ring-1 ring-inset ring-teal-100">
                              Valid
                            </span>
                            <button type="button" onClick={() => setReversing(x)} className={reverseBtn}>
                              <RotateCcw className="h-3.5 w-3.5" /> Reverse
                            </button>
                          </>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>

              {/* Tablet and desktop: table (md and up) */}
              <div className="hidden overflow-x-auto md:block">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Date</th>
                      <th className="px-4 py-3 font-semibold">Category</th>
                      <th className="px-4 py-3 font-semibold">Paid to</th>
                      <th className="px-4 py-3 font-semibold">Amount</th>
                      <th className="px-4 py-3 font-semibold">Method</th>
                      <th className="px-4 py-3 font-semibold">Reference</th>
                      <th className="px-4 py-3 font-semibold">Recorded by</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {expenses.map((x) => {
                      const reversed = x.status === 'reversed'
                      return (
                        <tr
                          key={x._id}
                          className={reversed ? 'bg-slate-50 text-slate-400' : 'transition-colors hover:bg-slate-50'}
                        >
                          <td className="whitespace-nowrap px-4 py-3.5 font-mono">{adToBs(x.expenseDate) || '-'}</td>
                          <td className="whitespace-nowrap px-4 py-3.5">{x.category}</td>
                          <td className="px-4 py-3.5">
                            {x.payee || '-'}
                            {x.note && <span className="block text-xs text-slate-400">{x.note}</span>}
                          </td>
                          <td
                            className={`whitespace-nowrap px-4 py-3.5 font-medium tabular-nums ${
                              reversed ? 'line-through' : 'text-slate-900'
                            }`}
                          >
                            {formatNpr(x.amount)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3.5">{x.method}</td>
                          <td className="px-4 py-3.5">{x.reference || '-'}</td>
                          <td className="whitespace-nowrap px-4 py-3.5">{x.createdBy?.name || '-'}</td>
                          <td className="px-4 py-3.5">
                            {reversed ? (
                              <div>
                                <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-600">
                                  Reversed
                                </span>
                                <span className="mt-1 block text-xs">
                                  {x.reversalReason}
                                  {x.reversedAt ? ` (${adToBs(x.reversedAt) || ''})` : ''}
                                </span>
                              </div>
                            ) : (
                              <button type="button" onClick={() => setReversing(x)} className={reverseBtn}>
                                <RotateCcw className="h-3.5 w-3.5" /> Reverse
                              </button>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>

        {!loading && !error && pagination.pages > 1 && (
          <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-center text-sm text-slate-500 sm:text-left">
              Page {pagination.page} of {pagination.pages} · {pagination.total} entries
            </p>
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className={`${secondaryBtn} min-h-[44px] justify-center sm:min-h-0`}
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= pagination.pages}
                onClick={() => setPage((p) => p + 1)}
                className={`${secondaryBtn} min-h-[44px] justify-center sm:min-h-0`}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      <p className="text-xs text-slate-500">
        All amounts are in NPR. Reversed expenses stay in the history but are not counted in the totals.
      </p>

      {showAdd && (
        <ExpenseModal
          categories={categories}
          onClose={() => setShowAdd(false)}
          onSaved={() => {
            setShowAdd(false)
            setPage(1)
            setReloadKey((k) => k + 1)
          }}
        />
      )}

      {reversing && (
        <ReasonModal
          title="Reverse this expense?"
          text={`The expense of ${formatNpr(reversing.amount)} (${reversing.category}) will be marked as reversed and will no longer be counted in the totals. It stays visible in the history.`}
          confirmLabel="Reverse expense"
          onClose={() => setReversing(null)}
          onSubmit={async (reason) => {
            const res = await reverseExpense(reversing._id, { reason })
            if (res.success) {
              toast.success(res.message || 'Expense reversed')
              setReversing(null)
              setReloadKey((k) => k + 1)
            } else if (!res.errors?.reason) {
              toast.error(res.message || 'Could not reverse the expense')
            }
            return res
          }}
        />
      )}
    </div>
  )
}

export default Expenses