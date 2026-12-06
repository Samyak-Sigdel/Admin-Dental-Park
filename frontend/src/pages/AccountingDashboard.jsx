import { useContext, useEffect, useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { AdminContext } from '../context/AdminContext.jsx'
import Spinner from '../components/common/Spinner.jsx'
import { inputClass, labelClass } from '../components/common/formStyles.js'
import { BS_MONTHS, bsPeriodToAdRange, getBsYearOptions, todayBs } from '../utils/nepaliDate.js'
import { formatNpr } from '../utils/money.js'

// 13 month-start dates of a B.S. year, used for the month-by-month chart
const buildBoundaries = (year) => {
  const starts = []
  for (let m = 1; m <= 12; m += 1) {
    const range = bsPeriodToAdRange(year, m)
    if (!range) return null
    starts.push(range.from)
  }
  const last = bsPeriodToAdRange(year, 12)
  starts.push(last.to)
  return starts
}

const BAR_AREA = 160 // px height of the chart

const TrendChart = ({ trend }) => {
  const max = Math.max(1, ...trend.income, ...trend.doctorPaid, ...trend.expenses)
  const bar = (value, color, label) => (
    <div
      title={`${label}: ${formatNpr(value)}`}
      className={`w-3 rounded-t ${color}`}
      style={{ height: `${Math.max(value > 0 ? 3 : 0, Math.round((value / max) * BAR_AREA))}px` }}
    />
  )
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-4 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-teal-500" /> Income received</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-sky-500" /> Paid to doctors</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-amber-500" /> Expenses</span>
      </div>
      <div className="overflow-x-auto">
        <div className="flex min-w-[640px] items-end justify-between gap-2 border-b border-slate-200 px-2" style={{ height: `${BAR_AREA + 8}px` }}>
          {BS_MONTHS.map((m, i) => (
            <div key={m} className="flex flex-1 items-end justify-center gap-1">
              {bar(trend.income[i], 'bg-teal-500', `${m} income`)}
              {bar(trend.doctorPaid[i], 'bg-sky-500', `${m} paid to doctors`)}
              {bar(trend.expenses[i], 'bg-amber-500', `${m} expenses`)}
            </div>
          ))}
        </div>
        <div className="flex min-w-[640px] justify-between gap-2 px-2 pt-1 text-xs text-slate-500">
          {BS_MONTHS.map((m) => (
            <span key={m} className="flex-1 text-center">
              {m.slice(0, 3)}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

const AccountingDashboard = () => {
  const { getAccountingDashboard } = useContext(AdminContext)

  const [year, setYear] = useState(String((todayBs() || '2083').slice(0, 4)))
  const [month, setMonth] = useState('') // '' = whole year
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const yearOptions = getBsYearOptions(20)

  useEffect(() => {
    let ignore = false
    const load = async () => {
      setLoading(true)
      setError('')
      const params = {}
      if (year) {
        const range = bsPeriodToAdRange(year, month)
        if (range) {
          params.from = range.from
          params.to = range.to
        }
        // Month-by-month chart only for a whole year
        if (!month) {
          const boundaries = buildBoundaries(year)
          if (boundaries) params.boundaries = boundaries.join(',')
        }
      }
      const res = await getAccountingDashboard(params)
      if (ignore) return
      if (res.success) setData(res)
      else setError(res.message || 'Could not load the accounting dashboard.')
      setLoading(false)
    }
    load()
    return () => {
      ignore = true
    }
  }, [getAccountingDashboard, year, month])

  const card = 'rounded-xl border border-slate-200 bg-white p-5 shadow-sm'
  const periodLabel = year ? `${month ? `${BS_MONTHS[Number(month) - 1]} ` : ''}${year}` : 'All time'

  const totals = data?.totals
  const profitColor = totals && totals.netProfit < 0 ? 'text-red-600' : 'text-teal-700'
  const projectedColor = totals && totals.projectedProfit < 0 ? 'text-red-600' : 'text-slate-900'
  const maxCategory = data?.expensesByCategory?.[0]?.total || 1

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Accounting Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">Money in, money out and what is still owed. Period: {periodLabel}</p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:w-80">
          <div>
            <label htmlFor="acc-year" className={labelClass}>
              Year (B.S.)
            </label>
            <select
              id="acc-year"
              value={year}
              onChange={(e) => {
                setYear(e.target.value)
                if (!e.target.value) setMonth('')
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
            <label htmlFor="acc-month" className={labelClass}>
              Month
            </label>
            <select id="acc-month" value={month} disabled={!year} onChange={(e) => setMonth(e.target.value)} className={inputClass}>
              <option value="">Whole year</option>
              {BS_MONTHS.map((m, i) => (
                <option key={m} value={i + 1}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <Spinner label="Loading accounting figures..." />
      ) : error || !data ? (
        <div className="flex flex-col items-center gap-2 py-12 text-center text-red-600" role="alert">
          <AlertCircle className="h-8 w-8" />
          <p className="text-sm font-medium">{error || 'Could not load the dashboard.'}</p>
        </div>
      ) : (
        <>
          {/* Headline */}
          <div className="mb-4 grid gap-4 lg:grid-cols-3">
            <div className={`${card} lg:col-span-1`}>
              <p className="text-sm text-slate-500">Net profit (cash) · {periodLabel}</p>
              <p className={`mt-2 text-3xl font-semibold ${profitColor}`}>{formatNpr(totals.netProfit)}</p>
              <p className="mt-2 text-xs text-slate-500">Income received − paid to doctors − expenses</p>
            </div>
            <div className={card}>
              <p className="text-sm text-slate-500">Projected profit</p>
              <p className={`mt-2 text-2xl font-semibold ${projectedColor}`}>{formatNpr(totals.projectedProfit)}</p>
              <p className="mt-2 text-xs text-slate-500">If every treatment of the period is paid in full and doctors get their agreed amounts</p>
            </div>
            <div className={card}>
              <p className="text-sm text-slate-500">Paid to doctors</p>
              <p className="mt-2 text-2xl font-semibold text-slate-900">{formatNpr(totals.doctorPaid)}</p>
              <p className="mt-2 text-xs text-slate-500">Agreed for the period's treatments: {formatNpr(totals.doctorAgreed)}</p>
            </div>
          </div>

          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className={card}>
              <p className="text-sm text-slate-500">Income received</p>
              <p className="mt-2 text-xl font-semibold text-slate-900">{formatNpr(totals.income)}</p>
            </div>
            <div className={card}>
              <p className="text-sm text-slate-500">Expenses</p>
              <p className="mt-2 text-xl font-semibold text-slate-900">{formatNpr(totals.expenses)}</p>
            </div>
            <div className={card}>
              <p className="text-sm text-slate-500">Treatments billed</p>
              <p className="mt-2 text-xl font-semibold text-slate-900">{formatNpr(totals.billed)}</p>
              <p className="mt-1 text-xs text-slate-500">
                {totals.pricedTreatments} priced
                {totals.unpricedTreatments > 0 ? ` · ${totals.unpricedTreatments} with no cost set (not counted)` : ''}
              </p>
            </div>
            <div className={card}>
              <p className="text-sm text-slate-500">Still owed (as of today)</p>
              <p className="mt-2 text-sm text-slate-700">
                Patients owe: <span className="font-semibold text-slate-900">{formatNpr(data.outstanding.patientDue)}</span>
              </p>
              <p className="mt-1 text-sm text-slate-700">
                Clinic owes doctors: <span className="font-semibold text-slate-900">{formatNpr(data.outstanding.doctorPayable)}</span>
              </p>
            </div>
          </div>

          {/* Month by month */}
          {data.trend && (
            <section className={`${card} mb-6`}>
              <h2 className="mb-4 text-lg font-semibold text-slate-900">Month by month · {year}</h2>
              <TrendChart trend={data.trend} />
              <div className="mt-6 overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Month</th>
                      <th className="px-4 py-3 font-semibold">Income</th>
                      <th className="px-4 py-3 font-semibold">Paid to doctors</th>
                      <th className="px-4 py-3 font-semibold">Expenses</th>
                      <th className="px-4 py-3 font-semibold">Net profit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {BS_MONTHS.map((m, i) => {
                      const net = Math.round((data.trend.income[i] - data.trend.doctorPaid[i] - data.trend.expenses[i]) * 100) / 100
                      return (
                        <tr key={m}>
                          <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">{m}</td>
                          <td className="whitespace-nowrap px-4 py-3">{formatNpr(data.trend.income[i])}</td>
                          <td className="whitespace-nowrap px-4 py-3">{formatNpr(data.trend.doctorPaid[i])}</td>
                          <td className="whitespace-nowrap px-4 py-3">{formatNpr(data.trend.expenses[i])}</td>
                          <td className={`whitespace-nowrap px-4 py-3 font-medium ${net < 0 ? 'text-red-600' : 'text-slate-900'}`}>{formatNpr(net)}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Expenses by category */}
          <section className={card}>
            <h2 className="mb-4 text-lg font-semibold text-slate-900">Expenses by category · {periodLabel}</h2>
            {data.expensesByCategory.length === 0 ? (
              <p className="text-sm text-slate-500">No expenses in this period.</p>
            ) : (
              <div className="space-y-3">
                {data.expensesByCategory.map((c) => (
                  <div key={c.category}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="text-slate-700">{c.category}</span>
                      <span className="font-medium text-slate-900">{formatNpr(c.total)}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100">
                      <div className="h-2 rounded-full bg-amber-500" style={{ width: `${Math.max(2, Math.round((c.total / maxCategory) * 100))}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <p className={`${labelClass} mt-4`}>
            All amounts are in NPR. Reversed payments and reversed expenses are never counted. “Still owed” is for all time, not only this period.
          </p>
        </>
      )}
    </div>
  )
}

export default AccountingDashboard