import { useContext, useState } from 'react'
import { toast } from 'react-toastify'
import { AdminContext } from '../../context/AdminContext.jsx'
import Modal, { Field } from '../common/Modal.jsx'
import BsDateInput from '../common/BsDateInput.jsx'
import AmountInput from '../common/AmountInput.jsx'
import ModalFooter from '../common/ModalFooter.jsx'
import SegmentedControl from '../common/SegmentedControl.jsx'
import { inputClass } from '../common/formStyles.js'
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
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <Field label="Assignment" htmlFor="dp-assignment" error={errors.assignmentId}>
          <select id="dp-assignment" name="assignmentId" value={form.assignmentId} onChange={handleChange} className={inputClass}>
            {options.map((o) => (
              <option key={o._id} value={o._id}>
                {o.label}
              </option>
            ))}
          </select>
        </Field>

        {selected && (
          <dl className="grid grid-cols-3 divide-x divide-slate-200 rounded-xl bg-slate-50 py-3 text-center">
            <div className="px-2">
              <dt className="text-xs text-slate-500">Agreed</dt>
              <dd className="mt-0.5 text-sm font-semibold tabular-nums text-slate-900">{formatNpr(selected.agreedAmount)}</dd>
            </div>
            <div className="px-2">
              <dt className="text-xs text-slate-500">Paid</dt>
              <dd className="mt-0.5 text-sm font-semibold tabular-nums text-slate-900">{formatNpr(selected.paid)}</dd>
            </div>
            <div className="px-2">
              <dt className="text-xs text-slate-500">Payable</dt>
              <dd className="mt-0.5 text-sm font-semibold tabular-nums text-teal-700">{formatNpr(selected.payable)}</dd>
            </div>
          </dl>
        )}

        <Field label="Amount (NPR)" htmlFor="dp-amount" error={errors.amount}>
          <AmountInput id="dp-amount" name="amount" value={form.amount} onChange={handleChange} placeholder="e.g. 10000" />
          {selected && selected.payable > 0 && (
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, amount: String(selected.payable) }))}
              className="mt-2 inline-flex min-h-[36px] items-center rounded-full bg-teal-50 px-3 text-xs font-medium text-teal-700 hover:bg-teal-100"
            >
              Pay full {formatNpr(selected.payable)}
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

        <SegmentedControl name="method" label="Method" options={METHODS} value={form.method} onChange={handleChange} error={errors.method} />

        <Field label="Reference (optional)" htmlFor="dp-ref" error={errors.reference}>
          <input id="dp-ref" name="reference" value={form.reference} onChange={handleChange} placeholder="Voucher / cheque no." className={inputClass} />
        </Field>

        <Field label="Note (optional)" htmlFor="dp-note" error={errors.note}>
          <textarea id="dp-note" name="note" rows={2} value={form.note} onChange={handleChange} className={inputClass} />
        </Field>

        <ModalFooter onCancel={onClose} saving={saving} submitLabel="Record payment" />
      </form>
    </Modal>
  )
}

export default DoctorPaymentModal