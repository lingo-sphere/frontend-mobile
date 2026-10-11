// Service quản lý kết nối luồng thời gian thực kiểm soát phiên đăng nhập trên thiết bị di động
import { API_CONFIG } from '@/config/api.config'
import { storage, STORAGE_KEYS } from '@/lib/storage'
import { emitSessionTerminated } from '@/services/api.client'

let activeXhr: XMLHttpRequest | null = null
let activeEventSource: EventSource | null = null
let reconnectTimeout: ReturnType<typeof setTimeout> | null = null
let isExplicitlyClosed = false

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

export const startSessionStream = async (): Promise<void> => {
  stopSessionStream()
  isExplicitlyClosed = false

  const token = await storage.secure.get(STORAGE_KEYS.ACCESS_TOKEN)
  if (!token) return

  const sseUrl = `${API_CONFIG.BASE_URL}/auth/session-stream?token=${encodeURIComponent(token)}`

  if (typeof EventSource !== 'undefined') {
    try {
      const es = new EventSource(sseUrl)
      activeEventSource = es

      es.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data) as { type?: string; message?: string }
          if (data.type === 'SESSION_TERMINATED') {
            stopSessionStream()
            emitSessionTerminated(data.message)
          }
        } catch {}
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
          try {
            const data = JSON.parse(payloadStr) as { type?: string; message?: string }
            if (data.type === 'SESSION_TERMINATED') {
              stopSessionStream()
              emitSessionTerminated(data.message)
            }
          } catch {}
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
