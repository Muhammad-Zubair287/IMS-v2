import axios, { type InternalAxiosRequestConfig, type AxiosResponse } from 'axios'
import { useAuthStore } from '@/store/authStore'
import { AUTH_ENDPOINTS } from '@/constants/endpoints'

const BASE_URL = import.meta.env.VITE_API_BASE_URL as string

const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true, // Required for HttpOnly refresh token cookie
})

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

// Attach access token from in-memory store to every request
apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const accessToken = useAuthStore.getState().accessToken
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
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

// On 401: attempt token refresh once, then redirect to login
apiClient.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error: unknown) => {
    const axiosError = error as { config?: InternalAxiosRequestConfig & { _retry?: boolean }; response?: { status: number } }
    const originalRequest = axiosError.config
    // Skip the refresh cycle for auth endpoints themselves (login, refresh) — let those errors propagate normally
    const isAuthEndpoint = originalRequest?.url?.includes('/auth/login') || originalRequest?.url?.includes('/auth/refresh')
    if (axiosError.response?.status === 401 && originalRequest && !originalRequest._retry && !isAuthEndpoint) {
      originalRequest._retry = true
      try {
        const { data } = await axios.post(
          `${BASE_URL}${AUTH_ENDPOINTS.REFRESH}`,
          {},
          { withCredentials: true },
        )
        useAuthStore.getState().setAccessToken(data.data.accessToken)
        originalRequest.headers.Authorization = `Bearer ${data.data.accessToken}`
        return apiClient(originalRequest)
      } catch {
        useAuthStore.getState().clearAuth()
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  },
)

export default apiClient
