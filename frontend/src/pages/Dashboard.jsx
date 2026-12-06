import { useContext, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BarChart3, UserPlus, Users } from 'lucide-react'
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

  const card = 'flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-300 hover:shadow'
  const box = 'rounded-xl border border-slate-200 bg-white p-5 shadow-sm'
  const money = (value) => (accounting ? formatNpr(value) : '-')

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-semibold text-slate-900">Welcome back{admin?.name ? `, ${admin.name}` : ''}</h1>
      <p className="mt-1 text-sm text-slate-500">Manage Dental Park patient records and accounts from here.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className={box}>
          <p className="text-sm text-slate-500">Total patients</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">{total === null ? '-' : total}</p>
        </div>

        <Link to="/patients" className={card}>
          <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
            <Users className="h-5 w-5" />
          </span>
          <span>
            <span className="block font-medium text-slate-900">Patient List</span>
            <span className="text-sm text-slate-500">Search and filter records</span>
          </span>
        </Link>

        <Link to="/patients/add" className={card}>
          <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
            <UserPlus className="h-5 w-5" />
          </span>
          <span>
            <span className="block font-medium text-slate-900">Add Patient</span>
            <span className="text-sm text-slate-500">Register a new patient</span>
          </span>
        </Link>
      </div>

      <div className="mt-8 mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900">This month · {monthLabel}</h2>
        <Link to="/accounting" className="inline-flex items-center gap-1 text-sm font-medium text-teal-700 hover:underline">
          <BarChart3 className="h-4 w-4" /> Full accounting dashboard
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className={box}>
          <p className="text-sm text-slate-500">Income received</p>
          <p className="mt-2 text-xl font-semibold text-slate-900">{money(accounting?.totals.income)}</p>
        </div>
        <div className={box}>
          <p className="text-sm text-slate-500">Expenses</p>
          <p className="mt-2 text-xl font-semibold text-slate-900">{money(accounting?.totals.expenses)}</p>
        </div>
        <div className={box}>
          <p className="text-sm text-slate-500">Net profit (cash)</p>
          <p className={`mt-2 text-xl font-semibold ${accounting && accounting.totals.netProfit < 0 ? 'text-red-600' : 'text-teal-700'}`}>
            {money(accounting?.totals.netProfit)}
          </p>
        </div>
        <div className={box}>
          <p className="text-sm text-slate-500">Patients owe (all time)</p>
          <p className="mt-2 text-xl font-semibold text-slate-900">{money(accounting?.outstanding.patientDue)}</p>
        </div>
      </div>
    </div>
  )
}

export default Dashboard