import { useContext } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { AdminContext } from '../../context/AdminContext.jsx'
import Spinner from '../common/Spinner.jsx'

const ProtectedRoute = () => {
  const { aToken, authLoading } = useContext(AdminContext)

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner label="Checking your session..." />
      </div>
    )
  }
  if (!aToken) return <Navigate to="/login" replace />
  return <Outlet />
}

export default ProtectedRoute
