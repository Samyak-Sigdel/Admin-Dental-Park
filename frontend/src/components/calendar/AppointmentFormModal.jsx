import { useContext, useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import { AlertCircle, Search } from 'lucide-react'
import { AdminContext } from '../../context/AdminContext.jsx'
import BsDateInput from '../common/BsDateInput.jsx'
import { bsToAdIso } from '../../utils/nepaliDate.js'
import { patientLabel } from './calendarUtils.js'
import { Avatar, CalendarDialog, Field, btnPrimary, btnSecondary, inputClass, labelClass } from './calendarUi.jsx'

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
    if (saving) return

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

  const meta = (p) => [p.registrationNumber && `Reg. ${p.registrationNumber}`, p.contactNumber, p.address].filter(Boolean).join(' • ')

  return (
    <CalendarDialog
      title="Book appointment"
      onClose={onClose}
      footer={({ close }) => (
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={close} disabled={saving} className={btnSecondary}>
            Cancel
          </button>
          <button type="submit" form="appointment-form" disabled={saving} className={btnPrimary}>
            {saving ? 'Saving...' : duplicate ? 'Book anyway' : 'Book appointment'}
          </button>
        </div>
      )}
    >
      <form id="appointment-form" onSubmit={handleSubmit} noValidate className="space-y-5">
        {/* Patient */}
        <div>
          <label htmlFor="patientSearch" className={labelClass}>
            Patient
          </label>
          {patient ? (
            <div className="flex items-center gap-3 rounded-xl border border-teal-200 bg-teal-50/70 p-3">
              <Avatar name={patientLabel(patient)} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900">{patientLabel(patient)}</p>
                <p className="truncate text-xs text-slate-500">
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
                className="rounded-lg px-3 py-2 text-sm font-medium text-teal-700 hover:bg-teal-100"
              >
                Change
              </button>
            </div>
          ) : (
            <>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="patientSearch"
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                  placeholder="Search by name, phone or registration number"
                  autoComplete="off"
                  className={`${inputClass} pl-10`}
                />
              </div>
              {term.trim().length > 0 && !searchable && <p className="mt-1.5 text-xs text-slate-500">Type at least 2 characters</p>}
              {searchable && searching && <p className="mt-1.5 text-xs text-slate-500">Searching...</p>}
              {searchable && !searching && matches.length === 0 && <p className="mt-1.5 text-xs text-slate-500">No patients found</p>}
              {searchable && matches.length > 0 && (
                <ul className="mt-2 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-sm">
                  {matches.map((p) => (
                    <li key={p._id}>
                      <button
                        type="button"
                        onClick={() => pickPatient(p)}
                        className="flex min-h-[52px] w-full items-center gap-3 border-b border-slate-100 px-3 py-2 text-left transition-colors last:border-b-0 hover:bg-teal-50 focus:bg-teal-50 focus:outline-none"
                      >
                        <Avatar name={patientLabel(p)} className="h-9 w-9 text-xs" />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-slate-900">{patientLabel(p)}</span>
                          <span className="block truncate text-xs text-slate-500">{meta(p)}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
          {errors.patientId && <p className="mt-1 text-xs font-medium text-red-600">{errors.patientId}</p>}
        </div>

        {/* Date and time */}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Date (B.S.)" htmlFor="bsDate" error={errors.appointmentDate}>
            <BsDateInput id="bsDate" name="bsDate" value={form.bsDate} onChange={handleDate} className={inputClass} showAd />
          </Field>
          <Field label="Time" htmlFor="time" error={errors.appointmentTime}>
            <input id="time" name="time" type="time" value={form.time} onChange={handleField} className={inputClass} />
          </Field>
        </div>

        <Field label="Purpose (optional)" htmlFor="purpose" error={errors.purpose}>
          <input
            id="purpose"
            name="purpose"
            value={form.purpose}
            onChange={handleField}
            maxLength={200}
            placeholder="e.g. Root canal follow-up"
            className={inputClass}
          />
        </Field>

        <Field label="Notes (optional)" htmlFor="notes" error={errors.notes}>
          <textarea id="notes" name="notes" value={form.notes} onChange={handleField} maxLength={500} rows={3} className={inputClass} />
        </Field>

        {duplicate && (
          <div className="flex gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>This patient already has an appointment on this date. Press &quot;Book anyway&quot; to add another one, or change the date.</p>
          </div>
        )}
      </form>
    </CalendarDialog>
  )
}

export default AppointmentFormModal