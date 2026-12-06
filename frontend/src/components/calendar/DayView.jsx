import { useMemo } from 'react'
import { Plus } from 'lucide-react'
import AppointmentItem from './AppointmentItem.jsx'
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
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <p className="text-sm text-slate-500">No appointments on this date.</p>
        <button
          type="button"
          onClick={onBook}
          className="mt-3 inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
        >
          <Plus className="h-4 w-4" /> Book appointment
        </button>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      {hours.map((h) => {
        const cell = list.filter((a) => hourOf(a.appointmentTime) === h)
        return (
          <div key={h} className="grid grid-cols-[64px_minmax(0,1fr)] border-b border-slate-100 last:border-b-0">
            <div className="px-2 py-3 text-right text-xs text-slate-400">{hourLabel(h)}</div>
            <div className={`border-l border-slate-100 ${cell.length ? 'p-2' : 'min-h-10'}`}>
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