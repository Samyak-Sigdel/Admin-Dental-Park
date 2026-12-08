import { useContext, useState } from 'react'
import { toast } from 'react-toastify'
import { AdminContext } from '../../context/AdminContext.jsx'
import Modal, { Field } from '../common/Modal.jsx'
import ModalFooter from '../common/ModalFooter.jsx'
import { inputClass } from '../common/formStyles.js'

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
          <input id="d-name" name="name" value={form.name} onChange={handleChange} autoComplete="off" className={inputClass} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Specialty (optional)" htmlFor="d-specialty" error={errors.specialty}>
            <input
              id="d-specialty"
              name="specialty"
              value={form.specialty}
              onChange={handleChange}
              placeholder="e.g. Orthodontist"
              className={inputClass}
            />
          </Field>
          <Field label="Phone (optional)" htmlFor="d-phone" error={errors.phone}>
            <input id="d-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={handleChange} className={inputClass} />
          </Field>
        </div>

        <Field label="Notes (optional)" htmlFor="d-notes" error={errors.notes}>
          <textarea id="d-notes" name="notes" rows={2} value={form.notes} onChange={handleChange} className={inputClass} />
        </Field>

        {doctor && (
          <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 p-3">
            <div className="min-w-0">
              <p id="d-active-label" className="text-sm font-medium text-slate-900">
                Active
              </p>
              <p className="text-xs text-slate-500">Inactive doctors cannot get new assignments.</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={form.isActive}
              aria-labelledby="d-active-label"
              onClick={() => setForm((f) => ({ ...f, isActive: !f.isActive }))}
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 ${
                form.isActive ? 'bg-teal-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`absolute left-0.5 top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
                  form.isActive ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        )}

        <ModalFooter onCancel={onClose} saving={saving} submitLabel="Save doctor" />
      </form>
    </Modal>
  )
}

export default DoctorFormModal