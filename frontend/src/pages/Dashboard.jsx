import { useContext, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BarChart3, ChevronRight, UserPlus, Users } from 'lucide-react'
import { AdminContext } from '../context/AdminContext.jsx'
import { BS_MONTHS, bsPeriodToAdRange, todayBs } from '../utils/nepaliDate.js'
import { formatNpr } from '../utils/money.js'

const Dashboard = () => {
  const { admin, getPatients, getAccountingDashboard } = useContext(AdminContext)
  const [total, setTotal] = useState(null)
  const [accounting, setAccounting] = useState(null)

  const [bsYear, bsMonth] = (todayBs() || '').split('-')
  const monthLabel = bsMonth ? `${BS_MONTHS[Number(bsMonth) - 1]} ${bsYear}` : 'This month'

  useEffect(() => {
    let ignore = false
    const load = async () => {
      const res = await getPatients({ limit: 1 })
      if (!ignore && res.success) setTotal(res.pagination.total)
    }
    load()
    return () => {
      ignore = true
    }
  }, [getPatients])

  useEffect(() => {
    let ignore = false
    const load = async () => {
      const range = bsYear ? bsPeriodToAdRange(bsYear, bsMonth) : null
      const res = await getAccountingDashboard(range ? { from: range.from, to: range.to } : {})
      if (!ignore && res.success) setAccounting(res)
    }
    load()
    return () => {
      ignore = true
    }
  }, [getAccountingDashboard, bsYear, bsMonth])

  const card =
    'group flex min-h-[64px] items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-colors hover:border-teal-300 hover:bg-slate-50/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 active:bg-slate-100 sm:gap-4 sm:p-5'
  const box = 'min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5'
  const money = (value) => (accounting ? formatNpr(value) : '-')

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 sm:space-y-8">
      {/* Welcome */}
      <div>
        <h1 className="break-words text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
          Welcome back{admin?.name ? `, ${admin.name}` : ''}
        </h1>
        <p className="mt-1 text-sm text-slate-500">Manage Dental Park patient records and accounts from here.</p>
      </div>

      {/* Patients: total + quick actions. Actions are full-width 64px rows on phones. */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        <div className={`${box} flex items-center justify-between gap-4 sm:col-span-2 sm:block lg:col-span-1`}>
          <p className="text-sm text-slate-500">Total patients</p>
          <p className="text-3xl font-semibold tabular-nums text-slate-900 sm:mt-2">{total === null ? '-' : total}</p>
        </div>

        <Link to="/patients" className={card}>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600 ring-1 ring-teal-100">
            <Users className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-medium text-slate-900">Patient List</span>
            <span className="block text-sm text-slate-500">Search and filter records</span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 transition-colors group-hover:text-teal-600" />
        </Link>

        <Link to="/patients/add" className={card}>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600 ring-1 ring-sky-100">
            <UserPlus className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-medium text-slate-900">Add Patient</span>
            <span className="block text-sm text-slate-500">Register a new patient</span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 transition-colors group-hover:text-teal-600" />
        </Link>
      </div>

      {/* This month */}
      <section>
        <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-semibold text-slate-900 sm:text-lg">This month · {monthLabel}</h2>
          <Link
            to="/accounting"
            className="inline-flex min-h-[44px] items-center gap-1.5 self-start text-sm font-medium text-teal-700 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 sm:min-h-0 sm:self-auto"
          >
            <BarChart3 className="h-4 w-4" /> Full accounting dashboard
          </Link>
        </div>

        {/* Net profit is the headline figure, so it leads on phones and returns to its place on laptops */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <div className={box}>
            <p className="text-sm text-slate-500">Income received</p>
            <p className="mt-1 break-words text-lg font-semibold tabular-nums text-slate-900 sm:mt-2 sm:text-xl">
              {money(accounting?.totals.income)}
            </p>
          </div>
          <div className={box}>
            <p className="text-sm text-slate-500">Expenses</p>
            <p className="mt-1 break-words text-lg font-semibold tabular-nums text-slate-900 sm:mt-2 sm:text-xl">
              {money(accounting?.totals.expenses)}
            </p>
          </div>
          <div className={`${box} col-span-2 order-first lg:order-none lg:col-span-1`}>
            <p className="text-sm text-slate-500">Net profit (cash)</p>
            <p
              className={`mt-1 break-words text-2xl font-semibold tabular-nums sm:mt-2 sm:text-xl ${
                accounting && accounting.totals.netProfit < 0 ? 'text-red-600' : 'text-teal-700'
              }`}
            >
              {money(accounting?.totals.netProfit)}
            </p>
          </div>
          <div className={`${box} col-span-2 lg:col-span-1`}>
            <p className="text-sm text-slate-500">Patients owe (all time)</p>
            <p className="mt-1 break-words text-lg font-semibold tabular-nums text-slate-900 sm:mt-2 sm:text-xl">
              {money(accounting?.outstanding.patientDue)}
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}

export default Dashboard