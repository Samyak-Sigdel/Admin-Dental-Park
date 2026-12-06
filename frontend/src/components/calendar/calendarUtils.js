// Colours and labels for appointment statuses, shared by the calendar components.
export const STATUS_STYLES = {
  upcoming: { label: 'Upcoming', chip: 'border-teal-200 bg-teal-50 text-teal-800', dot: 'bg-teal-500' },
  rescheduled: { label: 'Rescheduled', chip: 'border-amber-200 bg-amber-50 text-amber-800', dot: 'bg-amber-500' },
  completed: { label: 'Completed', chip: 'border-blue-200 bg-blue-50 text-blue-800', dot: 'bg-blue-500' },
  cancelled: { label: 'Cancelled', chip: 'border-slate-200 bg-slate-100 text-slate-500', dot: 'bg-slate-400' },
}

export const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'rescheduled', label: 'Rescheduled' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
]

// Patients can have a blank name (all patient fields are optional), so fall back to the registration number.
export const patientLabel = (patient) => {
  if (!patient) return 'Unknown patient'
  if (patient.patientName) return patient.patientName
  if (patient.registrationNumber) return `Patient ${patient.registrationNumber}`
  return 'Unnamed patient'
}

// ---- Hour grid helpers for the week and day views ----

// The grid shows 7 AM to 8 PM. It is widened automatically if an appointment falls outside that.
export const DEFAULT_START_HOUR = 7
export const DEFAULT_END_HOUR = 20

// "14:30" -> 14
export const hourOf = (time) => Number(String(time || '').slice(0, 2)) || 0

// 14 -> "2 PM", 0 -> "12 AM"
export const hourLabel = (hour) => `${hour % 12 === 0 ? 12 : hour % 12} ${hour >= 12 ? 'PM' : 'AM'}`

// appointments: a flat array. Returns the first and last hour row to show.
export const getHourRange = (appointments) => {
  let start = DEFAULT_START_HOUR
  let end = DEFAULT_END_HOUR
  appointments.forEach((a) => {
    const h = hourOf(a.appointmentTime)
    if (h < start) start = h
    if (h > end) end = h
  })
  return { start, end }
}