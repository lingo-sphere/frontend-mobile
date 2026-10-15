// Quản lý kiểm tra và kích hoạt nạp cập nhật Over-The-Air thông qua Expo Updates
import { useEffect } from 'react'
import * as Updates from 'expo-updates'
import { showAlert } from '@/components/ui/feedback/feedback.service'

let hasCheckedOta = false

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
    if (hasCheckedOta) return
    hasCheckedOta = true

    async function checkOta() {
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
      }
    }

    checkOta()
  }, [])

  return null
}
