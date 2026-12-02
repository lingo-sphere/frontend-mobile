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

  const pendingPlayRef = useRef(false)
  const fallbackUrlRef = useRef<string | null>(null)
  const activeRequestIdRef = useRef(0)
  const onFinishRef = useRef(options?.onFinish)

  useEffect(() => {
    onFinishRef.current = options?.onFinish
  }, [options?.onFinish])

  useEffect(() => {
    if (status.playing) {
      pendingPlayRef.current = false
      return
    }

    if (status.error && fallbackUrlRef.current) {
      const nextFallback = fallbackUrlRef.current
      fallbackUrlRef.current = null
      pendingPlayRef.current = true
      try {
        player.replace({ uri: nextFallback })
        player.play()
      } catch {
        pendingPlayRef.current = false
        onFinishRef.current?.()
      }
      return
    }

    if (status.error) {
      pendingPlayRef.current = false
      onFinishRef.current?.()
      return
    }

    if (status.isLoaded && pendingPlayRef.current && !status.didJustFinish) {
      try {
        player.play()
      } catch {
        pendingPlayRef.current = false
      }
    }
  }, [player, status.didJustFinish, status.error, status.isLoaded, status.playing])

  useEffect(() => {
    if (status.didJustFinish) {
      pendingPlayRef.current = false
      fallbackUrlRef.current = null
      onFinishRef.current?.()
    }
  }, [status.didJustFinish])

  const playUrl = useCallback(
    async (rawUrl?: string | null, fallbackRawUrl?: string | null): Promise<boolean> => {
      const primaryResolved = rawUrl ? resolveAudioUrl(rawUrl) : ''
      const fallbackResolved = fallbackRawUrl ? resolveAudioUrl(fallbackRawUrl) : ''
      const targetUrl = primaryResolved || fallbackResolved

      if (!targetUrl) return false

      const requestId = activeRequestIdRef.current + 1
      activeRequestIdRef.current = requestId

      await ensurePlaybackAudioMode()

      if (activeRequestIdRef.current !== requestId) {
        return false
      }

      fallbackUrlRef.current =
        primaryResolved && fallbackResolved && primaryResolved !== fallbackResolved
          ? fallbackResolved
          : null
      pendingPlayRef.current = true

      try {
        player.replace({ uri: targetUrl })
        player.play()
        return true
      } catch {
        if (fallbackUrlRef.current) {
          const retryUrl = fallbackUrlRef.current
          fallbackUrlRef.current = null
          try {
            player.replace({ uri: retryUrl })
            player.play()
            return true
          } catch {
            pendingPlayRef.current = false
            onFinishRef.current?.()
            return false
          }
        }
        pendingPlayRef.current = false
        onFinishRef.current?.()
        return false
      }
    },
    [player],
  )

  const playPronunciation = useCallback(
    async ({ word, accent = 'us', audioUrl }: PlayPronunciationParams): Promise<boolean> => {
      const ttsFallback = word ? buildPronunciationAudioUrl(word, accent) : ''
      return playUrl(audioUrl, ttsFallback)
    },
    [playUrl],
  )

  const stop = useCallback(() => {
    activeRequestIdRef.current += 1
    pendingPlayRef.current = false
    fallbackUrlRef.current = null
    try {
      player.pause()
    } catch {
      return
    }
  }, [player])

  return {
    playUrl,
    playPronunciation,
    stop,
    status,
    isPlaying: status.playing || status.isBuffering,
  }
}
