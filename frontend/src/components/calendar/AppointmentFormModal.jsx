import { useContext, useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import { X } from 'lucide-react'
import { AdminContext } from '../../context/AdminContext.jsx'
import BsDateInput from '../common/BsDateInput.jsx'
import { bsToAdIso } from '../../utils/nepaliDate.js'
import { patientLabel } from './calendarUtils.js'

const inputClass =
  'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600'
const labelClass = 'mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500'

// The admin books an appointment by hand after confirming with the patient.
// defaultBsDate is a Nepali date like "2083-08-23". onSaved(appointment, adIsoDate) is called after saving.
const AppointmentFormModal = ({ defaultBsDate, onClose, onSaved }) => {
  const { getPatients, getAppointments, addAppointment } = useContext(AdminContext)

  const [term, setTerm] = useState('')
  const [matches, setMatches] = useState([])
  const [searching, setSearching] = useState(false)
  const [patient, setPatient] = useState(null)

  const [form, setForm] = useState({ bsDate: defaultBsDate || '', time: '', purpose: '', notes: '' })
  const [errors, setErrors] = useState({})
  const [duplicate, setDuplicate] = useState(false)
  const [saving, setSaving] = useState(false)

  const searchable = term.trim().length >= 2

  // Patient search: name/address, plus phone and registration number when the text has digits
  useEffect(() => {
    const text = term.trim()
    if (text.length < 2 || patient) return
    let ignore = false
    const timer = setTimeout(async () => {
      setSearching(true)
      const calls = [getPatients({ search: text, limit: 8 })]
      if (/\d/.test(text)) {
        calls.push(getPatients({ contact: text, limit: 8 }))
        calls.push(getPatients({ regNumber: text, limit: 8 }))
      }
      const results = await Promise.all(calls)
      if (ignore) return
      const seen = new Map()
      results.forEach((r) => {
        if (r.success) r.patients.forEach((p) => seen.set(p._id, p))
      })
      setMatches([...seen.values()].slice(0, 8))
      setSearching(false)
    }, 300)
    return () => {
      ignore = true
      clearTimeout(timer)
    }
  }, [term, patient, getPatients])

  const clearError = (name) => {
    setDuplicate(false)
    if (errors[name]) setErrors((er) => ({ ...er, [name]: '' }))
  }

  const handleField = (e) => {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
    clearError(name === 'time' ? 'appointmentTime' : name)
  }

  const handleDate = (value) => {
    setForm((f) => ({ ...f, bsDate: value }))
    clearError('appointmentDate')
  }

  const pickPatient = (p) => {
    setPatient(p)
    setTerm('')
    setMatches([])
    clearError('patientId')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    const next = {}
    if (!patient) next.patientId = 'Select a patient'
    const ad = bsToAdIso(form.bsDate)
    if (!ad) next.appointmentDate = 'Enter a valid Nepali date as YYYY-MM-DD (e.g. 2083-08-23)'
    if (!form.time) next.appointmentTime = 'Select the appointment time'
    if (Object.keys(next).length) {
      setErrors(next)
      return
    }

    setSaving(true)
    setErrors({})

    // Same patient already booked that day? Ask first, unless the admin already chose "Book anyway".
    if (!duplicate) {
      const check = await getAppointments({ patientId: patient._id, date: ad, status: 'upcoming,rescheduled', limit: 1 })
      if (check.success && check.appointments.length > 0) {
        setDuplicate(true)
        setSaving(false)
        return
      }
    }

    const res = await addAppointment({
      patientId: patient._id,
      appointmentDate: ad,
      appointmentTime: form.time,
      purpose: form.purpose,
      notes: form.notes,
      allowDuplicate: duplicate,
    })
    setSaving(false)

    if (res.success) {
      toast.success(res.message || 'Appointment booked successfully')
      onSaved(res.appointment, ad)
    } else {
      setErrors(res.errors || {})
      toast.error(res.message || 'Could not book the appointment')
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-lg">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">Book appointment</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-500 hover:bg-slate-100" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {/* Patient */}
          <div>
            <label htmlFor="patientSearch" className={labelClass}>
              Patient
            </label>
            {patient ? (
              <div className="flex items-center justify-between rounded-lg border border-teal-200 bg-teal-50 px-3 py-2">
                <div className="text-sm">
                  <p className="font-medium text-slate-900">{patientLabel(patient)}</p>
                  <p className="text-xs text-slate-500">
                    {[patient.registrationNumber && `Reg. ${patient.registrationNumber}`, patient.contactNumber].filter(Boolean).join(' • ') ||
                      'No registration number or phone'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPatient(null)
                    setDuplicate(false)
                  }}
                  className="text-xs font-medium text-teal-700 hover:underline"
                >
                  Change
                </button>
              </div>
            ) : (
              <>
                <input
                  id="patientSearch"
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                  placeholder="Search by name, phone or registration number"
                  autoComplete="off"
                  className={inputClass}
                />
                {term.trim().length > 0 && !searchable && <p className="mt-1 text-xs text-slate-400">Type at least 2 characters</p>}
                {searchable && searching && <p className="mt-1 text-xs text-slate-400">Searching...</p>}
                {searchable && !searching && matches.length === 0 && <p className="mt-1 text-xs text-slate-500">No patients found</p>}
                {searchable && matches.length > 0 && (
                  <ul className="mt-1 max-h-48 overflow-y-auto rounded-lg border border-slate-200">
                    {matches.map((p) => (
                      <li key={p._id}>
                        <button
                          type="button"
                          onClick={() => pickPatient(p)}
                          className="block w-full border-b border-slate-100 px-3 py-2 text-left last:border-b-0 hover:bg-teal-50"
                        >
                          <span className="block text-sm font-medium text-slate-900">{patientLabel(p)}</span>
                          <span className="block text-xs text-slate-500">
                            {[p.registrationNumber && `Reg. ${p.registrationNumber}`, p.contactNumber, p.address].filter(Boolean).join(' • ')}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
            {errors.patientId && <p className="mt-1 text-xs text-red-600">{errors.patientId}</p>}
          </div>

          {/* Date and time */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="bsDate" className={labelClass}>
                Date (B.S.)
              </label>
              <BsDateInput id="bsDate" name="bsDate" value={form.bsDate} onChange={handleDate} className={inputClass} showAd />
              {errors.appointmentDate && <p className="mt-1 text-xs text-red-600">{errors.appointmentDate}</p>}
            </div>
            <div>
              <label htmlFor="time" className={labelClass}>
                Time
              </label>
              <input id="time" name="time" type="time" value={form.time} onChange={handleField} className={inputClass} />
              {errors.appointmentTime && <p className="mt-1 text-xs text-red-600">{errors.appointmentTime}</p>}
            </div>
          </div>

          <div>
            <label htmlFor="purpose" className={labelClass}>
              Purpose (optional)
            </label>
            <input
              id="purpose"
              name="purpose"
              value={form.purpose}
              onChange={handleField}
              maxLength={200}
              placeholder="e.g. Root canal follow-up"
              className={inputClass}
            />
            {errors.purpose && <p className="mt-1 text-xs text-red-600">{errors.purpose}</p>}
          </div>

          <div>
            <label htmlFor="notes" className={labelClass}>
              Notes (optional)
            </label>
            <textarea id="notes" name="notes" value={form.notes} onChange={handleField} maxLength={500} rows={3} className={inputClass} />
            {errors.notes && <p className="mt-1 text-xs text-red-600">{errors.notes}</p>}
          </div>

          {duplicate && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800" role="alert">
              This patient already has an appointment on this date. Press &quot;Book anyway&quot; to add another one, or change the date.
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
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
              {saving ? 'Saving...' : duplicate ? 'Book anyway' : 'Book appointment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default AppointmentFormModal