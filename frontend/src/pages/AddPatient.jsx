import { useContext, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import { AlertCircle, ArrowLeft, Loader2, Save, UserPlus } from 'lucide-react'
import { AdminContext } from '../context/AdminContext.jsx'
import { CATEGORIES } from '../components/patients/PatientFilters.jsx'
import BsDateInput from '../components/common/BsDateInput.jsx'
import { bsToAdIso, isValidBs, todayBs } from '../utils/nepaliDate.js'

// registrationDate in this form is a NEPALI (B.S.) date like 2083-08-15.
// It is converted to an English (AD) date just before it is sent to the backend.
const emptyForm = () => ({
  registrationDate: todayBs(),
  patientName: '',
  address: '',
  contactNumber: '',
  registrationNumber: '',
  patientCategory: '',
})

// Nothing is required. Anything that IS typed must still be valid.
const validate = (f) => {
  const e = {}
  if (f.registrationDate && !isValidBs(f.registrationDate)) e.registrationDate = 'Enter a valid Nepali date as YYYY-MM-DD (e.g. 2083-08-15)'
  if (f.contactNumber.trim() && !/^\+?[0-9\s-]{7,15}$/.test(f.contactNumber.trim())) e.contactNumber = 'Enter a valid contact number (7-15 digits)'
  return e
}

const AddPatient = () => {
  const { addPatient } = useContext(AdminContext)
  const [form, setForm] = useState(emptyForm())
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
    if (errors[name]) setErrors((er) => ({ ...er, [name]: '' }))
  }

  const handleDateChange = (value) => {
    setForm((f) => ({ ...f, registrationDate: value }))
    if (errors.registrationDate) setErrors((er) => ({ ...er, registrationDate: '' }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError('')
    const found = validate(form)
    setErrors(found)
    if (Object.keys(found).length) return

    setSaving(true)
    const res = await addPatient({
      ...form,
      // Nepali date -> English date. A blank date makes the backend use today's date.
      registrationDate: form.registrationDate ? bsToAdIso(form.registrationDate) : '',
      patientName: form.patientName.trim(),
      address: form.address.trim(),
      contactNumber: form.contactNumber.trim(),
      registrationNumber: form.registrationNumber.trim(),
    })
    setSaving(false)

    if (res.success) {
      toast.success(res.message || 'Patient added successfully')
      setForm(emptyForm())
      setErrors({})
    } else {
      setErrors(res.errors || {})
      setFormError(res.message || 'Could not save the patient.')
    }
  }

  // text-base on phones stops iOS from zooming into the field; text-sm from sm up.
  const input = (name) =>
    `block w-full min-w-0 rounded-lg border bg-white px-3 py-2.5 text-base text-slate-800 shadow-sm placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 sm:text-sm ${
      errors[name]
        ? 'border-red-400 focus:border-red-500 focus:ring-red-500/30'
        : 'border-slate-300 focus:border-teal-500 focus:ring-teal-500/30'
    }`
  const label = 'mb-1.5 block text-sm font-medium text-slate-700'
  const err = (name) =>
    errors[name] && (
      <p id={`${name}-error`} className="mt-1.5 flex items-start gap-1 text-xs text-red-600">
        <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" />
        <span>{errors[name]}</span>
      </p>
    )
  const aria = (name) => ({
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? `${name}-error` : undefined,
  })
  const sectionTitle = 'text-xs font-semibold uppercase tracking-wide text-slate-500'

  return (
    <div className="mx-auto w-full max-w-3xl">
      {/* Header: compact on phones, back button becomes an icon-only 44px target */}
      <div className="mb-4 flex items-center gap-3 sm:mb-6">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600 ring-1 ring-teal-100">
          <UserPlus className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">Add Patient</h1>
          <p className="mt-0.5 text-sm text-slate-500">Register a new patient at Dental Park.</p>
        </div>
        <Link
          to="/patients"
          aria-label="Patient List"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 sm:h-auto sm:w-auto sm:px-3 sm:py-2"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="hidden sm:inline">Patient List</span>
        </Link>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:space-y-6 sm:p-6"
      >
        {formError && (
          <div
            className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            role="alert"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* Section 1: registration */}
        <section className="space-y-4">
          <h2 className={sectionTitle}>Registration</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
            <div className="min-w-0">
              <label htmlFor="registrationDate" className={label}>Registration Date (B.S.)</label>
              <BsDateInput
                id="registrationDate"
                name="registrationDate"
                value={form.registrationDate}
                onChange={handleDateChange}
                className={input('registrationDate')}
                showAd
              />
              {err('registrationDate')}
            </div>

            <div className="min-w-0">
              <label htmlFor="registrationNumber" className={label}>Registration Number</label>
              <input
                id="registrationNumber"
                name="registrationNumber"
                type="text"
                value={form.registrationNumber}
                onChange={handleChange}
                placeholder="e.g. DP-0001"
                className={input('registrationNumber')}
                {...aria('registrationNumber')}
              />
              {err('registrationNumber')}
            </div>
          </div>
        </section>

        {/* Section 2: patient details */}
        <section className="space-y-4 border-t border-slate-100 pt-5 sm:pt-6">
          <h2 className={sectionTitle}>Patient details</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
            <div className="min-w-0 sm:col-span-2">
              <label htmlFor="patientName" className={label}>Patient Name</label>
              <input
                id="patientName"
                name="patientName"
                type="text"
                value={form.patientName}
                onChange={handleChange}
                placeholder="Full name"
                className={input('patientName')}
                {...aria('patientName')}
              />
              {err('patientName')}
            </div>

            <div className="min-w-0 sm:col-span-2">
              <label htmlFor="address" className={label}>Address</label>
              <textarea
                id="address"
                name="address"
                rows={3}
                value={form.address}
                onChange={handleChange}
                placeholder="Street, city"
                className={`${input('address')} resize-y`}
                {...aria('address')}
              />
              {err('address')}
            </div>

            <div className="min-w-0">
              <label htmlFor="contactNumber" className={label}>Contact Number</label>
              <input
                id="contactNumber"
                name="contactNumber"
                type="tel"
                value={form.contactNumber}
                onChange={handleChange}
                placeholder="e.g. 9812345678"
                className={input('contactNumber')}
                {...aria('contactNumber')}
              />
              {err('contactNumber')}
            </div>

            <div className="min-w-0">
              <label htmlFor="patientCategory" className={label}>Patient Category</label>
              <select
                id="patientCategory"
                name="patientCategory"
                value={form.patientCategory}
                onChange={handleChange}
                className={input('patientCategory')}
                {...aria('patientCategory')}
              >
                <option value="">Select category</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              {err('patientCategory')}
            </div>
          </div>
        </section>

        {/* Actions: sticky bottom bar on phones (Save is the wide primary), right-aligned row on larger screens */}
        <div className="sticky bottom-0 -mx-4 -mb-4 flex items-center gap-3 rounded-b-xl border-t border-slate-200 bg-white/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:static sm:mx-0 sm:mb-0 sm:justify-end sm:rounded-none sm:bg-transparent sm:px-0 sm:pb-0 sm:pt-5 sm:backdrop-blur-none">
          <Link
            to="/patients"
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 sm:min-h-0"
          >
            <span className="sm:hidden">Cancel</span>
            <span className="hidden sm:inline">Back to Patient List</span>
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70 sm:min-h-0 sm:flex-none"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? 'Saving...' : 'Save Patient'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default AddPatient