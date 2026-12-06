import { Bell, CalendarCheck, CalendarClock, CalendarDays, CalendarX } from 'lucide-react'

// summary comes from GET /api/appointments/summary. It is null while loading.
const AppointmentSummaryCards = ({ summary, periodLabel }) => {
  const cards = [
    { key: 'today', label: "Today's Appointments", icon: CalendarDays, tone: 'bg-teal-50 text-teal-700', hint: 'Cancelled not counted' },
    { key: 'tomorrow', label: "Tomorrow's Appointments", icon: Bell, tone: 'bg-amber-50 text-amber-700', hint: 'Patients to contact today' },
    { key: 'upcoming', label: 'Upcoming', icon: CalendarClock, tone: 'bg-indigo-50 text-indigo-700', hint: 'From today onwards' },
    { key: 'completed', label: 'Completed', icon: CalendarCheck, tone: 'bg-blue-50 text-blue-700', hint: periodLabel },
    { key: 'cancelled', label: 'Cancelled', icon: CalendarX, tone: 'bg-slate-100 text-slate-600', hint: periodLabel },
  ]

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
      {cards.map(({ key, label, icon: Icon, tone, hint }) => (
        <div key={key} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
            <span className={`rounded-lg p-1.5 ${tone}`}>
              <Icon className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{summary ? summary[key] : '—'}</p>
          <p className="mt-0.5 text-xs text-slate-400">{hint}</p>
        </div>
      ))}
    </div>
  )
}

export default AppointmentSummaryCards