import axios from 'axios'

const API_BASE = import.meta.env.VITE_AUTH_API_URL || 'http://localhost:8000'

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
})

// Attach JWT token to every request automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('wcds_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export default api