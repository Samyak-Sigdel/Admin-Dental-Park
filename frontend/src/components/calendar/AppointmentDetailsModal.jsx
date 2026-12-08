import { useContext, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import { AlertCircle, ArrowRight, CalendarCheck, CalendarClock, CalendarPlus, CalendarX, ChevronRight, Pencil, Phone, RotateCcw } from 'lucide-react'
import { AdminContext } from '../../context/AdminContext.jsx'
import BsDateInput from '../common/BsDateInput.jsx'
import { STATUS_STYLES, patientLabel } from './calendarUtils.js'
import { Avatar, CalendarDialog, Field, btnDanger, btnDangerOutline, btnPrimary, btnSecondary, inputClass } from './calendarUi.jsx'
import {
  BS_MONTHS,
  BS_WEEKDAYS,
  adIsoToBsParts,
  adToBs,
  bsToAdIso,
  formatAd,
  formatBsLong,
  formatTime12,
  nepalTodayAdIso,
  toAdIsoDate,
  weekdayOfAdIso,
} from '../../utils/nepaliDate.js'

const FORM_ID = 'appointment-action-form'

const Row = ({ label, children }) => (
  <div>
    <dt className="text-xs font-medium text-slate-500">{label}</dt>
    <dd className="mt-0.5 text-sm text-slate-900">{children || <span className="text-slate-400">Not added</span>}</dd>
  </div>
)

const TITLES = {
  view: null,
  cancel: 'Cancel appointment',
  reschedule: 'Reschedule appointment',
  followup: 'Book follow-up',
  edit: 'Edit purpose and notes',
}

// appointment: one appointment from the API (with the patient filled in).
// onChanged(updatedAppointment) is called after every successful change.
// onFollowUp(newAppointment, adIsoDate) is called after a follow-up is booked.
const AppointmentDetailsModal = ({ appointment, onClose, onChanged, onFollowUp }) => {
  const { changeAppointmentStatus, rescheduleAppointment, updateAppointment, getAppointments, addAppointment } = useContext(AdminContext)
  const a = appointment
  const patient = a.patient

  const [mode, setMode] = useState('view') // view | cancel | reschedule | edit | followup
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [cancelReason, setCancelReason] = useState('')
  const [moveForm, setMoveForm] = useState({ bsDate: '', time: '', reason: '' })
  const [editForm, setEditForm] = useState({ purpose: '', notes: '' })
  const [followForm, setFollowForm] = useState({ bsDate: '', time: '', purpose: '', notes: '' })
  const [duplicate, setDuplicate] = useState(false)

  const iso = toAdIsoDate(a.appointmentDate)
  const bs = iso ? adIsoToBsParts(iso) : null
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

  const startFollowUp = () => {
    setFollowForm({ bsDate: '', time: '', purpose: '', notes: '' })
    setDuplicate(false)
    setErrors({})
    setMode('followup')
  }

  const setFollowField = (name, value) => {
    setFollowForm((f) => ({ ...f, [name]: value }))
    if (name === 'bsDate') setDuplicate(false)
  }

  // The patient comes from this appointment, so nothing has to be searched or selected
  const submitFollowUp = async (e) => {
    e.preventDefault()
    if (saving) return
    const next = {}
    const ad = bsToAdIso(followForm.bsDate)
    if (!ad) next.appointmentDate = 'Enter a valid Nepali date as YYYY-MM-DD (e.g. 2083-08-23)'
    if (!followForm.time) next.appointmentTime = 'Select the appointment time'
    if (Object.keys(next).length) {
      setErrors(next)
      return
    }
    setSaving(true)
    setErrors({})

    // Already booked that day? Ask first, unless the admin already chose "Book anyway"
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
      followUpOf: a._id,
      appointmentDate: ad,
      appointmentTime: followForm.time,
      purpose: followForm.purpose,
      notes: followForm.notes,
      allowDuplicate: duplicate,
    })
    setSaving(false)
    if (res.success) {
      toast.success(res.message || 'Follow-up booked successfully')
      onFollowUp(res.appointment, ad)
    } else {
      setErrors(res.errors || {})
      toast.error(res.message || 'Could not book the follow-up')
    }
  }

  // ---- Footer actions for the view mode: one main action, the rest in a grid ----
  const actions = []
  const add = (key, label, Icon, onClick, kind = 'secondary') => actions.push({ key, label, Icon, onClick, kind })
  if (isActive) {
    add('done', 'Mark completed', CalendarCheck, () => changeStatus('completed'), 'primary')
    add('move', 'Reschedule', CalendarClock, startReschedule)
    if (patient) add('follow', 'Follow-up', CalendarPlus, startFollowUp)
    add('edit', 'Edit details', Pencil, startEdit)
    add('cancel', 'Cancel', CalendarX, startCancel, 'danger')
  } else if (a.status === 'completed') {
    add('back', 'Set back to upcoming', RotateCcw, () => changeStatus('upcoming'), 'primary')
    if (patient) add('follow', 'Follow-up', CalendarPlus, startFollowUp)
    add('edit', 'Edit details', Pencil, startEdit)
  } else if (a.status === 'cancelled') {
    if (!isPast) add('recall', 'Recall appointment', RotateCcw, () => changeStatus('upcoming'), 'primary')
    add('move', isPast ? 'Reschedule to recall' : 'Recall on a new date', CalendarClock, startReschedule, isPast ? 'primary' : 'secondary')
    add('edit', 'Edit details', Pencil, startEdit)
  }

  const kindClass = { primary: `${btnPrimary} col-span-2`, secondary: btnSecondary, danger: btnDangerOutline }
  const backBtn = (
    <button type="button" disabled={saving} onClick={() => setMode('view')} className={btnSecondary}>
      Back
    </button>
  )
  const footerRow = (submit) => (
    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      {backBtn}
      {submit}
    </div>
  )

  const footer = () => {
    if (mode === 'view') {
      if (actions.length === 0) return null
      return (
        <div className="grid grid-cols-2 gap-2">
          {actions.map(({ key, label, Icon, onClick, kind }) => (
            <button key={key} type="button" disabled={saving} onClick={onClick} className={kindClass[kind]}>
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>
      )
    }
    if (mode === 'cancel') {
      return footerRow(
        <button type="button" disabled={saving} onClick={() => changeStatus('cancelled', cancelReason)} className={btnDanger}>
          {saving ? 'Cancelling...' : 'Yes, cancel appointment'}
        </button>
      )
    }
    const label = { reschedule: 'Save new date', followup: duplicate ? 'Book anyway' : 'Save follow-up', edit: 'Save changes' }[mode]
    return footerRow(
      <button type="submit" form={FORM_ID} disabled={saving} className={btnPrimary}>
        {saving ? 'Saving...' : label}
      </button>
    )
  }

  const isFollow = a.type === 'followup'
  const title = TITLES[mode] || (isFollow ? 'Follow-up' : 'Appointment')

  return (
    <CalendarDialog
      title={title}
      onClose={onClose}
      badge={
        mode === 'view' ? (
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${style.chip}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
            {style.label}
          </span>
        ) : (
          <p className="text-sm text-slate-500">
            {patientLabel(patient)} · {formatTime12(a.appointmentTime)}, {formatBsLong(iso)}
          </p>
        )
      }
      footer={footer}
    >
      {/* ---------- View ---------- */}
      {mode === 'view' && (
        <div className="space-y-4">
          <div className="flex items-center gap-4 rounded-2xl bg-slate-50 p-4">
            <div className="w-[4.5rem] shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white text-center shadow-sm">
              <p className="bg-teal-600 py-0.5 text-[11px] font-medium text-white">{iso ? BS_WEEKDAYS[weekdayOfAdIso(iso)].slice(0, 3) : '—'}</p>
              <p className="pt-1 text-2xl font-semibold leading-none text-slate-900">{bs ? bs.day : '—'}</p>
              <p className="truncate px-1 pb-1.5 pt-0.5 text-[11px] text-slate-500">{bs ? BS_MONTHS[bs.month] : ''}</p>
            </div>
            <div className="min-w-0">
              <p className="text-2xl font-semibold tabular-nums text-slate-900">{formatTime12(a.appointmentTime)}</p>
              <p className="text-sm text-slate-700">{formatBsLong(iso)}</p>
              {iso && <p className="text-xs text-slate-500">AD {formatAd(iso)}</p>}
            </div>
          </div>

          {isActive && isPast && (
            <div className="flex gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>This date has passed. Mark it completed or cancelled so the records stay correct.</p>
            </div>
          )}
          {a.status === 'cancelled' && isPast && (
            <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">The date of this appointment has passed, so it can only be recalled on a new date.</p>
          )}

          {/* Patient */}
          <div className="rounded-2xl border border-slate-200 p-3.5">
            <div className="flex items-center gap-3">
              <Avatar name={patientLabel(patient)} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-slate-900">{patientLabel(patient)}</p>
                <p className="truncate text-xs text-slate-500">{patient?.registrationNumber ? `Reg. No: ${patient.registrationNumber}` : 'No registration number'}</p>
              </div>
              {patient && (
                <Link
                  to={`/patients/${patient._id}`}
                  className="inline-flex shrink-0 items-center gap-0.5 rounded-lg px-2 py-1.5 text-sm font-medium text-teal-700 hover:bg-teal-50"
                >
                  Profile <ChevronRight className="h-4 w-4" />
                </Link>
              )}
            </div>
            <div className="mt-3 border-t border-slate-100 pt-3 text-sm">
              {patient?.contactNumber ? (
                <a href={`tel:${patient.contactNumber}`} className="inline-flex items-center gap-2 font-medium text-slate-800 hover:text-teal-700">
                  <Phone className="h-4 w-4 text-slate-400" /> {patient.contactNumber}
                </a>
              ) : (
                <span className="text-slate-400">No contact number</span>
              )}
            </div>
          </div>

          <dl className="space-y-3">
            <Row label="Purpose">{a.purpose}</Row>
            <Row label="Notes">{a.notes}</Row>
            {a.status === 'cancelled' && <Row label="Cancel reason">{a.cancelReason || 'No reason given'}</Row>}
          </dl>

          {history.length > 0 && (
            <div className="rounded-2xl bg-slate-50 p-3.5">
              <p className="text-sm font-medium text-slate-700">Reschedule history</p>
              <ul className="mt-2 space-y-2">
                {history.map((h, i) => (
                  <li key={i} className="text-xs text-slate-600">
                    <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                      <span>
                        {formatBsLong(h.fromDate)}, {formatTime12(h.fromTime)}
                      </span>
                      <ArrowRight className="h-3 w-3 text-slate-400" />
                      <span className="font-medium text-slate-800">
                        {formatBsLong(h.toDate)}, {formatTime12(h.toTime)}
                      </span>
                    </span>
                    {h.reason && <span className="block text-slate-400">{h.reason}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* ---------- Cancel ---------- */}
      {mode === 'cancel' && (
        <div className="space-y-4">
          <Field label="Reason (optional)" htmlFor="cancelReason" error={errors.reason}>
            <textarea
              id="cancelReason"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              maxLength={300}
              rows={3}
              placeholder="e.g. Patient is unwell"
              className={inputClass}
            />
          </Field>
          <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">The appointment is kept in the system and can be recalled later.</p>
        </div>
      )}

      {/* ---------- Reschedule ---------- */}
      {mode === 'reschedule' && (
        <form id={FORM_ID} onSubmit={submitReschedule} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="New date (B.S.)" htmlFor="moveDate" error={errors.appointmentDate}>
              <BsDateInput
                id="moveDate"
                name="moveDate"
                value={moveForm.bsDate}
                onChange={(v) => setMoveForm((f) => ({ ...f, bsDate: v }))}
                className={inputClass}
                showAd
              />
            </Field>
            <Field label="New time" htmlFor="moveTime" error={errors.appointmentTime}>
              <input
                id="moveTime"
                type="time"
                value={moveForm.time}
                onChange={(e) => setMoveForm((f) => ({ ...f, time: e.target.value }))}
                className={inputClass}
              />
            </Field>
          </div>
          <Field label="Reason (optional)" htmlFor="moveReason" error={errors.reason}>
            <input
              id="moveReason"
              value={moveForm.reason}
              onChange={(e) => setMoveForm((f) => ({ ...f, reason: e.target.value }))}
              maxLength={300}
              className={inputClass}
            />
          </Field>
          <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
            The reminder status is reset for the new date.{a.status === 'cancelled' ? ' Rescheduling also recalls this appointment.' : ''}
          </p>
        </form>
      )}

      {/* ---------- Follow-up ---------- */}
      {mode === 'followup' && (
        <form id={FORM_ID} onSubmit={submitFollowUp} noValidate className="space-y-4">
          <div className="flex items-center gap-3 rounded-xl border border-teal-200 bg-teal-50/70 p-3">
            <Avatar name={patientLabel(patient)} className="h-9 w-9 text-xs" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{patientLabel(patient)}</p>
              <p className="truncate text-xs text-slate-500">{patient?.contactNumber || 'No contact number'}</p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Follow-up date (B.S.)" htmlFor="followDate" error={errors.appointmentDate}>
              <BsDateInput
                id="followDate"
                name="followDate"
                value={followForm.bsDate}
                onChange={(v) => setFollowField('bsDate', v)}
                className={inputClass}
                showAd
              />
            </Field>
            <Field label="Follow-up time" htmlFor="followTime" error={errors.appointmentTime}>
              <input id="followTime" type="time" value={followForm.time} onChange={(e) => setFollowField('time', e.target.value)} className={inputClass} />
            </Field>
          </div>
          <Field label="Reason / purpose (optional)" htmlFor="followPurpose" error={errors.purpose}>
            <input id="followPurpose" value={followForm.purpose} onChange={(e) => setFollowField('purpose', e.target.value)} maxLength={200} className={inputClass} />
          </Field>
          <Field label="Additional notes (optional)" htmlFor="followNotes" error={errors.notes}>
            <textarea id="followNotes" value={followForm.notes} onChange={(e) => setFollowField('notes', e.target.value)} maxLength={500} rows={3} className={inputClass} />
          </Field>
          {duplicate && (
            <div className="flex gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900" role="alert">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>This patient already has an appointment on this date. Press &quot;Book anyway&quot; to add another one, or change the date.</p>
            </div>
          )}
        </form>
      )}

      {/* ---------- Edit ---------- */}
      {mode === 'edit' && (
        <form id={FORM_ID} onSubmit={submitEdit} noValidate className="space-y-4">
          <Field label="Purpose" htmlFor="editPurpose" error={errors.purpose}>
            <input id="editPurpose" value={editForm.purpose} onChange={(e) => setEditForm((f) => ({ ...f, purpose: e.target.value }))} maxLength={200} className={inputClass} />
          </Field>
          <Field label="Notes" htmlFor="editNotes" error={errors.notes}>
            <textarea id="editNotes" value={editForm.notes} onChange={(e) => setEditForm((f) => ({ ...f, notes: e.target.value }))} maxLength={500} rows={3} className={inputClass} />
          </Field>
        </form>
      )}
    </CalendarDialog>
  )
}

export default AppointmentDetailsModal