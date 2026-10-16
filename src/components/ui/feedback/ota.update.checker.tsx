// Quản lý kiểm tra và kích hoạt nạp cập nhật Over-The-Air thông qua Expo Updates
import { useEffect, useRef } from 'react'
import * as Updates from 'expo-updates'
import { showToast } from '@/components/ui/feedback/feedback.service'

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

    if (
      notifiedUpdateIdRef.current === pendingUpdateId ||
      currentlyRunning.updateId === pendingUpdateId
    ) {
      return
    }

    notifiedUpdateIdRef.current = pendingUpdateId

    showToast({
      type: 'info',
      title: 'Bản cập nhật mới sẵn sàng',
      message: 'Bản cập nhật đã được tải xong và sẽ tự động áp dụng khi bạn mở lại ứng dụng.',
      durationMs: 4000,
    })
  }, [isUpdatePending, downloadedUpdate, currentlyRunning.updateId])

  return null
}
