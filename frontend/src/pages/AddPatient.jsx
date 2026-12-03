import { useContext, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react'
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

const validate = (f) => {
  const e = {}
  if (!f.registrationDate) e.registrationDate = 'Registration date is required'
  else if (!isValidBs(f.registrationDate)) e.registrationDate = 'Enter a valid Nepali date as YYYY-MM-DD (e.g. 2083-08-15)'
  if (!f.patientName.trim()) e.patientName = 'Patient name is required'
  if (!f.address.trim()) e.address = 'Address is required'
if (f.contactNumber.trim() && !/^\+?[0-9\s-]{7,15}$/.test(f.contactNumber.trim())) e.contactNumber = 'Enter a valid contact number (7-15 digits)'
  if (!f.registrationNumber.trim()) e.registrationNumber = 'Registration number is required'
  if (!f.patientCategory) e.patientCategory = 'Please select a category'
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
      registrationDate: bsToAdIso(form.registrationDate), // Nepali date -> English date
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

  const input = (name) =>
    `w-full rounded-lg border px-3 py-2.5 text-sm focus:outline-none focus:ring-2 ${
      errors[name]
        ? 'border-red-400 focus:border-red-500 focus:ring-red-500/30'
        : 'border-slate-300 focus:border-teal-500 focus:ring-teal-500/30'
    }`
  const label = 'mb-1 block text-sm font-medium text-slate-700'
  const err = (name) => errors[name] && <p className="mt-1 text-xs text-red-600">{errors[name]}</p>

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Add Patient</h1>
          <p className="mt-1 text-sm text-slate-500">Register a new patient at Dental Park.</p>
        </div>
        <Link to="/patients" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
          <ArrowLeft className="h-4 w-4" /> Patient List
        </Link>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        {formError && (
          <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="registrationDate" className={label}>Registration Date (B.S.) *</label>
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

          <div>
            <label htmlFor="registrationNumber" className={label}>Registration Number *</label>
            <input id="registrationNumber" name="registrationNumber" type="text" value={form.registrationNumber} onChange={handleChange} placeholder="e.g. DP-0001" className={input('registrationNumber')} />
            {err('registrationNumber')}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="patientName" className={label}>Patient Name *</label>
            <input id="patientName" name="patientName" type="text" value={form.patientName} onChange={handleChange} placeholder="Full name" className={input('patientName')} />
            {err('patientName')}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="address" className={label}>Address *</label>
            <textarea id="address" name="address" rows={3} value={form.address} onChange={handleChange} placeholder="Street, city" className={input('address')} />
            {err('address')}
          </div>

          <div>
            <label htmlFor="contactNumber" className={label}>Contact Number</label>
            <input id="contactNumber" name="contactNumber" type="tel" value={form.contactNumber} onChange={handleChange} placeholder="e.g. 9812345678" className={input('contactNumber')} />
            {err('contactNumber')}
          </div>

          <div>
            <label htmlFor="patientCategory" className={label}>Patient Category *</label>
            <select id="patientCategory" name="patientCategory" value={form.patientCategory} onChange={handleChange} className={input('patientCategory')}>
              <option value="">Select category</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            {err('patientCategory')}
          </div>
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">
          <Link to="/patients" className="inline-flex items-center justify-center rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
            Back to Patient List
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {saving ? 'Saving...' : 'Save Patient'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default AddPatient