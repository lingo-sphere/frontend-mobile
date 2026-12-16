// Service quản lý kết nối luồng thời gian thực và kiểm soát trạng thái phiên đăng nhập trên thiết bị di động
import { AppState, type AppStateStatus } from 'react-native'
import { API_CONFIG } from '@/config/api.config'
import { storage, STORAGE_KEYS } from '@/lib/storage'
import { apiClient, emitSessionTerminated, type SessionKickoutReason } from '@/services/api.client'
import { syncSavedVocabularyCache } from '@/features/vocabulary/services/vocabulary.service'

let activeXhr: XMLHttpRequest | null = null
let activeEventSource: EventSource | null = null
let reconnectTimeout: ReturnType<typeof setTimeout> | null = null
let heartbeatInterval: ReturnType<typeof setInterval> | null = null
let appStateSubscription: { remove: () => void } | null = null
let isExplicitlyClosed = false
let isCheckingStatus = false
let sessionCheckGuard: (() => boolean) | null = null

const checkSessionStatus = async (): Promise<void> => {
  if (isExplicitlyClosed || isCheckingStatus) return
  if (sessionCheckGuard && !sessionCheckGuard()) return

  isCheckingStatus = true
  try {
    await apiClient.get(API_CONFIG.ENDPOINTS.AUTH.SESSION_STATUS)
  } catch {
  } finally {
    isCheckingStatus = false
  }
}

const startHeartbeat = (): void => {
  if (heartbeatInterval) {
    clearInterval(heartbeatInterval)
    heartbeatInterval = null
  }
  if (appStateSubscription) {
    appStateSubscription.remove()
    appStateSubscription = null
  }

  heartbeatInterval = setInterval(() => {
    if (AppState.currentState === 'active' && !isExplicitlyClosed) {
      void checkSessionStatus()
    }
  }, 3000)

  appStateSubscription = AppState.addEventListener('change', (nextState: AppStateStatus) => {
    if (nextState === 'active' && !isExplicitlyClosed) {
      void checkSessionStatus()
    }
  })
}

const stopHeartbeat = (): void => {
  if (heartbeatInterval) {
    clearInterval(heartbeatInterval)
    heartbeatInterval = null
  }
  if (appStateSubscription) {
    appStateSubscription.remove()
    appStateSubscription = null
  }
}

const scheduleReconnect = () => {
  if (reconnectTimeout || isExplicitlyClosed) return
  reconnectTimeout = setTimeout(async () => {
    reconnectTimeout = null
    const token = await storage.secure.get(STORAGE_KEYS.ACCESS_TOKEN)
    if (token && !isExplicitlyClosed) {
      startSessionStream()
    }
  }, 5000)
}

const cleanupSessionStream = (): void => {
  stopHeartbeat()
  if (reconnectTimeout) {
    clearTimeout(reconnectTimeout)
    reconnectTimeout = null
  }
  if (activeEventSource) {
    try {
      activeEventSource.close()
    } catch {}
    activeEventSource = null
  }
  if (activeXhr) {
    try {
      activeXhr.abort()
    } catch {}
    activeXhr = null
  }
}

const handleStreamPayload = (raw: string): void => {
  try {
    const data = JSON.parse(raw) as {
      type?: string
      message?: string
      reason?: SessionKickoutReason
      saved_count?: number
      action?: 'SAVED' | 'UNSAVED' | 'PACKAGED_REMOVED'
      saved_id?: string
      lexical_item_id?: string
      meaning_index?: number
      removed_ids?: string[]
      timestamp?: number
    }
    if (data.type === 'SESSION_TERMINATED') {
      stopSessionStream()
      emitSessionTerminated(data.message, data.reason)
    } else if (data.type === 'VOCABULARY_SAVED_UPDATED') {
      syncSavedVocabularyCache(
        undefined,
        typeof data.saved_count === 'number' ? data.saved_count : undefined,
        {
          action: data.action,
          saved_id: data.saved_id,
          lexical_item_id: data.lexical_item_id,
          meaning_index: data.meaning_index,
          removed_ids: data.removed_ids,
          timestamp: data.timestamp,
          source: 'sse',
        },
      )
    }
  } catch {}
}

export const startSessionStream = async (shouldCheckSession?: () => boolean): Promise<void> => {
  cleanupSessionStream()
  isExplicitlyClosed = false
  if (shouldCheckSession) {
    sessionCheckGuard = shouldCheckSession
  }

  const token = await storage.secure.get(STORAGE_KEYS.ACCESS_TOKEN)
  if (!token) return

  startHeartbeat()
  void checkSessionStatus()

  const sseUrl = `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.AUTH.SESSION_STREAM}?token=${encodeURIComponent(token)}`

  if (typeof EventSource !== 'undefined') {
    try {
      const es = new EventSource(sseUrl)
      activeEventSource = es

      es.onmessage = (event) => {
        if (typeof event.data === 'string') {
          handleStreamPayload(event.data)
        }
      }

      es.onerror = () => {
        if (!isExplicitlyClosed) {
          es.close()
          scheduleReconnect()
        }
      }
      return
    } catch {}
  }

  try {
    const xhr = new XMLHttpRequest()
    activeXhr = xhr
    let bufferOffset = 0

    xhr.open('GET', sseUrl)
    xhr.setRequestHeader('Accept', 'text/event-stream')
    xhr.setRequestHeader('Cache-Control', 'no-cache')

    const processStreamChunk = () => {
      const responseText = xhr.responseText
      if (!responseText || responseText.length <= bufferOffset) return

      const newContent = responseText.slice(bufferOffset)
      bufferOffset = responseText.length

      const lines = newContent.split('\n')
      for (const line of lines) {
        const trimmed = line.trim()
        if (trimmed.startsWith('data:')) {
          const payloadStr = trimmed.slice(5).trim()
          handleStreamPayload(payloadStr)
        }
      }
    }

    xhr.onprogress = processStreamChunk
    xhr.onload = processStreamChunk
    xhr.onerror = () => {
      if (!isExplicitlyClosed) {
        scheduleReconnect()
      }
    }
    xhr.onloadend = () => {
      processStreamChunk()
      if (!isExplicitlyClosed) {
        scheduleReconnect()
      }
    }

    xhr.send()
  } catch {}
}

export const stopSessionStream = (): void => {
  isExplicitlyClosed = true
  sessionCheckGuard = null
  cleanupSessionStream()
}
