import { useContext, useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { BarChart3, CalendarDays, FileText, LayoutDashboard, LogOut, Menu, Receipt, Smile, Stethoscope, UserPlus, Users, X } from 'lucide-react'
import { AdminContext } from '../../context/AdminContext.jsx'

const NAV_GROUPS = [
  { label: 'Overview', items: [{ to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true }] },
  {
    label: 'Clinic',
    items: [
      { to: '/patients', label: 'Patients', icon: Users, end: true },
      { to: '/patients/add', label: 'Add Patient', icon: UserPlus, end: true },
      { to: '/calendar', label: 'Calendar', icon: CalendarDays, end: false },
    ],
  },
  {
    label: 'Finance',
    items: [
      { to: '/doctors', label: 'Doctor Payments', icon: Stethoscope, end: false },
      { to: '/expenses', label: 'Expenses', icon: Receipt, end: false },
      { to: '/accounting', label: 'Accounting', icon: BarChart3, end: false },
      { to: '/reports', label: 'Reports', icon: FileText, end: false },
    ],
  },
]

// The four everyday destinations live in the mobile bottom bar; "More" opens the full menu.
const TAB_ITEMS = [
  { to: '/', label: 'Home', icon: LayoutDashboard, end: true },
  { to: '/patients', label: 'Patients', icon: Users, end: true },
  { to: '/patients/add', label: 'Add', icon: UserPlus, end: true },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays, end: false },
]

const AdminLayout = () => {
  const { admin, logout } = useContext(AdminContext)
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const initial = (admin?.name || 'A').trim().charAt(0).toUpperCase()

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  // Close the mobile menu with Escape and stop the page behind it from scrolling.
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open])

  const linkClass = ({ isActive }) =>
    `flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors md:min-h-[40px] ${
      isActive ? 'bg-teal-600 text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
    }`

  const tabClass = ({ isActive }) =>
    `flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium transition-colors ${
      isActive ? 'text-teal-700' : 'text-slate-500 hover:text-slate-800'
    }`

  return (
    <div className="min-h-screen bg-slate-50">
      {open && <div className="fixed inset-0 z-40 bg-slate-900/50 md:hidden" onClick={() => setOpen(false)} aria-hidden="true" />}

      {/* Sidebar (desktop) / menu drawer (mobile) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col bg-slate-900 transition-transform duration-200 md:w-64 md:max-w-none md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-14 shrink-0 items-center justify-between px-4 md:h-16">
          <div className="flex items-center gap-2 text-white">
            <Smile className="h-7 w-7 text-teal-400" />
            <span className="text-lg font-semibold">Dental Park</span>
          </div>
          <button
            className="-mr-2 flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800 md:hidden"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-2" aria-label="Main">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="px-3 pb-1 text-xs font-medium text-slate-500">{group.label}</p>
              <div className="space-y-0.5">
                {group.items.map(({ to, label, icon: Icon, end }) => (
                  <NavLink key={to} to={to} end={end} className={linkClass} onClick={() => setOpen(false)}>
                    <Icon className="h-5 w-5 shrink-0" />
                    {label}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-slate-800 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="mb-2 flex items-center gap-3 px-2 md:hidden">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-600 text-sm font-semibold text-white">{initial}</span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-white">{admin?.name || 'Admin'}</p>
              {admin?.email && <p className="truncate text-xs text-slate-400">{admin.email}</p>}
            </div>
          </div>
          <button onClick={handleLogout} className={`${linkClass({ isActive: false })} w-full`}>
            <LogOut className="h-5 w-5 shrink-0" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="md:pl-64">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 md:h-16 md:px-6">
          <div className="flex items-center gap-2 md:hidden">
            <Smile className="h-6 w-6 text-teal-600" />
            <span className="text-base font-semibold text-slate-900">Dental Park</span>
          </div>
          <p className="hidden text-sm font-medium text-slate-500 md:block">Admin Management System</p>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-medium leading-tight text-slate-800">{admin?.name || 'Admin'}</p>
              {admin?.email && <p className="text-xs text-slate-500">{admin.email}</p>}
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-50 text-sm font-semibold text-teal-700 md:hidden">{initial}</span>
            <button
              onClick={handleLogout}
              className="hidden items-center gap-2 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 md:inline-flex"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </header>

        <main className="p-4 pb-24 sm:p-6 sm:pb-28 md:pb-6">
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom bar */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] md:hidden"
        aria-label="Quick navigation"
      >
        {TAB_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={tabClass}>
            <Icon className="h-5 w-5" />
            {label}
          </NavLink>
        ))}
        <button type="button" onClick={() => setOpen(true)} className="flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium text-slate-500 hover:text-slate-800">
          <Menu className="h-5 w-5" />
          More
        </button>
      </nav>
    </div>
  )
}

export default AdminLayout