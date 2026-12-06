import { useContext, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import { CalendarCheck, CalendarClock, CalendarX, Pencil, RotateCcw, X } from 'lucide-react'
import { AdminContext } from '../../context/AdminContext.jsx'
import BsDateInput from '../common/BsDateInput.jsx'
import { STATUS_STYLES, patientLabel } from './calendarUtils.js'
import { adToBs, bsToAdIso, formatAd, formatBsLong, formatTime12, nepalTodayAdIso, toAdIsoDate } from '../../utils/nepaliDate.js'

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

// appointment: one appointment from the API (with the patient filled in).
// onChanged(updatedAppointment) is called after every successful change.
const AppointmentDetailsModal = ({ appointment, onClose, onChanged }) => {
  const { changeAppointmentStatus, rescheduleAppointment, updateAppointment } = useContext(AdminContext)
  const a = appointment
  const patient = a.patient

  const [mode, setMode] = useState('view') // view | cancel | reschedule | edit
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [cancelReason, setCancelReason] = useState('')
  const [moveForm, setMoveForm] = useState({ bsDate: '', time: '', reason: '' })
  const [editForm, setEditForm] = useState({ purpose: '', notes: '' })

  const iso = toAdIsoDate(a.appointmentDate)
  const isPast = Boolean(iso) && iso < nepalTodayAdIso()
  const style = STATUS_STYLES[a.status] || STATUS_STYLES.upcoming
  const isActive = a.status === 'upcoming' || a.status === 'rescheduled'
  const history = a.rescheduleHistory || []

  const finish = (res) => {
    setSaving(false)
    if (res.success) {
      toast.success(res.message || 'Appointment updated')
      setMode('view')
      setErrors({})
      onChanged(res.appointment)
    } else {
      setErrors(res.errors || {})
      toast.error(res.message || 'Something went wrong')
    }
  }

  const changeStatus = async (status, reason = '') => {
    setSaving(true)
    setErrors({})
    finish(await changeAppointmentStatus(a._id, { status, reason }))
  }

  const startCancel = () => {
    setCancelReason('')
    setErrors({})
    setMode('cancel')
  }

  const startReschedule = () => {
    setMoveForm({ bsDate: adToBs(a.appointmentDate) || '', time: a.appointmentTime || '', reason: '' })
    setErrors({})
    setMode('reschedule')
  }

  const startEdit = () => {
    setEditForm({ purpose: a.purpose || '', notes: a.notes || '' })
    setErrors({})
    setMode('edit')
  }

  const submitReschedule = async (e) => {
    e.preventDefault()
    const next = {}
    const ad = bsToAdIso(moveForm.bsDate)
    if (!ad) next.appointmentDate = 'Enter a valid Nepali date as YYYY-MM-DD (e.g. 2083-08-23)'
    if (!moveForm.time) next.appointmentTime = 'Select the appointment time'
    if (Object.keys(next).length) {
      setErrors(next)
      return
    }
    setSaving(true)
    setErrors({})
    finish(await rescheduleAppointment(a._id, { appointmentDate: ad, appointmentTime: moveForm.time, reason: moveForm.reason }))
  }

  const submitEdit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setErrors({})
    finish(await updateAppointment(a._id, { purpose: editForm.purpose, notes: editForm.notes }))
  }

  const buttonBase = 'inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold disabled:opacity-60'
  const outlineButton = `${buttonBase} border border-slate-300 text-slate-700 hover:bg-slate-50`

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-6 shadow-lg">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Appointment</h2>
            <span className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-xs font-medium ${style.chip}`}>{style.label}</span>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1 text-slate-500 hover:bg-slate-100" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Details (always shown) */}
        <dl className="grid gap-4 sm:grid-cols-2">
          <Detail label="Patient" value={patientLabel(patient)} />
          <Detail label="Registration number" value={patient?.registrationNumber} />
          <Detail label="Contact number" value={patient?.contactNumber} />
          <Detail label="Time" value={formatTime12(a.appointmentTime)} />
          <Detail label="Date (B.S.)" value={formatBsLong(iso)} note={iso ? `AD ${formatAd(iso)}` : ''} />
          <Detail label="Purpose" value={a.purpose} />
          <div className="sm:col-span-2">
            <Detail label="Notes" value={a.notes} />
          </div>
          {a.status === 'cancelled' && (
            <div className="sm:col-span-2">
              <Detail label="Cancel reason" value={a.cancelReason || 'No reason given'} />
            </div>
          )}
        </dl>

        {patient && (
          <Link to={`/patients/${patient._id}`} className="mt-3 inline-block text-sm font-medium text-teal-700 hover:underline">
            Open patient profile
          </Link>
        )}

        {history.length > 0 && (
          <div className="mt-4 rounded-lg bg-slate-50 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Reschedule history</p>
            <ul className="mt-2 space-y-1.5">
              {history.map((h, i) => (
                <li key={i} className="text-xs text-slate-600">
                  {formatBsLong(h.fromDate)}, {formatTime12(h.fromTime)} → {formatBsLong(h.toDate)}, {formatTime12(h.toTime)}
                  {h.reason ? <span className="text-slate-400"> ({h.reason})</span> : null}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-5 border-t border-slate-200 pt-4">
          {/* View mode: the action buttons */}
          {mode === 'view' && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {isActive && (
                  <>
                    <button type="button" disabled={saving} onClick={() => changeStatus('completed')} className={`${buttonBase} bg-blue-600 text-white hover:bg-blue-700`}>
                      <CalendarCheck className="h-4 w-4" /> Mark completed
                    </button>
                    <button type="button" disabled={saving} onClick={startReschedule} className={outlineButton}>
                      <CalendarClock className="h-4 w-4" /> Reschedule
                    </button>
                    <button type="button" disabled={saving} onClick={startCancel} className={`${buttonBase} border border-red-300 text-red-600 hover:bg-red-50`}>
                      <CalendarX className="h-4 w-4" /> Cancel
                    </button>
                  </>
                )}

                {a.status === 'completed' && (
                  <button type="button" disabled={saving} onClick={() => changeStatus('upcoming')} className={outlineButton}>
                    <RotateCcw className="h-4 w-4" /> Set back to upcoming
                  </button>
                )}

                {a.status === 'cancelled' && (
                  <>
                    {!isPast && (
                      <button type="button" disabled={saving} onClick={() => changeStatus('upcoming')} className={`${buttonBase} bg-teal-600 text-white hover:bg-teal-700`}>
                        <RotateCcw className="h-4 w-4" /> Recall appointment
                      </button>
                    )}
                    <button type="button" disabled={saving} onClick={startReschedule} className={outlineButton}>
                      <CalendarClock className="h-4 w-4" /> {isPast ? 'Reschedule to recall' : 'Recall on a new date'}
                    </button>
                  </>
                )}

                <button type="button" disabled={saving} onClick={startEdit} className={outlineButton}>
                  <Pencil className="h-4 w-4" /> Edit purpose / notes
                </button>
              </div>

              {a.status === 'cancelled' && isPast && (
                <p className="text-xs text-slate-500">The date of this appointment has passed, so it can only be recalled on a new date.</p>
              )}
              {isActive && isPast && (
                <p className="text-xs text-amber-700">This date has passed. Mark it completed or cancelled so the records stay correct.</p>
              )}
            </div>
          )}

          {/* Cancel */}
          {mode === 'cancel' && (
            <div className="space-y-3">
              <div>
                <label htmlFor="cancelReason" className={labelClass}>
                  Reason (optional)
                </label>
                <textarea
                  id="cancelReason"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  maxLength={300}
                  rows={2}
                  placeholder="e.g. Patient is unwell"
                  className={inputClass}
                />
                {errors.reason && <p className="mt-1 text-xs text-red-600">{errors.reason}</p>}
              </div>
              <p className="text-xs text-slate-500">The appointment is kept in the system and can be recalled later.</p>
              <div className="flex justify-end gap-2">
                <button type="button" disabled={saving} onClick={() => setMode('view')} className={outlineButton}>
                  Back
                </button>
                <button type="button" disabled={saving} onClick={() => changeStatus('cancelled', cancelReason)} className={`${buttonBase} bg-red-600 text-white hover:bg-red-700`}>
                  {saving ? 'Cancelling...' : 'Yes, cancel appointment'}
                </button>
              </div>
            </div>
          )}

          {/* Reschedule */}
          {mode === 'reschedule' && (
            <form onSubmit={submitReschedule} noValidate className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="moveDate" className={labelClass}>
                    New date (B.S.)
                  </label>
                  <BsDateInput
                    id="moveDate"
                    name="moveDate"
                    value={moveForm.bsDate}
                    onChange={(v) => setMoveForm((f) => ({ ...f, bsDate: v }))}
                    className={inputClass}
                    showAd
                  />
                  {errors.appointmentDate && <p className="mt-1 text-xs text-red-600">{errors.appointmentDate}</p>}
                </div>
                <div>
                  <label htmlFor="moveTime" className={labelClass}>
                    New time
                  </label>
                  <input
                    id="moveTime"
                    type="time"
                    value={moveForm.time}
                    onChange={(e) => setMoveForm((f) => ({ ...f, time: e.target.value }))}
                    className={inputClass}
                  />
                  {errors.appointmentTime && <p className="mt-1 text-xs text-red-600">{errors.appointmentTime}</p>}
                </div>
              </div>
              <div>
                <label htmlFor="moveReason" className={labelClass}>
                  Reason (optional)
                </label>
                <input
                  id="moveReason"
                  value={moveForm.reason}
                  onChange={(e) => setMoveForm((f) => ({ ...f, reason: e.target.value }))}
                  maxLength={300}
                  className={inputClass}
                />
                {errors.reason && <p className="mt-1 text-xs text-red-600">{errors.reason}</p>}
              </div>
              <p className="text-xs text-slate-500">
                The reminder status is reset for the new date.{a.status === 'cancelled' ? ' Rescheduling also recalls this appointment.' : ''}
              </p>
              <div className="flex justify-end gap-2">
                <button type="button" disabled={saving} onClick={() => setMode('view')} className={outlineButton}>
                  Back
                </button>
                <button type="submit" disabled={saving} className={`${buttonBase} bg-teal-600 text-white hover:bg-teal-700`}>
                  {saving ? 'Saving...' : 'Save new date'}
                </button>
              </div>
            </form>
          )}

          {/* Edit purpose and notes */}
          {mode === 'edit' && (
            <form onSubmit={submitEdit} noValidate className="space-y-3">
              <div>
                <label htmlFor="editPurpose" className={labelClass}>
                  Purpose
                </label>
                <input
                  id="editPurpose"
                  value={editForm.purpose}
                  onChange={(e) => setEditForm((f) => ({ ...f, purpose: e.target.value }))}
                  maxLength={200}
                  className={inputClass}
                />
                {errors.purpose && <p className="mt-1 text-xs text-red-600">{errors.purpose}</p>}
              </div>
              <div>
                <label htmlFor="editNotes" className={labelClass}>
                  Notes
                </label>
                <textarea
                  id="editNotes"
                  value={editForm.notes}
                  onChange={(e) => setEditForm((f) => ({ ...f, notes: e.target.value }))}
                  maxLength={500}
                  rows={3}
                  className={inputClass}
                />
                {errors.notes && <p className="mt-1 text-xs text-red-600">{errors.notes}</p>}
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" disabled={saving} onClick={() => setMode('view')} className={outlineButton}>
                  Back
                </button>
                <button type="submit" disabled={saving} className={`${buttonBase} bg-teal-600 text-white hover:bg-teal-700`}>
                  {saving ? 'Saving...' : 'Save changes'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

export default AppointmentDetailsModal