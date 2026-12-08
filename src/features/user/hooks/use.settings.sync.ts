// Đồng bộ cấu hình khi đổi tài khoản, mở ứng dụng và trở lại foreground.
import { useEffect } from 'react'
import { AppState } from 'react-native'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { settingsStore } from '@/features/user/store/settings.store'
import { resetPushRegistration } from '@/features/notifications/store/push.registration'

export function useSettingsSync() {
  useEffect(() => {
    const syncAccount = () => {
      const auth = useAuthStore.getState()
      settingsStore.setAccount(
        auth.isAuthenticated ? auth.user?.user_id ?? null : null,
      )
    }
    syncAccount()
    void settingsStore.load()
    const unsubscribe = useAuthStore.subscribe(() => {
      const before = settingsStore.getSnapshot().userId
      syncAccount()
      const after = settingsStore.getSnapshot().userId
      if (before !== after) {
        resetPushRegistration()
        if (after) void settingsStore.load()
      }
    })
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        const hasData = settingsStore.getSnapshot().data !== null
        void settingsStore.load({ background: hasData })
      } else {
        settingsStore.flushPending()
      }
    })
    const retry = setInterval(() => {
      if (
        AppState.currentState === 'active' &&
        settingsStore.getSnapshot().status === 'error'
      )
        void settingsStore.load()
    }, 15000)
    return () => {
      unsubscribe()
      listener.remove()
      clearInterval(retry)
    }
  }, [])
}
