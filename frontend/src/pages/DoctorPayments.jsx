import { useContext, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, Inbox, Plus } from 'lucide-react'
import { AdminContext } from '../context/AdminContext.jsx'
import Spinner from '../components/common/Spinner.jsx'
import DoctorFormModal from '../components/doctors/DoctorFormModal.jsx'
import { inputClass, labelClass, primaryBtn } from '../components/common/formStyles.js'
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

  const card = 'rounded-xl border border-slate-200 bg-white p-5 shadow-sm'

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Doctor Payments</h1>
          <p className="mt-1 text-sm text-slate-500">External doctors, what the clinic agreed to pay them, and what is still owed.</p>
        </div>
        <button type="button" onClick={() => setShowAdd(true)} className={primaryBtn}>
          <Plus className="h-4 w-4" /> Add Doctor
        </button>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className={card}>
          <p className="text-sm text-slate-500">Total agreed with doctors</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{formatNpr(totals.totalAgreed)}</p>
        </div>
        <div className={card}>
          <p className="text-sm text-slate-500">Total paid to doctors</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{formatNpr(totals.totalPaid)}</p>
        </div>
        <div className={card}>
          <p className="text-sm text-slate-500">Outstanding (still owed)</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{formatNpr(totals.totalPayable)}</p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="grid gap-3 p-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor="doctor-search" className={labelClass}>
              Search by name or specialty
            </label>
            <input
              id="doctor-search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search doctors"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="doctor-status" className={labelClass}>
              Show
            </label>
            <select id="doctor-status" value={status} onChange={(e) => setStatus(e.target.value)} className={inputClass}>
              <option value="true">Active doctors</option>
              <option value="false">Inactive doctors</option>
              <option value="">All doctors</option>
            </select>
          </div>
        </div>

        <div className="border-t border-slate-200">
          {loading ? (
            <Spinner label="Loading doctors..." />
          ) : error ? (
            <div className="flex flex-col items-center gap-2 py-12 text-center text-red-600" role="alert">
              <AlertCircle className="h-8 w-8" />
              <p className="text-sm font-medium">{error}</p>
            </div>
          ) : doctors.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-12 text-center text-slate-500">
              <Inbox className="h-10 w-10 text-slate-300" />
              <p className="font-medium text-slate-700">No doctors found</p>
              <p className="text-sm">Click “Add Doctor” to add the first one.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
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
                    <tr key={d._id} className="hover:bg-slate-50">
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">
                        <Link to={`/doctors/${d._id}`} className="hover:text-teal-700 hover:underline">
                          {d.name}
                        </Link>
                        {!d.isActive && <span className="ml-2 rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-600">Inactive</span>}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{d.specialty || '-'}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">{d.summary.assignmentCount}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{formatNpr(d.summary.totalAgreed)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">{formatNpr(d.summary.totalPaid)}</td>
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">{formatNpr(d.summary.totalPayable)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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