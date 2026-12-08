import { createContext, useCallback, useEffect, useState } from 'react'
import axios from 'axios'
import { toast } from 'react-toastify'

// eslint-disable-next-line react-refresh/only-export-components
export const AdminContext = createContext()

const AdminContextProvider = (props) => {
  const [aToken, setAToken] = useState(localStorage.getItem('aToken') ? localStorage.getItem('aToken') : '')
  const [admin, setAdmin] = useState(null)
  // true while we verify a saved token on first load
  const [authLoading, setAuthLoading] = useState(Boolean(localStorage.getItem('aToken')))

  const backendUrl = import.meta.env.VITE_BACKENDURL

  const logout = useCallback(() => {
    localStorage.removeItem('aToken')
    setAToken('')
    setAdmin(null)
  }, [])

  // The ONE place that talks to the backend. Every API function below uses it.
  // It always returns an object like { success, message, ...data } and never throws.
  const request = useCallback(
    async (method, path, { data, params } = {}) => {
      try {
        const res = await axios({
          method,
          url: `${backendUrl}/api${path}`,
          data,
          params,
          headers: { aToken },
        })
        return res.data
      } catch (error) {
        const status = error.response?.status
        if (status === 401 && aToken) {
          logout()
          toast.error('Session expired. Please log in again.')
        }
        return {
          success: false,
          message: error.response?.data?.message || error.message,
          errors: error.response?.data?.errors || {},
        }
      }
    },
    [aToken, backendUrl, logout]
  )

  // ---- Auth ----
  const login = async (email, password) => {
    const res = await request('post', '/auth/login', { data: { email, password } })
    if (res.success) {
      localStorage.setItem('aToken', res.token)
      setAdmin(res.admin)
      setAToken(res.token)
      setAuthLoading(false)
    }
    return res
  }

  // On page refresh: if a token is saved, ask the backend who it belongs to.
  useEffect(() => {
    if (!aToken) {
      setAuthLoading(false)
      return
    }
    if (admin) return
    let ignore = false
    const verify = async () => {
      const res = await request('get', '/auth/me')
      if (ignore) return
      if (res.success) setAdmin(res.admin)
      else logout()
      setAuthLoading(false)
    }
    verify()
    return () => {
      ignore = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aToken])

  // ---- Patients ----
  const getPatients = useCallback((params) => request('get', '/patients', { params }), [request])
  const addPatient = useCallback((patient) => request('post', '/patients', { data: patient }), [request])
  const getPatientById = useCallback((id) => request('get', `/patients/${id}`), [request])
  const updatePatient = useCallback((id, body) => request('put', `/patients/${id}`, { data: body }), [request])
  const deletePatient = useCallback((id) => request('delete', `/patients/${id}`), [request])

  // ---- Patient treatments and payments ----
  const getPatientFinance = useCallback((id) => request('get', `/patients/${id}/finance`), [request])
  const addTreatment = useCallback((body) => request('post', '/treatments', { data: body }), [request])
  const updateTreatment = useCallback((id, body) => request('put', `/treatments/${id}`, { data: body }), [request])
  const cancelTreatment = useCallback((id, body) => request('post', `/treatments/${id}/cancel`, { data: body }), [request])
  const addPayment = useCallback((body) => request('post', '/payments', { data: body }), [request])
  const reversePayment = useCallback((id, body) => request('post', `/payments/${id}/reverse`, { data: body }), [request])

  // ---- Doctors, doctor assignments and doctor payments ----
  const getDoctors = useCallback((params) => request('get', '/doctors', { params }), [request])
  const addDoctor = useCallback((body) => request('post', '/doctors', { data: body }), [request])
  const updateDoctor = useCallback((id, body) => request('put', `/doctors/${id}`, { data: body }), [request])
  const getDoctorById = useCallback((id) => request('get', `/doctors/${id}`), [request])
  const getPatientDoctorAssignments = useCallback((patientId) => request('get', `/patients/${patientId}/doctor-assignments`), [request])
  const addDoctorAssignment = useCallback((body) => request('post', '/doctor-assignments', { data: body }), [request])
  const updateDoctorAssignment = useCallback((id, body) => request('put', `/doctor-assignments/${id}`, { data: body }), [request])
  const cancelDoctorAssignment = useCallback((id, body) => request('post', `/doctor-assignments/${id}/cancel`, { data: body }), [request])
  const addDoctorPayment = useCallback((body) => request('post', '/doctor-payments', { data: body }), [request])
  const reverseDoctorPayment = useCallback((id, body) => request('post', `/doctor-payments/${id}/reverse`, { data: body }), [request])

  // ---- Expenses ----
  const getExpenses = useCallback((params) => request('get', '/expenses', { params }), [request])
  const getExpenseCategories = useCallback(() => request('get', '/expenses/categories'), [request])
  const addExpense = useCallback((body) => request('post', '/expenses', { data: body }), [request])
  const reverseExpense = useCallback((id, body) => request('post', `/expenses/${id}/reverse`, { data: body }), [request])

  // ---- Accounting dashboard ----
  const getAccountingDashboard = useCallback((params) => request('get', '/accounting/dashboard', { params }), [request])

  // ---- Reports (type: income | doctor-payments | expenses | profit-loss) ----
  const getReport = useCallback((type, params) => request('get', `/reports/${type}`, { params }), [request])

  // ---- Appointments (calendar) ----
  const getAppointments = useCallback((params) => request('get', '/appointments', { params }), [request])
  const getAppointmentSummary = useCallback((params) => request('get', '/appointments/summary', { params }), [request])
  const getTomorrowAppointments = useCallback(() => request('get', '/appointments/tomorrow'), [request])
  const getAppointmentById = useCallback((id) => request('get', `/appointments/${id}`), [request])
  const addAppointment = useCallback((body) => request('post', '/appointments', { data: body }), [request])
  const updateAppointment = useCallback((id, body) => request('put', `/appointments/${id}`, { data: body }), [request])
  const rescheduleAppointment = useCallback((id, body) => request('patch', `/appointments/${id}/reschedule`, { data: body }), [request])
  const changeAppointmentStatus = useCallback((id, body) => request('patch', `/appointments/${id}/status`, { data: body }), [request])
  const updateAppointmentReminder = useCallback((id, body) => request('patch', `/appointments/${id}/reminder`, { data: body }), [request])

  // ---- Treatment photos (the image files themselves go straight to Cloudinary) ----
  const getPatientPhotos = useCallback((patientId) => request('get', `/patients/${patientId}/photos`), [request])
  const getPhotoUploadSignature = useCallback((treatmentId, body) => request('post', `/treatments/${treatmentId}/photos/signature`, { data: body }), [request])
  const savePhoto = useCallback((treatmentId, body) => request('post', `/treatments/${treatmentId}/photos`, { data: body }), [request])
  const deletePhoto = useCallback((id) => request('delete', `/photos/${id}`), [request])

  const value = {
    aToken,
    setAToken,
    backendUrl,
    admin,
    authLoading,
    login,
    logout,
    getPatients,
    addPatient,
    getPatientById,
    updatePatient,
    deletePatient,
    getPatientFinance,
    addTreatment,
    updateTreatment,
    cancelTreatment,
    addPayment,
    reversePayment,
    getDoctors,
    addDoctor,
    updateDoctor,
    getDoctorById,
    getPatientDoctorAssignments,
    addDoctorAssignment,
    updateDoctorAssignment,
    cancelDoctorAssignment,
    addDoctorPayment,
    reverseDoctorPayment,
    getExpenses,
    getExpenseCategories,
    addExpense,
    reverseExpense,
    getAccountingDashboard,
    getReport,
    getAppointments,
    getAppointmentSummary,
    getTomorrowAppointments,
    getAppointmentById,
    addAppointment,
    updateAppointment,
    rescheduleAppointment,
    changeAppointmentStatus,
    updateAppointmentReminder,
    getPatientPhotos,
    getPhotoUploadSignature,
    savePhoto,
    deletePhoto,
  }

  return <AdminContext.Provider value={value}>{props.children}</AdminContext.Provider>
}

export default AdminContextProvider