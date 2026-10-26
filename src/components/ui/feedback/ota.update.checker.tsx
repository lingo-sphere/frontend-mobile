// Quản lý kiểm tra và kích hoạt nạp cập nhật Over-The-Air thông qua Expo Updates
import { useEffect, useRef } from 'react'
// @ts-ignore
import * as Updates from 'expo-updates'
import { showAlert } from '@/components/ui/feedback/feedback.service'

let isPendingUpdateDownloaded = false

export async function checkOtaUpdateManual(): Promise<boolean> {
  if (__DEV__ || !Updates.isEnabled) return false

  if (isPendingUpdateDownloaded) {
    try {
      await Updates.reloadAsync()
      return true
    } catch {
      return false
    }
  }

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
  const notifiedUpdateIdRef = useRef<string | null>(null)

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

    isPendingUpdateDownloaded = true

    if (
      notifiedUpdateIdRef.current === pendingUpdateId ||
      currentlyRunning.updateId === pendingUpdateId
    ) {
      return
    }

    notifiedUpdateIdRef.current = pendingUpdateId

    showAlert({
      type: 'info',
      title: 'Bản cập nhật mới sẵn sàng',
      message: 'Đã tải xong bản cập nhật mới nhất. Bạn có muốn khởi động lại ứng dụng ngay để áp dụng thay đổi?',
      confirmText: 'Khởi động lại ngay',
      cancelText: 'Để sau',
      onConfirm: async () => {
        try {
          await Updates.reloadAsync()
        } catch {
          return
        }
      },
    })
  }, [isUpdatePending, downloadedUpdate, currentlyRunning.updateId])

  return null
}
