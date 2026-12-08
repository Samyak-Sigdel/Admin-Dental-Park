const STYLES = {
  Paid: { pill: 'bg-green-50 text-green-700 ring-green-600/20', dot: 'bg-green-500' },
  'Partially Paid': { pill: 'bg-amber-50 text-amber-700 ring-amber-600/20', dot: 'bg-amber-500' },
  Unpaid: { pill: 'bg-red-50 text-red-700 ring-red-600/20', dot: 'bg-red-500' },
  'No cost set': { pill: 'bg-slate-100 text-slate-600 ring-slate-500/20', dot: 'bg-slate-400' },
}

// The dot gives a second cue besides colour, so status is readable without relying on colour alone.
const PaymentStatusBadge = ({ status }) => {
  const label = status || 'No cost set'
  const s = STYLES[label] || STYLES['No cost set']
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${s.pill}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} aria-hidden="true" />
      {label}
    </span>
  )
}

export default PaymentStatusBadge