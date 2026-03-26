import axios from 'axios'
import { useAdminAuthStore } from '@/store/adminAuthStore'

const api = axios.create({
  baseURL: '/api/v2/platform',
  withCredentials: true,
})

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

// Attach Bearer token on every request
api.interceptors.request.use(config => {
  const token = useAdminAuthStore.getState().accessToken
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  const method = config.method?.toLowerCase()
  if (method === 'post') {
    const existingKey =
      config.headers['X-Idempotency-Key'] ??
      config.headers['x-idempotency-key']

    if (!existingKey) {
      config.headers['X-Idempotency-Key'] = createIdempotencyKey()
    }
  }

  return config
})

// On 401 — clear auth and redirect to login
api.interceptors.response.use(
  response => response,
  error => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      useAdminAuthStore.getState().clearAuth()
      window.location.href = '/login'
    }
    return Promise.reject(error)
  },
)

export default api
