import { useContext, useState } from 'react'
import { toast } from 'react-toastify'
import { AlertCircle, BarChart3, CalendarDays, FileSpreadsheet, FileText, Inbox } from 'lucide-react'
import { AdminContext } from '../context/AdminContext.jsx'
import Spinner from '../components/common/Spinner.jsx'
import BsDateInput from '../components/common/BsDateInput.jsx'
import { primaryBtn, secondaryBtn } from '../components/common/formStyles.js'
import { adToBs, bsToAdIso, todayBs } from '../utils/nepaliDate.js'
import { formatNpr } from '../utils/money.js'
import { exportReportExcel, exportReportPdf } from '../utils/reportExport.js'

const REPORT_TYPES = [
  { id: 'income', label: 'Income' },
  { id: 'doctor-payments', label: 'Doctor Payments' },
  { id: 'expenses', label: 'Expenses' },
  { id: 'profit-loss', label: 'Profit & Loss' },
]

const PREVIEW_ROWS = 300

// "2083-08-30" (AD) + 1 day -> next AD date. The backend wants the end date NOT included.
const addOneDay = (iso) => {
  const d = new Date(`${iso}T00:00:00.000Z`)
  d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}

const pairs = (groups) => groups.map((g) => [g.name, g.total])

// Turns the backend answer into the report object used by the screen and by the PDF/Excel export
const buildReport = (type, res) => {
  if (type === 'income') {
    return {
      title: 'Income Report (patient payments received)',
      summary: [
        { label: 'Total income', value: res.totals.total, money: true },
        { label: 'Number of payments', value: res.totals.count },
      ],
      breakdowns: [{ title: 'Income by payment method', headers: ['Method', 'Amount'], rows: pairs(res.totals.byMethod) }],
      columns: [
        { header: 'Date (B.S.)', key: 'date', width: 14 },
        { header: 'Patient', key: 'patient', width: 26 },
        { header: 'Reg. No.', key: 'reg', width: 12 },
        { header: 'Treatment', key: 'treatment', width: 26 },
        { header: 'Method', key: 'method', width: 14 },
        { header: 'Reference', key: 'reference', width: 18 },
        { header: 'Amount (NPR)', key: 'amount', width: 16, money: true },
      ],
      rows: res.rows.map((r) => ({
        date: adToBs(r.date) || '',
        patient: r.patientName || 'Unnamed patient',
        reg: r.registrationNumber === '' || r.registrationNumber == null ? '' : String(r.registrationNumber),
        treatment: r.treatment,
        method: r.method,
        reference: r.reference,
        amount: r.amount,
      })),
    }
  }

  if (type === 'doctor-payments') {
    return {
      title: 'Doctor Payments Report',
      summary: [
        { label: 'Total paid to doctors', value: res.totals.total, money: true },
        { label: 'Number of payments', value: res.totals.count },
      ],
      breakdowns: [
        { title: 'Paid by doctor', headers: ['Doctor', 'Amount'], rows: pairs(res.totals.byDoctor) },
        { title: 'Paid by method', headers: ['Method', 'Amount'], rows: pairs(res.totals.byMethod) },
      ],
      columns: [
        { header: 'Date (B.S.)', key: 'date', width: 14 },
        { header: 'Doctor', key: 'doctor', width: 24 },
        { header: 'Patient', key: 'patient', width: 26 },
        { header: 'Treatment', key: 'treatment', width: 26 },
        { header: 'Method', key: 'method', width: 14 },
        { header: 'Reference', key: 'reference', width: 18 },
        { header: 'Amount (NPR)', key: 'amount', width: 16, money: true },
      ],
      rows: res.rows.map((r) => ({
        date: adToBs(r.date) || '',
        doctor: r.doctorName,
        patient: r.patientName || 'Unnamed patient',
        treatment: r.treatment,
        method: r.method,
        reference: r.reference,
        amount: r.amount,
      })),
    }
  }

  if (type === 'expenses') {
    return {
      title: 'Expenses Report',
      summary: [
        { label: 'Total expenses', value: res.totals.total, money: true },
        { label: 'Number of expenses', value: res.totals.count },
      ],
      breakdowns: [
        { title: 'Expenses by category', headers: ['Category', 'Amount'], rows: pairs(res.totals.byCategory) },
        { title: 'Expenses by method', headers: ['Method', 'Amount'], rows: pairs(res.totals.byMethod) },
      ],
      columns: [
        { header: 'Date (B.S.)', key: 'date', width: 14 },
        { header: 'Category', key: 'category', width: 22 },
        { header: 'Paid to', key: 'payee', width: 24 },
        { header: 'Method', key: 'method', width: 14 },
        { header: 'Reference', key: 'reference', width: 18 },
        { header: 'Note', key: 'note', width: 30 },
        { header: 'Amount (NPR)', key: 'amount', width: 16, money: true },
      ],
      rows: res.rows.map((r) => ({
        date: adToBs(r.date) || '',
        category: r.category,
        payee: r.payee,
        method: r.method,
        reference: r.reference,
        note: r.note,
        amount: r.amount,
      })),
    }
  }

  // profit-loss: a statement made of lines
  const rows = []
  res.income.byMethod.forEach((g) => rows.push({ section: 'Income', item: `Patient payments (${g.name})`, amount: g.total }))
  rows.push({ section: 'Income', item: 'Total income', amount: res.income.total, bold: true })
  res.doctorPayments.byDoctor.forEach((g) => rows.push({ section: 'Doctor payments', item: g.name, amount: g.total }))
  rows.push({ section: 'Doctor payments', item: 'Total paid to doctors', amount: res.doctorPayments.total, bold: true })
  res.expenses.byCategory.forEach((g) => rows.push({ section: 'Expenses', item: g.name, amount: g.total }))
  rows.push({ section: 'Expenses', item: 'Total expenses', amount: res.expenses.total, bold: true })
  rows.push({ section: 'Result', item: 'Net profit (cash)', amount: res.netProfit, bold: true })

  return {
    title: 'Profit & Loss Report (cash basis)',
    summary: [
      { label: 'Total income', value: res.income.total, money: true },
      { label: 'Paid to doctors', value: res.doctorPayments.total, money: true },
      { label: 'Total expenses', value: res.expenses.total, money: true },
      { label: 'Net profit (cash)', value: res.netProfit, money: true },
    ],
    breakdowns: [],
    columns: [
      { header: 'Section', key: 'section', width: 20 },
      { header: 'Item', key: 'item', width: 40 },
      { header: 'Amount (NPR)', key: 'amount', width: 18, money: true },
    ],
    rows,
  }
}

const Reports = () => {
  const { getReport } = useContext(AdminContext)

  const today = todayBs() || ''
  const [type, setType] = useState('income')
  const [fromBs, setFromBs] = useState(today ? `${today.slice(0, 7)}-01` : '')
  const [toBs, setToBs] = useState(today)
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [report, setReport] = useState(null) // the report shown below
  const [exporting, setExporting] = useState('')

  const setThisMonth = () => {
    setFromBs(`${today.slice(0, 7)}-01`)
    setToBs(today)
    setErrors({})
  }
  const setThisYear = () => {
    setFromBs(`${today.slice(0, 4)}-01-01`)
    setToBs(today)
    setErrors({})
  }

  const generate = async () => {
    if (loading) return
    const found = {}
    const fromAd = bsToAdIso(fromBs)
    const toAd = bsToAdIso(toBs)
    if (!fromAd) found.from = 'Enter a valid Nepali date as YYYY-MM-DD'
    if (!toAd) found.to = 'Enter a valid Nepali date as YYYY-MM-DD'
    if (fromAd && toAd && toAd < fromAd) found.to = 'The "to" date cannot be before the "from" date'
    if (Object.keys(found).length) {
      setErrors(found)
      return
    }
    setErrors({})
    setLoading(true)
    setError('')
    setReport(null)

    const res = await getReport(type, { from: fromAd, to: addOneDay(toAd) })
    setLoading(false)

    if (!res.success) {
      setError(res.message || 'Could not create the report.')
      return
    }
    const built = buildReport(type, res)
    setReport({
      ...built,
      type,
      periodLabel: `${fromBs} to ${toBs}`,
      generatedOn: today,
      filenameBase: `dental-park-${type}_${fromBs}_to_${toBs}`,
    })
  }

  const runExport = async (kind) => {
    if (!report || exporting) return
    setExporting(kind)
    try {
      if (kind === 'pdf') await exportReportPdf(report)
      else await exportReportExcel(report)
    } catch (e) {
      console.error(e)
      toast.error('Could not create the file. Please try again.')
    }
    setExporting('')
  }

  const card = 'rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5'
  // 16px text on phones stops iOS zooming into fields; text-sm from sm up
  const field =
    'block w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-800 shadow-sm placeholder:text-slate-400 transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30 sm:py-2 sm:text-sm'
  const fieldLabel = 'mb-1 block text-xs font-medium text-slate-600'
  const fieldError = (msg) =>
    msg && (
      <p className="mt-1.5 flex items-start gap-1 text-xs text-red-600">
        <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" />
        <span>{msg}</span>
      </p>
    )

  const previewRows = report ? report.rows.slice(0, PREVIEW_ROWS) : []

  // Mobile cards are built from the same columns as the table, so every report type works
  const isStatement = report?.type === 'profit-loss'
  const moneyCol = report?.columns.find((c) => c.money)
  const dateCol = report?.columns.find((c) => c.key === 'date')
  const [primaryCol, ...detailCols] = report ? report.columns.filter((c) => !c.money && c.key !== 'date') : []

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600 ring-1 ring-teal-100">
          <BarChart3 className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">Reports</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Choose a report and a Nepali date range, then view it or export it as PDF or Excel.
          </p>
        </div>
      </div>

      {/* Report type: 2x2 grid on phones, a single row from sm up */}
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {REPORT_TYPES.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={type === t.id}
            onClick={() => {
              setType(t.id)
              setReport(null)
              setError('')
            }}
            className={`inline-flex min-h-[44px] items-center justify-center rounded-lg px-4 py-2 text-sm font-medium shadow-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 sm:min-h-0 ${
              type === t.id
                ? 'bg-teal-600 text-white'
                : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Date range */}
      <div className={card}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-start">
          <div className="grid grid-cols-1 gap-4 min-[400px]:grid-cols-2 sm:col-span-2 lg:col-span-2">
            <div className="min-w-0">
              <label htmlFor="rep-from" className={fieldLabel}>
                From (B.S.)
              </label>
              <BsDateInput id="rep-from" name="from" value={fromBs} onChange={setFromBs} className={field} showAd />
              {fieldError(errors.from)}
            </div>
            <div className="min-w-0">
              <label htmlFor="rep-to" className={fieldLabel}>
                To (B.S.)
              </label>
              <BsDateInput id="rep-to" name="to" value={toBs} onChange={setToBs} className={field} showAd />
              {fieldError(errors.to)}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:col-span-2 sm:flex sm:flex-wrap sm:items-end lg:col-span-2 lg:pt-5">
            <button type="button" onClick={setThisMonth} className={`${secondaryBtn} min-h-[44px] justify-center sm:min-h-0`}>
              This month
            </button>
            <button type="button" onClick={setThisYear} className={`${secondaryBtn} min-h-[44px] justify-center sm:min-h-0`}>
              This year
            </button>
            <button
              type="button"
              onClick={generate}
              disabled={loading}
              className={`${primaryBtn} col-span-2 min-h-[44px] justify-center sm:col-span-1 sm:min-h-0`}
            >
              {loading ? 'Creating...' : 'Show report'}
            </button>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Both dates are included. Reversed payments and reversed expenses are never counted.
        </p>
      </div>

      {loading && (
        <div className="flex items-center justify-center px-4 py-12">
          <Spinner label="Creating report..." />
        </div>
      )}

      {error && (
        <div className="flex flex-col items-center gap-3 px-4 py-10 text-center" role="alert">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-500 ring-1 ring-red-100">
            <AlertCircle className="h-6 w-6" />
          </span>
          <div>
            <p className="text-sm font-semibold text-slate-900">Something went wrong</p>
            <p className="mt-1 max-w-sm text-sm text-red-600">{error}</p>
          </div>
        </div>
      )}

      {report && (
        <section className={card}>
          {/* Title + exports */}
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-slate-900">{report.title}</h2>
              <p className="text-sm text-slate-500">Period (B.S.): {report.periodLabel}</p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <button
                type="button"
                onClick={() => runExport('pdf')}
                disabled={Boolean(exporting)}
                className={`${secondaryBtn} min-h-[44px] justify-center sm:min-h-0`}
              >
                <FileText className="h-4 w-4" /> {exporting === 'pdf' ? 'Creating PDF...' : 'Export PDF'}
              </button>
              <button
                type="button"
                onClick={() => runExport('excel')}
                disabled={Boolean(exporting)}
                className={`${secondaryBtn} min-h-[44px] justify-center sm:min-h-0`}
              >
                <FileSpreadsheet className="h-4 w-4" /> {exporting === 'excel' ? 'Creating Excel...' : 'Export Excel'}
              </button>
            </div>
          </div>

          {/* Summary: two per row on phones */}
          <div className="mb-5 grid grid-cols-2 gap-2.5 sm:mb-6 sm:gap-3 lg:grid-cols-4">
            {report.summary.map((s) => (
              <div key={s.label} className="min-w-0 rounded-lg bg-slate-50 p-3 sm:p-4">
                <p className="text-xs text-slate-500">{s.label}</p>
                <p className="mt-1 break-words text-base font-semibold tabular-nums text-slate-900 sm:text-lg">
                  {s.money ? formatNpr(s.value) : s.value}
                </p>
              </div>
            ))}
          </div>

          {/* Breakdowns: tight ruled lists */}
          {report.breakdowns.some((b) => b.rows.length > 0) && (
            <div className="mb-5 grid gap-5 sm:mb-6 sm:gap-6 md:grid-cols-2">
              {report.breakdowns
                .filter((b) => b.rows.length > 0)
                .map((b) => (
                  <div key={b.title}>
                    <p className="mb-1.5 text-sm font-semibold text-slate-900">{b.title}</p>
                    <div className="divide-y divide-slate-100">
                      {b.rows.map(([name, amount]) => (
                        <div key={name} className="flex items-center justify-between gap-3 py-1.5 text-sm">
                          <span className="min-w-0 truncate text-slate-600">{name}</span>
                          <span className="shrink-0 font-medium tabular-nums text-slate-900">{formatNpr(amount)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
            </div>
          )}

          {report.rows.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <Inbox className="h-6 w-6" />
              </span>
              <p className="text-sm font-semibold text-slate-900">No records in this period</p>
            </div>
          ) : (
            <>
              {/* Mobile: compact cards (below md) */}
              <ul className="divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-200 md:hidden">
                {previewRows.map((r, i) =>
                  isStatement ? (
                    <li key={i}>
                      {(i === 0 || previewRows[i - 1].section !== r.section) && (
                        <p className="bg-slate-50 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                          {r.section}
                        </p>
                      )}
                      <div
                        className={`flex items-baseline justify-between gap-3 px-3 py-2.5 text-sm ${
                          r.bold ? 'bg-slate-50 font-semibold text-slate-900' : 'text-slate-700'
                        }`}
                      >
                        <span className="min-w-0 break-words">{r.item || '-'}</span>
                        <span className="shrink-0 tabular-nums">{formatNpr(r.amount)}</span>
                      </div>
                    </li>
                  ) : (
                    <li key={i} className="px-3 py-3">
                      {/* Row 1: main name left, amount right */}
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="min-w-0 flex-1 break-words text-base font-semibold text-slate-900">
                          {r[primaryCol.key] || '-'}
                        </p>
                        <p className="shrink-0 text-base font-semibold tabular-nums text-slate-900">
                          {formatNpr(r[moneyCol.key])}
                        </p>
                      </div>
                      {/* Row 2: date and the remaining details share one wrapping line */}
                      <dl className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                        {dateCol && (
                          <div className="flex items-center gap-1">
                            <CalendarDays className="h-4 w-4 shrink-0 text-slate-400" />
                            <dt className="sr-only">{dateCol.header}</dt>
                            <dd className="font-mono">{r[dateCol.key] || '-'}</dd>
                          </div>
                        )}
                        {detailCols
                          .filter((c) => r[c.key])
                          .map((c) => (
                            <div key={c.key} className="min-w-0">
                              <dt className="inline text-slate-400">{c.header}: </dt>
                              <dd className="inline break-words">{r[c.key]}</dd>
                            </div>
                          ))}
                      </dl>
                    </li>
                  )
                )}
              </ul>

              {/* Tablet and desktop: table (md and up) */}
              <div className="hidden overflow-x-auto rounded-lg border border-slate-200 md:block">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      {report.columns.map((c) => (
                        <th key={c.key} className={`px-4 py-3 font-semibold ${c.money ? 'text-right' : ''}`}>
                          {c.header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {previewRows.map((r, i) => (
                      <tr key={i} className={r.bold ? 'bg-slate-50 font-semibold' : 'transition-colors hover:bg-slate-50'}>
                        {report.columns.map((c) => (
                          <td
                            key={c.key}
                            className={`px-4 py-2.5 ${c.money ? 'whitespace-nowrap text-right tabular-nums' : ''} ${
                              c.key === 'date' ? 'whitespace-nowrap font-mono' : ''
                            }`}
                          >
                            {c.money ? formatNpr(r[c.key]) : r[c.key] || '-'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {report.rows.length > PREVIEW_ROWS && (
                <p className="mt-2 text-xs text-slate-500">
                  Showing the first {PREVIEW_ROWS} of {report.rows.length} rows. The PDF and Excel files include all rows.
                </p>
              )}
            </>
          )}
        </section>
      )}
    </div>
  )
}

export default Reports