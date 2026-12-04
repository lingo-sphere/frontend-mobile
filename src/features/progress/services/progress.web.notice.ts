// Thông báo cho học viên xem báo cáo tiến độ và năng lực trên phiên bản web.
import i18n from '@/i18n/i18n.config'
import { Linking } from 'react-native'
import { showAlert, showToast } from '@/components/ui/feedback/feedback.service'
import { API_CONFIG } from '@/config/api.config'

export function getProgressWebUrl(): string | null {
  const baseUrl = API_CONFIG.WEB_BASE_URL
  if (!baseUrl) {
    console.warn(
      'Missing environment variable for web progress link: EXPO_PUBLIC_WEB_BASE_URL',
    )
    return null
  }
  try {
    const url = new URL('/progress', baseUrl)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') {
      throw new Error('Web progress link must use HTTP or HTTPS')
    }
    return url.toString()
  } catch {
    console.warn(
      'Invalid environment variable for web progress link: EXPO_PUBLIC_WEB_BASE_URL',
    )
    return null
  }
}

export async function openProgressWeb() {
  const progressWebUrl = getProgressWebUrl()
  if (!progressWebUrl) {
    showToast({
      type: 'error',
      message: i18n.t('progressWebNotice.linkUnavailable'),
    })
    return
  }
  try {
    await Linking.openURL(progressWebUrl)
  } catch {
    showToast({ type: 'error', message: i18n.t('progressWebNotice.openError') })
  }
}

export function showProgressWebNotice() {
  const progressWebUrl = getProgressWebUrl()
  showAlert({
    type: 'info',
    title: i18n.t('progressWebNotice.title'),
    message: progressWebUrl
      ? i18n.t('progressWebNotice.message')
      : i18n.t('progressWebNotice.linkUnavailable'),
    confirmText: i18n.t('progressWebNotice.confirm'),
    link: progressWebUrl
      ? { label: progressWebUrl, onPress: openProgressWeb }
      : undefined,
  })
}
