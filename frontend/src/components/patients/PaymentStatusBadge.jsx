const STYLES = {
  Paid: 'bg-green-100 text-green-700',
  'Partially Paid': 'bg-amber-100 text-amber-700',
  Unpaid: 'bg-red-100 text-red-700',
  'No cost set': 'bg-slate-100 text-slate-600',
}

const PaymentStatusBadge = ({ status }) => {
  const label = status || 'No cost set'
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        STYLES[label] || STYLES['No cost set']
      }`}
    >
      {label}
    </span>
  )
}

export default PaymentStatusBadge