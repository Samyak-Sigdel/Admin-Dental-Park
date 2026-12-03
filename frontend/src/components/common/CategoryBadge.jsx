// Full class names are written out so Tailwind can detect them at build time.
const STYLES = {
  Regular: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  Ortho: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  Surgery: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  Prostho: 'bg-violet-50 text-violet-700 ring-violet-600/20',
}

const CategoryBadge = ({ category }) => (
  <span
    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
      STYLES[category] || 'bg-slate-50 text-slate-700 ring-slate-600/20'
    }`}
  >
    {category}
  </span>
)

export default CategoryBadge
