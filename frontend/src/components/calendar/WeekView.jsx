import { useMemo } from 'react'
import { BS_MONTHS, BS_WEEKDAYS, BS_WEEKDAYS_SHORT, addDaysAdIso, adIsoToBsParts, formatTime12 } from '../../utils/nepaliDate.js'
import AppointmentItem from './AppointmentItem.jsx'
import { STATUS_STYLES, getHourRange, hourLabel, hourOf, patientLabel } from './calendarUtils.js'

const GRID = 'grid grid-cols-[56px_repeat(7,minmax(0,1fr))]'

// One week, Sunday to Saturday. weekStartIso is the AD date of the Sunday ("2026-12-06").
// byDate is a Map: AD date -> that day's appointments (already sorted by time).
// onOpenDay(iso) switches to the day view, onOpen(appointment) opens the details window.
const WeekView = ({ weekStartIso, byDate, selectedIso, todayIso, onOpenDay, onOpen }) => {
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

  return (
    <>
      {/* Larger screens: hour grid */}
      <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm md:block">
        <div className={`${GRID} border-b border-slate-200 bg-slate-50`}>
          <div />
          {days.map((d) => {
            const isToday = d.iso === todayIso
            return (
              <button
                key={d.iso}
                type="button"
                onClick={() => onOpenDay(d.iso)}
                title="Open day view"
                className={`border-l border-slate-200 px-1 py-2 text-center hover:bg-teal-50 ${d.iso === selectedIso ? 'bg-teal-50' : ''}`}
              >
                <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">{BS_WEEKDAYS_SHORT[d.weekday]}</span>
                <span
                  className={`mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-full text-base font-semibold ${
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
            <div className="px-1 py-1.5 text-right text-[11px] text-slate-400">{hourLabel(h)}</div>
            {days.map((d) => {
              const cell = (byDate.get(d.iso) || []).filter((a) => hourOf(a.appointmentTime) === h)
              return (
                <div key={d.iso} className={`min-h-14 space-y-0.5 border-l border-slate-100 p-0.5 ${d.iso === todayIso ? 'bg-teal-50/30' : ''}`}>
                  {cell.map((a) => {
                    const style = STATUS_STYLES[a.status] || STATUS_STYLES.upcoming
                    const name = patientLabel(a.patient)
                    return (
                      <button
                        key={a._id}
                        type="button"
                        onClick={() => onOpen(a)}
                        title={`${formatTime12(a.appointmentTime)} - ${name}${a.purpose ? ` (${a.purpose})` : ''} - ${style.label}`}
                        className={`block w-full rounded border px-1.5 py-1 text-left text-[11px] leading-tight hover:brightness-95 ${style.chip} ${
                          a.status === 'cancelled' ? 'line-through' : ''
                        }`}
                      >
                        <span className="block font-semibold">{formatTime12(a.appointmentTime)}</span>
                        <span className="block truncate">{name}</span>
                      </button>
                    )
                  })}
                </div>
              )
            })}
          </div>
        ))}
      </div>

      {/* Phones: one block for each day */}
      <div className="space-y-3 md:hidden">
        {days.map((d) => {
          const list = byDate.get(d.iso) || []
          return (
            <div
              key={d.iso}
              className={`rounded-xl border bg-white p-3 ${d.iso === todayIso ? 'border-teal-600' : 'border-slate-200'}`}
            >
              <button type="button" onClick={() => onOpenDay(d.iso)} className="flex w-full items-center justify-between gap-2 text-left">
                <span className="text-sm font-semibold text-slate-900">
                  {BS_WEEKDAYS[d.weekday]}, {d.bsDay} {d.bsMonth}
                </span>
                <span className="text-xs text-slate-500">
                  {list.length} appointment{list.length === 1 ? '' : 's'}
                </span>
              </button>
              {list.length > 0 && (
                <ul className="mt-2 space-y-2">
                  {list.map((a) => (
                    <AppointmentItem key={a._id} appointment={a} onOpen={onOpen} />
                  ))}
                </ul>
              )}
            </div>
          )
        })}
      </div>
    </>
  )
}

export default WeekView