import { bsToAdIso, maskBsInput } from '../../utils/nepaliDate.js'

// A text box for a Nepali (BS) date. The user types digits and the dashes are added automatically.
// onChange receives the formatted text (for example "2083-08-15"), not the event.
// With showAd, the matching English date appears under the box once the date is valid.
const BsDateInput = ({ id, name, value, onChange, className = '', showAd = false, ...rest }) => {
  const ad = showAd && value ? bsToAdIso(value) : null

  return (
    <>
      <input
        id={id}
        name={name}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        maxLength={10}
        placeholder="YYYY-MM-DD"
        value={value}
        onChange={(e) => onChange(maskBsInput(e.target.value))}
        className={className}
        {...rest}
      />
      {showAd && ad && <p className="mt-1 text-xs text-slate-500">English date (AD): {ad}</p>}
    </>
  )
}

export default BsDateInput