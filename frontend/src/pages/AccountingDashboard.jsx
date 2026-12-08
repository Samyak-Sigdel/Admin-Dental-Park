import { useContext, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, ArrowDownRight, ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, FileText, Lightbulb, Loader2, Receipt, Stethoscope, Wallet } from 'lucide-react'
import { AdminContext } from '../context/AdminContext.jsx'
import { Donut, SeriesChart } from '../components/accounting/Charts.jsx'
import Spinner from '../components/common/Spinner.jsx'
import { inputClass, primaryBtn, secondaryBtn } from '../components/common/formStyles.js'
import { BS_MONTHS, adIsoToBsParts, bsPartsToAdIso, getBsYearOptions, nepalTodayAdIso } from '../utils/nepaliDate.js'
import { VIEWS, getPeriod, shiftAnchor } from '../utils/accountingPeriods.js'
import { formatNpr } from '../utils/money.js'

const card = 'rounded-2xl border border-slate-200 bg-white p-4 sm:p-6'
const heading = 'text-base font-semibold text-slate-900'
const round2 = (n) => Math.round(n * 100) / 100
const percent = (part, whole) => (whole > 0 ? Math.round((part / whole) * 100) : 0)

// "up 12% vs previous month". goodWhen: 'up', 'down' or null (neutral)
const Change = ({ now, before, label, goodWhen, dark = false }) => {
  if (before === undefined) return null
  const diff = round2(now - before)
  const muted = dark ? 'text-slate-400' : 'text-slate-500'
  if (diff === 0) return <p className={`mt-1 text-xs ${muted}`}>No change vs {label}</p>
  const up = diff > 0
  const Icon = up ? ArrowUpRight : ArrowDownRight
  let tone = muted
  if (goodWhen) tone = (goodWhen === 'up') === up ? (dark ? 'text-teal-300' : 'text-teal-700') : dark ? 'text-rose-300' : 'text-red-600'
  // A percentage is meaningless when the earlier value is zero or negative
  const amount = before > 0 ? `${Math.abs(Math.round((diff / before) * 100))}%` : formatNpr(Math.abs(diff))
  return (
    <p className={`mt-1 flex items-start gap-1 text-xs ${muted}`}>
      <span className={`inline-flex shrink-0 items-center font-semibold ${tone}`}>
        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="sr-only">{up ? 'Up' : 'Down'} </span>
        {amount}
      </span>
      <span>vs {label}</span>
    </p>
  )
}

// A few short facts, only when there is something worth saying
const buildInsights = (data, prev, rows, period) => {
  const list = []
  const { totals, expensesByCategory } = data

  if (totals.unpricedTreatments > 0) {
    const one = totals.unpricedTreatments === 1
    list.push(`${totals.unpricedTreatments} treatment${one ? ' has' : 's have'} no cost set, so ${one ? 'it is' : 'they are'} missing from billed and owed amounts.`)
  }

  if (prev) {
    const earlier = new Map(prev.expensesByCategory.map((c) => [c.category, c.total]))
    const rise = expensesByCategory
      .map((c) => ({ ...c, before: earlier.get(c.category) || 0 }))
      .map((c) => ({ ...c, diff: c.total - c.before }))
      // only a clear rise that also matters in the total
      .filter((c) => c.before > 0 && c.diff >= c.before * 0.25 && c.diff >= totals.expenses * 0.1)
      .sort((a, b) => b.diff - a.diff)[0]
    if (rise) list.push(`${rise.category} expenses are ${formatNpr(round2(rise.diff))} higher than in the ${period.previous.label}.`)
  }

  if (expensesByCategory.length > 1) {
    const top = expensesByCategory[0]
    list.push(`${top.category} is the biggest expense: ${percent(top.total, totals.expenses)}% of all expenses.`)
  }

  if (period.view === 'year') {
    const best = [...rows].sort((a, b) => b.net - a.net)[0]
    if (best?.net > 0) list.push(`${best.label} had the highest profit: ${formatNpr(best.net)}.`)
  }

  return list.slice(0, 3)
}

const AccountingDashboard = () => {
  const { getAccountingDashboard } = useContext(AdminContext)

  const today = nepalTodayAdIso()
  const [view, setView] = useState('year')
  const [anchor, setAnchor] = useState(today) // any date inside the selected period
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState(null) // { key, period, data, prev }
  const [failure, setFailure] = useState(null) // { key, message }

  const period = getPeriod(view, anchor, today)
  const requestKey = `${view}|${period.range?.from || ''}|${attempt}`

  useEffect(() => {
    let ignore = false
    const load = async () => {
      const selected = getPeriod(view, anchor, today)
      const params = selected.range ? { ...selected.range } : {}
      if (selected.slices.length) {
        params.boundaries = [...selected.slices.map((s) => s.from), selected.slices.at(-1).to].join(',')
      }
      const [res, before] = await Promise.all([
        getAccountingDashboard(params),
        selected.previous
          ? getAccountingDashboard({ from: selected.previous.from, to: selected.previous.to })
          : Promise.resolve(null),
      ])
      if (ignore) return
      if (res.success) {
        setFailure(null)
        setResult({ key: requestKey, period: selected, data: res, prev: before?.success ? before : null })
      } else {
        setFailure({ key: requestKey, message: res.message || 'Could not load the accounting dashboard.' })
      }
    }
    load()
    return () => {
      ignore = true
    }
  }, [getAccountingDashboard, view, anchor, today, requestKey])

  const error = failure?.key === requestKey ? failure.message : ''
  const loading = !error && result?.key !== requestKey

  const parts = adIsoToBsParts(anchor)
  const yearOptions = getBsYearOptions(20)
  const pickDate = (year, month) => {
    const next = bsPartsToAdIso(year, month, 1)
    if (next) setAnchor(next)
  }
  const atNewest = !period.range || period.range.to > today
  const atOldest = parts && parts.year <= yearOptions.at(-1)

  const stepBtn = `${secondaryBtn} h-11 w-11 shrink-0 bg-white !p-0`

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      {/* Title and shortcuts */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 sm:text-2xl">Accounting</h1>
          <p className="text-sm text-slate-500">Money received, money spent and what is still owed.</p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Link to="/reports" className={`${secondaryBtn} min-h-11 bg-white`}>
            <FileText className="h-4 w-4" />
            Reports
          </Link>
          <Link to="/expenses" className={`${primaryBtn} min-h-11`}>
            <Receipt className="h-4 w-4" />
            Expenses
          </Link>
        </div>
      </div>

      {/* Period picker */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="grid grid-cols-5 rounded-lg bg-slate-200/70 p-1 lg:w-96" role="group" aria-label="Period type">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              aria-pressed={view === v.id}
              onClick={() => {
                setView(v.id)
                setAnchor(today)
              }}
              className={`min-h-10 rounded-md text-sm font-medium focus-visible:outline-2 focus-visible:outline-teal-600 ${
                view === v.id ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>

        {view !== 'all' && parts && (
          <div className="flex items-center gap-2">
            <button type="button" className={stepBtn} disabled={atOldest} onClick={() => setAnchor(shiftAnchor(view, anchor, -1))} aria-label="Previous period">
              <ChevronLeft className="h-5 w-5" />
            </button>
            {view === 'month' || view === 'year' ? (
              <div className="flex min-w-0 flex-1 gap-2 lg:w-64 lg:flex-none">
                {view === 'month' && (
                  <select aria-label="Month" value={parts.month} onChange={(e) => pickDate(parts.year, Number(e.target.value))} className={`${inputClass} h-11 bg-white`}>
                    {BS_MONTHS.map((m, i) => (
                      <option key={m} value={i}>{m}</option>
                    ))}
                  </select>
                )}
                <select aria-label="Year (B.S.)" value={parts.year} onChange={(e) => pickDate(Number(e.target.value), view === 'month' ? parts.month : 0)} className={`${inputClass} h-11 bg-white`}>
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>
            ) : (
              <p className="min-w-0 flex-1 text-center text-sm font-semibold text-slate-900 lg:w-64 lg:flex-none">{period.label}</p>
            )}
            <button type="button" className={stepBtn} disabled={atNewest} onClick={() => setAnchor(shiftAnchor(view, anchor, 1))} aria-label="Next period">
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>

      {error ? (
        <div className={`${card} flex flex-col items-center gap-3 py-10 text-center`} role="alert">
          <AlertCircle className="h-8 w-8 text-red-600" />
          <p className="text-sm font-medium text-slate-700">{error}</p>
          <button type="button" className={`${primaryBtn} min-h-11 px-5`} onClick={() => setAttempt((n) => n + 1)}>
            Try again
          </button>
        </div>
      ) : !result ? (
        <Spinner label="Loading accounting figures..." />
      ) : (
        <div className="relative" aria-busy={loading}>
          {loading && (
            <div className="absolute inset-x-0 top-6 z-10 flex justify-center" role="status">
              <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600 shadow">
                <Loader2 className="h-4 w-4 animate-spin" />
                Updating...
              </span>
            </div>
          )}
          <div className={loading ? 'pointer-events-none opacity-50' : ''}>
            <Report key={result.key} {...result} today={today} />
          </div>
        </div>
      )}
    </div>
  )
}

// One of the three money sections: icon, title, total and comparison
const SectionHead = ({ id, icon: Icon, tint, title, note, value, children }) => (
  <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
    <div className="flex items-center gap-3">
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tint}`}>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div>
        <h2 id={id} className="text-lg font-semibold text-slate-900">{title}</h2>
        <p className="text-sm text-slate-500">{note}</p>
      </div>
    </div>
    <div className="sm:text-right">
      <p className="text-2xl font-bold tabular-nums tracking-tight text-slate-900 sm:text-3xl">{formatNpr(value)}</p>
      <div className="flex sm:justify-end">{children}</div>
    </div>
  </header>
)

const OwedRow = ({ to, label, value }) => (
  <Link to={to} className="flex min-h-14 items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-teal-600">
    <span>
      <span className="block text-xs text-slate-500">{label}</span>
      <span className="block text-lg font-semibold tabular-nums text-slate-900">{formatNpr(value)}</span>
    </span>
    <ChevronRight className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
  </Link>
)

const Empty = ({ children }) => <p className="py-6 text-center text-sm text-slate-500">{children}</p>

const Report = ({ period, data, prev, today }) => {
  const { totals, outstanding, trend, expensesByCategory, incomeByMethod = [] } = data
  const before = prev?.totals
  const compare = period.previous?.label

  const rows = trend
    ? period.slices.map((s, i) => ({
        ...s,
        income: trend.income[i],
        doctorPaid: trend.doctorPaid[i],
        expenses: trend.expenses[i],
        net: round2(trend.income[i] - trend.doctorPaid[i] - trend.expenses[i]),
      }))
    : []
  const isFuture = (r) => r.from > today && !r.income && !r.doctorPaid && !r.expenses
  // The chart of one measure
  const series = (field) => rows.map((r) => ({ short: r.short, label: r.label, value: r[field], future: isFuture(r) }))
  // Day and All charts cover a different span than the totals, so they get no breakdown table
  const listed = ['day', 'all'].includes(period.view) ? [] : rows.filter((r) => !isFuture(r))

  const insights = buildInsights(data, prev, rows, period)
  const loss = totals.netProfit < 0
  const spent = round2(totals.doctorPaid + totals.expenses)
  const partName = period.view === 'year' ? 'Month' : period.view === 'month' ? 'Days' : 'Day'
  const ofIncome = (value) => (totals.income > 0 ? `${percent(value, totals.income)}% of money received` : 'No money received in this period')

  const chart = (field, name, color, variant) =>
    rows.length > 0 && (
      <div className="min-w-0">
        <p className="mb-3 text-sm font-semibold text-slate-700">Trend · {period.chartTitle}</p>
        {rows.some((r) => r[field]) ? (
          <SeriesChart points={series(field)} color={color} variant={variant} name={name} />
        ) : (
          <Empty>Nothing recorded to draw yet.</Empty>
        )}
      </div>
    )

  const jump = [
    ['received', 'Received', totals.income, 'bg-teal-400'],
    ['doctors', 'Doctors', totals.doctorPaid, 'bg-indigo-400'],
    ['expenses', 'Expenses', totals.expenses, 'bg-amber-400'],
  ]

  return (
    <div className="space-y-5">
      {/* Summary: the answer to "how are we doing?" */}
      <section className="overflow-hidden rounded-2xl bg-slate-900 text-white">
        <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <p className="text-sm text-slate-400">{loss ? 'Loss' : 'Profit'} · {period.label}</p>
            <p className={`mt-2 break-words text-4xl font-bold tabular-nums tracking-tight sm:text-5xl ${loss ? 'text-rose-300' : 'text-white'}`}>
              {formatNpr(Math.abs(totals.netProfit))}
            </p>
            <Change dark now={totals.netProfit} before={before?.netProfit} label={compare} goodWhen="up" />
            {totals.income > 0 && (
              <p className="mt-4 inline-block rounded-full bg-white/10 px-3 py-1.5 text-sm text-slate-200">
                {loss ? `Spent ${formatNpr(round2(spent - totals.income))} more than received` : `You kept ${percent(totals.netProfit, totals.income)}% of money received`}
              </p>
            )}
          </div>
          {rows.some((r) => r.net) && (
            <div className="min-w-0 lg:col-span-3">
              <p className="mb-2 text-sm font-semibold text-slate-300">Profit trend · {period.chartTitle}</p>
              <SeriesChart dark points={series('net')} color="#2dd4bf" height={130} name="Profit" />
            </div>
          )}
        </div>
        <nav className="grid grid-cols-3 divide-x divide-white/10 border-t border-white/10" aria-label="Jump to section">
          {jump.map(([id, name, value, dot]) => (
            <button
              key={id}
              type="button"
              onClick={() => document.getElementById(`sec-${id}`)?.scrollIntoView({ behavior: 'smooth' })}
              className="min-w-0 px-3 py-3 text-left hover:bg-white/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-400 sm:px-7 sm:py-4"
            >
              <span className="flex items-center gap-1.5 text-xs text-slate-400">
                <span className={`h-2 w-2 rounded-full ${dot}`} />
                {name}
              </span>
              <span className="mt-1 block break-words text-sm font-semibold tabular-nums sm:text-xl">
                <span className="hidden sm:inline">NPR </span>
                {formatNpr(value).replace('NPR ', '')}
              </span>
            </button>
          ))}
        </nav>
      </section>

      {insights.length > 0 && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 sm:px-6">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-amber-900">
            <Lightbulb className="h-4 w-4" aria-hidden="true" />
            Worth knowing
          </h2>
          <ul className="mt-2 grid gap-x-6 gap-y-2 text-sm text-slate-700 md:grid-cols-3">
            {insights.map((text) => (
              <li key={text} className="border-l-2 border-amber-300 pl-3">{text}</li>
            ))}
          </ul>
        </section>
      )}

      {/* 1. Money received */}
      <section id="sec-received" aria-labelledby="h-received" className={`${card} scroll-mt-20`}>
        <SectionHead id="h-received" icon={Wallet} tint="bg-teal-50 text-teal-700" title="Money received" note="Payments from patients" value={totals.income}>
          <Change now={totals.income} before={before?.income} label={compare} goodWhen="up" />
        </SectionHead>
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="min-w-0 lg:col-span-2">
            {chart('income', 'Money received', '#0d9488', 'area')}
            <div className="mt-5">
              <OwedRow to="/patients" label="Patients still owe you (all time)" value={outstanding.patientDue} />
            </div>
          </div>
          <div className="border-t border-slate-100 pt-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            <p className="mb-3 text-sm font-semibold text-slate-700">How patients paid</p>
            {incomeByMethod.length > 0 ? (
              <Donut items={incomeByMethod.map((m) => ({ name: m.method, value: m.total }))} shades={['#115e59', '#0d9488', '#2dd4bf', '#99f6e4', '#cbd5e1']} caption="NPR received" />
            ) : (
              <Empty>No payments in this period.</Empty>
            )}
          </div>
        </div>
      </section>

      {/* 2. Doctors */}
      <section id="sec-doctors" aria-labelledby="h-doctors" className={`${card} scroll-mt-20`}>
        <SectionHead id="h-doctors" icon={Stethoscope} tint="bg-indigo-50 text-indigo-600" title="Paid to doctors" note={ofIncome(totals.doctorPaid)} value={totals.doctorPaid}>
          <Change now={totals.doctorPaid} before={before?.doctorPaid} label={compare} />
        </SectionHead>
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="order-2 space-y-3 lg:order-1">
            <div className="rounded-xl bg-indigo-50 px-4 py-3">
              <p className="text-xs text-slate-600">Agreed for this period’s treatments</p>
              <p className="text-lg font-semibold tabular-nums text-slate-900">{formatNpr(totals.doctorAgreed)}</p>
            </div>
            <OwedRow to="/doctors" label="You still owe doctors (all time)" value={outstanding.doctorPayable} />
          </div>
          <div className="order-1 min-w-0 lg:order-2 lg:col-span-2">{chart('doctorPaid', 'Paid to doctors', '#6366f1', 'stem')}</div>
        </div>
      </section>

      {/* 3. Expenses */}
      <section id="sec-expenses" aria-labelledby="h-expenses" className={`${card} scroll-mt-20`}>
        <SectionHead id="h-expenses" icon={Receipt} tint="bg-amber-50 text-amber-700" title="Expenses" note={ofIncome(totals.expenses)} value={totals.expenses}>
          <Change now={totals.expenses} before={before?.expenses} label={compare} goodWhen="down" />
        </SectionHead>
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div>
            <p className="mb-3 text-sm font-semibold text-slate-700">By category</p>
            {expensesByCategory.length > 0 ? (
              <Donut items={expensesByCategory.map((c) => ({ name: c.category, value: c.total }))} shades={['#92400e', '#d97706', '#f59e0b', '#fcd34d', '#cbd5e1']} caption="NPR spent" />
            ) : (
              <Empty>No expenses in this period.</Empty>
            )}
          </div>
          <div className="min-w-0 border-t border-slate-100 pt-5 lg:col-span-2 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            {chart('expenses', 'Expenses', '#d97706', 'step')}
          </div>
        </div>
      </section>

      {/* Expected earnings from the work billed in this period */}
      <section className={card}>
        <h2 className={heading}>Treatments in this period</h2>
        <p className="mt-1 text-sm text-slate-500">What you expect to earn if these treatments are paid in full.</p>
        <dl className="mt-4 grid gap-2 lg:grid-cols-4">
          {[
            ['', 'Treatments billed', totals.billed],
            ['−', 'Agreed doctor share', totals.doctorAgreed],
            ['−', 'Expenses', totals.expenses],
            ['=', 'Projected profit', totals.projectedProfit],
          ].map(([sign, name, value]) => (
            <div key={name} className={`flex items-center gap-3 rounded-xl px-4 py-3 ${sign === '=' ? 'bg-slate-900 text-white' : 'bg-slate-50 text-slate-900'}`}>
              <span className="w-4 shrink-0 text-center text-lg text-slate-400" aria-hidden="true">{sign}</span>
              <div className="flex flex-1 items-center justify-between gap-3 lg:block">
                <dt className={`text-sm ${sign === '=' ? 'text-slate-300' : 'text-slate-500'}`}>{name}</dt>
                <dd className={`whitespace-nowrap font-semibold tabular-nums lg:mt-1 lg:text-lg ${value < 0 ? 'text-rose-500' : ''}`}>{formatNpr(value)}</dd>
              </div>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-slate-500">
          {totals.pricedTreatments} priced
          {totals.unpricedTreatments > 0 ? ` · ${totals.unpricedTreatments} with no cost set (not counted)` : ''}
        </p>
      </section>

      {listed.length > 0 && (
        <details className="group overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-4 sm:px-6">
            <span className={heading}>Full breakdown table</span>
            <ChevronDown className="h-5 w-5 text-slate-500 transition-transform group-open:rotate-180" aria-hidden="true" />
          </summary>

          <ul className="divide-y divide-slate-100 border-t border-slate-100 sm:hidden">
            {listed.map((r) => (
              <li key={r.label} className="px-4 py-3">
                <div className="flex justify-between gap-3 text-sm font-semibold">
                  <span className="text-slate-900">{r.label}</span>
                  <span className={`tabular-nums ${r.net < 0 ? 'text-red-600' : 'text-teal-700'}`}>{formatNpr(r.net)}</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">Received {formatNpr(r.income)}</p>
                <p className="text-xs text-slate-500">Doctors {formatNpr(r.doctorPaid)} · Expenses {formatNpr(r.expenses)}</p>
              </li>
            ))}
          </ul>

          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full text-right text-sm tabular-nums">
              <thead className="border-y border-slate-200 bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th className="px-6 py-2.5 text-left font-semibold">{partName}</th>
                  <th className="px-3 py-2.5 font-semibold">Received</th>
                  <th className="px-3 py-2.5 font-semibold">Doctors</th>
                  <th className="px-3 py-2.5 font-semibold">Expenses</th>
                  <th className="px-6 py-2.5 font-semibold">Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {listed.map((r) => (
                  <tr key={r.label} className="hover:bg-slate-50">
                    <td className="px-6 py-2.5 text-left font-medium text-slate-900">{r.label}</td>
                    <td className="px-3 py-2.5">{formatNpr(r.income)}</td>
                    <td className="px-3 py-2.5">{formatNpr(r.doctorPaid)}</td>
                    <td className="px-3 py-2.5">{formatNpr(r.expenses)}</td>
                    <td className={`px-6 py-2.5 font-semibold ${r.net < 0 ? 'text-red-600' : 'text-slate-900'}`}>{formatNpr(r.net)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t-2 border-slate-200 font-semibold text-slate-900">
                <tr>
                  <td className="px-6 py-3 text-left">Total</td>
                  <td className="px-3 py-3">{formatNpr(totals.income)}</td>
                  <td className="px-3 py-3">{formatNpr(totals.doctorPaid)}</td>
                  <td className="px-3 py-3">{formatNpr(totals.expenses)}</td>
                  <td className={`px-6 py-3 ${loss ? 'text-red-600' : ''}`}>{formatNpr(totals.netProfit)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </details>
      )}

      <p className="text-xs text-slate-500">
        All amounts are in NPR. Reversed payments and reversed expenses are never counted. “Still owed” is for all time, not only this period.
      </p>
    </div>
  )
}

export default AccountingDashboard