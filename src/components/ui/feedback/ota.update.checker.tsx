// Quản lý kiểm tra và kích hoạt nạp cập nhật Over-The-Air thông qua Expo Updates
import { useEffect } from 'react'
import { AppState } from 'react-native'
import * as Updates from 'expo-updates'
import { showAlert } from '@/components/ui/feedback/feedback.service'

let isChecking = false

export async function checkOtaUpdateManual(): Promise<boolean> {
  if (__DEV__ || !Updates.isEnabled) return false

  try {
    const update = await Updates.checkForUpdateAsync()
    if (update.isAvailable) {
      await Updates.fetchUpdateAsync()
      showAlert({
        title: 'Cập nhật hoàn tất',
        message: 'Đã tải xong bản cập nhật mới nhất. Bạn có muốn khởi động lại ngay để áp dụng tính năng mới?',
        confirmText: 'Khởi động lại ngay',
        cancelText: 'Để sau',
        onConfirm: async () => {
          await Updates.reloadAsync()
        },
      })
      return true
    }
  } catch {
    return false
  }

  return false
}

export function OtaUpdateChecker() {
  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return

    async function checkOta() {
      if (isChecking) return
      isChecking = true

      try {
        const update = await Updates.checkForUpdateAsync()
        if (update.isAvailable) {
          await Updates.fetchUpdateAsync()
          showAlert({
            title: 'Cập nhật hoàn tất',
            message: 'Đã tải xong bản cập nhật mới nhất. Bạn có muốn khởi động lại ngay để trải nghiệm tính năng mới?',
            confirmText: 'Khởi động lại ngay',
            cancelText: 'Để sau',
            onConfirm: async () => {
              await Updates.reloadAsync()
            },
          })
        }
      } catch {
        return
      } finally {
        isChecking = false
      }
    }

    checkOta()

    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') {
        checkOta()
      }
    })

    return () => {
      subscription.remove()
    }
  }, [])

  return null
}
