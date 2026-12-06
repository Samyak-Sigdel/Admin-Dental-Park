import { useContext, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import { AlertCircle, ArrowLeft, Ban, Pencil, RotateCcw, Wallet } from 'lucide-react'
import { AdminContext } from '../context/AdminContext.jsx'
import Spinner from '../components/common/Spinner.jsx'
import ReasonModal from '../components/common/ReasonModal.jsx'
import DoctorFormModal from '../components/doctors/DoctorFormModal.jsx'
import DoctorPaymentModal from '../components/doctors/DoctorPaymentModal.jsx'
import EditAssignmentModal from '../components/doctors/EditAssignmentModal.jsx'
import { labelClass, primaryBtn, secondaryBtn } from '../components/common/formStyles.js'
import { adToBs } from '../utils/nepaliDate.js'
import { formatNpr } from '../utils/money.js'

const DoctorDetail = () => {
  const { id } = useParams()
  const { getDoctorById, cancelDoctorAssignment, reverseDoctorPayment } = useContext(AdminContext)

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [modal, setModal] = useState(null) // { type, item }

  useEffect(() => {
    let ignore = false
    const load = async () => {
      const res = await getDoctorById(id)
      if (ignore) return
      if (res.success) {
        setData(res)
        setError('')
      } else {
        setError(res.message || 'Could not load doctor.')
      }
      setLoading(false)
    }
    load()
    return () => {
      ignore = true
    }
  }, [id, getDoctorById, reloadKey])

  const reload = () => setReloadKey((k) => k + 1)
  const closeModal = () => setModal(null)
  const saved = () => {
    setModal(null)
    reload()
  }

  if (loading) return <Spinner label="Loading doctor..." />

  if (error || !data) {
    return (
      <div className="mx-auto max-w-2xl py-12 text-center text-red-600" role="alert">
        <AlertCircle className="mx-auto h-8 w-8" />
        <p className="mt-2 text-sm font-medium">{error || 'Doctor not found'}</p>
        <Link to="/doctors" className="mt-4 inline-block text-sm text-teal-700 hover:underline">
          Back to doctors
        </Link>
      </div>
    )
  }

  const { doctor, summary, assignments, payments } = data
  const payOptions = assignments
    .filter((a) => a.status === 'active')
    .map((a) => ({
      _id: a._id,
      label: `${a.patient?.patientName || 'Unnamed patient'} — ${a.treatment?.title || 'Treatment'}`,
      agreedAmount: a.agreedAmount,
      paid: a.paid,
      payable: a.payable,
    }))

  const card = 'rounded-xl border border-slate-200 bg-white p-5 shadow-sm'

  return (
    <div className="mx-auto max-w-6xl">
      <Link to="/doctors" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900">
        <ArrowLeft className="h-4 w-4" /> Back to doctors
      </Link>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            {doctor.name}
            {!doctor.isActive && <span className="ml-3 rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-600">Inactive</span>}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {doctor.specialty || 'No specialty set'}
            {doctor.phone ? ` · ${doctor.phone}` : ''}
          </p>
          {doctor.notes && <p className="mt-1 text-sm text-slate-500">{doctor.notes}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setModal({ type: 'editDoctor' })} className={secondaryBtn}>
            <Pencil className="h-4 w-4" /> Edit doctor
          </button>
          <button type="button" disabled={payOptions.length === 0} onClick={() => setModal({ type: 'pay' })} className={primaryBtn}>
            <Wallet className="h-4 w-4" /> Pay doctor
          </button>
        </div>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className={card}>
          <p className="text-sm text-slate-500">Active assignments</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{summary.assignmentCount}</p>
        </div>
        <div className={card}>
          <p className="text-sm text-slate-500">Total agreed</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{formatNpr(summary.totalAgreed)}</p>
        </div>
        <div className={card}>
          <p className="text-sm text-slate-500">Total paid</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{formatNpr(summary.totalPaid)}</p>
        </div>
        <div className={card}>
          <p className="text-sm text-slate-500">Outstanding (still owed)</p>
          <p className="mt-2 text-2xl font-semibold text-slate-900">{formatNpr(summary.totalPayable)}</p>
        </div>
      </div>

      {/* Assignments */}
      <section className="mb-6 rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900">Patients and treatments</h2>
          <p className="text-sm text-slate-500">Doctors are assigned from the patient's page, under the treatment.</p>
        </div>
        {assignments.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-slate-500">No patients assigned to this doctor yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Patient</th>
                  <th className="px-4 py-3 font-semibold">Treatment</th>
                  <th className="px-4 py-3 font-semibold">Treatment cost</th>
                  <th className="px-4 py-3 font-semibold">Agreed</th>
                  <th className="px-4 py-3 font-semibold">Paid</th>
                  <th className="px-4 py-3 font-semibold">Payable</th>
                  <th className="px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {assignments.map((a) => {
                  const cancelled = a.status === 'cancelled'
                  return (
                    <tr key={a._id} className={cancelled ? 'bg-slate-50 text-slate-400' : ''}>
                      <td className="px-4 py-3">
                        {a.patient?._id ? (
                          <Link to={`/patients/${a.patient._id}`} className="font-medium text-slate-900 hover:text-teal-700 hover:underline">
                            {a.patient.patientName || 'Unnamed patient'}
                          </Link>
                        ) : (
                          '-'
                        )}
                        {a.patient?.registrationNumber && <span className="block text-xs text-slate-400">Reg. {a.patient.registrationNumber}</span>}
                      </td>
                      <td className="px-4 py-3">
                        {a.treatment?.title || '-'}
                        {a.note && <span className="block text-xs text-slate-400">{a.note}</span>}
                        {cancelled && <span className="block text-xs">Cancelled: {a.cancelReason}</span>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">{a.treatment?.totalCost == null ? 'Not set' : formatNpr(a.treatment.totalCost)}</td>
                      <td className="whitespace-nowrap px-4 py-3">{formatNpr(a.agreedAmount)}</td>
                      <td className="whitespace-nowrap px-4 py-3">{formatNpr(a.paid)}</td>
                      <td className="whitespace-nowrap px-4 py-3 font-medium">{formatNpr(a.payable)}</td>
                      <td className="px-4 py-3">
                        {!cancelled && (
                          <div className="flex flex-wrap gap-3 text-xs font-medium">
                            {a.payable > 0 && (
                              <button type="button" onClick={() => setModal({ type: 'pay', item: a })} className="inline-flex items-center gap-1 text-teal-700 hover:underline">
                                <Wallet className="h-3.5 w-3.5" /> Pay
                              </button>
                            )}
                            <button type="button" onClick={() => setModal({ type: 'editAssignment', item: a })} className="inline-flex items-center gap-1 text-slate-600 hover:underline">
                              <Pencil className="h-3.5 w-3.5" /> Edit
                            </button>
                            <button type="button" onClick={() => setModal({ type: 'cancelAssignment', item: a })} className="inline-flex items-center gap-1 text-red-600 hover:underline">
                              <Ban className="h-3.5 w-3.5" /> Cancel
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Payment history */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900">Payment history</h2>
        </div>
        {payments.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-slate-500">No payments made to this doctor yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Patient / treatment</th>
                  <th className="px-4 py-3 font-semibold">Amount</th>
                  <th className="px-4 py-3 font-semibold">Method</th>
                  <th className="px-4 py-3 font-semibold">Reference</th>
                  <th className="px-4 py-3 font-semibold">Recorded by</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => {
                  const reversed = p.status === 'reversed'
                  return (
                    <tr key={p._id} className={reversed ? 'bg-slate-50 text-slate-400' : ''}>
                      <td className="whitespace-nowrap px-4 py-3 font-mono">{adToBs(p.paymentDate) || '-'}</td>
                      <td className="px-4 py-3">
                        {p.patientName || 'Unnamed patient'}
                        <span className="block text-xs text-slate-400">{p.treatmentTitle}</span>
                      </td>
                      <td className={`whitespace-nowrap px-4 py-3 font-medium ${reversed ? 'line-through' : 'text-slate-900'}`}>{formatNpr(p.amount)}</td>
                      <td className="whitespace-nowrap px-4 py-3">{p.method}</td>
                      <td className="px-4 py-3">
                        {p.reference || '-'}
                        {p.note && <span className="block text-xs text-slate-400">{p.note}</span>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">{p.createdBy?.name || '-'}</td>
                      <td className="px-4 py-3">
                        {reversed ? (
                          <div>
                            <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-600">Reversed</span>
                            <span className="mt-1 block text-xs">
                              {p.reversalReason}
                              {p.reversedAt ? ` (${adToBs(p.reversedAt) || ''})` : ''}
                            </span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setModal({ type: 'reversePayment', item: p })}
                            className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline"
                          >
                            <RotateCcw className="h-3.5 w-3.5" /> Reverse
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className={`${labelClass} mt-4`}>All amounts are in NPR. Reversed payments stay in the history but do not count as paid.</p>

      {modal?.type === 'editDoctor' && <DoctorFormModal doctor={doctor} onClose={closeModal} onSaved={saved} />}
      {modal?.type === 'pay' && <DoctorPaymentModal options={payOptions} initialId={modal.item?._id} onClose={closeModal} onSaved={saved} />}
      {modal?.type === 'editAssignment' && <EditAssignmentModal assignment={modal.item} onClose={closeModal} onSaved={saved} />}
      {modal?.type === 'cancelAssignment' && (
        <ReasonModal
          title="Cancel doctor assignment?"
          text="The assignment will be marked as cancelled and stays in the records. An assignment with payments cannot be cancelled until those payments are reversed."
          confirmLabel="Cancel assignment"
          onClose={closeModal}
          onSubmit={async (reason) => {
            const res = await cancelDoctorAssignment(modal.item._id, { reason })
            if (res.success) {
              toast.success(res.message || 'Assignment cancelled')
              saved()
            } else if (!res.errors?.reason) {
              toast.error(res.message || 'Could not cancel the assignment')
            }
            return res
          }}
        />
      )}
      {modal?.type === 'reversePayment' && (
        <ReasonModal
          title="Reverse this payment?"
          text={`The payment of ${formatNpr(modal.item.amount)} will be marked as reversed and will no longer count as paid to the doctor. It stays visible in the history.`}
          confirmLabel="Reverse payment"
          onClose={closeModal}
          onSubmit={async (reason) => {
            const res = await reverseDoctorPayment(modal.item._id, { reason })
            if (res.success) {
              toast.success(res.message || 'Payment reversed')
              saved()
            } else if (!res.errors?.reason) {
              toast.error(res.message || 'Could not reverse the payment')
            }
            return res
          }}
        />
      )}
    </div>
  )
}

export default DoctorDetail