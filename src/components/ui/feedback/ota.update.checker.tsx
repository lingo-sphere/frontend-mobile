// Quản lý kiểm tra và kích hoạt nạp cập nhật Over-The-Air thông qua Expo Updates
import { useEffect, useRef } from 'react'
import { AppState, type AppStateStatus } from 'react-native'
import * as Updates from 'expo-updates'
import { showAlert } from '@/components/ui/feedback/feedback.service'
import i18n from '@/i18n/i18n.config'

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
  const isFetchingRef = useRef(false)

  const triggerUpdateCheck = async () => {
    if (__DEV__ || !Updates.isEnabled || isFetchingRef.current) return
    try {
      isFetchingRef.current = true
      const result = await Updates.checkForUpdateAsync()
      if (result.isAvailable) {
        await Updates.fetchUpdateAsync()
      }
    } catch {
      return
    } finally {
      isFetchingRef.current = false
    }
  }

  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return

    triggerUpdateCheck()

    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        triggerUpdateCheck()
      }
    }

    const subscription = AppState.addEventListener('change', handleAppStateChange)
    return () => {
      subscription.remove()
    }
  }, [])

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
      title: i18n.t('ota.updateReadyTitle'),
      message: i18n.t('ota.updateReadyMessage'),
      confirmText: i18n.t('ota.restartNow'),
      cancelText: i18n.t('ota.later'),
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
