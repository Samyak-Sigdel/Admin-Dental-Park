import { useContext, useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import { AlertCircle, Ban, Pencil, Plus, RotateCcw, Wallet, X } from 'lucide-react'
import { AdminContext } from '../../context/AdminContext.jsx'
import Spinner from '../common/Spinner.jsx'
import BsDateInput from '../common/BsDateInput.jsx'
import PaymentStatusBadge from './PaymentStatusBadge.jsx'
import TreatmentPhotos from './TreatmentPhotos.jsx'
import { adToBs, bsToAdIso, formatBsLong, isValidBs, todayBs } from '../../utils/nepaliDate.js'
import { AMOUNT_PATTERN, formatNpr } from '../../utils/money.js'

const METHODS = ['Cash', 'Bank Transfer', 'Cheque', 'Other']

const inputClass =
  'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600'
const labelClass = 'mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500'
const primaryBtn =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-3 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60'
const secondaryBtn =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60'

// A new random key is made every time a payment form opens, so one form can never save the same payment twice.
const makeKey = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`

const Modal = ({ title, onClose, children }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
    <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl bg-white p-6 shadow-lg">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="text-slate-400 hover:text-slate-600">
          <X className="h-5 w-5" />
        </button>
      </div>
      {children}
    </div>
  </div>
)

const Field = ({ label, htmlFor, error, children }) => (
  <div>
    <label htmlFor={htmlFor} className={labelClass}>
      {label}
    </label>
    {children}
    {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
  </div>
)

const ProgressBar = ({ value }) => (
  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
    <div className="h-full rounded-full bg-teal-600" style={{ width: `${value}%` }} />
  </div>
)

// ---------- Add / edit a treatment ----------
const TreatmentModal = ({ treatment, patientId, onClose, onSaved }) => {
  const { addTreatment, updateTreatment } = useContext(AdminContext)
  const [form, setForm] = useState({
    title: treatment?.title || '',
    totalCost: treatment?.totalCost ?? '',
    treatmentDate: treatment ? adToBs(treatment.treatmentDate) || todayBs() : todayBs(),
    notes: treatment?.notes || '',
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
    if (errors[name]) setErrors((er) => ({ ...er, [name]: '' }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const found = {}
    if (!form.title.trim()) found.title = 'Treatment name is required'
    const cost = String(form.totalCost).trim()
    if (cost && !AMOUNT_PATTERN.test(cost)) found.totalCost = 'Enter a valid amount (up to 2 decimals) or leave blank'
    const ad = bsToAdIso(form.treatmentDate)
    if (!ad) found.treatmentDate = 'Enter a valid Nepali date as YYYY-MM-DD'
    if (Object.keys(found).length) {
      setErrors(found)
      return
    }

    setSaving(true)
    const payload = { title: form.title.trim(), totalCost: cost, treatmentDate: ad, notes: form.notes.trim() }
    const res = treatment ? await updateTreatment(treatment._id, payload) : await addTreatment({ ...payload, patientId })
    setSaving(false)

    if (res.success) {
      toast.success(res.message || 'Saved')
      onSaved()
    } else {
      setErrors(res.errors || {})
      toast.error(res.message || 'Could not save the treatment')
    }
  }

  return (
    <Modal title={treatment ? 'Edit treatment' : 'Add treatment'} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Field label="Treatment name" htmlFor="t-title" error={errors.title}>
          <input id="t-title" name="title" value={form.title} onChange={handleChange} placeholder="e.g. Braces" className={inputClass} />
        </Field>
        <Field label="Total cost (NPR)" htmlFor="t-cost" error={errors.totalCost}>
          <input
            id="t-cost"
            name="totalCost"
            inputMode="decimal"
            value={form.totalCost}
            onChange={handleChange}
            placeholder="Leave blank if not decided yet"
            className={inputClass}
          />
        </Field>
        <Field label="Treatment date (B.S.)" htmlFor="t-date" error={errors.treatmentDate}>
          <BsDateInput
            id="t-date"
            name="treatmentDate"
            value={form.treatmentDate}
            onChange={(v) => {
              setForm((f) => ({ ...f, treatmentDate: v }))
              if (errors.treatmentDate) setErrors((er) => ({ ...er, treatmentDate: '' }))
            }}
            className={inputClass}
            showAd
          />
        </Field>
        <Field label="Notes (optional)" htmlFor="t-notes" error={errors.notes}>
          <textarea id="t-notes" name="notes" rows={2} value={form.notes} onChange={handleChange} className={inputClass} />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} disabled={saving} className={secondaryBtn}>
            Cancel
          </button>
          <button type="submit" disabled={saving} className={primaryBtn}>
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

// ---------- Record a payment ----------
const PaymentModal = ({ treatments, initialTreatmentId, onClose, onSaved }) => {
  const { addPayment } = useContext(AdminContext)
  const [idempotencyKey] = useState(makeKey)
  const [form, setForm] = useState({
    treatmentId: initialTreatmentId || treatments[0]?._id || '',
    amount: '',
    paymentDate: todayBs(),
    method: 'Cash',
    reference: '',
    note: '',
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const selected = treatments.find((t) => t._id === form.treatmentId)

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
    const amount = form.amount.trim()
    if (!AMOUNT_PATTERN.test(amount) || Number(amount) <= 0) found.amount = 'Enter a valid amount above 0 (up to 2 decimals)'
    else if (selected && selected.due != null && Number(amount) > selected.due) {
      found.amount = selected.due === 0 ? 'This treatment is already fully paid' : `Amount is more than the remaining due of ${formatNpr(selected.due)}`
    }
    const ad = bsToAdIso(form.paymentDate)
    if (!ad) found.paymentDate = 'Enter a valid Nepali date as YYYY-MM-DD'
    if (Object.keys(found).length) {
      setErrors(found)
      return
    }

    setSaving(true)
    const res = await addPayment({
      treatmentId: form.treatmentId,
      amount,
      paymentDate: ad,
      method: form.method,
      reference: form.reference.trim(),
      note: form.note.trim(),
      idempotencyKey,
    })
    setSaving(false)

    if (res.success) {
      toast.success(res.message || 'Payment recorded')
      onSaved()
    } else {
      setErrors(res.errors || {})
      toast.error(res.message || 'Could not record the payment')
    }
  }

  return (
    <Modal title="Record payment" onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Field label="Treatment" htmlFor="p-treatment" error={errors.treatmentId}>
          <select id="p-treatment" name="treatmentId" value={form.treatmentId} onChange={handleChange} className={inputClass}>
            {treatments.map((t) => (
              <option key={t._id} value={t._id}>
                {t.title}
              </option>
            ))}
          </select>
          {selected && (
            <p className="mt-1 text-xs text-slate-500">
              {selected.due == null
                ? 'Cost not set for this treatment yet.'
                : `Cost ${formatNpr(selected.totalCost)} · Paid ${formatNpr(selected.paid)} · Due ${formatNpr(selected.due)}`}
            </p>
          )}
        </Field>

        <Field label="Amount (NPR)" htmlFor="p-amount" error={errors.amount}>
          <input
            id="p-amount"
            name="amount"
            inputMode="decimal"
            value={form.amount}
            onChange={handleChange}
            placeholder="e.g. 5000"
            className={inputClass}
          />
          {selected && selected.due > 0 && (
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, amount: String(selected.due) }))}
              className="mt-1 text-xs font-medium text-teal-700 hover:underline"
            >
              Fill the full due amount ({formatNpr(selected.due)})
            </button>
          )}
        </Field>

        <Field label="Payment date (B.S.)" htmlFor="p-date" error={errors.paymentDate}>
          <BsDateInput
            id="p-date"
            name="paymentDate"
            value={form.paymentDate}
            onChange={(v) => {
              setForm((f) => ({ ...f, paymentDate: v }))
              if (errors.paymentDate) setErrors((er) => ({ ...er, paymentDate: '' }))
            }}
            className={inputClass}
            showAd
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Method" htmlFor="p-method" error={errors.method}>
            <select id="p-method" name="method" value={form.method} onChange={handleChange} className={inputClass}>
              {METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Reference (optional)" htmlFor="p-ref" error={errors.reference}>
            <input id="p-ref" name="reference" value={form.reference} onChange={handleChange} placeholder="Receipt / cheque no." className={inputClass} />
          </Field>
        </div>

        <Field label="Note (optional)" htmlFor="p-note" error={errors.note}>
          <textarea id="p-note" name="note" rows={2} value={form.note} onChange={handleChange} className={inputClass} />
        </Field>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} disabled={saving} className={secondaryBtn}>
            Cancel
          </button>
          <button type="submit" disabled={saving} className={primaryBtn}>
            {saving ? 'Saving...' : 'Record payment'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

// ---------- Cancel a treatment / reverse a payment (both need a reason) ----------
const ReasonModal = ({ title, text, confirmLabel, onClose, onSubmit }) => {
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (reason.trim().length < 3) {
      setError('Please give a reason (at least 3 characters)')
      return
    }
    setSaving(true)
    const res = await onSubmit(reason.trim())
    setSaving(false)
    if (!res.success) setError(res.errors?.reason || res.message || 'Something went wrong')
  }

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <p className="text-sm text-slate-600">{text}</p>
        <Field label="Reason" htmlFor="reason" error={error}>
          <textarea
            id="reason"
            rows={3}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value)
              setError('')
            }}
            className={inputClass}
          />
        </Field>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={saving} className={secondaryBtn}>
            Back
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
          >
            {saving ? 'Please wait...' : confirmLabel}
          </button>
        </div>
      </form>
    </Modal>
  )
}

// ---------- The whole payment section ----------
const PatientPayments = ({ patientId }) => {
  const { getPatientFinance, cancelTreatment, reversePayment, getPatientPhotos } = useContext(AdminContext)

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [modal, setModal] = useState(null) // { type, item }

  useEffect(() => {
    let ignore = false
    const load = async () => {
      const res = await getPatientFinance(patientId)
      if (ignore) return
      if (res.success) {
        setData(res)
        setError('')
      } else {
        setError(res.message || 'Could not load payment details.')
      }
      setLoading(false)
    }
    load()
    return () => {
      ignore = true
    }
  }, [patientId, getPatientFinance, reloadKey])

  // Photos load separately, so a photo problem never hides the payment details
  const [photos, setPhotos] = useState([])
  const [photoError, setPhotoError] = useState('')
  const [photoKey, setPhotoKey] = useState(0)

  useEffect(() => {
    let ignore = false
    const load = async () => {
      const res = await getPatientPhotos(patientId)
      if (ignore) return
      if (res.success) {
        setPhotos(res.photos)
        setPhotoError('')
      } else {
        setPhotoError(res.message || 'Could not load treatment photos.')
      }
    }
    load()
    return () => {
      ignore = true
    }
  }, [patientId, getPatientPhotos, photoKey])

  const reloadPhotos = () => setPhotoKey((k) => k + 1)

  const reload = () => setReloadKey((k) => k + 1)
  const closeModal = () => setModal(null)
  const saved = () => {
    setModal(null)
    reload()
  }

  if (loading) return <Spinner label="Loading payments..." />

  if (error || !data) {
    return (
      <div className="rounded-xl border border-red-200 bg-white p-6 text-center text-red-600" role="alert">
        <AlertCircle className="mx-auto h-6 w-6" />
        <p className="mt-2 text-sm font-medium">{error || 'Could not load payment details.'}</p>
        <button onClick={reload} className={`${secondaryBtn} mt-3`}>
          Try again
        </button>
      </div>
    )
  }

  const { summary, treatments, payments } = data
  const activeTreatments = treatments.filter((t) => t.status === 'active')
  const hasCost = summary.treatmentCount - summary.unpricedCount > 0

  return (
    <section className="mt-6 rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-slate-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Payments</h2>
          <p className="text-sm text-slate-500">Treatment costs and payment history</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setModal({ type: 'treatment' })} className={secondaryBtn}>
            <Plus className="h-4 w-4" /> Add treatment
          </button>
          <button
            type="button"
            disabled={activeTreatments.length === 0}
            onClick={() => setModal({ type: 'payment' })}
            className={primaryBtn}
          >
            <Wallet className="h-4 w-4" /> Record payment
          </button>
        </div>
      </div>

      <div className="space-y-6 px-6 py-5">
        {/* Summary */}
        <div>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div>
              <p className={labelClass}>Total cost</p>
              <p className="text-base font-semibold text-slate-900">{hasCost ? formatNpr(summary.totalCost) : 'Not set'}</p>
            </div>
            <div>
              <p className={labelClass}>Total paid</p>
              <p className="text-base font-semibold text-slate-900">{formatNpr(summary.totalPaid)}</p>
            </div>
            <div>
              <p className={labelClass}>Remaining due</p>
              <p className="text-base font-semibold text-slate-900">{hasCost ? formatNpr(summary.totalDue) : '-'}</p>
            </div>
            <div>
              <p className={labelClass}>Status</p>
              <PaymentStatusBadge status={summary.paymentStatus} />
            </div>
          </div>
          {hasCost && (
            <div className="mt-4">
              <div className="mb-1 flex justify-between text-xs text-slate-500">
                <span>Payment progress</span>
                <span className="font-medium text-slate-700">{summary.progress}%</span>
              </div>
              <ProgressBar value={summary.progress} />
            </div>
          )}
          {summary.unpricedCount > 0 && hasCost && (
            <p className="mt-2 text-xs text-slate-400">{summary.unpricedCount} treatment(s) have no cost set and are not included in the cost and due figures.</p>
          )}
        </div>

        {/* Treatments */}
        <div>
          <h3 className="mb-2 text-sm font-semibold text-slate-900">Treatments</h3>
          {photoError && (
            <p className="mb-2 text-xs text-red-600" role="alert">
              {photoError}{' '}
              <button type="button" onClick={reloadPhotos} className="font-medium underline">
                Try again
              </button>
            </p>
          )}
          {treatments.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">
              No treatment added yet. Click “Add treatment” to start. You can leave the cost blank and set it later.
            </p>
          ) : (
            <ul className="space-y-3">
              {treatments.map((t) => {
                const cancelled = t.status === 'cancelled'
                return (
                  <li key={t._id} className={`rounded-lg border border-slate-200 p-4 ${cancelled ? 'bg-slate-50 opacity-70' : ''}`}>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="font-medium text-slate-900">
                          {t.title}
                          {cancelled && <span className="ml-2 rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-600">Cancelled</span>}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatBsLong(t.treatmentDate)}
                          {t.notes ? ` · ${t.notes}` : ''}
                        </p>
                        {cancelled && t.cancelReason && <p className="mt-1 text-xs text-slate-500">Reason: {t.cancelReason}</p>}
                      </div>
                      {!cancelled && <PaymentStatusBadge status={t.paymentStatus} />}
                    </div>

                    {!cancelled && (
                      <>
                        <div className="mt-3 grid grid-cols-3 gap-3 text-sm">
                          <div>
                            <p className={labelClass}>Cost</p>
                            <p className="font-medium text-slate-900">{t.totalCost == null ? 'Not set' : formatNpr(t.totalCost)}</p>
                          </div>
                          <div>
                            <p className={labelClass}>Paid</p>
                            <p className="font-medium text-slate-900">{formatNpr(t.paid)}</p>
                          </div>
                          <div>
                            <p className={labelClass}>Due</p>
                            <p className="font-medium text-slate-900">{t.due == null ? '-' : formatNpr(t.due)}</p>
                          </div>
                        </div>
                        {t.totalCost != null && (
                          <div className="mt-3">
                            <ProgressBar value={t.progress} />
                          </div>
                        )}
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button type="button" onClick={() => setModal({ type: 'payment', item: t })} className={secondaryBtn}>
                            <Wallet className="h-4 w-4" /> Add payment
                          </button>
                          <button type="button" onClick={() => setModal({ type: 'editTreatment', item: t })} className={secondaryBtn}>
                            <Pencil className="h-4 w-4" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setModal({ type: 'cancelTreatment', item: t })}
                            className="inline-flex items-center gap-2 rounded-lg border border-red-300 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                          >
                            <Ban className="h-4 w-4" /> Cancel
                          </button>
                        </div>
                      </>
                    )}

                    <TreatmentPhotos
                      patientId={patientId}
                      treatmentId={t._id}
                      photos={photos.filter((p) => p.treatment === t._id)}
                      canUpload={!cancelled}
                      onChanged={reloadPhotos}
                    />
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {/* Payment history */}
        <div>
          <h3 className="mb-2 text-sm font-semibold text-slate-900">Payment history</h3>
          {payments.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">No payments recorded yet.</p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Date</th>
                    <th className="px-3 py-2 font-semibold">Treatment</th>
                    <th className="px-3 py-2 font-semibold">Amount</th>
                    <th className="px-3 py-2 font-semibold">Method</th>
                    <th className="px-3 py-2 font-semibold">Reference</th>
                    <th className="px-3 py-2 font-semibold">Recorded by</th>
                    <th className="px-3 py-2 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.map((p) => {
                    const reversed = p.status === 'reversed'
                    return (
                      <tr key={p._id} className={reversed ? 'bg-slate-50 text-slate-400' : ''}>
                        <td className="whitespace-nowrap px-3 py-2 font-mono">{adToBs(p.paymentDate) || '-'}</td>
                        <td className="px-3 py-2">{p.treatmentTitle || '-'}</td>
                        <td className={`whitespace-nowrap px-3 py-2 font-medium ${reversed ? 'line-through' : 'text-slate-900'}`}>{formatNpr(p.amount)}</td>
                        <td className="whitespace-nowrap px-3 py-2">{p.method}</td>
                        <td className="px-3 py-2">
                          {p.reference || '-'}
                          {p.note && <span className="block text-xs text-slate-400">{p.note}</span>}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2">{p.createdBy?.name || '-'}</td>
                        <td className="px-3 py-2">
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
        </div>
      </div>

      {modal?.type === 'treatment' && <TreatmentModal patientId={patientId} onClose={closeModal} onSaved={saved} />}
      {modal?.type === 'editTreatment' && <TreatmentModal treatment={modal.item} patientId={patientId} onClose={closeModal} onSaved={saved} />}
      {modal?.type === 'payment' && (
        <PaymentModal treatments={activeTreatments} initialTreatmentId={modal.item?._id} onClose={closeModal} onSaved={saved} />
      )}
      {modal?.type === 'cancelTreatment' && (
        <ReasonModal
          title="Cancel treatment?"
          text={`“${modal.item.title}” will be marked as cancelled. It stays in the records. A treatment with payments cannot be cancelled until those payments are reversed.`}
          confirmLabel="Cancel treatment"
          onClose={closeModal}
          onSubmit={async (reason) => {
            const res = await cancelTreatment(modal.item._id, { reason })
            if (res.success) {
              toast.success(res.message || 'Treatment cancelled')
              saved()
            } else if (!res.errors?.reason) {
              toast.error(res.message || 'Could not cancel the treatment')
            }
            return res
          }}
        />
      )}
      {modal?.type === 'reversePayment' && (
        <ReasonModal
          title="Reverse this payment?"
          text={`The payment of ${formatNpr(modal.item.amount)} will be marked as reversed and will no longer count as paid. It stays visible in the history.`}
          confirmLabel="Reverse payment"
          onClose={closeModal}
          onSubmit={async (reason) => {
            const res = await reversePayment(modal.item._id, { reason })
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
    </section>
  )
}

export default PatientPayments