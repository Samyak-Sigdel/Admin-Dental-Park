import { useContext, useState } from 'react'
import { toast } from 'react-toastify'
import { AdminContext } from '../../context/AdminContext.jsx'
import Modal, { Field } from '../common/Modal.jsx'
import { inputClass, primaryBtn, secondaryBtn } from '../common/formStyles.js'

// Add a doctor (doctor = null) or edit one.
const DoctorFormModal = ({ doctor, onClose, onSaved }) => {
  const { addDoctor, updateDoctor } = useContext(AdminContext)
  const [form, setForm] = useState({
    name: doctor?.name || '',
    specialty: doctor?.specialty || '',
    phone: doctor?.phone || '',
    notes: doctor?.notes || '',
    isActive: doctor ? doctor.isActive : true,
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
    if (saving) return
    if (!form.name.trim()) {
      setErrors({ name: 'Doctor name is required' })
      return
    }
    setSaving(true)
    const payload = {
      name: form.name.trim(),
      specialty: form.specialty.trim(),
      phone: form.phone.trim(),
      notes: form.notes.trim(),
    }
    const res = doctor ? await updateDoctor(doctor._id, { ...payload, isActive: form.isActive }) : await addDoctor(payload)
    setSaving(false)

    if (res.success) {
      toast.success(res.message || 'Saved')
      onSaved()
    } else {
      setErrors(res.errors || {})
      toast.error(res.message || 'Could not save the doctor')
    }
  }

  return (
    <Modal title={doctor ? 'Edit doctor' : 'Add doctor'} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Field label="Doctor name" htmlFor="d-name" error={errors.name}>
          <input id="d-name" name="name" value={form.name} onChange={handleChange} className={inputClass} />
        </Field>
        <Field label="Specialty (optional)" htmlFor="d-specialty" error={errors.specialty}>
          <input
            id="d-specialty"
            name="specialty"
            value={form.specialty}
            onChange={handleChange}
            placeholder="e.g. Orthodontist, Oral Surgeon"
            className={inputClass}
          />
        </Field>
        <Field label="Phone (optional)" htmlFor="d-phone" error={errors.phone}>
          <input id="d-phone" name="phone" type="tel" value={form.phone} onChange={handleChange} className={inputClass} />
        </Field>
        <Field label="Notes (optional)" htmlFor="d-notes" error={errors.notes}>
          <textarea id="d-notes" name="notes" rows={2} value={form.notes} onChange={handleChange} className={inputClass} />
        </Field>
        {doctor && (
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
              className="h-4 w-4 rounded border-slate-300"
            />
            Active (inactive doctors cannot get new assignments)
          </label>
        )}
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

export default DoctorFormModal