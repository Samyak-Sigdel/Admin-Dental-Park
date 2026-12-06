import { Navigate, Route, Routes } from 'react-router-dom'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import ProtectedRoute from './components/layout/ProtectedRoute.jsx'
import AdminLayout from './components/layout/AdminLayout.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import PatientList from './pages/PatientList.jsx'
import AddPatient from './pages/AddPatient.jsx'
import PatientCard from './pages/PatientCard.jsx'
import Calendar from './pages/Calendar.jsx'
import DoctorPayments from './pages/DoctorPayments.jsx'
import DoctorDetail from './pages/DoctorDetail.jsx'
import Expenses from './pages/Expenses.jsx'
import AccountingDashboard from './pages/AccountingDashboard.jsx'
import Reports from './pages/Reports.jsx'

const App = () => {
  return (
    <>
      <ToastContainer position="top-right" autoClose={3000} />
      <Routes>
        <Route path="/login" element={<Login />} />

        {/* Everything inside here requires a logged-in admin */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AdminLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/patients" element={<PatientList />} />
            <Route path="/patients/add" element={<AddPatient />} />
            <Route path="/patients/:id" element={<PatientCard />} />
            <Route path="/calendar" element={<Calendar />} />
            <Route path="/doctors" element={<DoctorPayments />} />
            <Route path="/doctors/:id" element={<DoctorDetail />} />
            <Route path="/expenses" element={<Expenses />} />
            <Route path="/accounting" element={<AccountingDashboard />} />
            <Route path="/reports" element={<Reports />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}

export default App