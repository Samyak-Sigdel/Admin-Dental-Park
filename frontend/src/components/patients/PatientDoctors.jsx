import { useContext, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import { AlertCircle, Ban, Pencil, Plus, Wallet } from 'lucide-react'
import { AdminContext } from '../../context/AdminContext.jsx'
import Spinner from '../common/Spinner.jsx'
import Modal, { Field } from '../common/Modal.jsx'
import ReasonModal from '../common/ReasonModal.jsx'
import { inputClass, labelClass, primaryBtn, secondaryBtn } from '../common/formStyles.js'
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
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className={secondaryBtn}>
              Close
            </button>
            <Link to="/doctors" className={primaryBtn}>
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
            <input
              id="a-amount"
              name="agreedAmount"
              inputMode="decimal"
              value={form.agreedAmount}
              onChange={handleChange}
              placeholder="e.g. 30000"
              className={inputClass}
            />
          </Field>
          <Field label="Note (optional)" htmlFor="a-note" error={errors.note}>
            <textarea id="a-note" name="note" rows={2} value={form.note} onChange={handleChange} placeholder="e.g. Surgery / post-op" className={inputClass} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} disabled={saving} className={secondaryBtn}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={primaryBtn}>
              {saving ? 'Saving...' : 'Assign doctor'}
            </button>
          </div>
        </form>
      )}
    </Modal>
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
      <div className="flex flex-col gap-3 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Doctor payments</h2>
          <p className="text-sm text-slate-500">External doctors for this patient's treatments</p>
        </div>
        <button
          type="button"
          disabled={treatments.length === 0}
          onClick={() => setModal({ type: 'assign' })}
          className={secondaryBtn}
        >
          <Plus className="h-4 w-4" /> Assign doctor
        </button>
      </div>

      <div className="px-6 py-5">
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
                <li key={t._id} className="rounded-lg border border-slate-200 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium text-slate-900">{t.title}</p>
                    <button type="button" onClick={() => setModal({ type: 'assign', item: t })} className="text-xs font-medium text-teal-700 hover:underline">
                      + Assign doctor
                    </button>
                  </div>

                  {mine.length === 0 ? (
                    <p className="mt-2 text-sm text-slate-500">No doctor assigned.</p>
                  ) : (
                    <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200">
                      <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                          <tr>
                            <th className="px-3 py-2 font-semibold">Doctor</th>
                            <th className="px-3 py-2 font-semibold">Agreed</th>
                            <th className="px-3 py-2 font-semibold">Paid</th>
                            <th className="px-3 py-2 font-semibold">Payable</th>
                            <th className="px-3 py-2 font-semibold">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {mine.map((a) => {
                            const cancelled = a.status === 'cancelled'
                            return (
                              <tr key={a._id} className={cancelled ? 'bg-slate-50 text-slate-400' : ''}>
                                <td className="px-3 py-2">
                                  {a.doctor?._id ? (
                                    <Link to={`/doctors/${a.doctor._id}`} className="font-medium hover:text-teal-700 hover:underline">
                                      {a.doctor.name}
                                    </Link>
                                  ) : (
                                    'Doctor'
                                  )}
                                  {a.doctor?.specialty && <span className="block text-xs text-slate-400">{a.doctor.specialty}</span>}
                                  {a.note && <span className="block text-xs text-slate-400">{a.note}</span>}
                                  {cancelled && <span className="block text-xs">Cancelled: {a.cancelReason}</span>}
                                </td>
                                <td className="whitespace-nowrap px-3 py-2">{formatNpr(a.agreedAmount)}</td>
                                <td className="whitespace-nowrap px-3 py-2">{formatNpr(a.paid)}</td>
                                <td className="whitespace-nowrap px-3 py-2 font-medium">{formatNpr(a.payable)}</td>
                                <td className="px-3 py-2">
                                  {!cancelled && (
                                    <div className="flex flex-wrap gap-3 text-xs font-medium">
                                      {a.payable > 0 && (
                                        <button type="button" onClick={() => setModal({ type: 'pay', item: a })} className="inline-flex items-center gap-1 text-teal-700 hover:underline">
                                          <Wallet className="h-3.5 w-3.5" /> Pay
                                        </button>
                                      )}
                                      <button type="button" onClick={() => setModal({ type: 'edit', item: a })} className="inline-flex items-center gap-1 text-slate-600 hover:underline">
                                        <Pencil className="h-3.5 w-3.5" /> Edit
                                      </button>
                                      <button type="button" onClick={() => setModal({ type: 'cancel', item: a })} className="inline-flex items-center gap-1 text-red-600 hover:underline">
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

                  {hasActive && (
                    <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
                      <div>
                        <dt className={labelClass}>Treatment cost</dt>
                        <dd className="text-sm font-medium text-slate-900">{t.totalCost == null ? 'Not set' : formatNpr(t.totalCost)}</dd>
                      </div>
                      <div>
                        <dt className={labelClass}>Doctor agreed</dt>
                        <dd className="text-sm font-medium text-slate-900">{formatNpr(t.doctorAgreedTotal)}</dd>
                      </div>
                      <div>
                        <dt className={labelClass}>Paid to doctor</dt>
                        <dd className="text-sm font-medium text-slate-900">{formatNpr(t.doctorPaidTotal)}</dd>
                      </div>
                      <div>
                        <dt className={labelClass}>Doctor payable</dt>
                        <dd className="text-sm font-medium text-slate-900">{formatNpr(t.doctorPayableTotal)}</dd>
                      </div>
                      <div>
                        <dt className={labelClass}>Clinic gross share</dt>
                        <dd className={`text-sm font-medium ${t.clinicShare != null && t.clinicShare < 0 ? 'text-red-600' : 'text-slate-900'}`}>
                          {t.clinicShare == null ? '-' : formatNpr(t.clinicShare)}
                        </dd>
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