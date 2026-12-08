import { useMemo } from 'react'
import { BS_MONTHS, BS_WEEKDAYS, BS_WEEKDAYS_SHORT, addDaysAdIso, adIsoToBsParts, formatBsLong, formatTime12 } from '../../utils/nepaliDate.js'
import AppointmentItem from './AppointmentItem.jsx'
import { STATUS_STYLES, getHourRange, hourLabel, hourOf, patientLabel } from './calendarUtils.js'

const GRID = 'grid grid-cols-[56px_repeat(7,minmax(0,1fr))]'

// One week, Sunday to Saturday. weekStartIso is the AD date of the Sunday ("2026-12-06").
// byDate is a Map: AD date -> that day's appointments (already sorted by time).
// onOpenDay(iso) switches to the day view, onSelect(iso) picks a day, onOpen(appointment) opens the details window.
const WeekView = ({ weekStartIso, byDate, selectedIso, todayIso, onSelect, onOpenDay, onOpen }) => {
  const days = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const iso = addDaysAdIso(weekStartIso, i)
        const bs = adIsoToBsParts(iso)
        return {
          iso,
          weekday: i,
          bsDay: bs ? bs.day : '',
          bsMonth: bs ? BS_MONTHS[bs.month] : '',
          adDay: Number(iso.slice(8, 10)),
        }
      }),
    [weekStartIso]
  )

  // Rows from 7 AM to 8 PM, widened automatically if an appointment is earlier or later
  const hours = useMemo(() => {
    const { start, end } = getHourRange(days.flatMap((d) => byDate.get(d.iso) || []))
    return Array.from({ length: end - start + 1 }, (_, i) => start + i)
  }, [days, byDate])

  const selectedList = byDate.get(selectedIso) || []
  const selectedDay = days.find((d) => d.iso === selectedIso) || days[0]

  return (
    <>
      {/* Larger screens: hour grid */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:block">
        <div className={`${GRID} border-b border-slate-200 bg-slate-50/80`}>
          <div />
          {days.map((d) => {
            const isToday = d.iso === todayIso
            return (
              <button
                key={d.iso}
                type="button"
                onClick={() => onOpenDay(d.iso)}
                title="Open day view"
                className={`border-l border-slate-200 px-1 py-2.5 text-center transition-colors hover:bg-teal-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-600 ${
                  d.iso === selectedIso ? 'bg-teal-50' : ''
                }`}
              >
                <span className={`block text-xs font-medium ${d.weekday === 6 ? 'text-rose-500' : 'text-slate-500'}`}>{BS_WEEKDAYS_SHORT[d.weekday]}</span>
                <span
                  className={`mt-0.5 inline-flex h-9 w-9 items-center justify-center rounded-full text-base font-semibold ${
                    isToday ? 'bg-teal-600 text-white' : 'text-slate-800'
                  }`}
                >
                  {d.bsDay}
                </span>
                <span className="block text-[10px] text-slate-400">{d.bsDay === 1 ? d.bsMonth : `AD ${d.adDay}`}</span>
              </button>
            )
          })}
        </div>

        {hours.map((h) => (
          <div key={h} className={`${GRID} border-b border-slate-100 last:border-b-0`}>
            <div className="px-2 py-1.5 text-right text-[11px] text-slate-400">{hourLabel(h)}</div>
            {days.map((d) => {
              const cell = (byDate.get(d.iso) || []).filter((a) => hourOf(a.appointmentTime) === h)
              return (
                <div key={d.iso} className={`min-h-14 space-y-0.5 border-l border-slate-100 p-0.5 ${d.iso === todayIso ? 'bg-teal-50/40' : ''}`}>
                  {cell.map((a) => {
                    const style = STATUS_STYLES[a.status] || STATUS_STYLES.upcoming
                    const name = patientLabel(a.patient)
                    return (
                      <button
                        key={a._id}
                        type="button"
                        onClick={() => onOpen(a)}
                        title={`${a.type === 'followup' ? 'Follow-up - ' : ''}${formatTime12(a.appointmentTime)} - ${name}${a.purpose ? ` (${a.purpose})` : ''} - ${style.label}`}
                        className={`block w-full rounded-md border px-1.5 py-1 text-left text-[11px] leading-tight transition-shadow hover:shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${style.chip} ${
                          a.status === 'cancelled' ? 'line-through' : ''
                        }`}
                      >
                        <span className="block font-semibold">{formatTime12(a.appointmentTime)}</span>
                        <span className="block truncate">{name}</span>
                        {a.type === 'followup' && <span className="block font-semibold">Follow-up</span>}
                      </button>
                    )
                  })}
                </div>
              )
            })}
          </div>
        ))}
      </div>

      {/* Phones: a day strip, then the chosen day's appointments */}
      <div className="md:hidden">
        <div className="grid grid-cols-7 gap-1 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
          {days.map((d) => {
            const list = byDate.get(d.iso) || []
            const isSelected = d.iso === selectedIso
            const isToday = d.iso === todayIso
            return (
              <button
                key={d.iso}
                type="button"
                onClick={() => onSelect(d.iso)}
                aria-pressed={isSelected}
                className={`flex flex-col items-center rounded-xl py-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                  isSelected ? 'bg-teal-600 text-white shadow-sm' : 'text-slate-700 hover:bg-slate-100 active:bg-slate-200'
                }`}
              >
                <span className={`text-[11px] font-medium ${isSelected ? 'text-teal-100' : d.weekday === 6 ? 'text-rose-500' : 'text-slate-500'}`}>
                  {BS_WEEKDAYS_SHORT[d.weekday]}
                </span>
                <span className={`mt-0.5 flex h-7 w-7 items-center justify-center rounded-full text-base font-semibold ${isToday && !isSelected ? 'ring-2 ring-teal-600' : ''}`}>
                  {d.bsDay}
                </span>
                <span className="mt-1 flex h-1.5 gap-0.5">
                  {list.slice(0, 3).map((a) => (
                    <span key={a._id} className={`h-1.5 w-1.5 rounded-full ${isSelected ? 'bg-white' : (STATUS_STYLES[a.status] || STATUS_STYLES.upcoming).dot}`} />
                  ))}
                </span>
              </button>
            )
          })}
        </div>

        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                {BS_WEEKDAYS[selectedDay.weekday]}, {formatBsLong(selectedDay.iso)}
              </h3>
              <p className="text-xs text-slate-500">
                {selectedList.length} appointment{selectedList.length === 1 ? '' : 's'}
              </p>
            </div>
            <button type="button" onClick={() => onOpenDay(selectedDay.iso)} className="rounded-lg px-2 py-1.5 text-xs font-medium text-teal-700 hover:bg-teal-50">
              Open day view
            </button>
          </div>
          {selectedList.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center text-sm text-slate-500">No appointments on this date.</p>
          ) : (
            <ul className="space-y-2.5">
              {selectedList.map((a) => (
                <AppointmentItem key={a._id} appointment={a} onOpen={onOpen} />
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  )
}

export default WeekView