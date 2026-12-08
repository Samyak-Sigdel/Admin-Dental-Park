import { Bell, CalendarCheck, CalendarClock, CalendarDays, CalendarX } from 'lucide-react'

// summary comes from GET /api/appointments/summary. It is null while loading.
// Phones: a swipeable row of compact cards. Desktop: five equal columns.
const AppointmentSummaryCards = ({ summary, periodLabel }) => {
  const cards = [
    { key: 'today', label: "Today's appointments", icon: CalendarDays, tone: 'bg-teal-50 text-teal-700', hint: 'Cancelled not counted' },
    { key: 'tomorrow', label: "Tomorrow's appointments", icon: Bell, tone: 'bg-amber-50 text-amber-700', hint: 'Patients to contact today' },
    { key: 'upcoming', label: 'Upcoming', icon: CalendarClock, tone: 'bg-indigo-50 text-indigo-700', hint: 'From today onwards' },
    { key: 'completed', label: 'Completed', icon: CalendarCheck, tone: 'bg-blue-50 text-blue-700', hint: periodLabel },
    { key: 'cancelled', label: 'Cancelled', icon: CalendarX, tone: 'bg-slate-100 text-slate-600', hint: periodLabel },
  ]

  return (
    <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden">
      {cards.map(({ key, label, icon: Icon, tone, hint }) => (
        <div key={key} className="min-w-[10.5rem] flex-1 snap-start rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm lg:min-w-0">
          <div className="flex items-center gap-2.5">
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tone}`}>
              <Icon className="h-[18px] w-[18px]" />
            </span>
            <p className="text-2xl font-semibold tabular-nums text-slate-900">{summary ? summary[key] : '—'}</p>
          </div>
          <p className="mt-2.5 text-sm font-medium leading-tight text-slate-800">{label}</p>
          <p className="mt-0.5 truncate text-xs text-slate-500">{hint}</p>
        </div>
      ))}
    </div>
  )
}

export default AppointmentSummaryCards