import { useMemo } from 'react'
import { CalendarPlus, Plus } from 'lucide-react'
import AppointmentItem from './AppointmentItem.jsx'
import { btnPrimary } from './calendarUi.jsx'
import { getHourRange, hourLabel, hourOf } from './calendarUtils.js'

// One day as an hour-by-hour schedule. list = that day's appointments (sorted by time).
// onOpen(appointment) opens the details window, onBook() opens the booking form.
const DayView = ({ list, onOpen, onBook }) => {
  const hours = useMemo(() => {
    const { start, end } = getHourRange(list)
    return Array.from({ length: end - start + 1 }, (_, i) => start + i)
  }, [list])

  if (list.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
          <CalendarPlus className="h-6 w-6" />
        </span>
        <p className="mt-3 font-medium text-slate-900">Nothing scheduled</p>
        <p className="mt-0.5 text-sm text-slate-500">No appointments on this date.</p>
        <button type="button" onClick={onBook} className={`${btnPrimary} mt-4`}>
          <Plus className="h-4 w-4" /> Book appointment
        </button>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {hours.map((h) => {
        const cell = list.filter((a) => hourOf(a.appointmentTime) === h)
        return (
          <div key={h} className="grid grid-cols-[56px_minmax(0,1fr)] border-b border-slate-100 last:border-b-0 sm:grid-cols-[72px_minmax(0,1fr)]">
            <div className="px-2 py-3 text-right text-xs font-medium text-slate-400">{hourLabel(h)}</div>
            <div className={`border-l border-slate-100 ${cell.length ? 'p-2' : 'min-h-11'}`}>
              {cell.length > 0 && (
                <ul className="grid gap-2 lg:grid-cols-2">
                  {cell.map((a) => (
                    <AppointmentItem key={a._id} appointment={a} onOpen={onOpen} />
                  ))}
                </ul>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default DayView