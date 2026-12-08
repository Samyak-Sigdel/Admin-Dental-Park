import { useContext, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import { AlertCircle, ArrowLeft, Ban, CalendarDays, CreditCard, Hash, Pencil, RotateCcw, User, Wallet } from 'lucide-react'
import { AdminContext } from '../context/AdminContext.jsx'
import Spinner from '../components/common/Spinner.jsx'
import ReasonModal from '../components/common/ReasonModal.jsx'
import DoctorFormModal from '../components/doctors/DoctorFormModal.jsx'
import DoctorPaymentModal from '../components/doctors/DoctorPaymentModal.jsx'
import EditAssignmentModal from '../components/doctors/EditAssignmentModal.jsx'
import { primaryBtn, secondaryBtn } from '../components/common/formStyles.js'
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

  if (loading)
    return (
      <div className="flex items-center justify-center px-4 py-16">
        <Spinner label="Loading doctor..." />
      </div>
    )

  if (error || !data) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-3 px-4 py-14 text-center" role="alert">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-500 ring-1 ring-red-100">
          <AlertCircle className="h-6 w-6" />
        </span>
        <div>
          <p className="text-sm font-semibold text-slate-900">Something went wrong</p>
          <p className="mt-1 text-sm text-red-600">{error || 'Doctor not found'}</p>
        </div>
        <Link
          to="/doctors"
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-teal-700 shadow-sm hover:bg-slate-50 sm:min-h-0"
        >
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

  const card = 'rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5'
  const sectionHead = 'border-b border-slate-200 px-4 py-3 sm:px-6 sm:py-4'
  // Small row actions: 40px tap targets on phones, plain text links on desktop
  const rowBtn =
    'inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 md:min-h-0 md:flex-none md:border-0 md:px-0 md:hover:underline'
  const payBtn = `${rowBtn} border-teal-200 text-teal-700 hover:bg-teal-50 md:hover:bg-transparent`
  const editBtn = `${rowBtn} border-slate-300 text-slate-600 hover:bg-slate-50 md:hover:bg-transparent`
  const dangerBtn = `${rowBtn} border-red-200 text-red-600 hover:bg-red-50 md:hover:bg-transparent`
  const reversedBadge = 'rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-600'

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 sm:space-y-6">
      {/* Back link: 44px tap target on phones */}
      <Link
        to="/doctors"
        className="-mb-1 inline-flex min-h-[44px] items-center gap-1 text-sm text-slate-600 transition-colors hover:text-slate-900 sm:min-h-0"
      >
        <ArrowLeft className="h-4 w-4" /> Back to doctors
      </Link>

      {/* Header: identity on top, actions as equal buttons beneath on phones */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
            <span className="min-w-0 break-words">{doctor.name}</span>
            {!doctor.isActive && <span className={reversedBadge}>Inactive</span>}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {doctor.specialty || 'No specialty set'}
            {doctor.phone ? ` · ${doctor.phone}` : ''}
          </p>
          {doctor.notes && <p className="mt-1 text-sm text-slate-500">{doctor.notes}</p>}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <button
            type="button"
            onClick={() => setModal({ type: 'editDoctor' })}
            className={`${secondaryBtn} min-h-[44px] justify-center sm:min-h-0`}
          >
            <Pencil className="h-4 w-4" /> Edit doctor
          </button>
          <button
            type="button"
            disabled={payOptions.length === 0}
            onClick={() => setModal({ type: 'pay' })}
            className={`${primaryBtn} min-h-[44px] justify-center sm:min-h-0`}
          >
            <Wallet className="h-4 w-4" /> Pay doctor
          </button>
        </div>
      </div>

      {/* Summary: Outstanding is the hero on phones */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className={`${card} col-span-2 lg:order-last lg:col-span-1`}>
          <p className="text-sm text-slate-500">Outstanding (still owed)</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900 sm:mt-2">
            {formatNpr(summary.totalPayable)}
          </p>
        </div>
        <div className={`${card} min-w-0 lg:order-first`}>
          <p className="text-sm text-slate-500">Active assignments</p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-slate-900 sm:mt-2 sm:text-2xl">
            {summary.assignmentCount}
          </p>
        </div>
        <div className={`${card} min-w-0`}>
          <p className="text-sm text-slate-500">Total agreed</p>
          <p className="mt-1 break-words text-lg font-semibold tabular-nums text-slate-900 sm:mt-2 sm:text-2xl">
            {formatNpr(summary.totalAgreed)}
          </p>
        </div>
        <div className={`${card} col-span-2 min-w-0 lg:col-span-1`}>
          <p className="text-sm text-slate-500">Total paid</p>
          <p className="mt-1 break-words text-lg font-semibold tabular-nums text-slate-900 sm:mt-2 sm:text-2xl">
            {formatNpr(summary.totalPaid)}
          </p>
        </div>
      </div>

      {/* Assignments */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className={sectionHead}>
          <h2 className="text-base font-semibold text-slate-900 sm:text-lg">Patients and treatments</h2>
          <p className="text-sm text-slate-500">Doctors are assigned from the patient's page, under the treatment.</p>
        </div>
        {assignments.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-slate-500">No patients assigned to this doctor yet.</p>
        ) : (
          <>
            {/* Mobile: assignment cards (below md) */}
            <ul className="divide-y divide-slate-100 md:hidden">
              {assignments.map((a) => {
                const cancelled = a.status === 'cancelled'
                return (
                  <li key={a._id} className={`px-4 py-3 ${cancelled ? 'bg-slate-50 text-slate-400' : ''}`}>
                    {/* Row 1: patient left, payable right */}
                    <div className="flex items-baseline justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        {a.patient?._id ? (
                          <Link
                            to={`/patients/${a.patient._id}`}
                            className={`break-words text-base font-semibold hover:underline ${
                              cancelled ? 'text-slate-500' : 'text-slate-900 hover:text-teal-700'
                            }`}
                          >
                            {a.patient.patientName || 'Unnamed patient'}
                          </Link>
                        ) : (
                          <span className="text-base font-semibold">-</span>
                        )}
                        {a.patient?.registrationNumber && (
                          <span className="ml-2 font-mono text-xs text-slate-400">Reg. {a.patient.registrationNumber}</span>
                        )}
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-base font-semibold tabular-nums">{formatNpr(a.payable)}</p>
                        <p className="text-xs text-slate-400">Payable</p>
                      </div>
                    </div>

                    {/* Row 2: treatment + notes */}
                    <p className={`mt-0.5 text-sm ${cancelled ? '' : 'text-slate-700'}`}>
                      {a.treatment?.title || '-'}
                      {a.note && <span className="block text-xs text-slate-400">{a.note}</span>}
                      {cancelled && <span className="block text-xs">Cancelled: {a.cancelReason}</span>}
                    </p>

                    {/* Row 3: cost, agreed, paid in three equal columns */}
                    <dl className="mt-2 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 px-3 py-2">
                      <div className="min-w-0">
                        <dt className="text-xs text-slate-500">Cost</dt>
                        <dd className="break-words text-sm font-medium tabular-nums">
                          {a.treatment?.totalCost == null ? 'Not set' : formatNpr(a.treatment.totalCost)}
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-xs text-slate-500">Agreed</dt>
                        <dd className="break-words text-sm font-medium tabular-nums">{formatNpr(a.agreedAmount)}</dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-xs text-slate-500">Paid</dt>
                        <dd className="break-words text-sm font-medium tabular-nums">{formatNpr(a.paid)}</dd>
                      </div>
                    </dl>

                    {/* Row 4: actions */}
                    {!cancelled && (
                      <div className="mt-2 flex gap-2">
                        {a.payable > 0 && (
                          <button type="button" onClick={() => setModal({ type: 'pay', item: a })} className={payBtn}>
                            <Wallet className="h-3.5 w-3.5" /> Pay
                          </button>
                        )}
                        <button type="button" onClick={() => setModal({ type: 'editAssignment', item: a })} className={editBtn}>
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </button>
                        <button type="button" onClick={() => setModal({ type: 'cancelAssignment', item: a })} className={dangerBtn}>
                          <Ban className="h-3.5 w-3.5" /> Cancel
                        </button>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>

            {/* Tablet and desktop: table (md and up) */}
            <div className="hidden overflow-x-auto md:block">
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
                      <tr key={a._id} className={cancelled ? 'bg-slate-50 text-slate-400' : 'transition-colors hover:bg-slate-50'}>
                        <td className="px-4 py-3.5">
                          {a.patient?._id ? (
                            <Link to={`/patients/${a.patient._id}`} className="font-medium text-slate-900 hover:text-teal-700 hover:underline">
                              {a.patient.patientName || 'Unnamed patient'}
                            </Link>
                          ) : (
                            '-'
                          )}
                          {a.patient?.registrationNumber && <span className="block text-xs text-slate-400">Reg. {a.patient.registrationNumber}</span>}
                        </td>
                        <td className="px-4 py-3.5">
                          {a.treatment?.title || '-'}
                          {a.note && <span className="block text-xs text-slate-400">{a.note}</span>}
                          {cancelled && <span className="block text-xs">Cancelled: {a.cancelReason}</span>}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 tabular-nums">{a.treatment?.totalCost == null ? 'Not set' : formatNpr(a.treatment.totalCost)}</td>
                        <td className="whitespace-nowrap px-4 py-3.5 tabular-nums">{formatNpr(a.agreedAmount)}</td>
                        <td className="whitespace-nowrap px-4 py-3.5 tabular-nums">{formatNpr(a.paid)}</td>
                        <td className="whitespace-nowrap px-4 py-3.5 font-medium tabular-nums">{formatNpr(a.payable)}</td>
                        <td className="px-4 py-3.5">
                          {!cancelled && (
                            <div className="flex flex-wrap gap-3">
                              {a.payable > 0 && (
                                <button type="button" onClick={() => setModal({ type: 'pay', item: a })} className={payBtn}>
                                  <Wallet className="h-3.5 w-3.5" /> Pay
                                </button>
                              )}
                              <button type="button" onClick={() => setModal({ type: 'editAssignment', item: a })} className={editBtn}>
                                <Pencil className="h-3.5 w-3.5" /> Edit
                              </button>
                              <button type="button" onClick={() => setModal({ type: 'cancelAssignment', item: a })} className={dangerBtn}>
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
          </>
        )}
      </section>

      {/* Payment history */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className={sectionHead}>
          <h2 className="text-base font-semibold text-slate-900 sm:text-lg">Payment history</h2>
        </div>
        {payments.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-slate-500">No payments made to this doctor yet.</p>
        ) : (
          <>
            {/* Mobile: payment cards (below md) */}
            <ul className="divide-y divide-slate-100 md:hidden">
              {payments.map((p) => {
                const reversed = p.status === 'reversed'
                return (
                  <li key={p._id} className={`px-4 py-3 ${reversed ? 'bg-slate-50 text-slate-400' : ''}`}>
                    {/* Row 1: patient left, amount right */}
                    <div className="flex items-baseline justify-between gap-3">
                      <p className={`min-w-0 flex-1 break-words text-base font-semibold ${reversed ? 'text-slate-500' : 'text-slate-900'}`}>
                        {p.patientName || 'Unnamed patient'}
                      </p>
                      <p className={`shrink-0 text-base font-semibold tabular-nums ${reversed ? 'line-through' : 'text-slate-900'}`}>
                        {formatNpr(p.amount)}
                      </p>
                    </div>

                    {/* Row 2: treatment */}
                    <p className="mt-0.5 text-sm text-slate-500">{p.treatmentTitle}</p>

                    {/* Row 3: date, method, reference, recorded by on one wrapping line */}
                    <dl className={`mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm ${reversed ? '' : 'text-slate-600'}`}>
                      <div className="flex items-center gap-1">
                        <CalendarDays className="h-4 w-4 shrink-0 text-slate-400" />
                        <dt className="sr-only">Date</dt>
                        <dd className="font-mono">{adToBs(p.paymentDate) || '-'}</dd>
                      </div>
                      <div className="flex items-center gap-1">
                        <CreditCard className="h-4 w-4 shrink-0 text-slate-400" />
                        <dt className="sr-only">Method</dt>
                        <dd>{p.method}</dd>
                      </div>
                      <div className="flex min-w-0 items-center gap-1">
                        <Hash className="h-4 w-4 shrink-0 text-slate-400" />
                        <dt className="sr-only">Reference</dt>
                        <dd className="min-w-0 break-words">{p.reference || '-'}</dd>
                      </div>
                      <div className="flex items-center gap-1">
                        <User className="h-4 w-4 shrink-0 text-slate-400" />
                        <dt className="sr-only">Recorded by</dt>
                        <dd>{p.createdBy?.name || '-'}</dd>
                      </div>
                    </dl>
                    {p.note && <p className="mt-1 text-xs text-slate-400">{p.note}</p>}

                    {/* Row 4: status */}
                    <div className="mt-2 flex items-center justify-between gap-3">
                      {reversed ? (
                        <div className="min-w-0 text-xs">
                          <span className={reversedBadge}>Reversed</span>
                          <span className="ml-2 break-words">
                            {p.reversalReason}
                            {p.reversedAt ? ` (${adToBs(p.reversedAt) || ''})` : ''}
                          </span>
                        </div>
                      ) : (
                        <>
                          <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-700 ring-1 ring-inset ring-teal-100">
                            Valid
                          </span>
                          <button
                            type="button"
                            onClick={() => setModal({ type: 'reversePayment', item: p })}
                            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                          >
                            <RotateCcw className="h-3.5 w-3.5" /> Reverse
                          </button>
                        </>
                      )}
                    </div>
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
                      <tr key={p._id} className={reversed ? 'bg-slate-50 text-slate-400' : 'transition-colors hover:bg-slate-50'}>
                        <td className="whitespace-nowrap px-4 py-3.5 font-mono">{adToBs(p.paymentDate) || '-'}</td>
                        <td className="px-4 py-3.5">
                          {p.patientName || 'Unnamed patient'}
                          <span className="block text-xs text-slate-400">{p.treatmentTitle}</span>
                        </td>
                        <td className={`whitespace-nowrap px-4 py-3.5 font-medium tabular-nums ${reversed ? 'line-through' : 'text-slate-900'}`}>{formatNpr(p.amount)}</td>
                        <td className="whitespace-nowrap px-4 py-3.5">{p.method}</td>
                        <td className="px-4 py-3.5">
                          {p.reference || '-'}
                          {p.note && <span className="block text-xs text-slate-400">{p.note}</span>}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">{p.createdBy?.name || '-'}</td>
                        <td className="px-4 py-3.5">
                          {reversed ? (
                            <div>
                              <span className={reversedBadge}>Reversed</span>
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
          </>
        )}
      </section>

      <p className="text-xs text-slate-500">All amounts are in NPR. Reversed payments stay in the history but do not count as paid.</p>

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