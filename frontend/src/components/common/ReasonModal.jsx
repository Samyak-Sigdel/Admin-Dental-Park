import { useState } from 'react'
import Modal, { Field } from './Modal.jsx'
import { inputClass, secondaryBtn } from './formStyles.js'

// Asks for a reason, then calls onSubmit(reason). onSubmit must return the API result { success, message, errors }.
const ReasonModal = ({ title, text, confirmLabel, onClose, onSubmit }) => {
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (saving) return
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

export default ReasonModal