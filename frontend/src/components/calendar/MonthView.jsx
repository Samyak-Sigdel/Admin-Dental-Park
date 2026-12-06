import { useMemo } from 'react'
import {
  BS_WEEKDAYS_SHORT,
  addDaysAdIso,
  bsMonthStartWeekday,
  bsPartsToAdIso,
  daysInBsMonth,
  formatTime12,
} from '../../utils/nepaliDate.js'
import { STATUS_STYLES, patientLabel } from './calendarUtils.js'

const AD_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MAX_CHIPS = 3

// A Nepali (B.S.) month grid, Sunday to Saturday.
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
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-red-600" role="alert">
        This month is outside the supported Nepali calendar range.
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
        {BS_WEEKDAYS_SHORT.map((name) => (
          <div key={name} className="px-1 py-2 text-center text-[11px] font-semibold uppercase tracking-wide text-slate-500 sm:text-xs">
            {name}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {cells.map((cell, index) => {
          if (!cell) {
            return <div key={`blank-${index}`} className="min-h-16 border-b border-r border-slate-100 bg-slate-50/60 sm:min-h-28" />
          }

          const list = byDate.get(cell.iso) || []
          const isToday = cell.iso === todayIso
          const isSelected = cell.iso === selectedIso
          const adDay = Number(cell.iso.slice(8, 10))
          const adLabel = adDay === 1 ? `${AD_MONTHS[Number(cell.iso.slice(5, 7)) - 1]} 1` : String(adDay)

          return (
            <button
              key={cell.iso}
              type="button"
              onClick={() => onSelect(cell.iso)}
              aria-label={`${cell.day}, ${list.length} appointments`}
              className={`flex min-h-16 flex-col border-b border-r border-slate-100 p-1 text-left transition-colors hover:bg-teal-50/50 sm:min-h-28 sm:p-1.5 ${
                isSelected ? 'bg-teal-50 ring-2 ring-inset ring-teal-600' : 'bg-white'
              }`}
            >
              <span className="flex items-start justify-between">
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold sm:text-sm ${
                    isToday ? 'bg-teal-600 text-white' : 'text-slate-800'
                  }`}
                >
                  {cell.day}
                </span>
                <span className="text-[10px] text-slate-400">{adLabel}</span>
              </span>

              {/* Larger screens: a short line for each appointment */}
              <span className="mt-1 hidden flex-col gap-0.5 sm:flex">
                {list.slice(0, MAX_CHIPS).map((a) => {
                  const style = STATUS_STYLES[a.status] || STATUS_STYLES.upcoming
                  return (
                    <span
                      key={a._id}
                      className={`block truncate rounded border px-1 text-[11px] leading-5 ${style.chip} ${
                        a.status === 'cancelled' ? 'line-through' : ''
                      }`}
                    >
                      {formatTime12(a.appointmentTime)} {patientLabel(a.patient)}
                    </span>
                  )
                })}
                {list.length > MAX_CHIPS && (
                  <span className="px-1 text-[11px] font-medium text-slate-500">+{list.length - MAX_CHIPS} more</span>
                )}
              </span>

              {/* Small screens: coloured dots */}
              {list.length > 0 && (
                <span className="mt-1 flex flex-wrap gap-0.5 sm:hidden">
                  {list.slice(0, 6).map((a) => (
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