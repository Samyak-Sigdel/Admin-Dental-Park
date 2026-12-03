import { useContext, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { UserPlus, Users } from 'lucide-react'
import { AdminContext } from '../context/AdminContext.jsx'

const Dashboard = () => {
  const { admin, getPatients } = useContext(AdminContext)
  const [total, setTotal] = useState(null)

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

  const card = 'flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-teal-300 hover:shadow'

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-semibold text-slate-900">Welcome back{admin?.name ? `, ${admin.name}` : ''}</h1>
      <p className="mt-1 text-sm text-slate-500">Manage Dental Park patient records from here.</p>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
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
    </div>
  )
}

export default Dashboard
