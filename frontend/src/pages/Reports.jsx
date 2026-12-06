import { useContext, useState } from 'react'
import { toast } from 'react-toastify'
import { AlertCircle, FileSpreadsheet, FileText, Inbox } from 'lucide-react'
import { AdminContext } from '../context/AdminContext.jsx'
import Spinner from '../components/common/Spinner.jsx'
import BsDateInput from '../components/common/BsDateInput.jsx'
import { inputClass, labelClass, primaryBtn, secondaryBtn } from '../components/common/formStyles.js'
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

  const card = 'rounded-xl border border-slate-200 bg-white p-5 shadow-sm'
  const previewRows = report ? report.rows.slice(0, PREVIEW_ROWS) : []

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-slate-900">Reports</h1>
        <p className="mt-1 text-sm text-slate-500">Choose a report and a Nepali date range, then view it or export it as PDF or Excel.</p>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {REPORT_TYPES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setType(t.id)
              setReport(null)
              setError('')
            }}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              type === t.id ? 'bg-teal-600 text-white' : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className={`${card} mb-6`}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-start">
          <div>
            <label htmlFor="rep-from" className={labelClass}>
              From (B.S.)
            </label>
            <BsDateInput id="rep-from" name="from" value={fromBs} onChange={setFromBs} className={inputClass} showAd />
            {errors.from && <p className="mt-1 text-xs text-red-600">{errors.from}</p>}
          </div>
          <div>
            <label htmlFor="rep-to" className={labelClass}>
              To (B.S.)
            </label>
            <BsDateInput id="rep-to" name="to" value={toBs} onChange={setToBs} className={inputClass} showAd />
            {errors.to && <p className="mt-1 text-xs text-red-600">{errors.to}</p>}
          </div>
          <div className="flex flex-wrap items-end gap-2 lg:col-span-2 lg:pt-5">
            <button type="button" onClick={setThisMonth} className={secondaryBtn}>
              This month
            </button>
            <button type="button" onClick={setThisYear} className={secondaryBtn}>
              This year
            </button>
            <button type="button" onClick={generate} disabled={loading} className={primaryBtn}>
              {loading ? 'Creating...' : 'Show report'}
            </button>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500">Both dates are included. Reversed payments and reversed expenses are never counted.</p>
      </div>

      {loading && <Spinner label="Creating report..." />}

      {error && (
        <div className="flex flex-col items-center gap-2 py-10 text-center text-red-600" role="alert">
          <AlertCircle className="h-8 w-8" />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      {report && (
        <section className={card}>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">{report.title}</h2>
              <p className="text-sm text-slate-500">Period (B.S.): {report.periodLabel}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => runExport('pdf')} disabled={Boolean(exporting)} className={secondaryBtn}>
                <FileText className="h-4 w-4" /> {exporting === 'pdf' ? 'Creating PDF...' : 'Export PDF'}
              </button>
              <button type="button" onClick={() => runExport('excel')} disabled={Boolean(exporting)} className={secondaryBtn}>
                <FileSpreadsheet className="h-4 w-4" /> {exporting === 'excel' ? 'Creating Excel...' : 'Export Excel'}
              </button>
            </div>
          </div>

          <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {report.summary.map((s) => (
              <div key={s.label} className="rounded-lg bg-slate-50 p-4">
                <p className="text-xs text-slate-500">{s.label}</p>
                <p className="mt-1 text-lg font-semibold text-slate-900">{s.money ? formatNpr(s.value) : s.value}</p>
              </div>
            ))}
          </div>

          {report.breakdowns.some((b) => b.rows.length > 0) && (
            <div className="mb-6 grid gap-6 md:grid-cols-2">
              {report.breakdowns
                .filter((b) => b.rows.length > 0)
                .map((b) => (
                  <div key={b.title}>
                    <p className="mb-2 text-sm font-semibold text-slate-900">{b.title}</p>
                    <div className="space-y-1.5">
                      {b.rows.map(([name, amount]) => (
                        <div key={name} className="flex items-center justify-between text-sm">
                          <span className="text-slate-600">{name}</span>
                          <span className="font-medium text-slate-900">{formatNpr(amount)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
            </div>
          )}

          {report.rows.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-10 text-center text-slate-500">
              <Inbox className="h-10 w-10 text-slate-300" />
              <p className="font-medium text-slate-700">No records in this period</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto rounded-lg border border-slate-200">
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
                      <tr key={i} className={r.bold ? 'bg-slate-50 font-semibold' : ''}>
                        {report.columns.map((c) => (
                          <td key={c.key} className={`px-4 py-2.5 ${c.money ? 'whitespace-nowrap text-right' : ''} ${c.key === 'date' ? 'whitespace-nowrap font-mono' : ''}`}>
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