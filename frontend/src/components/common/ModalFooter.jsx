import { primaryBtn, secondaryBtn } from './formStyles.js'

// Shared action row for modal forms.
// Mobile: full-width stacked buttons, primary action on top (thumb reach). Desktop: right-aligned row.
const ModalFooter = ({ onCancel, saving = false, submitLabel, savingLabel = 'Saving...', cancelLabel = 'Cancel' }) => (
  <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
    <button
      type="button"
      onClick={onCancel}
      disabled={saving}
      className={`${secondaryBtn} min-h-[44px] w-full justify-center sm:min-h-0 sm:w-auto`}
    >
      {cancelLabel}
    </button>
    <button type="submit" disabled={saving} className={`${primaryBtn} min-h-[44px] w-full justify-center sm:min-h-0 sm:w-auto`}>
      {saving ? savingLabel : submitLabel}
    </button>
  </div>
)

export default ModalFooter