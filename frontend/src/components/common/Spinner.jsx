import { Loader2 } from 'lucide-react'

const Spinner = ({ label = 'Loading...', className = '' }) => (
  <div className={`flex items-center justify-center gap-2 py-10 text-slate-500 ${className}`} role="status">
    <Loader2 className="h-5 w-5 animate-spin" />
    <span className="text-sm">{label}</span>
  </div>
)

export default Spinner
