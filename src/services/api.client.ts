// Cấu hình Axios API client kết nối Gateway xử lý xác thực và kiểm chứng dữ liệu bằng Zod cho ứng dụng di động
import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios'
import i18n from '@/i18n/i18n.config'
import { API_CONFIG } from '@/config/api.config'
import { storage, STORAGE_KEYS } from '@/lib/storage'
import type { ApiResponse } from '@/types/api.types'
import type { ZodType } from 'zod'

type UnauthorizedListener = (message?: string) => void
const unauthorizedListeners = new Set<UnauthorizedListener>()

export const onUnauthorized = (listener: UnauthorizedListener): (() => void) => {
  unauthorizedListeners.add(listener)
  return () => {
    unauthorizedListeners.delete(listener)
  }
}

export const emitUnauthorized = (message?: string): void => {
  unauthorizedListeners.forEach((listener) => listener(message))
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: API_CONFIG.BASE_URL,
  timeout: API_CONFIG.TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const token = await storage.secure.get(STORAGE_KEYS.ACCESS_TOKEN)
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`
    }
    if (config.headers && !config.headers['x-correlation-id']) {
      config.headers['x-correlation-id'] = `trace_mobile_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
    }

    const isPublicAuthEndpoint =
      config.url?.includes(API_CONFIG.ENDPOINTS.AUTH.LOGIN) ||
      config.url?.includes(API_CONFIG.ENDPOINTS.AUTH.REGISTER) ||
      config.url?.includes(API_CONFIG.ENDPOINTS.AUTH.VERIFY_EMAIL_OTP) ||
      config.url?.includes(API_CONFIG.ENDPOINTS.AUTH.VERIFY_EMAIL_TOKEN) ||
      config.url?.includes(API_CONFIG.ENDPOINTS.AUTH.RESEND_VERIFICATION_OTP) ||
      config.url?.includes(API_CONFIG.ENDPOINTS.AUTH.FORGOT_PASSWORD) ||
      config.url?.includes(API_CONFIG.ENDPOINTS.AUTH.RESET_PASSWORD) ||
      config.url?.includes(API_CONFIG.ENDPOINTS.AUTH.SOCIAL_LOGIN) ||
      config.url?.includes(API_CONFIG.ENDPOINTS.AUTH.REFRESH_TOKEN)

    if (!token && !isPublicAuthEndpoint) {
      return Promise.reject(new Error('Yêu cầu đăng nhập để truy cập tài nguyên'))
    }

    return config
  },
  (error) => Promise.reject(error),
)

let isRefreshing = false
let failedQueue: Array<{
  resolve: (token: string) => void
  reject: (error: unknown) => void
}> = []

const processQueue = (error: unknown, token: string | null = null): void => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error)
    } else if (token) {
      prom.resolve(token)
    }
  })
  failedQueue = []
}

apiClient.interceptors.response.use(
  (response) => {
    return response
  },
  async (error: AxiosError<{ message?: string | string[]; error?: string; statusCode?: number }>) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean }

    if (error.response?.status === 401 && originalRequest) {
      const rawMsg = error.response.data?.message
      const errorMsg = Array.isArray(rawMsg) ? rawMsg.join(', ') : (rawMsg || '')
      const isKickout = errorMsg.includes('thiết bị khác') || errorMsg.includes('đăng nhập trên một thiết bị')

      const isAuthEndpoint =
        originalRequest.url?.includes(API_CONFIG.ENDPOINTS.AUTH.LOGIN) ||
        originalRequest.url?.includes(API_CONFIG.ENDPOINTS.AUTH.REGISTER) ||
        originalRequest.url?.includes(API_CONFIG.ENDPOINTS.AUTH.VERIFY_EMAIL_OTP) ||
        originalRequest.url?.includes(API_CONFIG.ENDPOINTS.AUTH.VERIFY_EMAIL_TOKEN) ||
        originalRequest.url?.includes(API_CONFIG.ENDPOINTS.AUTH.FORGOT_PASSWORD) ||
        originalRequest.url?.includes(API_CONFIG.ENDPOINTS.AUTH.RESET_PASSWORD) ||
        originalRequest.url?.includes(API_CONFIG.ENDPOINTS.AUTH.REFRESH_TOKEN)

      if (isKickout) {
        await storage.secure.remove(STORAGE_KEYS.ACCESS_TOKEN)
        await storage.secure.remove(STORAGE_KEYS.REFRESH_TOKEN)
        await storage.remove(STORAGE_KEYS.USER)
        emitUnauthorized(errorMsg || 'Phiên đăng nhập đã bị đăng xuất từ thiết bị khác')
        return Promise.reject(new Error(errorMsg || 'Phiên đăng nhập đã bị đăng xuất từ thiết bị khác'))
      }

      if (isAuthEndpoint) {
        return Promise.reject(new Error(errorMsg || 'Thông tin xác thực không chính xác'))
      }

      if (!originalRequest._retry) {
        if (isRefreshing) {
          return new Promise<string>((resolve, reject) => {
            failedQueue.push({ resolve, reject })
          })
            .then((token) => {
              if (originalRequest.headers) {
                originalRequest.headers.Authorization = `Bearer ${token}`
              }
              return apiClient(originalRequest)
            })
            .catch((err) => Promise.reject(err))
        }

        originalRequest._retry = true
        isRefreshing = true

        try {
          const storedRefreshToken = await storage.secure.get(STORAGE_KEYS.REFRESH_TOKEN)
          if (!storedRefreshToken) {
            processQueue(new Error('Chưa đăng nhập'), null)
            return Promise.reject(new Error(errorMsg || 'Yêu cầu đăng nhập'))
          }

          const refreshHeaders: Record<string, string> = {
            'x-refresh-token': storedRefreshToken,
          }

          const res = await axios.post<ApiResponse<{ access_token: string; refresh_token?: string }>>(
            `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.AUTH.REFRESH_TOKEN}`,
            {},
            {
              headers: refreshHeaders,
            },
          )

          const responseData = res.data as unknown as {
            data?: { access_token?: string; refresh_token?: string }
            access_token?: string
            refresh_token?: string
          }
          const tokenPayload = responseData?.data || responseData
          const newAccessToken = tokenPayload?.access_token
          const newRefreshToken = tokenPayload?.refresh_token

          if (newAccessToken) {
            await storage.secure.set(STORAGE_KEYS.ACCESS_TOKEN, newAccessToken)
            if (newRefreshToken) {
              await storage.secure.set(STORAGE_KEYS.REFRESH_TOKEN, newRefreshToken)
            }

            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
            }

            processQueue(null, newAccessToken)

            return apiClient(originalRequest)
          } else {
            throw new Error('Invalid token response structure')
          }
        } catch (refreshErr) {
          processQueue(refreshErr, null)
          await storage.secure.remove(STORAGE_KEYS.ACCESS_TOKEN)
          await storage.secure.remove(STORAGE_KEYS.REFRESH_TOKEN)
          await storage.remove(STORAGE_KEYS.USER)
          emitUnauthorized('Phiên đăng nhập đã hết hạn')
          return Promise.reject(refreshErr)
        } finally {
          isRefreshing = false
        }
      }
    }

    const rawError = error.response?.data?.message || error.response?.data?.error || error.response?.data || error.message
    const rawStr = Array.isArray(rawError) ? rawError.join(', ') : String(rawError || '')

    let cleanMessage = rawStr
    if (
      !cleanMessage ||
      cleanMessage.includes('ECONNREFUSED') ||
      cleanMessage.includes('is unavailable') ||
      cleanMessage.includes('Network Error') ||
      cleanMessage.includes('Failed to fetch') ||
      cleanMessage.includes('ENOTFOUND')
    ) {
      cleanMessage = i18n.t('errors.networkErrorDesc')
    } else if (cleanMessage.includes('timeout') || cleanMessage.includes('ETIMEDOUT')) {
      cleanMessage = i18n.t('errors.timeoutError')
    } else if (cleanMessage.includes('Internal server error') || cleanMessage.includes('Internal Server Error')) {
      cleanMessage = i18n.t('errors.systemBusy')
    } else if (cleanMessage.includes('Request failed with status code 401')) {
      cleanMessage = i18n.t('auth.loginFailed')
    } else if (cleanMessage.includes('Request failed with status code 403')) {
      cleanMessage = i18n.t('errors.forbiddenDesc')
    } else if (cleanMessage.includes('Request failed with status code 404')) {
      cleanMessage = i18n.t('errors.notFoundDesc')
    }

    return Promise.reject(new Error(cleanMessage))
  },
)

export function parseWithSchema<T>(data: unknown, schema?: ZodType<T>, endpoint = ''): T {
  if (!schema) return data as T

  if (data === '' || data === null || data === undefined) {
    return [] as unknown as T
  }

  if (typeof data === 'object' && data !== null && !Array.isArray(data)) {
    const obj = data as Record<string, unknown>
    const arrayKeys = ['items', 'data', 'results', 'decks', 'vocabularies', 'lexical_items']
    for (const key of arrayKeys) {
      const nestedArray = obj[key]
      if (nestedArray && Array.isArray(nestedArray)) {
        const parsed = schema.safeParse(nestedArray)
        if (parsed.success) return parsed.data
      }
    }

    const schemaStr = schema.toString().toLowerCase()
    if (schemaStr.includes('array') || schemaStr.includes('list')) {
      return [] as unknown as T
    }
  }

  const parsed = schema.safeParse(data)
  if (parsed.success) return parsed.data

  const errorDetails = parsed.error.issues
    .map((issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`)
    .join('; ')
  console.error(`[ZodValidationError] Endpoint ${endpoint}: ${errorDetails}`, parsed.error.issues)
  throw new Error(`Dữ liệu từ máy chủ không đúng định dạng (${endpoint}): ${errorDetails}`)
}

export const api = {
  async get<T>(url: string, params?: Record<string, unknown>, schema?: ZodType<T>): Promise<T> {
    const res = await apiClient.get<ApiResponse<T> | T>(url, { params })
    const raw = (res.data as ApiResponse<T>)?.data !== undefined ? (res.data as ApiResponse<T>).data : (res.data as T)
    return parseWithSchema<T>(raw, schema, url)
  },

  async post<T>(url: string, data?: unknown, schema?: ZodType<T>): Promise<T> {
    const res = await apiClient.post<ApiResponse<T> | T>(url, data)
    const raw = (res.data as ApiResponse<T>)?.data !== undefined ? (res.data as ApiResponse<T>).data : (res.data as T)
    return parseWithSchema<T>(raw, schema, url)
  },

  async put<T>(url: string, data?: unknown, schema?: ZodType<T>): Promise<T> {
    const res = await apiClient.put<ApiResponse<T> | T>(url, data)
    const raw = (res.data as ApiResponse<T>)?.data !== undefined ? (res.data as ApiResponse<T>).data : (res.data as T)
    return parseWithSchema<T>(raw, schema, url)
  },

  async patch<T>(url: string, data?: unknown, schema?: ZodType<T>): Promise<T> {
    const res = await apiClient.patch<ApiResponse<T> | T>(url, data)
    const raw = (res.data as ApiResponse<T>)?.data !== undefined ? (res.data as ApiResponse<T>).data : (res.data as T)
    return parseWithSchema<T>(raw, schema, url)
  },

  async delete<T>(url: string, schema?: ZodType<T>): Promise<T> {
    const res = await apiClient.delete<ApiResponse<T> | T>(url)
    const raw = (res.data as ApiResponse<T>)?.data !== undefined ? (res.data as ApiResponse<T>).data : (res.data as T)
    return parseWithSchema<T>(raw, schema, url)
  },

  async upload<T>(url: string, formData: FormData, schema?: ZodType<T>): Promise<T> {
    const res = await apiClient.post<ApiResponse<T> | T>(url, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    const raw = (res.data as ApiResponse<T>)?.data !== undefined ? (res.data as ApiResponse<T>).data : (res.data as T)
    return parseWithSchema<T>(raw, schema, url)
  },
}

