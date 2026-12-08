import { inputClass } from './formStyles.js'

// Money input with a fixed "NPR" prefix and a numeric keyboard on mobile.
const AmountInput = ({ className = '', ...props }) => (
  <div className="relative">
    <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-sm font-medium text-slate-400">NPR</span>
    <input {...props} inputMode="decimal" autoComplete="off" className={`${inputClass} pl-12 tabular-nums ${className}`} />
  </div>
)

export default AmountInput