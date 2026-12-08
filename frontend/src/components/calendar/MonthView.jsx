import { useMemo } from 'react'
import { BS_WEEKDAYS_SHORT, addDaysAdIso, bsMonthStartWeekday, bsPartsToAdIso, daysInBsMonth, formatTime12 } from '../../utils/nepaliDate.js'
import { STATUS_STYLES, patientLabel } from './calendarUtils.js'

const AD_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MAX_CHIPS = 3

// A Nepali (B.S.) month grid, Sunday to Saturday. Saturday (the weekly holiday) is tinted.
// month is 0 (Baisakh) to 11 (Chaitra). byDate is a Map: AD date "2026-12-07" -> list of appointments.
const MonthView = ({ year, month, byDate, selectedIso, todayIso, onSelect }) => {
  const cells = useMemo(() => {
    const days = daysInBsMonth(year, month)
    const startWeekday = bsMonthStartWeekday(year, month)
    const firstIso = bsPartsToAdIso(year, month, 1)
    if (days == null || startWeekday == null || !firstIso) return null

    const out = []
    for (let i = 0; i < startWeekday; i += 1) out.push(null)
    for (let d = 1; d <= days; d += 1) out.push({ day: d, iso: addDaysAdIso(firstIso, d - 1) })
    while (out.length % 7 !== 0) out.push(null)
    return out
  }, [year, month])

  if (!cells) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-red-600" role="alert">
        This month is outside the supported Nepali calendar range.
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/80">
        {BS_WEEKDAYS_SHORT.map((name, i) => (
          <div key={name} className={`py-2.5 text-center text-xs font-medium sm:text-sm ${i === 6 ? 'text-rose-500' : 'text-slate-500'}`}>
            {name}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {cells.map((cell, index) => {
          const edge = index % 7 === 6 ? '' : 'border-r'
          if (!cell) {
            return <div key={`blank-${index}`} className={`min-h-[3.75rem] border-b border-slate-100 bg-slate-50/50 sm:min-h-[7.5rem] ${edge}`} />
          }

          const list = byDate.get(cell.iso) || []
          const isToday = cell.iso === todayIso
          const isSelected = cell.iso === selectedIso
          const isSaturday = index % 7 === 6
          const adDay = Number(cell.iso.slice(8, 10))
          const adLabel = adDay === 1 ? `${AD_MONTHS[Number(cell.iso.slice(5, 7)) - 1]} 1` : String(adDay)

          return (
            <button
              key={cell.iso}
              type="button"
              onClick={() => onSelect(cell.iso)}
              aria-label={`${cell.day}, ${list.length} appointments`}
              aria-pressed={isSelected}
              className={`group relative flex min-h-[3.75rem] flex-col items-center border-b border-slate-100 p-1 text-left transition-colors focus:outline-none focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-600 sm:min-h-[7.5rem] sm:items-stretch sm:p-1.5 ${edge} ${
                isSelected ? 'z-10 bg-teal-50 ring-2 ring-inset ring-teal-600' : 'bg-white hover:bg-slate-50 active:bg-slate-100'
              }`}
            >
              <span className="flex w-full items-start justify-center sm:justify-between">
                <span
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold transition-colors ${
                    isToday ? 'bg-teal-600 text-white' : isSaturday ? 'text-rose-500' : 'text-slate-800'
                  }`}
                >
                  {cell.day}
                </span>
                <span className="mt-1 hidden text-[10px] text-slate-400 sm:block">{adLabel}</span>
              </span>

              {/* Larger screens: a short line for each appointment */}
              <span className="mt-1 hidden w-full flex-col gap-0.5 sm:flex">
                {list.slice(0, MAX_CHIPS).map((a) => {
                  const style = STATUS_STYLES[a.status] || STATUS_STYLES.upcoming
                  return (
                    <span
                      key={a._id}
                      title={`${a.type === 'followup' ? 'Follow-up - ' : ''}${formatTime12(a.appointmentTime)} ${patientLabel(a.patient)}`}
                      className={`flex items-center gap-1 truncate rounded-md border px-1.5 text-[11px] leading-5 ${style.chip} ${
                        a.status === 'cancelled' ? 'line-through' : ''
                      }`}
                    >
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${style.dot}`} aria-hidden="true" />
                      <span className="truncate">
                        {formatTime12(a.appointmentTime)} {patientLabel(a.patient)}
                      </span>
                    </span>
                  )
                })}
                {list.length > MAX_CHIPS && <span className="px-1 text-[11px] font-medium text-slate-500">+{list.length - MAX_CHIPS} more</span>}
              </span>

              {/* Phones: coloured dots */}
              {list.length > 0 && (
                <span className="mt-1 flex flex-wrap justify-center gap-0.5 sm:hidden">
                  {list.slice(0, 4).map((a) => (
                    <span key={a._id} className={`h-1.5 w-1.5 rounded-full ${(STATUS_STYLES[a.status] || STATUS_STYLES.upcoming).dot}`} />
                  ))}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default MonthView