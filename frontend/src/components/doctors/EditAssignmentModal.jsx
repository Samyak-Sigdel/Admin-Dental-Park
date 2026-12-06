import { useContext, useState } from 'react'
import { toast } from 'react-toastify'
import { AdminContext } from '../../context/AdminContext.jsx'
import Modal, { Field } from '../common/Modal.jsx'
import { inputClass, primaryBtn, secondaryBtn } from '../common/formStyles.js'
import { AMOUNT_PATTERN, formatNpr } from '../../utils/money.js'

// Change the agreed amount and note of a doctor assignment.
const EditAssignmentModal = ({ assignment, onClose, onSaved }) => {
  const { updateDoctorAssignment } = useContext(AdminContext)
  const [form, setForm] = useState({ agreedAmount: String(assignment.agreedAmount), note: assignment.note || '' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
    if (errors[name]) setErrors((er) => ({ ...er, [name]: '' }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (saving) return
    if (!AMOUNT_PATTERN.test(form.agreedAmount.trim()) || Number(form.agreedAmount) <= 0) {
      setErrors({ agreedAmount: 'Enter a valid amount above 0 (up to 2 decimals)' })
      return
    }
    setSaving(true)
    const res = await updateDoctorAssignment(assignment._id, { agreedAmount: form.agreedAmount.trim(), note: form.note.trim() })
    setSaving(false)
    if (res.success) {
      toast.success(res.message || 'Saved')
      onSaved()
    } else {
      setErrors(res.errors || {})
      toast.error(res.message || 'Could not save')
    }
  }

  return (
    <Modal title="Edit doctor assignment" onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <p className="text-xs text-slate-500">Already paid to the doctor: {formatNpr(assignment.paid)}. The agreed amount cannot be lower than this.</p>
        <Field label="Agreed amount (NPR)" htmlFor="ea-amount" error={errors.agreedAmount}>
          <input id="ea-amount" name="agreedAmount" inputMode="decimal" value={form.agreedAmount} onChange={handleChange} className={inputClass} />
        </Field>
        <Field label="Note (optional)" htmlFor="ea-note" error={errors.note}>
          <textarea id="ea-note" name="note" rows={2} value={form.note} onChange={handleChange} className={inputClass} />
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

export default EditAssignmentModal