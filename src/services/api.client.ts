// Cấu hình Axios API client kết nối Gateway xử lý xác thực, làm mới token an toàn và kiểm chứng dữ liệu bằng Zod cho ứng dụng di động.
import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios'
import i18n from '@/i18n/i18n.config'
import { API_CONFIG } from '@/config/api.config'
import { storage, STORAGE_KEYS } from '@/lib/storage'
import type { ApiResponse } from '@/types/api.types'
import type { ZodType } from 'zod'
import { tUi } from '@/i18n/ui.text'

export class ApiRequestError extends Error {
  public readonly status?: number
  public readonly code?: string

  constructor(message: string, status?: number, code?: string) {
    super(message)
    this.name = 'ApiRequestError'
    this.status = status
    this.code = code
  }
}

export function getErrorStatus(error: unknown): number | undefined {
  if (error instanceof ApiRequestError) {
    return error.status
  }
  if (axios.isAxiosError(error)) {
    return error.response?.status
  }
  return undefined
}

export function isUnauthorizedError(error: unknown): boolean {
  const status = getErrorStatus(error)
  return status === 401 || status === 403
}

export type SessionKickoutReason = 'ACCOUNT_BLOCKED' | 'OTHER_DEVICE'

export function isAccountBlockedMessage(message: string): boolean {
  const lower = message.toLowerCase()
  return (
    lower.includes('không còn hoạt động') ||
    lower.includes('bị tạm khóa') ||
    lower.includes('bị khóa') ||
    lower.includes('account blocked') ||
    lower.includes('suspended')
  )
}

function isKickoutMessage(message: string): boolean {
  return (
    /(?:thi\u1ebft b\u1ecb kh\u00e1c|\u0111\u0103ng nh\u1eadp tr\u00ean m\u1ed9t thi\u1ebft b\u1ecb|another device)/i.test(message) ||
    isAccountBlockedMessage(message)
  )
}

function extractRefreshErrorMessage(error: unknown): string {
  if (axios.isAxiosError<{ message?: string | string[]; error?: string }>(error)) {
    const rawMsg = error.response?.data?.message ?? error.response?.data?.error ?? error.message
    return Array.isArray(rawMsg) ? rawMsg.join(', ') : String(rawMsg || '')
  }
  return error instanceof Error ? error.message : ''
}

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

type SessionTerminatedListener = (message?: string, reason?: SessionKickoutReason) => void
const sessionTerminatedListeners = new Set<SessionTerminatedListener>()

export const onSessionTerminated = (listener: SessionTerminatedListener): (() => void) => {
  sessionTerminatedListeners.add(listener)
  return () => {
    sessionTerminatedListeners.delete(listener)
  }
}

export const emitSessionTerminated = (message?: string, reason?: SessionKickoutReason): void => {
  sessionTerminatedListeners.forEach((listener) => listener(message, reason))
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
    if (config.headers) {
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      }
      if (!config.headers['x-correlation-id']) {
        config.headers['x-correlation-id'] = `trace_mobile_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
      }
      config.headers['Accept-Language'] = i18n.language || 'vi'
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

export async function refreshAccessToken(failedAccessToken?: string | null): Promise<string | null> {
  const currentAccessToken = await storage.secure.get(STORAGE_KEYS.ACCESS_TOKEN)
  if (currentAccessToken && failedAccessToken && currentAccessToken !== failedAccessToken) {
    return currentAccessToken
  }

  const storedRefreshToken = await storage.secure.get(STORAGE_KEYS.REFRESH_TOKEN)
  if (!storedRefreshToken) {
    throw new ApiRequestError('Missing refresh token', 401)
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
    return newAccessToken
  }
  return null
}

apiClient.interceptors.response.use(
  (response) => {
    return response
  },
  async (error: AxiosError<{ message?: string | string[]; error?: string; statusCode?: number; code?: string }>) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean }

    if (error.response?.status === 401 && originalRequest) {
      const rawMsg = error.response.data?.message
      const errorMsg = Array.isArray(rawMsg) ? rawMsg.join(', ') : (rawMsg || '')
      const isKickout = isKickoutMessage(errorMsg)

      const isAuthEndpoint =
        originalRequest.url?.includes(API_CONFIG.ENDPOINTS.AUTH.LOGIN) ||
        originalRequest.url?.includes(API_CONFIG.ENDPOINTS.AUTH.REGISTER) ||
        originalRequest.url?.includes(API_CONFIG.ENDPOINTS.AUTH.VERIFY_EMAIL_OTP) ||
        originalRequest.url?.includes(API_CONFIG.ENDPOINTS.AUTH.VERIFY_EMAIL_TOKEN) ||
        originalRequest.url?.includes(API_CONFIG.ENDPOINTS.AUTH.FORGOT_PASSWORD) ||
        originalRequest.url?.includes(API_CONFIG.ENDPOINTS.AUTH.RESET_PASSWORD) ||
        originalRequest.url?.includes(API_CONFIG.ENDPOINTS.AUTH.REFRESH_TOKEN)

      if (isKickout && !isAuthEndpoint) {
        const isBlocked = isAccountBlockedMessage(errorMsg)
        const resolvedMsg = isBlocked
          ? tUi('Tài khoản của bạn đã bị tạm khóa bởi Quản trị viên. Bạn đã bị đăng xuất.')
          : errorMsg || i18n.t('common.sessionTerminatedDesc')
        await storage.secure.remove(STORAGE_KEYS.ACCESS_TOKEN)
        await storage.secure.remove(STORAGE_KEYS.REFRESH_TOKEN)
        await storage.remove(STORAGE_KEYS.USER)
        emitSessionTerminated(resolvedMsg, isBlocked ? 'ACCOUNT_BLOCKED' : 'OTHER_DEVICE')
        return Promise.reject(new ApiRequestError(resolvedMsg, 401))
      }

      if (isAuthEndpoint) {
        return Promise.reject(new ApiRequestError(errorMsg || i18n.t('errors.invalidCredentials', { defaultValue: 'Invalid credentials' }), 401))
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

        const authHeader = originalRequest.headers?.Authorization
        const failedAccessToken =
          typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
            ? authHeader.slice(7)
            : null

        try {
          const newAccessToken = await refreshAccessToken(failedAccessToken)
          if (newAccessToken) {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
            }
            processQueue(null, newAccessToken)
            return apiClient(originalRequest)
          } else {
            throw new ApiRequestError('Invalid token response structure', 401)
          }
        } catch (refreshErr: unknown) {
          const refreshMsg = extractRefreshErrorMessage(refreshErr)
          const refreshStatus = getErrorStatus(refreshErr)

          if (isKickoutMessage(refreshMsg)) {
            const isBlocked = isAccountBlockedMessage(refreshMsg)
            const kickoutError = new ApiRequestError(
              isBlocked
                ? tUi('Tài khoản của bạn đã bị tạm khóa bởi Quản trị viên. Bạn đã bị đăng xuất.')
                : refreshMsg || i18n.t('common.sessionTerminatedDesc'),
              401,
            )
            processQueue(kickoutError, null)
            await storage.secure.remove(STORAGE_KEYS.ACCESS_TOKEN)
            await storage.secure.remove(STORAGE_KEYS.REFRESH_TOKEN)
            await storage.remove(STORAGE_KEYS.USER)
            emitSessionTerminated(kickoutError.message, isBlocked ? 'ACCOUNT_BLOCKED' : 'OTHER_DEVICE')
            return Promise.reject(kickoutError)
          }

          if (isUnauthorizedError(refreshErr)) {
            const expiredError = new ApiRequestError(
              i18n.t('common.sessionExpired', { defaultValue: 'Session expired' }),
              401,
            )
            processQueue(expiredError, null)
            await storage.secure.remove(STORAGE_KEYS.ACCESS_TOKEN)
            await storage.secure.remove(STORAGE_KEYS.REFRESH_TOKEN)
            await storage.remove(STORAGE_KEYS.USER)
            emitUnauthorized(expiredError.message)
            return Promise.reject(expiredError)
          }

          const transientError = new ApiRequestError(
            refreshMsg || i18n.t('errors.networkErrorDesc'),
            refreshStatus,
          )
          processQueue(transientError, null)
          return Promise.reject(transientError)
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

    const rawCode =
      typeof error.response?.data?.code === 'string'
        ? error.response.data.code
        : undefined
    return Promise.reject(new ApiRequestError(cleanMessage, error.response?.status, rawCode))
  },
)

export function parseWithSchema<T>(data: unknown, schema?: ZodType<T>, endpoint = ''): T {
  if (!schema) return data as T

  if (data === '' || data === null || data === undefined) {
    return [] as unknown as T
  }

  if (typeof data === 'object' && data !== null && !Array.isArray(data)) {
    const obj = data as Record<string, unknown>
    const arrayKeys = ['items', 'data', 'results', 'result', 'decks', 'vocabularies', 'lexical_items']
    for (const key of arrayKeys) {
      const nestedArray = obj[key]
      if (nestedArray && Array.isArray(nestedArray)) {
        const parsed = schema.safeParse(nestedArray)
        if (parsed.success) return parsed.data
      }
    }

    const typeName = (schema as { _def?: { typeName?: string } })._def?.typeName
    if (typeName === 'ZodArray') {
      return [] as unknown as T
    }
  }

  const parsed = schema.safeParse(data)
  if (parsed.success) return parsed.data

  const errorDetails = parsed.error.issues
    .map((issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`)
    .join('; ')
  console.error(`[ZodValidationError] Endpoint ${endpoint}: ${errorDetails}`, parsed.error.issues)
  throw new Error(`Server response validation failed (${endpoint}): ${errorDetails}`)
}

export const api = {
  async get<T>(url: string, params?: Record<string, unknown>, schema?: ZodType<T>): Promise<T> {
    const res = await apiClient.get<ApiResponse<T> | T>(url, { params })
    const raw = (res.data as ApiResponse<T>)?.data !== undefined ? (res.data as ApiResponse<T>).data : (res.data as T)
    return parseWithSchema<T>(raw, schema, url)
  },

  async post<T>(
    url: string,
    data?: unknown,
    schema?: ZodType<T>,
    options?: { timeout?: number },
  ): Promise<T> {
    const res = await apiClient.post<ApiResponse<T> | T>(url, data, options)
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

