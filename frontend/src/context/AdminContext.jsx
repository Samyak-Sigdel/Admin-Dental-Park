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
  }

  return <AdminContext.Provider value={value}>{props.children}</AdminContext.Provider>
}

export default AdminContextProvider