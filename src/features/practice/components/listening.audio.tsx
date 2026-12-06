// Trình phát audio cho phòng luyện nghe với đồng bộ lượt nghe từ server, hỗ trợ chế độ im lặng iOS và giao diện Studio
import { useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, AppState, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import {
  AlertCircle,
  Headphones,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Volume2,
} from 'lucide-react-native'
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio'
import { useTheme } from '@/contexts/theme.context'
import { ensurePlaybackAudioMode } from '@/lib/audio.playback'
import { useWritingImage } from '@/features/practice/hooks/use.writing.image'
import { listeningLifecycleService as service } from '@/features/practice/services/listening.lifecycle.service'
import type {
  ListeningGroup,
  ListeningKind,
} from '@/features/practice/types/listening.lifecycle'
import { failureText } from '@/features/practice/components/practice.ui'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import { AnimatedProgressBar } from '@/components/ui/motion/animated.skeleton'

function formatSeconds(rawSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(rawSeconds) ? rawSeconds : 0))
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${mins}:${secs < 10 ? `0${secs}` : secs}`
}

export function ListeningAudio(props: {
  group: ListeningGroup
  kind: ListeningKind
  sessionId: string
  position: number
  speed: number
  disabled: boolean
  onPosition: (n: number) => void
  onRefresh: () => Promise<void>
}) {
  const {
    group,
    kind,
    sessionId,
    position,
    speed,
    disabled,
    onPosition,
    onRefresh,
  } = props

  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors, isDark } = useTheme()
  const media = useWritingImage(group.audio)
  const audioSource = useMemo(
    () => (media.data ? { uri: media.data } : null),
    [media.data],
  )
  const player = useAudioPlayer(audioSource, {
    updateInterval: 200,
    allowsExternalPlayback: false,
  })
  const status = useAudioPlayerStatus(player)

  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [plays, setPlays] = useState<{
    starts: number
    completed: boolean
    remaining?: number | null
  }>({
    starts: group.playCount || 0,
    completed: group.playbackCompleted ?? !!group.hasListened,
    remaining: group.replaysRemaining,
  })
  const [completionFailed, setCompletionFailed] = useState(false)

  const authorized = useRef(false)
  const completing = useRef(false)
  const restored = useRef(false)
  const lock = useRef(false)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    void ensurePlaybackAudioMode()
    return () => {
      mounted.current = false
    }
  }, [])

  const latest = useRef(props)
  useEffect(() => {
    latest.current = props
  })

  const remaining =
    group.allowReplay === false
      ? 0
      : plays.remaining ??
        Math.max(0, (group.replayLimit ?? 1) - Math.max(0, plays.starts - 1))
  const exhausted = !group.unlimitedReplay && plays.completed && remaining <= 0

  useEffect(() => {
    if (authorized.current || lock.current) return
    setPlays((previous) => {
      const next = {
        starts: group.playCount || 0,
        completed: group.playbackCompleted ?? !!group.hasListened,
        remaining: group.replaysRemaining,
      }
      if (
        next.starts < previous.starts ||
        (next.starts === previous.starts && previous.completed && !next.completed)
      ) {
        return previous
      }
      return {
        ...next,
        remaining:
          next.remaining ??
          (next.starts === previous.starts ? previous.remaining : undefined),
      }
    })
  }, [
    group.playCount,
    group.playbackCompleted,
    group.hasListened,
    group.replaysRemaining,
    pending,
  ])

  useEffect(() => {
    if (status.isLoaded && !restored.current) {
      restored.current = true
      void player
        .seekTo(
          Math.max(
            group.start,
            Math.min(position || group.start, group.end ?? status.duration),
          ),
        )
        .catch((e) => setError(failureText(e)))
    }
  }, [
    status.isLoaded,
    status.duration,
    player,
    group.start,
    group.end,
    position,
  ])

  useEffect(() => {
    if (status.isLoaded) {
      player.setPlaybackRate(speed)
    }
  }, [speed, status.isLoaded, player])

  useEffect(() => {
    if (disabled) {
      player.pause()
    }
  }, [disabled, player])

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        latest.current.onPosition(player.currentTime)
        player.pause()
      }
    })
    return () => {
      sub.remove()
      latest.current.onPosition(player.currentTime)
      player.pause()
    }
  }, [player])

  async function complete() {
    if (!authorized.current || completing.current || lock.current) return
    completing.current = true
    lock.current = true
    setCompletionFailed(false)
    setError('')
    setPending(true)
    player.pause()
    try {
      setPlays(await service.playback(kind, sessionId, group.index, 'complete'))
      authorized.current = false
    } catch (e) {
      setError(failureText(e))
      completing.current = false
      setCompletionFailed(true)
    } finally {
      try {
        await onRefresh()
      } catch {}
      lock.current = false
      setPending(false)
    }
  }

  const completeRef = useRef(complete)
  useEffect(() => {
    completeRef.current = complete
  })

  useEffect(() => {
    if (status.isLoaded) {
      onPosition(status.currentTime)
    }
    if (
      authorized.current &&
      (status.didJustFinish ||
        (group.end !== undefined && status.currentTime >= group.end))
    ) {
      void completeRef.current()
    }
  }, [
    status.isLoaded,
    status.currentTime,
    status.didJustFinish,
    group.end,
    onPosition,
  ])

  async function play() {
    if (lock.current || pending || disabled || completionFailed || !status.isLoaded) {
      return
    }
    if (status.playing) {
      player.pause()
      return
    }
    if (exhausted) return

    lock.current = true
    setPending(true)
    setError('')
    try {
      await ensurePlaybackAudioMode()
      if (!authorized.current) {
        const next = await service.playback(
          kind,
          sessionId,
          group.index,
          'start',
        )
        setPlays(next)
        authorized.current = true
        completing.current = false
        if (
          plays.completed ||
          status.didJustFinish ||
          (group.end !== undefined && status.currentTime >= group.end)
        ) {
          await player.seekTo(group.start)
        }
      }
      if (!mounted.current) return
      player.setPlaybackRate(speed)
      player.play()
    } catch (e) {
      setError(failureText(e))
      try {
        await onRefresh()
      } catch {}
    } finally {
      lock.current = false
      setPending(false)
    }
  }

  const elapsedSeconds = Math.max(0, status.currentTime - group.start)
  const totalSeconds = Math.max(0, (group.end ?? status.duration) - group.start)
  const progressPercent =
    totalSeconds > 0 ? Math.min(100, (elapsedSeconds / totalSeconds) * 100) : 0

  const canPlayOrPause =
    !disabled &&
    !pending &&
    !completionFailed &&
    status.isLoaded &&
    (status.playing || !plays.completed)

  const canReplay =
    !disabled &&
    !pending &&
    !completionFailed &&
    status.isLoaded &&
    !status.playing &&
    plays.completed &&
    !exhausted

  const statusLabel = pending
    ? isVi
      ? 'Đang xác nhận lượt nghe…'
      : 'Confirming playback…'
    : !status.isLoaded
      ? isVi
        ? 'Đang tải audio…'
        : 'Loading audio…'
      : exhausted
        ? isVi
          ? 'Đã hết lượt nghe lại'
          : 'No replays left'
        : status.playing
          ? isVi
            ? 'Đang phát bài nghe'
            : 'Playing audio'
          : plays.completed
            ? isVi
              ? 'Nhấn phát lại để nghe tiếp'
              : 'Tap replay to listen again'
            : isVi
              ? 'Nhấn để bắt đầu nghe'
              : 'Tap to start listening'

  const replayBadgeLabel = group.unlimitedReplay
    ? isVi
      ? 'Nghe không giới hạn'
      : 'Unlimited replays'
    : group.allowReplay === false
      ? isVi
        ? 'Nghe 1 lượt'
        : '1 play only'
      : isVi
        ? `Còn ${remaining} lượt nghe lại`
        : `${remaining} replays left`

  const handleRetryAudio = () => {
    restored.current = false
    setError('')
    void ensurePlaybackAudioMode().then(() => {
      if (audioSource) {
        player.replace(audioSource)
      } else {
        void media.refetch()
      }
    })
  }

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: status.playing
          ? isDark
            ? 'rgba(129, 140, 248, 0.45)'
            : 'rgba(43, 53, 206, 0.28)'
          : colors.border,
        padding: 14,
        gap: 12,
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: isDark ? 0.22 : 0.06,
        shadowRadius: 12,
        elevation: 2,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
          <View
            style={{
              width: 30,
              height: 30,
              borderRadius: 10,
              backgroundColor: status.playing
                ? isDark
                  ? 'rgba(99, 102, 241, 0.24)'
                  : '#EEF2FF'
                : colors.surfaceSubtle,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {status.playing ? (
              <Volume2 size={16} color={colors.primary} />
            ) : (
              <Headphones size={16} color={colors.primary} />
            )}
          </View>
          <Text
            numberOfLines={1}
            style={{
              flex: 1,
              fontSize: 13,
              fontWeight: '700',
              color: status.playing ? colors.primary : colors.textPrimary,
            }}
          >
            {statusLabel}
          </Text>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {speed !== 1 ? (
            <View
              style={{
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 999,
                backgroundColor: isDark ? 'rgba(99, 102, 241, 0.2)' : '#EEF2FF',
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: '700', color: colors.primary }}>
                {speed}×
              </Text>
            </View>
          ) : null}
          <View
            style={{
              paddingHorizontal: 9,
              paddingVertical: 4,
              borderRadius: 999,
              backgroundColor: exhausted
                ? isDark
                  ? 'rgba(244, 63, 94, 0.16)'
                  : '#FFF1F2'
                : colors.surfaceSubtle,
              borderWidth: 1,
              borderColor: exhausted
                ? isDark
                  ? 'rgba(244, 63, 94, 0.3)'
                  : '#FECDD3'
                : colors.border,
            }}
          >
            <Text
              style={{
                fontSize: 11,
                fontWeight: '600',
                color: exhausted ? colors.error : colors.textSecondary,
              }}
            >
              {replayBadgeLabel}
            </Text>
          </View>
        </View>
      </View>

      {!group.audio ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            padding: 12,
            borderRadius: 14,
            backgroundColor: isDark ? 'rgba(244, 63, 94, 0.12)' : '#FFF1F2',
            borderWidth: 1,
            borderColor: isDark ? 'rgba(244, 63, 94, 0.28)' : '#FECDD3',
          }}
        >
          <AlertCircle size={16} color={colors.error} />
          <Text style={{ flex: 1, fontSize: 13, color: colors.error, fontWeight: '600' }}>
            {isVi ? 'Bài nghe chưa có audio.' : 'No audio available for this exercise.'}
          </Text>
        </View>
      ) : media.error || status.error ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            padding: 12,
            borderRadius: 14,
            backgroundColor: isDark ? 'rgba(244, 63, 94, 0.12)' : '#FFF1F2',
            borderWidth: 1,
            borderColor: isDark ? 'rgba(244, 63, 94, 0.28)' : '#FECDD3',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
            <AlertCircle size={16} color={colors.error} />
            <Text style={{ flex: 1, fontSize: 13, color: colors.error, fontWeight: '600' }}>
              {media.error
                ? failureText(media.error)
                : isVi
                  ? 'Không tải hoặc phát được audio.'
                  : 'Could not load or play audio.'}
            </Text>
          </View>
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={isVi ? 'Tải lại audio' : 'Reload audio'}
            onPress={() => {
              if (media.error) {
                void media.refetch()
              } else {
                handleRetryAudio()
              }
            }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
              paddingHorizontal: 12,
              paddingVertical: 8,
              borderRadius: 10,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <RefreshCw size={13} color={colors.textPrimary} />
            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>
              {isVi ? 'Thử lại' : 'Retry'}
            </Text>
          </AnimatedPressable>
        </View>
      ) : (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={
              status.playing
                ? isVi
                  ? 'Tạm dừng'
                  : 'Pause'
                : plays.completed
                  ? isVi
                    ? 'Phát lại đoạn nghe'
                    : 'Replay audio'
                  : isVi
                    ? 'Phát audio'
                    : 'Play audio'
            }
            disabled={plays.completed && !status.playing ? !canReplay : !canPlayOrPause}
            onPress={() => void play()}
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor:
                (plays.completed && !status.playing ? canReplay : canPlayOrPause)
                  ? colors.primary
                  : colors.surfaceSubtle,
              alignItems: 'center',
              justifyContent: 'center',
              shadowColor: colors.primary,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity:
                (plays.completed && !status.playing ? canReplay : canPlayOrPause)
                  ? 0.28
                  : 0,
              shadowRadius: 8,
              elevation:
                (plays.completed && !status.playing ? canReplay : canPlayOrPause)
                  ? 3
                  : 0,
            }}
          >
            {pending || (!status.isLoaded && !media.error) ? (
              <ActivityIndicator
                size="small"
                color={
                  (plays.completed && !status.playing ? canReplay : canPlayOrPause)
                    ? '#FFFFFF'
                    : colors.primary
                }
              />
            ) : status.playing ? (
              <Pause size={20} color="#FFFFFF" fill="#FFFFFF" />
            ) : plays.completed ? (
              <RotateCcw
                size={19}
                color={canReplay ? '#FFFFFF' : colors.textTertiary}
              />
            ) : (
              <Play
                size={20}
                color={canPlayOrPause ? '#FFFFFF' : colors.textTertiary}
                fill={canPlayOrPause ? '#FFFFFF' : colors.textTertiary}
                style={{ marginLeft: 2 }}
              />
            )}
          </AnimatedPressable>

          <View style={{ flex: 1, gap: 6 }}>
            <AnimatedProgressBar
              percent={progressPercent}
              height={7}
              fillColor={colors.primary}
              trackColor={isDark ? '#1E293B' : '#E2E8F0'}
            />
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '700',
                  color: colors.textPrimary,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {formatSeconds(elapsedSeconds)}
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '600',
                  color: colors.textSecondary,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {formatSeconds(totalSeconds)}
              </Text>
            </View>
          </View>

          {!plays.completed ? (
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={isVi ? 'Phát lại đoạn nghe' : 'Replay audio'}
              disabled={!canReplay}
              onPress={() => void play()}
              style={{
                width: 40,
                height: 40,
                borderRadius: 14,
                backgroundColor: colors.surfaceSubtle,
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: canReplay ? 1 : 0.35,
              }}
            >
              <RotateCcw size={17} color={colors.textPrimary} />
            </AnimatedPressable>
          ) : null}
        </View>
      )}

      {!!error && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            padding: 10,
            borderRadius: 12,
            backgroundColor: isDark ? 'rgba(244, 63, 94, 0.12)' : '#FFF1F2',
            borderWidth: 1,
            borderColor: isDark ? 'rgba(244, 63, 94, 0.25)' : '#FECDD3',
          }}
        >
          <Text style={{ flex: 1, fontSize: 12, color: colors.error, fontWeight: '600' }}>
            {error}
          </Text>
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={isVi ? 'Thử lại' : 'Retry'}
            onPress={() =>
              void (completionFailed ||
              status.didJustFinish ||
              (group.end !== undefined && status.currentTime >= group.end)
                ? complete()
                : play())
            }
            style={{
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 8,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>
              {isVi ? 'Thử lại' : 'Retry'}
            </Text>
          </AnimatedPressable>
        </View>
      )}
    </View>
  )
}
