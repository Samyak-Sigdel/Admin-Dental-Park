import { Link } from 'react-router-dom'
import { ChevronRight, Phone } from 'lucide-react'
import { formatBsLong, formatTime12, toAdIsoDate } from '../../utils/nepaliDate.js'
import { STATUS_STYLES, patientLabel } from './calendarUtils.js'

// One appointment in the day panel, the day / week views or the search results.
// The whole card opens the details window (complete, cancel, recall, reschedule, follow-up, edit).
const AppointmentItem = ({ appointment, showDate = false, onPickDate, onOpen }) => {
  const a = appointment
  const style = STATUS_STYLES[a.status] || STATUS_STYLES.upcoming
  const patient = a.patient
  const iso = toAdIsoDate(a.appointmentDate)
  const cancelled = a.status === 'cancelled'
  const lastMove = a.rescheduleHistory?.length ? a.rescheduleHistory[a.rescheduleHistory.length - 1] : null

  const content = (
    <>
      <span className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2">
          <span className="text-base font-semibold tabular-nums text-slate-900">{formatTime12(a.appointmentTime)}</span>
          {a.type === 'followup' && <span className="rounded-md bg-teal-600 px-1.5 py-0.5 text-[11px] font-semibold text-white">Follow-up</span>}
        </span>
        <span className="flex items-center gap-1.5">
          <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${style.chip}`}>{style.label}</span>
          {onOpen && <ChevronRight className="h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-600" />}
        </span>
      </span>

      <span className={`mt-1.5 block text-sm font-medium text-slate-900 ${cancelled ? 'line-through decoration-slate-400' : ''}`}>
        {patient ? patientLabel(patient) : 'Unknown patient'}
      </span>
      {patient?.registrationNumber && <span className="block text-xs text-slate-500">Reg. No: {patient.registrationNumber}</span>}
      {a.purpose && <span className="mt-1 block text-sm text-slate-600">{a.purpose}</span>}
      {a.notes && <span className="mt-1 block text-xs italic text-slate-500">Note: {a.notes}</span>}
      {cancelled && a.cancelReason && <span className="mt-1 block text-xs text-slate-500">Cancelled: {a.cancelReason}</span>}
      {a.status === 'rescheduled' && lastMove && (
        <span className="mt-1 block text-xs text-amber-700">
          Moved from {formatBsLong(lastMove.fromDate)}, {formatTime12(lastMove.fromTime)}
        </span>
      )}
    </>
  )

  return (
    <li
      className={`group relative overflow-hidden rounded-xl border border-slate-200 bg-white transition-all hover:border-slate-300 hover:shadow-md ${
        cancelled ? 'opacity-75' : ''
      }`}
    >
      <span className={`absolute inset-y-0 left-0 w-1 ${style.dot}`} aria-hidden="true" />

      {showDate && iso && (
        <div className="pl-4 pr-3 pt-2.5">
          <button type="button" onClick={() => onPickDate?.(iso)} className="text-xs font-medium text-teal-700 hover:underline">
            {formatBsLong(iso)}
          </button>
        </div>
      )}

      {onOpen ? (
        <button
          type="button"
          onClick={() => onOpen(a)}
          className="block w-full py-3 pl-4 pr-3 text-left focus:outline-none focus-visible:bg-teal-50/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-600"
        >
          {content}
        </button>
      ) : (
        <div className="py-3 pl-4 pr-3">{content}</div>
      )}

      {patient && (patient.contactNumber || patient._id) && (
        <div className="flex items-center gap-4 border-t border-slate-100 py-2 pl-4 pr-3 text-xs">
          {patient.contactNumber && (
            <a href={`tel:${patient.contactNumber}`} className="inline-flex items-center gap-1.5 font-medium text-slate-600 hover:text-teal-700">
              <Phone className="h-3.5 w-3.5" /> {patient.contactNumber}
            </a>
          )}
          {patient._id && (
            <Link to={`/patients/${patient._id}`} className="ml-auto font-medium text-teal-700 hover:underline">
              View profile
            </Link>
          )}
        </div>
      )}
    </li>
  )
}

export default AppointmentItem