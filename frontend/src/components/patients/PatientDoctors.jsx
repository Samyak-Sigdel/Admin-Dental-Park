import { useContext, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import { AlertCircle, Ban, Pencil, Plus, Wallet } from 'lucide-react'
import { AdminContext } from '../../context/AdminContext.jsx'
import Spinner from '../common/Spinner.jsx'
import Modal, { Field } from '../common/Modal.jsx'
import AmountInput from '../common/AmountInput.jsx'
import ModalFooter from '../common/ModalFooter.jsx'
import ReasonModal from '../common/ReasonModal.jsx'
import { inputClass, primaryBtn, secondaryBtn } from '../common/formStyles.js'
import DoctorPaymentModal from '../doctors/DoctorPaymentModal.jsx'
import EditAssignmentModal from '../doctors/EditAssignmentModal.jsx'
import { AMOUNT_PATTERN, formatNpr } from '../../utils/money.js'

// ---------- Assign a doctor to a treatment ----------
const AssignDoctorModal = ({ treatments, initialTreatmentId, onClose, onSaved }) => {
  const { getDoctors, addDoctorAssignment } = useContext(AdminContext)
  const [doctors, setDoctors] = useState(null)
  const [form, setForm] = useState({
    treatmentId: initialTreatmentId || treatments[0]?._id || '',
    doctorId: '',
    agreedAmount: '',
    note: '',
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let ignore = false
    const load = async () => {
      const res = await getDoctors({ active: 'true' })
      if (ignore) return
      setDoctors(res.success ? res.doctors : [])
    }
    load()
    return () => {
      ignore = true
    }
  }, [getDoctors])

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
    if (errors[name]) setErrors((er) => ({ ...er, [name]: '' }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (saving) return
    const found = {}
    if (!form.treatmentId) found.treatmentId = 'Select a treatment'
    if (!form.doctorId) found.doctorId = 'Select a doctor'
    if (!AMOUNT_PATTERN.test(form.agreedAmount.trim()) || Number(form.agreedAmount) <= 0) {
      found.agreedAmount = 'Enter a valid amount above 0 (up to 2 decimals)'
    }
    if (Object.keys(found).length) {
      setErrors(found)
      return
    }

    setSaving(true)
    const res = await addDoctorAssignment({
      treatmentId: form.treatmentId,
      doctorId: form.doctorId,
      agreedAmount: form.agreedAmount.trim(),
      note: form.note.trim(),
    })
    setSaving(false)

    if (res.success) {
      toast.success(res.message || 'Doctor assigned')
      onSaved()
    } else {
      setErrors(res.errors || {})
      toast.error(res.message || 'Could not assign the doctor')
    }
  }

  return (
    <Modal title="Assign doctor" onClose={onClose}>
      {doctors === null ? (
        <Spinner label="Loading doctors..." />
      ) : doctors.length === 0 ? (
        <div className="space-y-4 text-sm text-slate-600">
          <p>There are no active doctors yet. Add a doctor first.</p>
          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button type="button" onClick={onClose} className={`${secondaryBtn} min-h-[44px] w-full justify-center sm:min-h-0 sm:w-auto`}>
              Close
            </button>
            <Link to="/doctors" className={`${primaryBtn} min-h-[44px] w-full justify-center sm:min-h-0 sm:w-auto`}>
              Go to Doctor Payments
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Field label="Treatment" htmlFor="a-treatment" error={errors.treatmentId}>
            <select id="a-treatment" name="treatmentId" value={form.treatmentId} onChange={handleChange} className={inputClass}>
              {treatments.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.title}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Doctor" htmlFor="a-doctor" error={errors.doctorId}>
            <select id="a-doctor" name="doctorId" value={form.doctorId} onChange={handleChange} className={inputClass}>
              <option value="">Select doctor</option>
              {doctors.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name}
                  {d.specialty ? ` (${d.specialty})` : ''}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Agreed payment to doctor (NPR)" htmlFor="a-amount" error={errors.agreedAmount}>
            <AmountInput id="a-amount" name="agreedAmount" value={form.agreedAmount} onChange={handleChange} placeholder="e.g. 30000" />
          </Field>
          <Field label="Note (optional)" htmlFor="a-note" error={errors.note}>
            <textarea id="a-note" name="note" rows={2} value={form.note} onChange={handleChange} placeholder="e.g. Surgery / post-op" className={inputClass} />
          </Field>
          <ModalFooter onCancel={onClose} saving={saving} submitLabel="Assign doctor" />
        </form>
      )}
    </Modal>
  )
}

// ---------- Small building blocks ----------
const Stat = ({ label, value, tone = 'text-slate-900' }) => (
  <div className="min-w-0">
    <dt className="text-xs text-slate-500">{label}</dt>
    <dd className={`mt-0.5 truncate text-sm font-semibold tabular-nums ${tone}`}>{value}</dd>
  </div>
)

const actionBase =
  'inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors sm:flex-none'

// One doctor assignment. Same layout at every width: who + what is left to pay, progress, then actions.
const AssignmentCard = ({ a, onPay, onEdit, onCancel }) => {
  const cancelled = a.status === 'cancelled'
  const agreed = Number(a.agreedAmount) || 0
  const pct = agreed > 0 ? Math.min(100, Math.round(((Number(a.paid) || 0) / agreed) * 100)) : 0

  return (
    <li className={`rounded-xl border p-3.5 ${cancelled ? 'border-slate-200 bg-slate-100/60' : 'border-slate-200 bg-white'}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={`font-medium ${cancelled ? 'text-slate-500' : 'text-slate-900'}`}>
            {a.doctor?._id ? (
              <Link to={`/doctors/${a.doctor._id}`} className="hover:text-teal-700 hover:underline">
                {a.doctor.name}
              </Link>
            ) : (
              'Doctor'
            )}
          </p>
          {a.doctor?.specialty && <p className="text-xs text-slate-500">{a.doctor.specialty}</p>}
          {a.note && <p className="mt-0.5 text-xs text-slate-500">{a.note}</p>}
          {cancelled && (
            <p className="mt-1.5 text-xs text-slate-500">
              <span className="mr-1.5 inline-flex rounded-full bg-slate-200 px-2 py-0.5 font-medium text-slate-600">Cancelled</span>
              {a.cancelReason}
            </p>
          )}
        </div>
        <div className="shrink-0 text-right">
          <p className="text-xs text-slate-500">Payable</p>
          <p className={`text-base font-semibold tabular-nums ${cancelled ? 'text-slate-400' : 'text-slate-900'}`}>{formatNpr(a.payable)}</p>
        </div>
      </div>

      <div className="mt-3" role="img" aria-label={`${pct}% of the agreed amount paid`}>
        <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div className={`h-full rounded-full ${cancelled ? 'bg-slate-300' : pct >= 100 ? 'bg-green-500' : 'bg-teal-500'}`} style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-1.5 flex justify-between text-xs text-slate-500">
          <span>
            Paid <span className="font-medium tabular-nums text-slate-700">{formatNpr(a.paid)}</span>
          </span>
          <span>
            Agreed <span className="font-medium tabular-nums text-slate-700">{formatNpr(a.agreedAmount)}</span>
          </span>
        </div>
      </div>

      {!cancelled && (
        <div className="mt-3 flex gap-2 border-t border-slate-100 pt-3">
          {a.payable > 0 && (
            <button type="button" onClick={onPay} className={`${actionBase} border-teal-600 bg-teal-600 text-white hover:bg-teal-700`}>
              <Wallet className="h-4 w-4" /> Pay
            </button>
          )}
          <button type="button" onClick={onEdit} className={`${actionBase} border-slate-300 text-slate-700 hover:bg-slate-50`}>
            <Pencil className="h-4 w-4" /> Edit
          </button>
          <button type="button" onClick={onCancel} className={`${actionBase} border-red-200 text-red-600 hover:bg-red-50`}>
            <Ban className="h-4 w-4" /> Cancel
          </button>
        </div>
      )}
    </li>
  )
}

// ---------- The whole section ----------
const PatientDoctors = ({ patientId }) => {
  const { getPatientDoctorAssignments, cancelDoctorAssignment } = useContext(AdminContext)

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [modal, setModal] = useState(null) // { type, item }

  useEffect(() => {
    let ignore = false
    const load = async () => {
      const res = await getPatientDoctorAssignments(patientId)
      if (ignore) return
      if (res.success) {
        setData(res)
        setError('')
      } else {
        setError(res.message || 'Could not load doctor payments.')
      }
      setLoading(false)
    }
    load()
    return () => {
      ignore = true
    }
  }, [patientId, getPatientDoctorAssignments, reloadKey])

  const reload = () => setReloadKey((k) => k + 1)
  const closeModal = () => setModal(null)
  const saved = () => {
    setModal(null)
    reload()
  }

  if (loading) return <Spinner label="Loading doctor payments..." />

  if (error || !data) {
    return (
      <div className="mt-6 rounded-xl border border-red-200 bg-white p-6 text-center text-red-600" role="alert">
        <AlertCircle className="mx-auto h-6 w-6" />
        <p className="mt-2 text-sm font-medium">{error || 'Could not load doctor payments.'}</p>
        <button onClick={reload} className={`${secondaryBtn} mt-3`}>
          Try again
        </button>
      </div>
    )
  }

  const { treatments, assignments } = data
  const titleById = new Map(treatments.map((t) => [String(t._id), t.title]))
  const payOptions = assignments
    .filter((a) => a.status === 'active')
    .map((a) => ({
      _id: a._id,
      label: `${a.doctor?.name || 'Doctor'} — ${titleById.get(String(a.treatment)) || 'Treatment'}`,
      agreedAmount: a.agreedAmount,
      paid: a.paid,
      payable: a.payable,
    }))

  return (
    <section className="mt-6 rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-slate-200 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Doctor payments</h2>
          <p className="text-sm text-slate-500">External doctors for this patient's treatments</p>
        </div>
        <button
          type="button"
          disabled={treatments.length === 0}
          onClick={() => setModal({ type: 'assign' })}
          className={`${secondaryBtn} min-h-[44px] w-full justify-center sm:min-h-0 sm:w-auto`}
        >
          <Plus className="h-4 w-4" /> Assign doctor
        </button>
      </div>

      <div className="px-4 py-4 sm:px-6 sm:py-5">
        {treatments.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">
            Add a treatment in the Payments section first, then assign a doctor to it.
          </p>
        ) : (
          <ul className="space-y-4">
            {treatments.map((t) => {
              const mine = assignments.filter((a) => String(a.treatment) === String(t._id))
              const hasActive = mine.some((a) => a.status === 'active')
              return (
                <li key={t._id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="min-w-0 font-medium text-slate-900">{t.title}</h3>
                    <button
                      type="button"
                      onClick={() => setModal({ type: 'assign', item: t })}
                      className="-mr-1 inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-lg px-2 text-sm font-medium text-teal-700 hover:bg-teal-50"
                    >
                      <Plus className="h-4 w-4" /> Assign doctor
                    </button>
                  </div>

                  {mine.length === 0 ? (
                    <p className="mt-2 text-sm text-slate-500">No doctor assigned.</p>
                  ) : (
                    <ul className="mt-3 space-y-2.5">
                      {mine.map((a) => (
                        <AssignmentCard
                          key={a._id}
                          a={a}
                          onPay={() => setModal({ type: 'pay', item: a })}
                          onEdit={() => setModal({ type: 'edit', item: a })}
                          onCancel={() => setModal({ type: 'cancel', item: a })}
                        />
                      ))}
                    </ul>
                  )}

                  {hasActive && (
                    <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg border border-slate-200 bg-white p-3 sm:grid-cols-5">
                      <Stat label="Treatment cost" value={t.totalCost == null ? 'Not set' : formatNpr(t.totalCost)} />
                      <Stat label="Doctor agreed" value={formatNpr(t.doctorAgreedTotal)} />
                      <Stat label="Paid to doctor" value={formatNpr(t.doctorPaidTotal)} />
                      <Stat label="Doctor payable" value={formatNpr(t.doctorPayableTotal)} />
                      <div className="col-span-2 border-t border-slate-100 pt-3 sm:col-span-1 sm:border-t-0 sm:pt-0">
                        <Stat
                          label="Clinic gross share"
                          value={t.clinicShare == null ? '-' : formatNpr(t.clinicShare)}
                          tone={t.clinicShare != null && t.clinicShare < 0 ? 'text-red-600' : 'text-slate-900'}
                        />
                      </div>
                    </dl>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {modal?.type === 'assign' && (
        <AssignDoctorModal treatments={treatments} initialTreatmentId={modal.item?._id} onClose={closeModal} onSaved={saved} />
      )}
      {modal?.type === 'pay' && <DoctorPaymentModal options={payOptions} initialId={modal.item._id} onClose={closeModal} onSaved={saved} />}
      {modal?.type === 'edit' && <EditAssignmentModal assignment={modal.item} onClose={closeModal} onSaved={saved} />}
      {modal?.type === 'cancel' && (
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
    </section>
  )
}

export default PatientDoctors