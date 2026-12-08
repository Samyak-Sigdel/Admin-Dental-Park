import { useCallback, useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'

// ---------- Shared classes ----------
export const inputClass =
  'block w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 sm:text-sm'
export const labelClass = 'mb-1.5 block text-sm font-medium text-slate-700'

const btn =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-[40px]'
export const btnPrimary = `${btn} bg-teal-600 text-white hover:bg-teal-700 active:bg-teal-800`
export const btnSecondary = `${btn} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 active:bg-slate-100`
export const btnDanger = `${btn} bg-red-600 text-white hover:bg-red-700 active:bg-red-800`
export const btnDangerOutline = `${btn} border border-red-200 bg-white text-red-600 hover:bg-red-50 active:bg-red-100`

export const iconBtn =
  'inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 active:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 disabled:cursor-not-allowed disabled:opacity-40'

// ---------- Small pieces ----------
export const Field = ({ label, htmlFor, error, hint, children }) => (
  <div>
    <label htmlFor={htmlFor} className={labelClass}>
      {label}
    </label>
    {children}
    {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
  </div>
)

export const initialsOf = (name) =>
  String(name || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('') || '?'

export const Avatar = ({ name, className = 'h-11 w-11 text-sm' }) => (
  <span className={`flex shrink-0 items-center justify-center rounded-full bg-teal-100 font-semibold text-teal-800 ${className}`} aria-hidden="true">
    {initialsOf(name)}
  </span>
)

// ---------- Dialog ----------
// Phones: a bottom sheet that slides up. Larger screens: a centred card that fades and scales in.
// Never taller than the screen: header and footer stay fixed, only the middle scrolls.
// title / badge / footer / children can be a function receiving { close } - close() plays the exit animation first.
export const CalendarDialog = ({ title, badge, onClose, footer, children, size = 'md' }) => {
  const [visible, setVisible] = useState(false)
  const closing = useRef(false)
  const panel = useRef(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const id = requestAnimationFrame(() => setVisible(true))
    panel.current?.focus()
    return () => cancelAnimationFrame(id)
  }, [])

  const close = useCallback(() => {
    if (closing.current) return
    closing.current = true
    setVisible(false)
    setTimeout(() => onCloseRef.current?.(), 200)
  }, [])

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && close()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [close])

  const resolve = (x) => (typeof x === 'function' ? x({ close }) : x)
  const footerNode = resolve(footer)
  const width = size === 'lg' ? 'sm:max-w-2xl' : 'sm:max-w-lg'

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="calendar-dialog-title">
      <div
        onClick={close}
        className={`absolute inset-0 bg-slate-900/50 backdrop-blur-[2px] transition-opacity duration-200 ${visible ? 'opacity-100' : 'opacity-0'}`}
      />
      <div className="pointer-events-none absolute inset-0 flex items-end justify-center sm:items-center sm:p-6">
        <div
          ref={panel}
          tabIndex={-1}
          className={`pointer-events-auto flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl outline-none transition-all duration-200 ease-out sm:max-h-[88vh] sm:rounded-2xl ${width} ${
            visible ? 'translate-y-0 opacity-100 sm:scale-100' : 'translate-y-full opacity-0 sm:translate-y-3 sm:scale-95'
          }`}
        >
          <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-slate-200 sm:hidden" aria-hidden="true" />
          <div className="flex shrink-0 items-start justify-between gap-3 px-5 pb-3 pt-3 sm:pt-5">
            <div className="min-w-0">
              <h2 id="calendar-dialog-title" className="text-lg font-semibold leading-snug text-slate-900">
                {resolve(title)}
              </h2>
              {badge && <div className="mt-1.5">{resolve(badge)}</div>}
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="-mr-1.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-slate-100 px-5 py-4">{resolve(children)}</div>

          {footerNode && (
            <div className="shrink-0 border-t border-slate-100 bg-white px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{footerNode}</div>
          )}
        </div>
      </div>
    </div>
  )
}