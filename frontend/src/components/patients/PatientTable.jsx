import { Link } from 'react-router-dom'
import CategoryBadge from '../common/CategoryBadge.jsx'
import PaymentStatusBadge from './PaymentStatusBadge.jsx'
import { adToBs, formatBsLong } from '../../utils/nepaliDate.js'
import { formatNpr } from '../../utils/money.js'

// Shows a registration date as a Nepali (B.S.) date, e.g. "15 Mangsir 2083".
// Kept exported because other files may still import it.
export const formatDate = (value) => formatBsLong(value)

// Turns the "finance" summary of a patient into the texts shown in the table.
const getFigures = (finance) => {
  const f = finance || {}
  const treatmentCount = f.treatmentCount || 0
  const unpricedCount = f.unpricedCount || 0
  const hasCost = treatmentCount - unpricedCount > 0
  const hasAnything = treatmentCount > 0 || (f.totalPaid || 0) > 0
  return {
    total: hasCost ? formatNpr(f.totalCost) : '-',
    paid: hasAnything ? formatNpr(f.totalPaid) : '-',
    due: hasCost ? formatNpr(f.totalDue) : '-',
    status: f.paymentStatus || 'No cost set',
    note: hasCost && unpricedCount > 0 ? `${unpricedCount} treatment cost not set` : '',
  }
}

const PatientTable = ({ patients }) => (
  <div className="overflow-x-auto">
    <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
      <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
        <tr>
          <th className="px-4 py-3 font-semibold">Date</th>
          <th className="px-4 py-3 font-semibold">Reg. Number</th>
          <th className="px-4 py-3 font-semibold">Patient Name</th>
          <th className="px-4 py-3 font-semibold">Address</th>
          <th className="px-4 py-3 font-semibold">Contact</th>
          <th className="px-4 py-3 font-semibold">Category</th>
          <th className="hidden px-4 py-3 font-semibold md:table-cell">Total</th>
          <th className="hidden px-4 py-3 font-semibold md:table-cell">Paid</th>
          <th className="hidden px-4 py-3 font-semibold md:table-cell">Due</th>
          <th className="hidden px-4 py-3 font-semibold md:table-cell">Status</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100 bg-white">
        {patients.map((p) => {
          const fig = getFigures(p.finance)
          return (
            <tr key={p._id} className="hover:bg-slate-50">
              <td className="whitespace-nowrap px-4 py-3 font-mono text-slate-600">
                {adToBs(p.registrationDate) || '-'}
              </td>
              <td className="whitespace-nowrap px-4 py-3 font-mono text-slate-700">
                <Link to={`/patients/${p._id}`} className="block hover:text-teal-700 hover:underline">
                  {p.registrationNumber || '-'}
                </Link>
              </td>
              <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-900">
                <Link to={`/patients/${p._id}`} className="block hover:text-teal-700 hover:underline">
                  {p.patientName || '-'}
                </Link>

                {/* Small screens: payment figures stacked under the name */}
                <div className="mt-1 space-y-0.5 text-xs font-normal text-slate-500 md:hidden">
                  <div>
                    Total: <span className="font-medium text-slate-700">{fig.total}</span>
                  </div>
                  <div>
                    Paid: <span className="font-medium text-slate-700">{fig.paid}</span>
                  </div>
                  <div>
                    Due: <span className="font-medium text-slate-700">{fig.due}</span>
                  </div>
                  <div className="pt-0.5">
                    <PaymentStatusBadge status={fig.status} />
                  </div>
                </div>
              </td>
              <td className="min-w-48 px-4 py-3 text-slate-600">{p.address || '-'}</td>
              <td className="whitespace-nowrap px-4 py-3 text-slate-600">{p.contactNumber || '-'}</td>
              <td className="whitespace-nowrap px-4 py-3">
                {p.patientCategory ? <CategoryBadge category={p.patientCategory} /> : <span className="text-slate-400">-</span>}
              </td>

              {/* Medium and large screens: separate columns */}
              <td className="hidden whitespace-nowrap px-4 py-3 text-slate-700 md:table-cell">{fig.total}</td>
              <td className="hidden whitespace-nowrap px-4 py-3 text-slate-700 md:table-cell">{fig.paid}</td>
              <td className="hidden whitespace-nowrap px-4 py-3 font-medium text-slate-900 md:table-cell">{fig.due}</td>
              <td className="hidden whitespace-nowrap px-4 py-3 md:table-cell">
                <PaymentStatusBadge status={fig.status} />
                {fig.note && <span className="mt-1 block text-xs text-slate-400">{fig.note}</span>}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  </div>
)

export default PatientTable