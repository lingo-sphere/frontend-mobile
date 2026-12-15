// Tiện ích cấu hình chế độ âm thanh iOS/Android và hook phát audio ổn định cho ứng dụng di động
import { useCallback, useEffect, useRef, useState } from 'react'
import { Platform } from 'react-native'
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio'
import { buildPronunciationAudioUrl, preparePlayableAudioUri, resolveAudioUrl } from '@/lib/media.utils'

export interface UseImperativeAudioPlayerOptions {
  onFinish?: () => void
}

export interface PlayUrlOptions {
  /** Khi phát lại cùng 1 URL đã nạp sẵn và chưa phát hết, tiếp tục từ vị trí đang dừng thay vì quay lại 0:00. */
  resumeIfLoaded?: boolean
}

export interface PlayPronunciationParams {
  word?: string | null
  accent?: 'us' | 'uk'
  audioUrl?: string | null
  onMissingAudio?: () => Promise<string | null | undefined>
  shouldPlay?: () => boolean
}

const reachableAudioUrlCache = new Map<string, boolean>()

async function isAudioUrlReachable(url: string): Promise<boolean> {
  if (!url) return false
  if (reachableAudioUrlCache.get(url) === true) return true

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
  const timer = controller ? setTimeout(() => controller.abort(), 3500) : null
  try {
    const res = await fetch(url, {
      method: 'HEAD',
      signal: controller?.signal,
    })
    const ok = res.ok || res.status === 405
    if (ok) {
      if (reachableAudioUrlCache.size > 200) {
        reachableAudioUrlCache.clear()
      }
      reachableAudioUrlCache.set(url, true)
    }
    return ok
  } catch {
    return false
  } finally {
    if (timer) clearTimeout(timer)
  }
}

export async function ensurePlaybackAudioMode(): Promise<void> {
  if (Platform.OS === 'web') return
  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      allowsRecording: false,
      interruptionMode: 'mixWithOthers',
      shouldPlayInBackground: false,
      shouldRouteThroughEarpiece: false,
    })
  } catch {
    return
  }
}

export function useImperativeAudioPlayer(options?: UseImperativeAudioPlayerOptions) {
  const player = useAudioPlayer(null, {
    updateInterval: 150,
    allowsExternalPlayback: false,
  })
  const status = useAudioPlayerStatus(player)

  // Theo dõi trạng thái phát chủ động vì trên iOS expo-audio:
  // 1) AVPlayer.isBuffering trả về true khi currentItem == nil (chưa nạp audio).
  // 2) player.pause() không phát sự kiện playbackStatusUpdate ngay lập tức.
  const [isActivePlayback, setIsActivePlayback] = useState(false)
  const [activeUrl, setActiveUrl] = useState<string | null>(null)
  const loadedUrlRef = useRef<string | null>(null)
  const statusRef = useRef(status)
  const allowedToPlayRef = useRef<(() => boolean) | undefined>(undefined)
  const pronunciationRequestRef = useRef(0)
  const pendingPlayRef = useRef(false)
  const awaitingStartRef = useRef(false)
  const fallbackUrlRef = useRef<string | null>(null)
  const activeRequestIdRef = useRef(0)
  const onFinishRef = useRef(options?.onFinish)

  useEffect(() => {
    statusRef.current = status
  }, [status])

  useEffect(() => {
    onFinishRef.current = options?.onFinish
  }, [options?.onFinish])

  useEffect(() => {
    if (allowedToPlayRef.current && !allowedToPlayRef.current()) {
      pendingPlayRef.current = false
      fallbackUrlRef.current = null
      setIsActivePlayback(false)
      try {
        player.pause()
      } catch {
        void 0
      }
      return
    }
    if (status.playing) {
      pendingPlayRef.current = false
      awaitingStartRef.current = false
      return
    }

    if (status.error && fallbackUrlRef.current) {
      const nextFallback = fallbackUrlRef.current
      fallbackUrlRef.current = null
      loadedUrlRef.current = nextFallback
      setActiveUrl(nextFallback)
      pendingPlayRef.current = true
      awaitingStartRef.current = true
      try {
        player.replace({ uri: nextFallback })
        player.play()
      } catch {
        loadedUrlRef.current = null
        setActiveUrl(null)
        pendingPlayRef.current = false
        awaitingStartRef.current = false
        setIsActivePlayback(false)
        onFinishRef.current?.()
      }
      return
    }

    if (status.error) {
      loadedUrlRef.current = null
      setActiveUrl(null)
      pendingPlayRef.current = false
      awaitingStartRef.current = false
      setIsActivePlayback(false)
      onFinishRef.current?.()
      return
    }

    if (status.isLoaded && pendingPlayRef.current) {
      try {
        if (status.didJustFinish) {
          void player.seekTo(0).catch(() => undefined)
        }
        player.play()
      } catch {
        pendingPlayRef.current = false
        awaitingStartRef.current = false
        setIsActivePlayback(false)
      }
    }
  }, [player, status.didJustFinish, status.error, status.isLoaded, status.playing])

  useEffect(() => {
    if (status.didJustFinish && !awaitingStartRef.current) {
      pendingPlayRef.current = false
      fallbackUrlRef.current = null
      setIsActivePlayback(false)
      onFinishRef.current?.()
    }
  }, [status.didJustFinish])

  const playUrl = useCallback(
    async (
      rawUrl?: string | null,
      fallbackRawUrl?: string | null,
      shouldPlay?: () => boolean,
      playOptions?: PlayUrlOptions,
    ): Promise<boolean> => {
      if (shouldPlay && !shouldPlay()) return false
      allowedToPlayRef.current = shouldPlay
      const primaryResolved = rawUrl ? await preparePlayableAudioUri(rawUrl) : ''
      const fallbackResolved = fallbackRawUrl ? await preparePlayableAudioUri(fallbackRawUrl) : ''
      const targetUrl = primaryResolved || fallbackResolved

      if (!targetUrl) return false

      const requestId = activeRequestIdRef.current + 1
      activeRequestIdRef.current = requestId
      setIsActivePlayback(true)

      await ensurePlaybackAudioMode()

      if (activeRequestIdRef.current !== requestId || (shouldPlay && !shouldPlay())) {
        if (activeRequestIdRef.current === requestId) {
          setIsActivePlayback(false)
        }
        return false
      }

      const currentStatus = statusRef.current
      const canReuseLoaded =
        loadedUrlRef.current === targetUrl &&
        currentStatus.isLoaded &&
        !currentStatus.error

      fallbackUrlRef.current =
        primaryResolved && fallbackResolved && primaryResolved !== fallbackResolved
          ? fallbackResolved
          : null
      pendingPlayRef.current = true
      awaitingStartRef.current = true

      try {
        if (canReuseLoaded) {
          const isAtEnd =
            currentStatus.didJustFinish ||
            (currentStatus.duration > 0 && currentStatus.currentTime >= currentStatus.duration - 0.25)
          if (!playOptions?.resumeIfLoaded || isAtEnd) {
            await player.seekTo(0).catch(() => undefined)
            if (activeRequestIdRef.current !== requestId || (shouldPlay && !shouldPlay())) {
              if (activeRequestIdRef.current === requestId) {
                setIsActivePlayback(false)
              }
              return false
            }
          }
          player.play()
          return true
        }

        loadedUrlRef.current = targetUrl
        setActiveUrl(targetUrl)
        player.replace({ uri: targetUrl })
        player.play()
        return true
      } catch {
        if (fallbackUrlRef.current) {
          const retryUrl = fallbackUrlRef.current
          fallbackUrlRef.current = null
          try {
            loadedUrlRef.current = retryUrl
            setActiveUrl(retryUrl)
            player.replace({ uri: retryUrl })
            player.play()
            return true
          } catch {
            loadedUrlRef.current = null
            setActiveUrl(null)
            pendingPlayRef.current = false
            awaitingStartRef.current = false
            setIsActivePlayback(false)
            onFinishRef.current?.()
            return false
          }
        }
        loadedUrlRef.current = null
        setActiveUrl(null)
        pendingPlayRef.current = false
        awaitingStartRef.current = false
        setIsActivePlayback(false)
        onFinishRef.current?.()
        return false
      }
    },
    [player],
  )

  const playPronunciation = useCallback(
    async ({
      word,
      accent = 'us',
      audioUrl,
      onMissingAudio,
      shouldPlay,
    }: PlayPronunciationParams): Promise<boolean> => {
      const pronunciationId = ++pronunciationRequestRef.current
      const canPlay = () => pronunciationRequestRef.current === pronunciationId && (!shouldPlay || shouldPlay())
      if (!canPlay()) return false
      const primaryResolved = audioUrl ? resolveAudioUrl(audioUrl) : ''
      const ttsFallback = word ? buildPronunciationAudioUrl(word, accent) : ''

      if (primaryResolved) {
        const reachable = await isAudioUrlReachable(primaryResolved)
        if (!canPlay()) return false
        if (reachable) {
          return playUrl(primaryResolved, ttsFallback, canPlay)
        }
      }

      if (ttsFallback) {
        if (onMissingAudio) {
          void onMissingAudio().catch(() => undefined)
        }
        return playUrl(ttsFallback, undefined, canPlay)
      }

      if (onMissingAudio) {
        try {
          const generatedUrl = await onMissingAudio()
          if (generatedUrl && canPlay()) {
            return playUrl(generatedUrl, undefined, canPlay)
          }
        } catch {
          return false
        }
      }

      return false
    },
    [playUrl],
  )

  const pause = useCallback(() => {
    pronunciationRequestRef.current++
    allowedToPlayRef.current = undefined
    activeRequestIdRef.current += 1
    pendingPlayRef.current = false
    awaitingStartRef.current = false
    setIsActivePlayback(false)
    try {
      player.pause()
    } catch {
      return
    }
  }, [player])

  const stop = useCallback(() => {
    pronunciationRequestRef.current++
    allowedToPlayRef.current = undefined
    activeRequestIdRef.current += 1
    pendingPlayRef.current = false
    awaitingStartRef.current = false
    fallbackUrlRef.current = null
    loadedUrlRef.current = null
    setActiveUrl(null)
    setIsActivePlayback(false)
    try {
      player.pause()
    } catch {
      return
    }
  }, [player])

  useEffect(() => () => stop(), [stop])

  return {
    playUrl,
    playPronunciation,
    pause,
    stop,
    activeUrl,
    status,
    isPlaying: isActivePlayback,
  }
}
