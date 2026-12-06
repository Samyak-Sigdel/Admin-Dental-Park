import { useContext, useState } from 'react'
import { toast } from 'react-toastify'
import { AdminContext } from '../../context/AdminContext.jsx'
import Modal, { Field } from '../common/Modal.jsx'
import BsDateInput from '../common/BsDateInput.jsx'
import { inputClass, primaryBtn, secondaryBtn } from '../common/formStyles.js'
import { bsToAdIso, todayBs } from '../../utils/nepaliDate.js'
import { AMOUNT_PATTERN, formatNpr } from '../../utils/money.js'
import { makeKey } from '../../utils/idempotency.js'

const METHODS = ['Cash', 'Bank Transfer', 'Cheque', 'Other']

const DoctorPaymentModal = ({ options, initialId, onClose, onSaved }) => {
  const { addDoctorPayment } = useContext(AdminContext)
  const [idempotencyKey] = useState(makeKey)
  const [form, setForm] = useState({
    assignmentId: initialId || options[0]?._id || '',
    amount: '',
    paymentDate: todayBs(),
    method: 'Cash',
    reference: '',
    note: '',
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const selected = options.find((o) => o._id === form.assignmentId)

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
    if (errors[name]) setErrors((er) => ({ ...er, [name]: '' }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (saving) return
    const found = {}
    if (!form.assignmentId) found.assignmentId = 'Select an assignment'
    const amount = form.amount.trim()
    if (!AMOUNT_PATTERN.test(amount) || Number(amount) <= 0) found.amount = 'Enter a valid amount above 0 (up to 2 decimals)'
    else if (selected && Number(amount) > selected.payable) {
      found.amount = selected.payable === 0 ? 'This assignment is already fully paid' : `Amount is more than the remaining payable of ${formatNpr(selected.payable)}`
    }
    const ad = bsToAdIso(form.paymentDate)
    if (!ad) found.paymentDate = 'Enter a valid Nepali date as YYYY-MM-DD'
    if (Object.keys(found).length) {
      setErrors(found)
      return
    }

    setSaving(true)
    const res = await addDoctorPayment({
      assignmentId: form.assignmentId,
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
    <Modal title="Pay doctor" onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Field label="Assignment" htmlFor="dp-assignment" error={errors.assignmentId}>
          <select id="dp-assignment" name="assignmentId" value={form.assignmentId} onChange={handleChange} className={inputClass}>
            {options.map((o) => (
              <option key={o._id} value={o._id}>
                {o.label}
              </option>
            ))}
          </select>
          {selected && (
            <p className="mt-1 text-xs text-slate-500">
              Agreed {formatNpr(selected.agreedAmount)} · Paid {formatNpr(selected.paid)} · Payable {formatNpr(selected.payable)}
            </p>
          )}
        </Field>

        <Field label="Amount (NPR)" htmlFor="dp-amount" error={errors.amount}>
          <input id="dp-amount" name="amount" inputMode="decimal" value={form.amount} onChange={handleChange} placeholder="e.g. 10000" className={inputClass} />
          {selected && selected.payable > 0 && (
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, amount: String(selected.payable) }))}
              className="mt-1 text-xs font-medium text-teal-700 hover:underline"
            >
              Fill the full payable amount ({formatNpr(selected.payable)})
            </button>
          )}
        </Field>

        <Field label="Payment date (B.S.)" htmlFor="dp-date" error={errors.paymentDate}>
          <BsDateInput
            id="dp-date"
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
          <Field label="Method" htmlFor="dp-method" error={errors.method}>
            <select id="dp-method" name="method" value={form.method} onChange={handleChange} className={inputClass}>
              {METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Reference (optional)" htmlFor="dp-ref" error={errors.reference}>
            <input id="dp-ref" name="reference" value={form.reference} onChange={handleChange} placeholder="Voucher / cheque no." className={inputClass} />
          </Field>
        </div>

        <Field label="Note (optional)" htmlFor="dp-note" error={errors.note}>
          <textarea id="dp-note" name="note" rows={2} value={form.note} onChange={handleChange} className={inputClass} />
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

export default DoctorPaymentModal