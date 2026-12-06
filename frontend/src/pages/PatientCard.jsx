import { useContext, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import { AlertCircle, ArrowLeft, Pencil, Trash2 } from 'lucide-react'
import { AdminContext } from '../context/AdminContext.jsx'
import Spinner from '../components/common/Spinner.jsx'
import BsDateInput from '../components/common/BsDateInput.jsx'
import PatientPayments from '../components/patients/PatientPayments.jsx'
import PatientDoctors from '../components/patients/PatientDoctors.jsx'
import { CATEGORIES } from '../components/patients/PatientFilters.jsx'
import { formatDate } from '../components/patients/PatientTable.jsx'
import { adToBs, bsToAdIso, formatAd } from '../utils/nepaliDate.js'

const inputClass =
  'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600'

const labelClass = 'mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500'

const Detail = ({ label, value, note }) => (
  <div>
    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
    <dd className="mt-1 text-sm text-slate-900">
      {value || '—'}
      {value && note && <span className="ml-2 text-xs text-slate-400">{note}</span>}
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

  if (loading) return <Spinner label="Loading patient..." />

  if (error || !patient) {
    return (
      <div className="mx-auto max-w-2xl py-12 text-center text-red-600" role="alert">
        <AlertCircle className="mx-auto h-8 w-8" />
        <p className="mt-2 text-sm font-medium">{error || 'Patient not found'}</p>
        <Link to="/patients" className="mt-4 inline-block text-sm text-teal-700 hover:underline">
          Back to patients
        </Link>
      </div>
    )
  }

  const textField = (name, label, props = {}) => (
    <div>
      <label htmlFor={name} className={labelClass}>
        {label}
      </label>
      <input id={name} name={name} value={form[name] ?? ''} onChange={handleField} className={inputClass} {...props} />
      {formErrors[name] && <p className="mt-1 text-xs text-red-600">{formErrors[name]}</p>}
    </div>
  )

  return (
    <div className="mx-auto max-w-4xl">
      <Link to="/patients" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" /> Back to patients
      </Link>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">Patient Card</h1>
            <p className="text-sm text-slate-500">Reg. No: {patient.registrationNumber || '-'}</p>
          </div>
          {!editing && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={startEdit}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-700"
              >
                <Pencil className="h-4 w-4" /> Update
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-red-300 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" /> Delete
              </button>
            </div>
          )}
        </div>

        {editing ? (
          <form onSubmit={handleSave} noValidate className="grid gap-4 px-6 py-5 sm:grid-cols-2">
            {textField('patientName', 'Patient name')}
            {textField('registrationNumber', 'Registration number')}
            {textField('contactNumber', 'Contact number', { type: 'tel' })}
            <div>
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
              {formErrors.registrationDate && <p className="mt-1 text-xs text-red-600">{formErrors.registrationDate}</p>}
            </div>
            <div className="sm:col-span-2">{textField('address', 'Address')}</div>
            <div>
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
              {formErrors.patientCategory && <p className="mt-1 text-xs text-red-600">{formErrors.patientCategory}</p>}
            </div>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                disabled={saving}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </form>
        ) : (
          <dl className="grid gap-5 px-6 py-5 sm:grid-cols-2">
            <Detail label="Patient name" value={patient.patientName} />
            <Detail label="Registration number" value={patient.registrationNumber} />
            <Detail
              label="Registered date (B.S.)"
              value={formatDate(patient.registrationDate)}
              note={`AD ${formatAd(patient.registrationDate)}`}
            />
            <Detail label="Category" value={patient.patientCategory} />
            <Detail label="Contact number" value={patient.contactNumber} />
            <Detail label="Address" value={patient.address} />
          </dl>
        )}
      </div>

      {/* Treatments, payments and payment history */}
      <PatientPayments patientId={id} />

      {/* External doctors and what the clinic pays them */}
      <PatientDoctors patientId={id} />

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-lg">
            <h2 className="text-lg font-semibold text-slate-900">Delete patient?</h2>
            <p className="mt-2 text-sm text-slate-600">
              <span className="font-medium">{patient.patientName || 'This patient'}</span>
              {patient.registrationNumber ? ` (${patient.registrationNumber})` : ''} will be permanently removed. This
              cannot be undone. A patient with treatment or payment records cannot be deleted.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                disabled={deleting}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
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