// Custom hook quản lý trạng thái kết nối socket và tin nhắn phòng chat cộng đồng trên ứng dụng di động
import { useCallback, useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'
import { useTranslation } from 'react-i18next'
import { io, Socket } from 'socket.io-client'
import { API_CONFIG } from '@/config/api.config'
import { storage, STORAGE_KEYS } from '@/lib/storage'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { refreshAccessToken } from '@/services/api.client'
import { communityService } from '@/features/community/services/community.service'
import type {
  ChatMessage,
  ChatRoom,
  EligibilityResponse,
  MessageReaction,
} from '@/features/community/types/community.types'

function normalizePinnedIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map((item) =>
      item && typeof item === 'object' && '_id' in (item as Record<string, unknown>)
        ? String((item as { _id: unknown })._id)
        : String(item ?? ''),
    )
    .filter(Boolean)
}

export function useCommunityChat() {
  const { t } = useTranslation()
  const user = useAuthStore((s) => s.user)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [pinnedMessages, setPinnedMessages] = useState<ChatMessage[]>([])
  const [hasMore, setHasMore] = useState<boolean>(true)
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false)
  const [nextCursor, setNextCursor] = useState<string | undefined>(undefined)
  const [room, setRoom] = useState<ChatRoom | null>(null)
  const [eligibility, setEligibility] = useState<EligibilityResponse | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isConnected, setIsConnected] = useState(false)
  const [onlineCount, setOnlineCount] = useState(1)
  const [typingUsers, setTypingUsers] = useState<string[]>([])
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null)
  const [errorBanner, setErrorBanner] = useState<string | null>(null)

  const socketRef = useRef<Socket | null>(null)
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const refreshData = useCallback(async () => {
    if (!isAuthenticated) {
      setEligibility({ is_eligible: false, status: 'UNAUTHORIZED' })
      setIsLoading(false)
      return
    }
    setIsLoading(true)
    setErrorBanner(null)
    try {
      const elig = await communityService.getEligibility().catch(() => ({ is_eligible: true } as EligibilityResponse))
      setEligibility(elig)

      const [roomData, pinsData, msgData] = await Promise.all([
        communityService.getRoom().catch(() => null),
        communityService.getPinnedMessages().catch(() => []),
        communityService.getMessages(50).catch(() => null),
      ])

      if (roomData) setRoom(roomData)
      if (pinsData) setPinnedMessages(pinsData)
      if (msgData?.messages) setMessages(msgData.messages)
      setHasMore(Boolean(msgData?.has_more))
      setNextCursor(msgData?.next_cursor)
    } catch {
      setErrorBanner(t('communityExtra.cannotConnectCommunity'))
    } finally {
      setIsLoading(false)
    }
  }, [isAuthenticated])

  // Đồng bộ lại im lặng (không hiện loading) sau khi socket kết nối lại hoặc app quay về foreground,
  // để không bỏ sót thao tác của quản trị viên (ghim, xóa, khóa phòng...) phát ra lúc mất kết nối
  const resyncSilently = useCallback(async () => {
    if (!isAuthenticated) return
    const [roomData, pinsData, msgData, elig] = await Promise.all([
      communityService.getRoom().catch(() => null),
      communityService.getPinnedMessages().catch(() => null),
      communityService.getMessages(50).catch(() => null),
      communityService.getEligibility().catch(() => null),
    ])
    if (roomData) setRoom(roomData)
    if (pinsData) setPinnedMessages(pinsData)
    if (elig) setEligibility(elig)
    if (msgData?.messages?.length) {
      const latest = msgData.messages
      const latestIds = new Set(latest.map((m) => m._id))
      const oldestLatestTime = new Date(latest[0].created_at).getTime()
      setMessages((prev) => [
        // giữ các tin cũ hơn trang mới nhất (đã tải thêm trước đó), thay trang mới nhất bằng dữ liệu server
        ...prev.filter((m) => !latestIds.has(m._id) && new Date(m.created_at).getTime() < oldestLatestTime),
        ...latest,
      ])
    }
  }, [isAuthenticated])

  const resyncRef = useRef(resyncSilently)
  useEffect(() => {
    resyncRef.current = resyncSilently
  }, [resyncSilently])

  useEffect(() => {
    let wasBackground = false
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background' || state === 'inactive') {
        wasBackground = true
        return
      }
      if (state === 'active' && wasBackground) {
        wasBackground = false
        if (socketRef.current && !socketRef.current.connected) socketRef.current.connect()
        void resyncRef.current()
      }
    })
    return () => sub.remove()
  }, [])

  useEffect(() => {
    let isMounted = true
    setIsLoading(true)

    const loadData = async () => {
      if (!isAuthenticated) {
        if (isMounted) {
          setEligibility({ is_eligible: false, status: 'UNAUTHORIZED' })
          setIsLoading(false)
        }
        return
      }

      try {
        const elig = await communityService.getEligibility().catch(() => ({ is_eligible: true } as EligibilityResponse))
        if (isMounted) setEligibility(elig)

        const [roomData, pinsData, msgData] = await Promise.all([
          communityService.getRoom().catch(() => null),
          communityService.getPinnedMessages().catch(() => []),
          communityService.getMessages(50).catch(() => null),
        ])

        if (isMounted) {
          if (roomData) setRoom(roomData)
          if (pinsData) setPinnedMessages(pinsData)
          if (msgData?.messages) {
            setMessages(msgData.messages)
            setHasMore(Boolean(msgData.has_more))
            setNextCursor(msgData.next_cursor)
          }
        }
      } catch {
        if (isMounted) setErrorBanner(t('communityExtra.cannotConnectCommunity'))
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    loadData()

    return () => {
      isMounted = false
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (!isAuthenticated) {
      if (socketRef.current) {
        socketRef.current.disconnect()
        socketRef.current = null
        setIsConnected(false)
      }
      return
    }

    let isSubscribed = true

    const initSocket = async () => {
      const token =
        (await storage.secure.get(STORAGE_KEYS.ACCESS_TOKEN)) ||
        (await storage.get<string>(STORAGE_KEYS.ACCESS_TOKEN))
      if (!token || !isSubscribed) return

      let socketUrl = API_CONFIG.BASE_URL
      try {
        if (API_CONFIG.BASE_URL) {
          socketUrl = new URL(API_CONFIG.BASE_URL).origin
        }
      } catch {}

      const socket = io(socketUrl, {
        path: '/socket.io',
        auth: { token },
        extraHeaders: {
          Authorization: `Bearer ${token}`,
        },
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 10,
        reconnectionDelay: 1000,
        timeout: 10000,
      })

      socketRef.current = socket
      let hasConnectedBefore = false

      socket.on('connect', () => {
        setIsConnected(true)
        setErrorBanner(null)
        // Lần kết nối lại: lấy lại trạng thái đã bỏ lỡ trong lúc mất kết nối
        if (hasConnectedBefore) void resyncRef.current()
        hasConnectedBefore = true
      })

      socket.on('disconnect', (reason) => {
        setIsConnected(false)
        if (reason === 'io server disconnect' && isSubscribed) {
          refreshAccessToken().then((newToken) => {
            if (newToken && socketRef.current) {
              socketRef.current.auth = { token: newToken }
              socketRef.current.connect()
            }
          }).catch(() => null)
        }
      })

      socket.on('connect_error', () => {
        setIsConnected(false)
      })

      socket.on('auth:error', async () => {
        setIsConnected(false)
        try {
          const newToken = await refreshAccessToken()
          if (newToken && socketRef.current) {
            socketRef.current.auth = { token: newToken }
            socketRef.current.connect()
          } else {
            setErrorBanner(t('common.sessionExpired', { defaultValue: 'Phiên đăng nhập đã hết hạn' }))
          }
        } catch {
          setErrorBanner(t('common.sessionExpired', { defaultValue: 'Phiên đăng nhập đã hết hạn' }))
        }
      })

      socket.on('auth:forbidden', (data: EligibilityResponse) => {
        setEligibility(data)
        if (data.status === 'BANNED') {
          setErrorBanner(t('communityExtra.bannedNotice', { reason: data.banned_reason || t('communityExtra.communityViolation') }))
        } else if (data.status === 'KICKED') {
          setErrorBanner(t('communityExtra.kickedCooldown'))
        }
      })

      socket.on('message:new', (msg: ChatMessage) => {
        setMessages((prev) => {
          if (prev.some((m) => m._id === msg._id)) return prev
          return [...prev, msg]
        })
      })

      socket.on('message:deleted', (data: { message_id: string; deleted_by: string }) => {
        setMessages((prev) =>
          prev.map((m) => (m._id === data.message_id ? { ...m, is_deleted: true, deleted_by: data.deleted_by } : m)),
        )
        setPinnedMessages((prev) => prev.filter((m) => m._id !== data.message_id))
      })

      // pinned_message_ids là nguồn sự thật (tối đa 3, theo thứ tự ghim). Ghim tin thứ 4 sẽ đẩy tin cũ nhất ra.
      const applyPinnedIds = (rawIds: unknown, fresh?: ChatMessage) => {
        const ids = normalizePinnedIds(rawIds)
        setMessages((prev) =>
          prev.map((m) => {
            const pinned = ids.includes(m._id)
            return m.is_pinned === pinned ? m : { ...m, is_pinned: pinned }
          }),
        )
        setRoom((prev) => (prev ? { ...prev, pinned_message_ids: ids } : prev))
        let missing = false
        setPinnedMessages((prev) => {
          const byId = new Map(prev.map((p) => [p._id, p]))
          if (fresh?._id) byId.set(fresh._id, { ...fresh, is_pinned: true })
          const next: ChatMessage[] = []
          ids.forEach((id) => {
            const msg = byId.get(id)
            if (msg) next.push(msg)
            else missing = true
          })
          return next
        })
        if (missing) {
          communityService.getPinnedMessages().then(setPinnedMessages).catch(() => null)
        }
      }

      socket.on('message:pinned', (data: { message_id: string; pinned_message_ids: unknown; message?: ChatMessage }) => {
        applyPinnedIds(data.pinned_message_ids, data.message)
      })

      socket.on('message:unpinned', (data: { message_id: string; pinned_message_ids: unknown }) => {
        applyPinnedIds(data.pinned_message_ids)
      })

      socket.on('message:reaction', (data: { message_id: string; reactions: MessageReaction[] }) => {
        setMessages((prev) =>
          prev.map((m) => (m._id === data.message_id ? { ...m, reactions: data.reactions } : m)),
        )
      })

      socket.on('presence:online_count', (data: { online_count: number }) => {
        if (data?.online_count) {
          setOnlineCount(data.online_count)
        }
      })

      socket.on('room:setting_updated', (updatedRoom: ChatRoom) => {
        setRoom(updatedRoom)
      })

      socket.on('member:typing', (data: { user_name: string; is_typing: boolean }) => {
        setTypingUsers((prev) => {
          if (data.is_typing) {
            return prev.includes(data.user_name) ? prev : [...prev, data.user_name]
          }
          return prev.filter((name) => name !== data.user_name)
        })
      })

      socket.on('member:muted', (data: { target_user_id: string; muted_until: string }) => {
        const myId = user?.user_id
        if (myId === data.target_user_id) {
          setErrorBanner(t('communityExtra.mutedNotice', { time: new Date(data.muted_until).toLocaleTimeString() }))
        }
      })

      socket.on('member:unmuted', (data: { target_user_id: string }) => {
        const myId = user?.user_id
        if (myId === data.target_user_id) {
          setErrorBanner(null)
          communityService.getEligibility().then(setEligibility).catch(() => null)
        }
      })

      socket.on('member:kicked', (data: { target_user_id: string; kicked_cooldown_until?: string }) => {
        const myId = user?.user_id
        if (myId === data.target_user_id) {
          setErrorBanner(t('communityExtra.kickedCooldown'))
          setEligibility((prev) => ({
            ...(prev || { is_eligible: false }),
            is_eligible: false,
            status: 'KICKED',
            kicked_cooldown_until: data.kicked_cooldown_until,
          }))
          communityService.getEligibility().then(setEligibility).catch(() => null)
        }
      })

      socket.on('member:banned', (data: { target_user_id: string; reason?: string; banned_reason?: string }) => {
        const myId = user?.user_id
        if (myId === data.target_user_id) {
          const reason = data.banned_reason || data.reason || t('communityExtra.communityViolation')
          setErrorBanner(t('communityExtra.bannedNotice', { reason }))
          setEligibility((prev) => ({
            ...(prev || { is_eligible: false }),
            is_eligible: false,
            status: 'BANNED',
            banned_reason: reason,
          }))
        }
      })

      socket.on('member:unbanned', (data: { target_user_id: string }) => {
        const myId = user?.user_id
        if (myId === data.target_user_id) {
          setErrorBanner(null)
          communityService.getEligibility().then(setEligibility).catch(() => null)
        }
      })

      socket.on('member:moderator_updated', (data: { target_user_id: string }) => {
        const myId = user?.user_id
        if (myId === data.target_user_id) {
          communityService.getEligibility().then(setEligibility).catch(() => null)
        }
      })

      socket.on('error', (err: { message: string }) => {
        if (err?.message) {
          setErrorBanner(err.message)
          setTimeout(() => setErrorBanner(null), 5000)
        }
      })
    }

    initSocket()

    return () => {
      isSubscribed = false
      if (socketRef.current) {
        socketRef.current.disconnect()
        socketRef.current = null
      }
    }
  }, [isAuthenticated, user?.user_id])

  const sendMessage = useCallback((content: string, attachments?: string[]) => {
    const hasContent = Boolean(content && content.trim())
    const hasAttachments = Boolean(attachments && attachments.length > 0)
    if (!hasContent && !hasAttachments) return

    if (!socketRef.current?.connected) {
      storage.secure.get(STORAGE_KEYS.ACCESS_TOKEN).then((tok) => {
        if (tok && socketRef.current) {
          socketRef.current.auth = { token: tok }
          socketRef.current.connect()
        }
      }).catch(() => null)
      refreshAccessToken().then((newToken) => {
        if (newToken && socketRef.current) {
          socketRef.current.auth = { token: newToken }
          socketRef.current.connect()
        }
      }).catch(() => null)
    }

    if (socketRef.current) {
      socketRef.current.emit('send_message', {
        content: (content || '').trim(),
        attachments: attachments || [],
        reply_to_message_id: replyTo?._id,
      })
    }

    setReplyTo(null)
  }, [replyTo])

  const sendTyping = useCallback((isTyping: boolean) => {
    if (!socketRef.current) return
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)

    socketRef.current.emit('typing', { is_typing: isTyping })

    if (isTyping) {
      typingTimeoutRef.current = setTimeout(() => {
        socketRef.current?.emit('typing', { is_typing: false })
      }, 3000)
    }
  }, [])

  const deleteMessage = useCallback((messageId: string) => {
    if (!socketRef.current) return
    socketRef.current.emit('delete_message', { message_id: messageId })
  }, [])

  const pinMessage = useCallback((messageId: string) => {
    if (!socketRef.current) return
    socketRef.current.emit('pin_message', { message_id: messageId })
  }, [])

  const unpinMessage = useCallback((messageId: string) => {
    if (!socketRef.current) return
    socketRef.current.emit('unpin_message', { message_id: messageId })
  }, [])

  const reactToMessage = useCallback(async (messageId: string, emoji: string, action: 'add' | 'remove' = 'add') => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('react_message', { message_id: messageId, emoji, action })
    } else {
      try {
        const res = await communityService.toggleReaction(messageId, emoji, action)
        setMessages((prev) =>
          prev.map((m) => (m._id === messageId ? { ...m, reactions: res.reactions } : m)),
        )
      } catch {}
    }
  }, [])

  const loadMoreMessages = useCallback(async () => {
    if (!hasMore || isLoadingMore || messages.length === 0) return

    const oldestMsg = messages[0]
    const cursor = nextCursor || oldestMsg?._id
    if (!cursor) return

    setIsLoadingMore(true)
    try {
      const res = await communityService.getMessages(30, cursor)
      if (res?.messages && res.messages.length > 0) {
        setMessages((prev) => {
          const existingIds = new Set(prev.map((m) => m._id))
          const uniqueNew = res.messages.filter((m) => !existingIds.has(m._id))
          return [...uniqueNew, ...prev]
        })
        setHasMore(Boolean(res.has_more))
        setNextCursor(res.next_cursor)
      } else {
        setHasMore(false)
      }
    } catch {
    } finally {
      setIsLoadingMore(false)
    }
  }, [hasMore, isLoadingMore, messages, nextCursor])

  return {
    messages,
    pinnedMessages,
    room,
    eligibility,
    isLoading,
    isConnected,
    onlineCount,
    typingUsers,
    replyTo,
    setReplyTo,
    errorBanner,
    hasMore,
    isLoadingMore,
    loadMoreMessages,
    refreshData,
    sendMessage,
    deleteMessage,
    pinMessage,
    unpinMessage,
    reactToMessage,
    sendTyping,
  }
}
