import { useContext, useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import { AlertCircle, Inbox, Plus, RotateCcw } from 'lucide-react'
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

  const card = 'rounded-xl border border-slate-200 bg-white p-5 shadow-sm'
  const periodLabel = year ? `${month ? `${BS_MONTHS[Number(month) - 1]} ` : ''}${year}` : 'All time'
  const topCategory = summary.byCategory[0]

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Expenses</h1>
          <p className="mt-1 text-sm text-slate-500">Clinic running costs. A wrong entry is reversed and stays in the history.</p>
        </div>
        <button type="button" onClick={() => setShowAdd(true)} className={primaryBtn}>
          <Plus className="h-4 w-4" /> Add Expense
        </button>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className={card}>
          <p className="text-sm text-slate-500">Total expenses ({periodLabel})</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{formatNpr(summary.totalAmount)}</p>
        </div>
        <div className={card}>
          <p className="text-sm text-slate-500">Number of expenses</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{summary.count}</p>
        </div>
        <div className={card}>
          <p className="text-sm text-slate-500">Biggest category</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{topCategory ? topCategory.category : '-'}</p>
          {topCategory && <p className="text-sm text-slate-500">{formatNpr(topCategory.total)}</p>}
        </div>
      </div>

      {summary.byCategory.length > 0 && (
        <div className={`${card} mb-6`}>
          <p className="mb-3 text-sm font-semibold text-slate-900">By category ({periodLabel})</p>
          <div className="grid gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
            {summary.byCategory.map((c) => (
              <div key={c.category} className="flex items-center justify-between text-sm">
                <span className="text-slate-600">{c.category}</span>
                <span className="font-medium text-slate-900">{formatNpr(c.total)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <label htmlFor="exp-search" className={labelClass}>
              Search paid to, reference or note
            </label>
            <input id="exp-search" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Search expenses" className={inputClass} />
          </div>
          <div>
            <label htmlFor="exp-category" className={labelClass}>
              Category
            </label>
            <select
              id="exp-category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value)
                setPage(1)
              }}
              className={inputClass}
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="exp-year" className={labelClass}>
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
              className={inputClass}
            >
              <option value="">All years</option>
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="exp-month" className={labelClass}>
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
              className={inputClass}
            >
              <option value="">Whole year</option>
              {BS_MONTHS.map((m, i) => (
                <option key={m} value={i + 1}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="px-4 pb-4 sm:max-w-xs">
          <label htmlFor="exp-status" className={labelClass}>
            Show
          </label>
          <select
            id="exp-status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value)
              setPage(1)
            }}
            className={inputClass}
          >
            <option value="">All entries</option>
            <option value="valid">Valid only</option>
            <option value="reversed">Reversed only</option>
          </select>
        </div>

        <div className="border-t border-slate-200">
          {loading ? (
            <Spinner label="Loading expenses..." />
          ) : error ? (
            <div className="flex flex-col items-center gap-2 py-12 text-center text-red-600" role="alert">
              <AlertCircle className="h-8 w-8" />
              <p className="text-sm font-medium">{error}</p>
            </div>
          ) : expenses.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-12 text-center text-slate-500">
              <Inbox className="h-10 w-10 text-slate-300" />
              <p className="font-medium text-slate-700">No expenses found</p>
              <p className="text-sm">Change the filters or click “Add Expense”.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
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
                      <tr key={x._id} className={reversed ? 'bg-slate-50 text-slate-400' : ''}>
                        <td className="whitespace-nowrap px-4 py-3 font-mono">{adToBs(x.expenseDate) || '-'}</td>
                        <td className="whitespace-nowrap px-4 py-3">{x.category}</td>
                        <td className="px-4 py-3">
                          {x.payee || '-'}
                          {x.note && <span className="block text-xs text-slate-400">{x.note}</span>}
                        </td>
                        <td className={`whitespace-nowrap px-4 py-3 font-medium ${reversed ? 'line-through' : 'text-slate-900'}`}>{formatNpr(x.amount)}</td>
                        <td className="whitespace-nowrap px-4 py-3">{x.method}</td>
                        <td className="px-4 py-3">{x.reference || '-'}</td>
                        <td className="whitespace-nowrap px-4 py-3">{x.createdBy?.name || '-'}</td>
                        <td className="px-4 py-3">
                          {reversed ? (
                            <div>
                              <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-600">Reversed</span>
                              <span className="mt-1 block text-xs">
                                {x.reversalReason}
                                {x.reversedAt ? ` (${adToBs(x.reversedAt) || ''})` : ''}
                              </span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setReversing(x)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline"
                            >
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
          )}
        </div>

        {!loading && !error && pagination.pages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3">
            <p className="text-sm text-slate-500">
              Page {pagination.page} of {pagination.pages} · {pagination.total} entries
            </p>
            <div className="flex gap-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className={secondaryBtn}>
                Previous
              </button>
              <button type="button" disabled={page >= pagination.pages} onClick={() => setPage((p) => p + 1)} className={secondaryBtn}>
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      <p className={`${labelClass} mt-4`}>All amounts are in NPR. Reversed expenses stay in the history but are not counted in the totals.</p>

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