// Quản lý trạng thái xác thực và thông tin phiên đăng nhập học viên cho ứng dụng di động
import { useSyncExternalStore } from 'react'
import i18n from '@/i18n/i18n.config'
import { authService } from '@/features/auth/services/auth.service'
import { mergeAuthUserWithProfile } from '@/features/auth/lib/premium.status'
import { notificationService } from '@/features/notifications/services/notification.service'
import { resetPushRegistration } from '@/features/notifications/store/push.registration'
import { settingsStore } from '@/features/user/store/settings.store'
import { userService } from '@/features/user/services/user.service'
import { storage, STORAGE_KEYS } from '@/lib/storage'
import {
  isAccountBlockedMessage,
  isUnauthorizedError,
  onUnauthorized,
  onSessionTerminated,
  type SessionKickoutReason,
} from '@/services/api.client'
import { stopSessionStream } from '@/services/session.stream'
import { getQueryClient } from '@/config/query.config'
import type { User, LoginPayload, RegisterPayload, SocialLoginPayload } from '@/types/api.types'
import { Analytics } from '@/lib/posthog'
import { tUi } from '@/i18n/ui.text'

interface AuthState {
  user: User | null
  isAuthenticated: boolean
  isHydrated: boolean
  isLoading: boolean
  error: string | null
  isKickedOut: boolean
  kickoutMessage: string | null
  kickoutReason: SessionKickoutReason
  setUser: (user: User | null) => void
  login: (payload: LoginPayload) => Promise<void>
  socialLogin: (payload: SocialLoginPayload) => Promise<void>
  register: (payload: RegisterPayload) => Promise<void>
  verifyEmailOtp: (payload: { email: string; otp: string }) => Promise<void>
  resendVerificationOtp: (payload: { email: string }) => Promise<void>
  forgotPassword: (payload: { email: string }) => Promise<void>
  resetPassword: (payload: { email: string; otp: string; new_password: string }) => Promise<void>
  logout: () => Promise<void>
  checkAuth: () => Promise<void>
  clearError: () => void
  triggerKickout: (message?: string, reason?: SessionKickoutReason) => Promise<void>
  clearKickout: () => void
}

interface StoreApi<T> {
  getState: () => T
  getInitialState: () => T
  setState: (updater: Partial<T> | ((state: T) => Partial<T>)) => void
  subscribe: (listener: () => void) => () => void
}

interface UseStore<T> extends StoreApi<T> {
  (): T
  <U>(selector: (state: T) => U): U
}

function create<T>(
  initializer: (
    set: (updater: Partial<T> | ((state: T) => Partial<T>)) => void,
    get: () => T,
  ) => T,
): UseStore<T> {
  let state: T
  const listeners = new Set<() => void>()
  const getState = () => state
  const setState = (updater: Partial<T> | ((state: T) => Partial<T>)) => {
    const next = typeof updater === 'function' ? updater(state) : updater
    state = { ...state, ...next }
    listeners.forEach((listener) => listener())
  }
  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }

  state = initializer(setState, getState)
  const initialState = state

  function useStore(): T
  function useStore<U>(selector: (state: T) => U): U
  function useStore<U>(selector?: (state: T) => U): T | U {
    return useSyncExternalStore(
      subscribe,
      () => (selector ? selector(state) : state),
      () => (selector ? selector(initialState) : initialState),
    )
  }

  useStore.getState = getState
  useStore.getInitialState = () => initialState
  useStore.setState = setState
  useStore.subscribe = subscribe

  return useStore
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isHydrated: false,
  isLoading: true,
  error: null,
  isKickedOut: false,
  kickoutMessage: null,
  kickoutReason: 'OTHER_DEVICE',

  setUser: (user) => {
    if (user?.role === 'ADMIN') {
      storage.remove(STORAGE_KEYS.USER)
      set({ user: null, isAuthenticated: false, isHydrated: true })
      return
    }
    if (user) {
      storage.set(STORAGE_KEYS.USER, user)
    }
    set({ user, isAuthenticated: Boolean(user), isHydrated: true })
  },

  clearError: () => set({ error: null }),

  login: async (payload) => {
    set({ isLoading: true, error: null })
    try {
      const res = await authService.login(payload)
      if (res.user?.role === 'ADMIN') {
        await authService.logout().catch(() => {})
        await storage.secure.remove(STORAGE_KEYS.ACCESS_TOKEN)
        await storage.secure.remove(STORAGE_KEYS.REFRESH_TOKEN)
        await storage.remove(STORAGE_KEYS.USER)
        set({ user: null, isAuthenticated: false, isHydrated: true, isLoading: false })
        throw new Error(i18n.t('auth.adminNotAllowed'))
      }
      const profileRes = await userService.getProfile().catch(() => null)
      const finalUser = mergeAuthUserWithProfile(res.user, profileRes) || res.user
      await storage.set(STORAGE_KEYS.USER, finalUser)
      Analytics.userLoggedIn({ method: 'credentials' })
      await storage.set('lingo_streak_pending_login', 'true')
      set({
        user: finalUser,
        isAuthenticated: true,
        isHydrated: true,
        isLoading: false,
      })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : i18n.t('auth.loginFailed')
      set({ error: msg, isLoading: false })
      throw err
    }
  },

  socialLogin: async (payload) => {
    set({ isLoading: true, error: null })
    try {
      const res = await authService.socialLogin(payload)
      if (res.user?.role === 'ADMIN') {
        await authService.logout().catch(() => {})
        await storage.secure.remove(STORAGE_KEYS.ACCESS_TOKEN)
        await storage.secure.remove(STORAGE_KEYS.REFRESH_TOKEN)
        await storage.remove(STORAGE_KEYS.USER)
        set({ user: null, isAuthenticated: false, isHydrated: true, isLoading: false })
        throw new Error(i18n.t('auth.adminNotAllowed'))
      }
      const profileRes = await userService.getProfile().catch(() => null)
      const finalUser = mergeAuthUserWithProfile(res.user, profileRes) || res.user
      await storage.set(STORAGE_KEYS.USER, finalUser)
      Analytics.userLoggedIn({ method: 'google' })
      await storage.set('lingo_streak_pending_login', 'true')
      set({
        user: finalUser,
        isAuthenticated: true,
        isHydrated: true,
        isLoading: false,
      })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : i18n.t('auth.socialLoginFailed')
      set({ error: msg, isLoading: false })
      throw err
    }
  },

  register: async (payload) => {
    set({ isLoading: true, error: null })
    try {
      await storage.remove(STORAGE_KEYS.PLACEMENT_SCORE)
      await authService.register(payload)
      Analytics.userRegistered({ method: 'credentials' })
      set({ isLoading: false })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : i18n.t('auth.registerFailed')
      set({ error: msg, isLoading: false })
      throw err
    }
  },

  verifyEmailOtp: async (payload) => {
    set({ isLoading: true, error: null })
    try {
      const res = await authService.verifyEmailOtp(payload)
      if (res.user?.role === 'ADMIN') {
        await authService.logout().catch(() => {})
        await storage.secure.remove(STORAGE_KEYS.ACCESS_TOKEN)
        await storage.secure.remove(STORAGE_KEYS.REFRESH_TOKEN)
        await storage.remove(STORAGE_KEYS.USER)
        set({ user: null, isAuthenticated: false, isHydrated: true, isLoading: false })
        throw new Error(i18n.t('auth.adminNotAllowed'))
      }
      const profileRes = res.user ? await userService.getProfile().catch(() => null) : null
      const finalUser = res.user ? (mergeAuthUserWithProfile(res.user, profileRes) || res.user) : null
      if (finalUser) {
        await storage.set(STORAGE_KEYS.USER, finalUser)
        await storage.set('lingo_streak_pending_login', 'true')
      }
      set({
        user: finalUser,
        isAuthenticated: Boolean(finalUser),
        isHydrated: true,
        isLoading: false,
      })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : i18n.t('auth.invalidOtpOrExpired')
      set({ error: msg, isLoading: false })
      throw err
    }
  },

  resendVerificationOtp: async (payload) => {
    set({ isLoading: true, error: null })
    try {
      await authService.resendVerificationOtp(payload)
      set({ isLoading: false })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : i18n.t('auth.cannotResendOtp')
      set({ error: msg, isLoading: false })
      throw err
    }
  },

  forgotPassword: async (payload) => {
    set({ isLoading: true, error: null })
    try {
      await authService.forgotPassword(payload)
      set({ isLoading: false })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : i18n.t('auth.cannotRequestResetPassword')
      set({ error: msg, isLoading: false })
      throw err
    }
  },

  resetPassword: async (payload) => {
    set({ isLoading: true, error: null })
    try {
      await authService.resetPassword(payload)
      set({ isLoading: false })
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : i18n.t('auth.resetPasswordFailed')
      set({ error: msg, isLoading: false })
      throw err
    }
  },

  logout: async () => {
    settingsStore.setAccount(null)
    resetPushRegistration()
    set({ isLoading: true })
    stopSessionStream()
    try {
      const deviceId = await storage.get<string>('lingosphere_unique_device_id').catch(() => null)
      if (deviceId) {
        await notificationService.unregisterDevice(deviceId).catch(() => {})
      }
      await authService.logout()
    } catch {
    } finally {
      getQueryClient().clear()
      set({ user: null, isAuthenticated: false, isHydrated: true, isLoading: false, error: null, isKickedOut: false, kickoutMessage: null, kickoutReason: 'OTHER_DEVICE' })
    }
  },

  triggerKickout: async (message?: string, reason?: SessionKickoutReason) => {
    stopSessionStream()
    const isBlocked = reason === 'ACCOUNT_BLOCKED' || isAccountBlockedMessage(message || '')
    const resolvedReason: SessionKickoutReason = isBlocked ? 'ACCOUNT_BLOCKED' : 'OTHER_DEVICE'
    const resolvedMessage = isBlocked
      ? message && message.toLowerCase().includes('khóa')
        ? message
        : tUi('Tài khoản của bạn đã bị tạm khóa bởi Quản trị viên. Bạn đã bị đăng xuất.')
      : message || i18n.t('common.sessionTerminatedDesc')
    // Bật isKickedOut trước để màn thi đang mở kịp auto-submit trước khi token bị xóa.
    set({
      isKickedOut: true,
      kickoutReason: resolvedReason,
      kickoutMessage: resolvedMessage,
      error: null,
    })
    setTimeout(() => {
      void (async () => {
        getQueryClient().clear()
        await storage.secure.remove(STORAGE_KEYS.ACCESS_TOKEN)
        await storage.secure.remove(STORAGE_KEYS.REFRESH_TOKEN)
        await storage.remove(STORAGE_KEYS.USER)
        set({ user: null })
      })()
    }, 1200)
  },

  clearKickout: () => {
    set({
      isKickedOut: false,
      kickoutMessage: null,
      kickoutReason: 'OTHER_DEVICE',
      isAuthenticated: false,
      user: null,
    })
  },

  checkAuth: async () => {
    try {
      const isAuth = await authService.isAuthenticated()
      if (!isAuth) {
        set({ user: null, isAuthenticated: false, isHydrated: true, isLoading: false })
        return
      }

      const cachedUser = await storage.get<User>(STORAGE_KEYS.USER)
      if (cachedUser?.role === 'ADMIN') {
        await authService.logout().catch(() => {})
        await storage.secure.remove(STORAGE_KEYS.ACCESS_TOKEN)
        await storage.secure.remove(STORAGE_KEYS.REFRESH_TOKEN)
        await storage.remove(STORAGE_KEYS.USER)
        set({ user: null, isAuthenticated: false, isHydrated: true, isLoading: false })
        return
      }
      if (cachedUser) {
        set({ user: cachedUser, isAuthenticated: true })
      }

      try {
        const user = await authService.getCurrentUser()
        if (user?.role === 'ADMIN') {
          await authService.logout().catch(() => {})
          await storage.secure.remove(STORAGE_KEYS.ACCESS_TOKEN)
          await storage.secure.remove(STORAGE_KEYS.REFRESH_TOKEN)
          await storage.remove(STORAGE_KEYS.USER)
          set({ user: null, isAuthenticated: false, isHydrated: true, isLoading: false })
          return
        }
        const profileRes = await userService.getProfile().catch(() => null)
        const finalUser = mergeAuthUserWithProfile(user, profileRes) || user
        await storage.set(STORAGE_KEYS.USER, finalUser)
        set({ user: finalUser, isAuthenticated: true, isHydrated: true, isLoading: false })
      } catch (profileErr: unknown) {
        if (isUnauthorizedError(profileErr)) {
          await storage.secure.remove(STORAGE_KEYS.ACCESS_TOKEN)
          await storage.secure.remove(STORAGE_KEYS.REFRESH_TOKEN)
          await storage.remove(STORAGE_KEYS.USER)
          set({ user: null, isAuthenticated: false, isHydrated: true, isLoading: false })
        } else if (cachedUser) {
          set({ user: cachedUser, isAuthenticated: true, isHydrated: true, isLoading: false })
        } else {
          set({ isAuthenticated: true, isHydrated: true, isLoading: false })
        }
      }
    } catch {
      set({ user: null, isAuthenticated: false, isHydrated: true, isLoading: false })
    }
  },
}))

onUnauthorized(() => {
  getQueryClient().clear()
  useAuthStore.setState({ user: null, isAuthenticated: false, isHydrated: true, error: null })
})

onSessionTerminated((message, reason) => {
  useAuthStore.getState().triggerKickout(message, reason)
})
