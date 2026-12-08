import { useEffect, useId, useRef, useState } from 'react'
import { formatNpr } from '../../utils/money.js'

export const compact = (n) => {
  const a = Math.abs(n)
  const f = (v) => Number(v.toFixed(1))
  if (a >= 10000000) return `${f(n / 10000000)}Cr`
  if (a >= 100000) return `${f(n / 100000)}L`
  if (a >= 1000) return `${f(n / 1000)}k`
  return String(Math.round(n))
}

// Width of an element, so the SVG is drawn at real pixel size (no stretched text or dots)
const useWidth = () => {
  const ref = useRef(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  return [ref, width]
}

// One measure over time. variant: 'area' (smooth), 'stem' (lollipop) or 'step'.
// points: [{ short, label, value, future }]
export const SeriesChart = ({ points, color, variant = 'area', height = 180, dark = false, name }) => {
  const [ref, width] = useWidth()
  const gradient = useId()
  const [picked, setPicked] = useState(null)

  const shown = points.map((p, i) => ({ ...p, i })).filter((p) => !p.future)
  const active = points[picked] && !points[picked].future ? points[picked] : shown.at(-1)
  const activeIndex = points.indexOf(active)

  const high = Math.max(0, ...shown.map((p) => p.value))
  const low = Math.min(0, ...shown.map((p) => p.value))
  const span = high - low || 1
  const top = 10
  const bottom = height - 10
  const slot = width / points.length
  const x = (i) => slot * i + slot / 2
  const y = (v) => top + ((high - v) / span) * (bottom - top)
  const zero = y(0)

  const line = shown
    .map((p, n) => {
      if (n === 0) return `M${x(p.i)},${y(p.value)}`
      const from = shown[n - 1]
      const mid = (x(from.i) + x(p.i)) / 2
      if (variant === 'step') return `H${mid}V${y(p.value)}H${x(p.i)}`
      return `C${mid},${y(from.value)} ${mid},${y(p.value)} ${x(p.i)},${y(p.value)}`
    })
    .join('')
  const area = shown.length > 1 ? `${line}L${x(shown.at(-1).i)},${zero}L${x(shown[0].i)},${zero}Z` : ''

  const muted = dark ? 'text-slate-400' : 'text-slate-500'
  const strong = dark ? 'text-white' : 'text-slate-900'
  const grid = dark ? 'rgba(255,255,255,0.12)' : '#e2e8f0'
  const surface = dark ? '#0f172a' : '#ffffff'
  const crowded = points.length > 7

  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3" aria-live="polite">
        <p className={`text-xs font-medium ${muted}`}>{active?.label}</p>
        <p className={`text-sm font-semibold tabular-nums ${strong}`}>{active ? formatNpr(active.value) : ''}</p>
      </div>
      <div ref={ref} className="relative" style={{ height }}>
        {width > 0 && (
          <svg width={width} height={height} className="block" role="img" aria-label={`${name} over time`}>
            <defs>
              <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={color} stopOpacity="0.28" />
                <stop offset="1" stopColor={color} stopOpacity="0.02" />
              </linearGradient>
            </defs>
            {[top, (top + bottom) / 2].map((g) => (
              <line key={g} x1="0" x2={width} y1={g} y2={g} stroke={grid} strokeDasharray="3 5" />
            ))}
            <line x1="0" x2={width} y1={zero} y2={zero} stroke={grid} />
            {activeIndex >= 0 && <line x1={x(activeIndex)} x2={x(activeIndex)} y1={top} y2={bottom} stroke={color} strokeOpacity="0.35" />}

            {variant === 'stem' ? (
              shown.map((p) => (
                <g key={p.i}>
                  <line x1={x(p.i)} x2={x(p.i)} y1={zero} y2={y(p.value)} stroke={color} strokeWidth="2" strokeLinecap="round" />
                  <circle cx={x(p.i)} cy={y(p.value)} r={p.i === activeIndex ? 7 : 4.5} fill={color} stroke={surface} strokeWidth="2" />
                </g>
              ))
            ) : (
              <>
                {area && <path d={area} fill={`url(#${gradient})`} />}
                <path d={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
                {active && <circle cx={x(activeIndex)} cy={y(active.value)} r="5.5" fill={color} stroke={surface} strokeWidth="2.5" />}
              </>
            )}
          </svg>
        )}
        <span className={`pointer-events-none absolute right-0 top-0 -translate-y-1 text-[10px] ${muted}`}>{high > 0 ? compact(high) : ''}</span>
        {/* Large invisible touch targets, one per point */}
        <div className="absolute inset-0 flex">
          {points.map((p, i) => (
            <button
              key={p.label}
              type="button"
              disabled={p.future}
              onClick={() => setPicked(i)}
              onMouseEnter={() => setPicked(i)}
              onFocus={() => setPicked(i)}
              aria-label={`${p.label}: ${formatNpr(p.value)}`}
              className="h-full min-w-0 flex-1 rounded focus-visible:outline-2 focus-visible:outline-teal-500"
            />
          ))}
        </div>
      </div>
      <div className="mt-1 flex">
        {points.map((p, i) => (
          <span key={p.label} className={`min-w-0 flex-1 text-center text-[11px] ${i === activeIndex ? `font-semibold ${strong}` : muted}`}>
            {/* On narrow screens with 12 months, name every second month so labels stay readable */}
            {crowded && width < 420 && i % 2 ? '' : p.short}
          </span>
        ))}
      </div>
    </div>
  )
}

// Share of a total. items: [{ name, value }] sorted largest first. shades: darkest first.
export const Donut = ({ items, shades, caption }) => {
  const [picked, setPicked] = useState(null)
  const total = items.reduce((s, i) => s + i.value, 0)
  const share = (v) => (total > 0 ? (v / total) * 100 : 0)
  const colorAt = (i) => shades[Math.min(i, shades.length - 1)]

  // Small categories are drawn as one slice; the list below still names every one
  const limit = shades.length - 1
  const slices = items.length > shades.length
    ? [...items.slice(0, limit), { name: 'Others', value: items.slice(limit).reduce((s, i) => s + i.value, 0) }]
    : items
  const gap = slices.length > 1 ? 0.8 : 0
  const active = picked === null ? null : items[picked]

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative h-40 w-40">
        <svg viewBox="0 0 42 42" className="h-full w-full -rotate-90" aria-hidden="true">
          {slices.map((s, i) => {
            const offset = slices.slice(0, i).reduce((sum, p) => sum + share(p.value), 0)
            return (
              <circle
                key={s.name}
                cx="21"
                cy="21"
                r="15.9155"
                fill="none"
                stroke={colorAt(i)}
                strokeWidth="5"
                strokeDasharray={`${Math.max(0.4, share(s.value) - gap)} 100`}
                strokeDashoffset={-offset}
              />
            )
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
          <span className="text-xl font-bold tabular-nums text-slate-900">
            {active ? `${Math.round(share(active.value))}%` : compact(total)}
          </span>
          <span className="w-full truncate text-xs text-slate-500">{active ? active.name : caption}</span>
        </div>
      </div>
      <ul className="w-full">
        {items.map((item, i) => (
          <li key={item.name}>
            <button
              type="button"
              onClick={() => setPicked(picked === i ? null : i)}
              aria-pressed={picked === i}
              className={`flex min-h-10 w-full items-center gap-2 rounded-lg px-2 text-left text-sm focus-visible:outline-2 focus-visible:outline-teal-500 ${
                picked === i ? 'bg-slate-100' : 'hover:bg-slate-50'
              }`}
            >
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: colorAt(i) }} />
              <span className="min-w-0 flex-1 truncate text-slate-600">{item.name}</span>
              <span className="font-semibold tabular-nums text-slate-900">{formatNpr(item.value)}</span>
              <span className="w-9 text-right text-xs text-slate-500">{Math.round(share(item.value))}%</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}