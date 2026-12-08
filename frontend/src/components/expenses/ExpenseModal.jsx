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
import { AMOUNT_PATTERN } from '../../utils/money.js'
import { makeKey } from '../../utils/idempotency.js'

const METHODS = ['Cash', 'Bank Transfer', 'Cheque', 'Other']
const NEW_CATEGORY = '__new__'

// categories = ready-made ones plus any custom ones used before (loaded by the Expenses page)
const ExpenseModal = ({ categories, onClose, onSaved }) => {
  const { addExpense } = useContext(AdminContext)
  const [idempotencyKey] = useState(makeKey)
  const [form, setForm] = useState({
    category: categories[0] || NEW_CATEGORY,
    newCategory: '',
    amount: '',
    expenseDate: todayBs(),
    payee: '',
    method: 'Cash',
    reference: '',
    note: '',
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const isNew = form.category === NEW_CATEGORY

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
    if (errors[name]) setErrors((er) => ({ ...er, [name]: '' }))
    if (name === 'newCategory' && errors.category) setErrors((er) => ({ ...er, category: '' }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (saving) return
    const found = {}
    const categoryText = isNew ? form.newCategory.replace(/\s+/g, ' ').trim() : form.category
    if (!categoryText) found.category = 'Select a category or type your own'
    else if (categoryText.length < 2) found.category = 'Category is too short (at least 2 characters)'
    else if (categoryText.length > 40) found.category = 'Category is too long (max 40 characters)'
    const amount = form.amount.trim()
    if (!AMOUNT_PATTERN.test(amount) || Number(amount) <= 0) found.amount = 'Enter a valid amount above 0 (up to 2 decimals)'
    const ad = bsToAdIso(form.expenseDate)
    if (!ad) found.expenseDate = 'Enter a valid Nepali date as YYYY-MM-DD'
    if (Object.keys(found).length) {
      setErrors(found)
      return
    }

    setSaving(true)
    const res = await addExpense({
      category: categoryText,
      amount,
      expenseDate: ad,
      payee: form.payee.trim(),
      method: form.method,
      reference: form.reference.trim(),
      note: form.note.trim(),
      idempotencyKey,
    })
    setSaving(false)

    if (res.success) {
      toast.success(res.message || 'Expense recorded')
      onSaved()
    } else {
      setErrors(res.errors || {})
      toast.error(res.message || 'Could not record the expense')
    }
  }

  return (
    <Modal title="Add expense" onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Amount (NPR)" htmlFor="ex-amount" error={errors.amount}>
            <AmountInput id="ex-amount" name="amount" value={form.amount} onChange={handleChange} placeholder="e.g. 25000" />
          </Field>
          <Field label="Date (B.S.)" htmlFor="ex-date" error={errors.expenseDate}>
            <BsDateInput
              id="ex-date"
              name="expenseDate"
              value={form.expenseDate}
              onChange={(v) => {
                setForm((f) => ({ ...f, expenseDate: v }))
                if (errors.expenseDate) setErrors((er) => ({ ...er, expenseDate: '' }))
              }}
              className={inputClass}
              showAd
            />
          </Field>
        </div>

        <Field label="Category" htmlFor="ex-category" error={errors.category}>
          <select id="ex-category" name="category" value={form.category} onChange={handleChange} className={inputClass}>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
            <option value={NEW_CATEGORY}>+ Add new category…</option>
          </select>
          {isNew && (
            <input
              id="ex-new-category"
              name="newCategory"
              value={form.newCategory}
              onChange={handleChange}
              placeholder="Type your own category, e.g. Food"
              maxLength={40}
              autoFocus
              aria-label="New category name"
              className={`${inputClass} mt-2`}
            />
          )}
        </Field>

        <Field label="Paid to (optional)" htmlFor="ex-payee" error={errors.payee}>
          <input id="ex-payee" name="payee" value={form.payee} onChange={handleChange} placeholder="Person or company paid" className={inputClass} />
        </Field>

        <SegmentedControl name="method" label="Method" options={METHODS} value={form.method} onChange={handleChange} error={errors.method} />

        <Field label="Reference (optional)" htmlFor="ex-ref" error={errors.reference}>
          <input id="ex-ref" name="reference" value={form.reference} onChange={handleChange} placeholder="Bill / voucher no." className={inputClass} />
        </Field>

        <Field label="Note (optional)" htmlFor="ex-note" error={errors.note}>
          <textarea id="ex-note" name="note" rows={2} value={form.note} onChange={handleChange} className={inputClass} />
        </Field>

        <ModalFooter onCancel={onClose} saving={saving} submitLabel="Save expense" />
      </form>
    </Modal>
  )
}

export default ExpenseModal