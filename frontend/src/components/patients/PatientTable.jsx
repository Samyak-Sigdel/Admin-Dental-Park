import { Link } from 'react-router-dom'
import { CalendarDays, ChevronRight, Hash, MapPin, Phone } from 'lucide-react'
import CategoryBadge from '../common/CategoryBadge.jsx'
import PaymentStatusBadge from './PaymentStatusBadge.jsx'
import { adToBs, formatBsLong } from '../../utils/nepaliDate.js'

// Shows a registration date as a Nepali (B.S.) date, e.g. "15 Mangsir 2083".
// Kept exported because other files may still import it.
export const formatDate = (value) => formatBsLong(value)

// Payment status shown next to each patient (Total, Paid and Due are no longer displayed here).
const getStatus = (finance) => {
  const f = finance || {}
  const treatmentCount = f.treatmentCount || 0
  const unpricedCount = f.unpricedCount || 0
  const hasCost = treatmentCount - unpricedCount > 0
  return {
    status: f.paymentStatus || 'No cost set',
    note: hasCost && unpricedCount > 0 ? `${unpricedCount} treatment cost not set` : '',
  }
}

const PatientTable = ({ patients }) => (
  <>
    {/* Mobile: compact patient cards (below md) */}
    <ul className="divide-y divide-slate-100 md:hidden">
      {patients.map((p) => {
        const { status, note } = getStatus(p.finance)
        return (
          <li key={p._id}>
            <Link
              to={`/patients/${p._id}`}
              className="block px-4 py-3 transition-colors hover:bg-slate-50 active:bg-slate-100"
            >
              {/* Row 1: name on the left, category + arrow on the right */}
              <div className="flex items-center justify-between gap-2">
                <p className="min-w-0 flex-1 truncate text-base font-semibold text-slate-900">
                  {p.patientName || '-'}
                </p>
                <div className="flex shrink-0 items-center gap-1.5">
                  {p.patientCategory ? <CategoryBadge category={p.patientCategory} /> : null}
                  <ChevronRight className="h-4 w-4 text-slate-300" />
                </div>
              </div>

              {/* Row 2: reg number, date and phone share one wrapping line */}
              <dl className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                <div className="flex items-center gap-1">
                  <Hash className="h-4 w-4 shrink-0 text-slate-400" />
                  <dt className="sr-only">Reg. Number</dt>
                  <dd className="font-mono font-medium text-slate-700">{p.registrationNumber || '-'}</dd>
                </div>
                <div className="flex items-center gap-1">
                  <CalendarDays className="h-4 w-4 shrink-0 text-slate-400" />
                  <dt className="sr-only">Date</dt>
                  <dd className="font-mono">{adToBs(p.registrationDate) || '-'}</dd>
                </div>
                <div className="flex items-center gap-1">
                  <Phone className="h-4 w-4 shrink-0 text-slate-400" />
                  <dt className="sr-only">Contact</dt>
                  <dd>{p.contactNumber || '-'}</dd>
                </div>
              </dl>

              {/* Row 3: address fills the width, payment status sits on the right */}
              <div className="mt-1.5 flex items-start justify-between gap-3">
                <div className="flex min-w-0 flex-1 items-start gap-1 text-sm leading-snug text-slate-600">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <span className="sr-only">Address</span>
                  <span className="min-w-0 break-words">{p.address || '-'}</span>
                </div>
                <div className="shrink-0">
                  <PaymentStatusBadge status={status} />
                </div>
              </div>

              {note && <p className="mt-1 text-right text-xs text-slate-400">{note}</p>}
            </Link>
          </li>
        )
      })}
    </ul>

    {/* Tablet and desktop: table (md and up) */}
    <div className="hidden overflow-x-auto md:block">
      <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-4 py-3 font-semibold">Date</th>
            <th className="px-4 py-3 font-semibold">Reg. Number</th>
            <th className="px-4 py-3 font-semibold">Patient Name</th>
            <th className="px-4 py-3 font-semibold">Address</th>
            <th className="px-4 py-3 font-semibold">Contact</th>
            <th className="px-4 py-3 font-semibold">Category</th>
            <th className="px-4 py-3 font-semibold">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {patients.map((p) => {
            const { status, note } = getStatus(p.finance)
            return (
              <tr key={p._id} className="transition-colors hover:bg-slate-50">
                <td className="whitespace-nowrap px-4 py-3.5 font-mono text-slate-600">
                  {adToBs(p.registrationDate) || '-'}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 font-mono text-slate-700">
                  <Link to={`/patients/${p._id}`} className="block hover:text-teal-700 hover:underline">
                    {p.registrationNumber || '-'}
                  </Link>
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 font-medium text-slate-900">
                  <Link to={`/patients/${p._id}`} className="block hover:text-teal-700 hover:underline">
                    {p.patientName || '-'}
                  </Link>
                </td>
                <td className="min-w-48 px-4 py-3.5 text-slate-600">{p.address || '-'}</td>
                <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">{p.contactNumber || '-'}</td>
                <td className="whitespace-nowrap px-4 py-3.5">
                  {p.patientCategory ? (
                    <CategoryBadge category={p.patientCategory} />
                  ) : (
                    <span className="text-slate-400">-</span>
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5">
                  <PaymentStatusBadge status={status} />
                  {note && <span className="mt-1 block text-xs text-slate-400">{note}</span>}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  </>
)

export default PatientTable