// Trình phát audio cho phòng luyện nghe với đồng bộ lượt nghe từ server, hỗ trợ chế độ im lặng iOS và giao diện Studio
import { useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, AppState, Text, View, type GestureResponderEvent } from 'react-native'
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
import type { ListeningGroup, ListeningKind } from '@/features/practice/types/listening.lifecycle'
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
  const { group, kind, sessionId, position, speed, disabled, onPosition, onRefresh } = props

  const { colors, isDark } = useTheme()
  const { i18n } = useTranslation()
  const vi = !i18n.language.toLowerCase().startsWith('en')
  const media = useWritingImage(group.audio)
  const audioSource = useMemo(() => (media.data ? { uri: media.data } : null), [media.data])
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
  const [isAuthorized, setIsAuthorized] = useState(false)
  const [seekBarWidth, setSeekBarWidth] = useState(0)

  const authorized = useRef(false)
  const completing = useRef(false)
  const restored = useRef(false)
  const lock = useRef(false)
  const mounted = useRef(true)
  const clipRef = useRef<{ start: number; end?: number }>({
    start: group.start,
    end: group.end,
  })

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
      : (plays.remaining ?? Math.max(0, (group.replayLimit ?? 1) - Math.max(0, plays.starts - 1)))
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
          next.remaining ?? (next.starts === previous.starts ? previous.remaining : undefined),
      }
    })
  }, [group.playCount, group.playbackCompleted, group.hasListened, group.replaysRemaining, pending])

  const safeDuration =
    typeof status.duration === 'number' && Number.isFinite(status.duration) && status.duration > 0
      ? status.duration
      : 0

  useEffect(() => {
    if (status.isLoaded && !restored.current) {
      restored.current = true
      const boundEnd = group.end ?? (safeDuration > 0 ? safeDuration : undefined)
      const targetPos =
        boundEnd !== undefined
          ? Math.max(group.start, Math.min(position || group.start, boundEnd))
          : Math.max(group.start, position || group.start)
      void player
        .seekTo(targetPos)
        .catch((e) => setError(failureText(e)))
    }
  }, [status.isLoaded, safeDuration, player, group.start, group.end, position])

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
      setIsAuthorized(false)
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
    const activeEnd = clipRef.current.end
    if (
      authorized.current &&
      (status.didJustFinish || (activeEnd !== undefined && status.currentTime >= activeEnd))
    ) {
      void completeRef.current()
    }
  }, [status.isLoaded, status.currentTime, status.didJustFinish, group.end, onPosition])

  async function play(selected?: { start_time: number; end_time?: number }) {
    if (lock.current || pending || disabled || completionFailed || !status.isLoaded) {
      return
    }
    if (status.playing && !selected) {
      player.pause()
      return
    }
    if (exhausted) return
    if (selected && !group.unlimitedReplay && plays.starts > 0 && remaining <= 0) {
      return
    }

    lock.current = true
    setPending(true)
    setError('')
    try {
      await ensurePlaybackAudioMode()
      if (selected && authorized.current) {
        player.pause()
        const done = await service.playback(kind, sessionId, group.index, 'complete')
        setPlays(done)
        authorized.current = false
        setIsAuthorized(false)
      }
      if (selected) {
        clipRef.current = { start: selected.start_time, end: selected.end_time }
      } else if (!authorized.current) {
        clipRef.current = { start: group.start, end: group.end }
      }
      if (!authorized.current) {
        const next = await service.playback(kind, sessionId, group.index, 'start')
        setPlays(next)
        authorized.current = true
        setIsAuthorized(true)
        completing.current = false
        if (
          selected ||
          plays.completed ||
          next.starts > plays.starts ||
          status.didJustFinish ||
          (clipRef.current.end !== undefined && status.currentTime >= clipRef.current.end)
        ) {
          await player.seekTo(clipRef.current.start)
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
  const effectiveEnd = group.end ?? safeDuration
  const totalSeconds = Math.max(0, effectiveEnd - group.start)
  const progressPercent =
    totalSeconds > 0 ? Math.min(100, (elapsedSeconds / totalSeconds) * 100) : 0

  const canPlayOrPause =
    !disabled && !pending && !completionFailed && status.isLoaded && (status.playing || !exhausted)

  const canReplayFromStart =
    !disabled &&
    !pending &&
    !completionFailed &&
    status.isLoaded &&
    (group.unlimitedReplay || plays.starts === 0 || remaining > 0)

  const canSeek =
    !disabled &&
    !pending &&
    !completionFailed &&
    status.isLoaded &&
    totalSeconds > 0 &&
    (isAuthorized || !exhausted)

  const handleSeekEvent = (event: GestureResponderEvent) => {
    if (!canSeek || seekBarWidth <= 0) return
    const ratio = Math.min(1, Math.max(0, event.nativeEvent.locationX / seekBarWidth))
    const boundEnd = group.end ?? safeDuration
    const targetTime = Math.max(group.start, Math.min(group.start + ratio * totalSeconds, boundEnd))
    void player.seekTo(targetTime).catch(() => undefined)
    onPosition(targetTime)
  }

  const statusLabel = pending
    ? vi
      ? 'Đang xác nhận lượt nghe…'
      : 'Confirming playback…'
    : !status.isLoaded
      ? vi
        ? 'Đang tải audio…'
        : 'Loading audio…'
      : exhausted
        ? vi
          ? 'Đã hết lượt nghe lại'
          : 'No replays remaining'
        : status.playing
          ? vi
            ? 'Đang phát bài nghe'
            : 'Playing audio'
          : plays.completed
            ? vi
              ? 'Nhấn phát lại để nghe tiếp'
              : 'Tap replay to listen again'
            : vi
              ? 'Nhấn để bắt đầu nghe'
              : 'Tap to start listening'

  const replayBadgeLabel = group.unlimitedReplay
    ? vi
      ? 'Nghe không giới hạn'
      : 'Unlimited replays'
    : group.allowReplay === false
      ? vi
        ? 'Nghe 1 lượt'
        : '1 play only'
      : vi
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
            {vi ? 'Bài nghe chưa có audio.' : 'This exercise has no audio yet.'}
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
                : vi
                  ? 'Không tải hoặc phát được audio.'
                  : 'Could not load or play audio.'}
            </Text>
          </View>
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={vi ? 'Tải lại audio' : 'Reload audio'}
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
              {vi ? 'Thử lại' : 'Retry'}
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
                ? vi
                  ? 'Tạm dừng'
                  : 'Pause'
                : plays.completed
                  ? vi
                    ? 'Phát lại đoạn nghe'
                    : 'Replay audio'
                  : vi
                    ? 'Phát audio'
                    : 'Play audio'
            }
            disabled={!canPlayOrPause}
            onPress={() => void play()}
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: canPlayOrPause ? colors.primary : colors.surfaceSubtle,
              alignItems: 'center',
              justifyContent: 'center',
              shadowColor: colors.primary,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: canPlayOrPause ? 0.28 : 0,
              shadowRadius: 8,
              elevation: canPlayOrPause ? 3 : 0,
            }}
          >
            {pending || (!status.isLoaded && !media.error) ? (
              <ActivityIndicator size="small" color={canPlayOrPause ? '#FFFFFF' : colors.primary} />
            ) : status.playing ? (
              <Pause size={20} color="#FFFFFF" fill="#FFFFFF" />
            ) : plays.completed ? (
              <RotateCcw size={19} color={canPlayOrPause ? '#FFFFFF' : colors.textTertiary} />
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
            <View
              accessible
              accessibilityRole="adjustable"
              accessibilityLabel={vi ? 'Tua tiến độ audio' : 'Seek audio progress'}
              accessibilityValue={{
                min: 0,
                max: Math.max(0, totalSeconds),
                now: Math.min(totalSeconds, elapsedSeconds),
              }}
              accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
              onAccessibilityAction={(event) => {
                if (!canSeek) return
                const direction = event.nativeEvent.actionName === 'increment' ? 1 : -1
                const target = Math.max(
                  group.start,
                  Math.min(status.currentTime + direction * 5, group.end ?? safeDuration),
                )
                void player.seekTo(target).catch(() => undefined)
                onPosition(target)
              }}
              onLayout={(e) => setSeekBarWidth(e.nativeEvent.layout.width)}
              onStartShouldSetResponder={() => canSeek}
              onMoveShouldSetResponder={() => canSeek}
              onResponderGrant={handleSeekEvent}
              onResponderMove={handleSeekEvent}
              style={{ paddingVertical: 6, marginVertical: -6 }}
            >
              <AnimatedProgressBar
                percent={progressPercent}
                height={7}
                fillColor={colors.primary}
                trackColor={isDark ? '#1E293B' : '#E2E8F0'}
              />
            </View>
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

          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={vi ? 'Nghe lại từ đầu' : 'Replay from beginning'}
            disabled={!canReplayFromStart}
            onPress={() =>
              void play({
                start_time: group.start,
                end_time: group.end ?? (safeDuration > 0 ? safeDuration : undefined),
              })
            }
            style={{
              width: 40,
              height: 40,
              borderRadius: 14,
              backgroundColor: colors.surfaceSubtle,
              borderWidth: 1,
              borderColor: colors.border,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: canReplayFromStart ? 1 : 0.35,
            }}
          >
            <RotateCcw size={17} color={colors.textPrimary} />
          </AnimatedPressable>
        </View>
      )}

      {group.dialogue && group.dialogue.length > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {group.dialogue.map((line, index) => {
            const segDisabled =
              disabled ||
              pending ||
              completionFailed ||
              !status.isLoaded ||
              (!group.unlimitedReplay && plays.starts > 0 && remaining <= 0)
            return (
              <AnimatedPressable
                key={index}
                accessibilityRole="button"
                accessibilityLabel={`${vi ? 'Nghe đoạn' : 'Play segment'} ${index + 1}`}
                disabled={segDisabled}
                onPress={() => void play({ start_time: line.start_time, end_time: line.end_time })}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 10,
                  backgroundColor: colors.surfaceSubtle,
                  borderWidth: 1,
                  borderColor: colors.border,
                  opacity: segDisabled ? 0.45 : 1,
                }}
              >
                <Play size={11} color={colors.primary} fill={colors.primary} />
                <Text
                  style={{
                    fontSize: 11.5,
                    fontWeight: '700',
                    color: colors.textPrimary,
                  }}
                >
                  {vi ? 'Nghe đoạn' : 'Segment'} {index + 1} · {line.start_time}–{line.end_time}s
                </Text>
              </AnimatedPressable>
            )
          })}
        </View>
      ) : null}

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
            accessibilityLabel={vi ? 'Thử lại' : 'Retry'}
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
              {vi ? 'Thử lại' : 'Retry'}
            </Text>
          </AnimatedPressable>
        </View>
      )}
    </View>
  )
}
