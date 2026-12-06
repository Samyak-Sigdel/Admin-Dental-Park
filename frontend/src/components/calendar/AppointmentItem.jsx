import { Link } from 'react-router-dom'
import { ChevronRight, Phone } from 'lucide-react'
import { formatBsLong, formatTime12, toAdIsoDate } from '../../utils/nepaliDate.js'
import { STATUS_STYLES, patientLabel } from './calendarUtils.js'

// One appointment in the day panel or in the search results.
// onOpen(appointment) opens the details window where the admin can complete, cancel, recall or reschedule it.
const AppointmentItem = ({ appointment, showDate = false, onPickDate, onOpen }) => {
  const a = appointment
  const style = STATUS_STYLES[a.status] || STATUS_STYLES.upcoming
  const patient = a.patient
  const iso = toAdIsoDate(a.appointmentDate)
  const cancelled = a.status === 'cancelled'
  const isActive = a.status === 'upcoming' || a.status === 'rescheduled'
  const lastMove = a.rescheduleHistory?.length ? a.rescheduleHistory[a.rescheduleHistory.length - 1] : null

  // Active appointments get the teal button, finished ones a quiet grey button
  const manageClass = isActive
    ? 'border-teal-600 text-teal-700 hover:bg-teal-600 hover:text-white'
    : 'border-slate-300 text-slate-600 hover:bg-slate-100'

  return (
    <li className={`rounded-lg border border-slate-200 bg-white p-3 ${cancelled ? 'opacity-70' : ''}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-slate-900">{formatTime12(a.appointmentTime)}</p>
          {showDate && iso && (
            <button type="button" onClick={() => onPickDate?.(iso)} className="text-xs text-teal-700 hover:underline">
              {formatBsLong(iso)}
            </button>
          )}
        </div>
        <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${style.chip}`}>{style.label}</span>
      </div>

      <p className={`mt-1 text-sm font-medium text-slate-800 ${cancelled ? 'line-through' : ''}`}>
        {patient ? (
          <Link to={`/patients/${patient._id}`} className="hover:text-teal-700 hover:underline">
            {patientLabel(patient)}
          </Link>
        ) : (
          'Unknown patient'
        )}
      </p>

      {patient?.registrationNumber && <p className="text-xs text-slate-500">Reg. No: {patient.registrationNumber}</p>}

      {patient?.contactNumber && (
        <a href={`tel:${patient.contactNumber}`} className="mt-1 inline-flex items-center gap-1 text-xs text-slate-600 hover:text-teal-700">
          <Phone className="h-3 w-3" /> {patient.contactNumber}
        </a>
      )}

      {a.purpose && <p className="mt-1 text-sm text-slate-600">{a.purpose}</p>}
      {a.notes && <p className="mt-1 text-xs text-slate-500">Note: {a.notes}</p>}
      {cancelled && a.cancelReason && <p className="mt-1 text-xs text-slate-500">Cancelled: {a.cancelReason}</p>}
      {a.status === 'rescheduled' && lastMove && (
        <p className="mt-1 text-xs text-amber-700">
          Moved from {formatBsLong(lastMove.fromDate)}, {formatTime12(lastMove.fromTime)}
        </p>
      )}

      {onOpen && (
        <div className="mt-3 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={() => onOpen(a)}
            className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-semibold transition-colors ${manageClass}`}
          >
            Manage appointment <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </li>
  )
}

export default AppointmentItem