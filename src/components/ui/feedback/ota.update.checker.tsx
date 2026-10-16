// Quản lý kiểm tra và kích hoạt nạp cập nhật Over-The-Air thông qua Expo Updates
import { useEffect, useRef } from 'react'
import * as Updates from 'expo-updates'
import { showAlert } from '@/components/ui/feedback/feedback.service'

export async function checkOtaUpdateManual(): Promise<boolean> {
  if (__DEV__ || !Updates.isEnabled) return false

  try {
    const update = await Updates.checkForUpdateAsync()
    if (update.isAvailable) {
      await Updates.fetchUpdateAsync()
      await Updates.reloadAsync()
      return true
    }
  } catch {
    return false
  }

  return false
}

export function OtaUpdateChecker() {
  const { isUpdatePending, isUpdateAvailable, downloadedUpdate, currentlyRunning } = Updates.useUpdates()
  const promptedUpdateIdRef = useRef<string | null>(null)

  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return

    if (isUpdateAvailable) {
      Updates.fetchUpdateAsync().catch(() => {})
    }
  }, [isUpdateAvailable])

  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return

    const pendingUpdateId = downloadedUpdate?.updateId
    if (!isUpdatePending || !pendingUpdateId) return

    if (
      promptedUpdateIdRef.current === pendingUpdateId ||
      currentlyRunning.updateId === pendingUpdateId
    ) {
      return
    }

    promptedUpdateIdRef.current = pendingUpdateId

    showAlert({
      title: 'Cập nhật hoàn tất',
      message: 'Đã tải xong bản cập nhật mới nhất. Bạn có muốn khởi động lại ngay để trải nghiệm tính năng mới?',
      confirmText: 'Khởi động lại ngay',
      cancelText: 'Để sau',
      onConfirm: async () => {
        try {
          await Updates.reloadAsync()
        } catch {}
      },
    })
  }, [isUpdatePending, downloadedUpdate, currentlyRunning.updateId])

  return null
}
