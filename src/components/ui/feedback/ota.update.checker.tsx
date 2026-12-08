// Quản lý kiểm tra và kích hoạt nạp cập nhật Over-The-Air thông qua Expo Updates.
import { useEffect, useRef } from 'react'
import { AppState, type AppStateStatus } from 'react-native'
import * as Updates from 'expo-updates'
import { showConfirm } from '@/components/ui/feedback/feedback.service'
import i18n from '@/i18n/i18n.config'

export type OtaCheckResult =
  | { status: 'up-to-date' | 'unsupported' | 'downloaded' }
  | { status: 'error'; error: unknown }

let otaRequest: Promise<OtaCheckResult> | null = null
let isPendingUpdateDownloaded = false

export function promptOtaRestart() {
  showConfirm({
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
}

export function checkOtaUpdateManual(): Promise<OtaCheckResult> {
  if (__DEV__ || !Updates.isEnabled) {
    return Promise.resolve({ status: 'unsupported' })
  }
  if (isPendingUpdateDownloaded) {
    return Promise.resolve({ status: 'downloaded' })
  }
  if (otaRequest) return otaRequest
  otaRequest = (async (): Promise<OtaCheckResult> => {
    try {
      const update = await Updates.checkForUpdateAsync()
      if (!update.isAvailable) return { status: 'up-to-date' }
      await Updates.fetchUpdateAsync()
      isPendingUpdateDownloaded = true
      return { status: 'downloaded' }
    } catch (error) {
      return { status: 'error', error }
    }
  })().finally(() => {
    otaRequest = null
  })
  return otaRequest
}

export function OtaUpdateChecker() {
  const { isUpdatePending, downloadedUpdate, currentlyRunning } =
    Updates.useUpdates()
  const notifiedUpdateIdRef = useRef<string | null>(null)
  const isFetchingRef = useRef(false)

  const triggerUpdateCheck = async () => {
    if (__DEV__ || !Updates.isEnabled || isFetchingRef.current) return
    try {
      isFetchingRef.current = true
      await checkOtaUpdateManual()
    } finally {
      isFetchingRef.current = false
    }
  }

  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return

    void triggerUpdateCheck()

    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        void triggerUpdateCheck()
      }
    }

    const subscription = AppState.addEventListener(
      'change',
      handleAppStateChange,
    )
    return () => {
      subscription.remove()
    }
  }, [])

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
    promptOtaRestart()
  }, [isUpdatePending, downloadedUpdate, currentlyRunning.updateId])

  return null
}
