// Tiện ích cấu hình chế độ âm thanh iOS/Android và hook phát audio ổn định cho ứng dụng di động
import { useCallback, useEffect, useRef } from 'react'
import { Platform } from 'react-native'
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio'
import { buildPronunciationAudioUrl, resolveAudioUrl } from '@/lib/media.utils'

export interface UseImperativeAudioPlayerOptions {
  onFinish?: () => void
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

  const allowedToPlayRef = useRef<(() => boolean) | undefined>(undefined)
  const pronunciationRequestRef = useRef(0)
  const pendingPlayRef = useRef(false)
  const awaitingStartRef = useRef(false)
  const fallbackUrlRef = useRef<string | null>(null)
  const activeRequestIdRef = useRef(0)
  const onFinishRef = useRef(options?.onFinish)

  useEffect(() => {
    onFinishRef.current = options?.onFinish
  }, [options?.onFinish])

  useEffect(() => {
    if (allowedToPlayRef.current && !allowedToPlayRef.current()) {
      pendingPlayRef.current = false
      fallbackUrlRef.current = null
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
      pendingPlayRef.current = true
      awaitingStartRef.current = true
      try {
        player.replace({ uri: nextFallback })
        void player.seekTo(0).catch(() => undefined)
        player.play()
      } catch {
        pendingPlayRef.current = false
        awaitingStartRef.current = false
        onFinishRef.current?.()
      }
      return
    }

    if (status.error) {
      pendingPlayRef.current = false
      awaitingStartRef.current = false
      onFinishRef.current?.()
      return
    }

    if (status.isLoaded && pendingPlayRef.current) {
      try {
        if (status.didJustFinish || status.currentTime > 0) {
          void player.seekTo(0).catch(() => undefined)
        }
        player.play()
      } catch {
        pendingPlayRef.current = false
        awaitingStartRef.current = false
      }
    }
  }, [player, status.currentTime, status.didJustFinish, status.error, status.isLoaded, status.playing])

  useEffect(() => {
    if (status.didJustFinish && !awaitingStartRef.current) {
      pendingPlayRef.current = false
      fallbackUrlRef.current = null
      onFinishRef.current?.()
    }
  }, [status.didJustFinish])

  const playUrl = useCallback(
    async (rawUrl?: string | null, fallbackRawUrl?: string | null, shouldPlay?: () => boolean): Promise<boolean> => {
      if (shouldPlay && !shouldPlay()) return false
      allowedToPlayRef.current = shouldPlay
      const primaryResolved = rawUrl ? resolveAudioUrl(rawUrl) : ''
      const fallbackResolved = fallbackRawUrl ? resolveAudioUrl(fallbackRawUrl) : ''
      const targetUrl = primaryResolved || fallbackResolved

      if (!targetUrl) return false

      const requestId = activeRequestIdRef.current + 1
      activeRequestIdRef.current = requestId

      await ensurePlaybackAudioMode()

      if (activeRequestIdRef.current !== requestId || (shouldPlay && !shouldPlay())) {
        return false
      }

      fallbackUrlRef.current =
        primaryResolved && fallbackResolved && primaryResolved !== fallbackResolved
          ? fallbackResolved
          : null
      pendingPlayRef.current = true
      awaitingStartRef.current = true

      try {
        player.replace({ uri: targetUrl })
        void player.seekTo(0).catch(() => undefined)
        player.play()
        return true
      } catch {
        if (fallbackUrlRef.current) {
          const retryUrl = fallbackUrlRef.current
          fallbackUrlRef.current = null
          try {
            player.replace({ uri: retryUrl })
            void player.seekTo(0).catch(() => undefined)
            player.play()
            return true
          } catch {
            pendingPlayRef.current = false
            awaitingStartRef.current = false
            onFinishRef.current?.()
            return false
          }
        }
        pendingPlayRef.current = false
        awaitingStartRef.current = false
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

  const stop = useCallback(() => {
    pronunciationRequestRef.current++
    allowedToPlayRef.current = undefined
    activeRequestIdRef.current += 1
    pendingPlayRef.current = false
    awaitingStartRef.current = false
    fallbackUrlRef.current = null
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
    stop,
    status,
    isPlaying: status.playing || status.isBuffering,
  }
}
