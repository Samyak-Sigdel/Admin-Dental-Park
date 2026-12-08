import { useContext, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, ChevronRight, Inbox, Plus, Stethoscope } from 'lucide-react'
import { AdminContext } from '../context/AdminContext.jsx'
import Spinner from '../components/common/Spinner.jsx'
import DoctorFormModal from '../components/doctors/DoctorFormModal.jsx'
import { primaryBtn } from '../components/common/formStyles.js'
import { formatNpr } from '../utils/money.js'

const DoctorPayments = () => {
  const { getDoctors } = useContext(AdminContext)
  const [doctors, setDoctors] = useState([])
  const [totals, setTotals] = useState({ totalAgreed: 0, totalPaid: 0, totalPayable: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('true') // 'true' = active, 'false' = inactive, '' = all
  const [reloadKey, setReloadKey] = useState(0)
  const [showAdd, setShowAdd] = useState(false)

  // Wait 400ms after the admin stops typing before searching
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput.trim()), 400)
    return () => clearTimeout(t)
  }, [searchInput])

  useEffect(() => {
    let ignore = false
    const load = async () => {
      setLoading(true)
      setError('')
      const params = {}
      if (search) params.search = search
      if (status) params.active = status
      const res = await getDoctors(params)
      if (ignore) return
      if (res.success) {
        setDoctors(res.doctors)
        setTotals(res.totals)
      } else {
        setDoctors([])
        setError(res.message || 'Could not load doctors.')
      }
      setLoading(false)
    }
    load()
    return () => {
      ignore = true
    }
  }, [getDoctors, search, status, reloadKey])

  const card = 'rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5'
  // 16px text on phones stops iOS zooming into fields; text-sm from sm up
  const field =
    'block w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-800 shadow-sm placeholder:text-slate-400 transition-colors focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/30 sm:py-2 sm:text-sm'
  const fieldLabel = 'mb-1 block text-xs font-medium text-slate-600'
  const inactiveBadge = 'rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-600'

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600 ring-1 ring-teal-100">
            <Stethoscope className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">Doctor Payments</h1>
            <p className="mt-0.5 text-sm text-slate-500">
              External doctors, what the clinic agreed to pay them, and what is still owed.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className={`${primaryBtn} min-h-[44px] w-full justify-center sm:min-h-0 sm:w-auto`}
        >
          <Plus className="h-4 w-4" /> Add Doctor
        </button>
      </div>

      {/* Summary: Outstanding is the hero on phones, the other two share a row beneath it */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className={`${card} col-span-2 order-first sm:order-last sm:col-span-1`}>
          <p className="text-sm text-slate-500">Outstanding (still owed)</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900 sm:mt-2">
            {formatNpr(totals.totalPayable)}
          </p>
        </div>
        <div className={`${card} min-w-0 sm:order-first`}>
          <p className="text-sm text-slate-500">Total agreed</p>
          <p className="mt-1 break-words text-lg font-semibold tabular-nums text-slate-900 sm:mt-2 sm:text-2xl">
            {formatNpr(totals.totalAgreed)}
          </p>
        </div>
        <div className={`${card} min-w-0`}>
          <p className="text-sm text-slate-500">Total paid</p>
          <p className="mt-1 break-words text-lg font-semibold tabular-nums text-slate-900 sm:mt-2 sm:text-2xl">
            {formatNpr(totals.totalPaid)}
          </p>
        </div>
      </div>

      {/* Filters + list */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="grid grid-cols-1 gap-3 bg-slate-50/60 p-4 sm:grid-cols-3 sm:p-5">
          <div className="min-w-0 sm:col-span-2">
            <label htmlFor="doctor-search" className={fieldLabel}>
              Search by name or specialty
            </label>
            <input
              id="doctor-search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search doctors"
              className={field}
            />
          </div>
          <div className="min-w-0">
            <label htmlFor="doctor-status" className={fieldLabel}>
              Show
            </label>
            <select id="doctor-status" value={status} onChange={(e) => setStatus(e.target.value)} className={field}>
              <option value="true">Active doctors</option>
              <option value="false">Inactive doctors</option>
              <option value="">All doctors</option>
            </select>
          </div>
        </div>

        <div className="border-t border-slate-200">
          {loading ? (
            <div className="flex items-center justify-center px-4 py-16">
              <Spinner label="Loading doctors..." />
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
          ) : doctors.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-4 py-14 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <Inbox className="h-6 w-6" />
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-900">No doctors found</p>
                <p className="mt-1 text-sm text-slate-500">Click “Add Doctor” to add the first one.</p>
              </div>
            </div>
          ) : (
            <>
              {/* Mobile: compact doctor cards (below md) */}
              <ul className="divide-y divide-slate-100 md:hidden">
                {doctors.map((d) => (
                  <li key={d._id}>
                    <Link
                      to={`/doctors/${d._id}`}
                      className="block px-4 py-3 transition-colors hover:bg-slate-50 active:bg-slate-100"
                    >
                      {/* Row 1: name left, inactive badge + arrow right */}
                      <div className="flex items-center justify-between gap-2">
                        <p className="min-w-0 flex-1 truncate text-base font-semibold text-slate-900">{d.name}</p>
                        <div className="flex shrink-0 items-center gap-1.5">
                          {!d.isActive && <span className={inactiveBadge}>Inactive</span>}
                          <ChevronRight className="h-4 w-4 text-slate-300" />
                        </div>
                      </div>

                      {/* Row 2: specialty + assignments */}
                      <p className="mt-0.5 text-sm text-slate-500">
                        {d.specialty || '-'}
                        <span className="mx-1.5 text-slate-300">·</span>
                        {d.summary.assignmentCount} assignment{d.summary.assignmentCount === 1 ? '' : 's'}
                      </p>

                      {/* Row 3: Agreed / Paid / Payable in three equal columns */}
                      <dl className="mt-2 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 px-3 py-2">
                        <div className="min-w-0">
                          <dt className="text-xs text-slate-500">Agreed</dt>
                          <dd className="break-words text-sm font-medium tabular-nums text-slate-700">
                            {formatNpr(d.summary.totalAgreed)}
                          </dd>
                        </div>
                        <div className="min-w-0">
                          <dt className="text-xs text-slate-500">Paid</dt>
                          <dd className="break-words text-sm font-medium tabular-nums text-slate-700">
                            {formatNpr(d.summary.totalPaid)}
                          </dd>
                        </div>
                        <div className="min-w-0">
                          <dt className="text-xs text-slate-500">Payable</dt>
                          <dd className="break-words text-sm font-semibold tabular-nums text-slate-900">
                            {formatNpr(d.summary.totalPayable)}
                          </dd>
                        </div>
                      </dl>
                    </Link>
                  </li>
                ))}
              </ul>

              {/* Tablet and desktop: table (md and up) */}
              <div className="hidden overflow-x-auto md:block">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Doctor</th>
                      <th className="px-4 py-3 font-semibold">Specialty</th>
                      <th className="px-4 py-3 font-semibold">Assignments</th>
                      <th className="px-4 py-3 font-semibold">Agreed</th>
                      <th className="px-4 py-3 font-semibold">Paid</th>
                      <th className="px-4 py-3 font-semibold">Payable</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {doctors.map((d) => (
                      <tr key={d._id} className="transition-colors hover:bg-slate-50">
                        <td className="whitespace-nowrap px-4 py-3.5 font-medium text-slate-900">
                          <Link to={`/doctors/${d._id}`} className="hover:text-teal-700 hover:underline">
                            {d.name}
                          </Link>
                          {!d.isActive && <span className={`ml-2 ${inactiveBadge}`}>Inactive</span>}
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">{d.specialty || '-'}</td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">{d.summary.assignmentCount}</td>
                        <td className="whitespace-nowrap px-4 py-3.5 tabular-nums text-slate-700">
                          {formatNpr(d.summary.totalAgreed)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 tabular-nums text-slate-700">
                          {formatNpr(d.summary.totalPaid)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 font-medium tabular-nums text-slate-900">
                          {formatNpr(d.summary.totalPayable)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>

      {showAdd && (
        <DoctorFormModal
          onClose={() => setShowAdd(false)}
          onSaved={() => {
            setShowAdd(false)
            setReloadKey((k) => k + 1)
          }}
        />
      )}
    </div>
  )
}

export default DoctorPayments