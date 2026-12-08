import { useContext, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import { AlertCircle, ArrowLeft, Loader2, Pencil, Trash2 } from 'lucide-react'
import { AdminContext } from '../context/AdminContext.jsx'
import Spinner from '../components/common/Spinner.jsx'
import BsDateInput from '../components/common/BsDateInput.jsx'
import PatientPayments from '../components/patients/PatientPayments.jsx'
import PatientDoctors from '../components/patients/PatientDoctors.jsx'
import { CATEGORIES } from '../components/patients/PatientFilters.jsx'
import { formatDate } from '../components/patients/PatientTable.jsx'
import { adToBs, bsToAdIso, formatAd } from '../utils/nepaliDate.js'

// 16px text on phones stops iOS zooming into fields; text-sm from sm up
const inputClass =
  'block w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-800 shadow-sm placeholder:text-slate-400 transition-colors focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/30 sm:py-2 sm:text-sm'

const labelClass = 'mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500'

const Detail = ({ label, value, note, className = '' }) => (
  <div className={`min-w-0 ${className}`}>
    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
    <dd className="mt-1 break-words text-sm text-slate-900">
      {value || '—'}
      {value && note && <span className="block text-xs text-slate-400 sm:ml-2 sm:inline">{note}</span>}
    </dd>
  </div>
)

const PatientCard = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { getPatientById, updatePatient, deletePatient } = useContext(AdminContext)

  const [patient, setPatient] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({})
  const [formErrors, setFormErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let ignore = false
    const load = async () => {
      setLoading(true)
      setError('')
      const res = await getPatientById(id)
      if (ignore) return
      if (res.success) setPatient(res.patient)
      else setError(res.message || 'Could not load patient.')
      setLoading(false)
    }
    load()
    return () => {
      ignore = true
    }
  }, [id, getPatientById])

  // In the edit form, registrationDate is a NEPALI (B.S.) date like 2083-08-15.
  const startEdit = () => {
    setForm({
      patientName: patient.patientName || '',
      address: patient.address || '',
      contactNumber: patient.contactNumber || '',
      registrationNumber: patient.registrationNumber || '',
      patientCategory: patient.patientCategory || '',
      registrationDate: adToBs(patient.registrationDate) || '',
    })
    setFormErrors({})
    setEditing(true)
  }

  const handleField = (e) => {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
    if (formErrors[name]) setFormErrors((er) => ({ ...er, [name]: '' }))
  }

  const handleDateChange = (value) => {
    setForm((f) => ({ ...f, registrationDate: value }))
    if (formErrors.registrationDate) setFormErrors((er) => ({ ...er, registrationDate: '' }))
  }

  const handleSave = async (e) => {
    e.preventDefault()

    // Nepali date -> English date for the backend. A blank date keeps the existing date.
    let ad = ''
    if (form.registrationDate) {
      ad = bsToAdIso(form.registrationDate)
      if (!ad) {
        setFormErrors({ registrationDate: 'Enter a valid Nepali date as YYYY-MM-DD (e.g. 2083-08-15)' })
        return
      }
    }

    setSaving(true)
    setFormErrors({})
    const res = await updatePatient(id, { ...form, registrationDate: ad })
    setSaving(false)
    if (res.success) {
      // The update response has no payment summary, so keep the one we already loaded
      setPatient((old) => ({ ...res.patient, finance: old?.finance }))
      setEditing(false)
      toast.success(res.message || 'Patient updated successfully')
    } else {
      setFormErrors(res.errors || {})
      toast.error(res.message || 'Update failed')
    }
  }

  const handleDelete = async () => {
    setDeleting(true)
    const res = await deletePatient(id)
    setDeleting(false)
    if (res.success) {
      toast.success(res.message || 'Patient deleted successfully')
      navigate('/patients', { replace: true })
    } else {
      setConfirmDelete(false)
      toast.error(res.message || 'Delete failed')
    }
  }

  if (loading)
    return (
      <div className="flex items-center justify-center px-4 py-16">
        <Spinner label="Loading patient..." />
      </div>
    )

  if (error || !patient) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-3 px-4 py-14 text-center" role="alert">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-500 ring-1 ring-red-100">
          <AlertCircle className="h-6 w-6" />
        </span>
        <div>
          <p className="text-sm font-semibold text-slate-900">Something went wrong</p>
          <p className="mt-1 text-sm text-red-600">{error || 'Patient not found'}</p>
        </div>
        <Link
          to="/patients"
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-teal-700 shadow-sm hover:bg-slate-50 sm:min-h-0"
        >
          Back to patients
        </Link>
      </div>
    )
  }

  const fieldError = (msg) =>
    msg && (
      <p className="mt-1.5 flex items-start gap-1 text-xs text-red-600">
        <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" />
        <span>{msg}</span>
      </p>
    )

  const textField = (name, label, props = {}) => (
    <div className="min-w-0">
      <label htmlFor={name} className={labelClass}>
        {label}
      </label>
      <input id={name} name={name} value={form[name] ?? ''} onChange={handleField} className={inputClass} {...props} />
      {fieldError(formErrors[name])}
    </div>
  )

  return (
    <div className="mx-auto w-full max-w-4xl">
      {/* Back link: 44px tap target on phones */}
      <Link
        to="/patients"
        className="mb-2 inline-flex min-h-[44px] items-center gap-1 text-sm text-slate-600 transition-colors hover:text-slate-900 sm:mb-4 sm:min-h-0"
      >
        <ArrowLeft className="h-4 w-4" /> Back to patients
      </Link>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {/* Header: title + reg no, actions as equal buttons beneath on phones */}
        <div className="flex flex-col gap-3 border-b border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">Patient Card</h1>
            <p className="text-sm text-slate-500">Reg. No: {patient.registrationNumber || '-'}</p>
          </div>
          {!editing && (
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <button
                type="button"
                onClick={startEdit}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-teal-600 px-3 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 sm:min-h-0"
              >
                <Pencil className="h-4 w-4" /> Update
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-red-300 bg-white px-3 py-2 text-sm font-semibold text-red-600 shadow-sm transition-colors hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 sm:min-h-0"
              >
                <Trash2 className="h-4 w-4" /> Delete
              </button>
            </div>
          )}
        </div>

        {editing ? (
          <form onSubmit={handleSave} noValidate className="grid grid-cols-1 gap-4 px-4 py-4 sm:grid-cols-2 sm:px-6 sm:py-5">
            {textField('patientName', 'Patient name')}
            {textField('registrationNumber', 'Registration number')}
            {textField('contactNumber', 'Contact number', { type: 'tel' })}
            <div className="min-w-0">
              <label htmlFor="registrationDate" className={labelClass}>
                Registration date (B.S.)
              </label>
              <BsDateInput
                id="registrationDate"
                name="registrationDate"
                value={form.registrationDate ?? ''}
                onChange={handleDateChange}
                className={inputClass}
                showAd
              />
              {fieldError(formErrors.registrationDate)}
            </div>
            <div className="sm:col-span-2">{textField('address', 'Address')}</div>
            <div className="min-w-0">
              <label htmlFor="patientCategory" className={labelClass}>
                Category
              </label>
              <select
                id="patientCategory"
                name="patientCategory"
                value={form.patientCategory}
                onChange={handleField}
                className={inputClass}
              >
                <option value="">No category</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              {fieldError(formErrors.patientCategory)}
            </div>

            {/* Actions: Cancel + a wide Save on phones, right-aligned on larger screens */}
            <div className="flex items-center gap-2 border-t border-slate-100 pt-4 sm:col-span-2 sm:justify-end">
              <button
                type="button"
                onClick={() => setEditing(false)}
                disabled={saving}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 disabled:opacity-60 sm:min-h-0"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 disabled:opacity-60 sm:min-h-0 sm:flex-none"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {saving ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </form>
        ) : (
          <dl className="grid grid-cols-2 gap-x-4 gap-y-4 px-4 py-4 sm:gap-y-5 sm:px-6 sm:py-5">
            <Detail label="Patient name" value={patient.patientName} className="col-span-2 sm:col-span-1" />
            <Detail label="Registration number" value={patient.registrationNumber} />
            <Detail
              label="Registered date (B.S.)"
              value={formatDate(patient.registrationDate)}
              note={`AD ${formatAd(patient.registrationDate)}`}
            />
            <Detail label="Category" value={patient.patientCategory} />
            <Detail label="Contact number" value={patient.contactNumber} />
            <Detail label="Address" value={patient.address} className="col-span-2 sm:col-span-1" />
          </dl>
        )}
      </div>

      {/* Treatments, payments and payment history */}
      <PatientPayments patientId={id} />

      {/* External doctors and what the clinic pays them */}
      <PatientDoctors patientId={id} />

      {/* Delete confirmation: bottom sheet on phones, centered dialog from sm up */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-t-2xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-lg sm:rounded-xl sm:p-6">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600 ring-1 ring-red-100">
                <Trash2 className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h2 className="text-lg font-semibold text-slate-900">Delete patient?</h2>
                <p className="mt-2 text-sm text-slate-600">
                  <span className="font-medium">{patient.patientName || 'This patient'}</span>
                  {patient.registrationNumber ? ` (${patient.registrationNumber})` : ''} will be permanently removed.
                  This cannot be undone. A patient with treatment or payment records cannot be deleted.
                </p>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2 sm:flex sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                disabled={deleting}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 sm:min-h-0"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 disabled:opacity-60 sm:min-h-0"
              >
                {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
                {deleting ? 'Deleting...' : 'Yes, delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default PatientCard