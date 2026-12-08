import { labelClass } from './formStyles.js'

// Radio-based segmented control. Uses real radio inputs, so keyboard and screen readers work natively.
// `onChange` receives the normal change event (event.target.name / .value), so it can reuse a form's handleChange.
const SegmentedControl = ({ name, label, options, value, onChange, error }) => (
  <div role="radiogroup" aria-label={label}>
    <p className={labelClass}>{label}</p>
    <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 sm:grid-cols-4">
      {options.map((o) => (
        <label key={o} className="cursor-pointer">
          <input type="radio" name={name} value={o} checked={value === o} onChange={onChange} className="peer sr-only" />
          <span className="flex min-h-[40px] items-center justify-center rounded-lg px-2 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900 peer-checked:bg-white peer-checked:text-teal-700 peer-checked:shadow-sm peer-focus-visible:ring-2 peer-focus-visible:ring-teal-500">
            {o}
          </span>
        </label>
      ))}
    </div>
    {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
  </div>
)

export default SegmentedControl