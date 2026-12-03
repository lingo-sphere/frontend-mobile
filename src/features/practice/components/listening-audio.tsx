import { useEffect, useRef, useState } from 'react'
import { AppState, Text, TouchableOpacity, View } from 'react-native'
import { Pause, Play, RotateCcw } from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio'
import { useWritingImage } from '@/features/practice/hooks/use-writing-image'
import { listeningLifecycleService as service } from '../services/listening-lifecycle.service'
import type {
  ListeningGroup,
  ListeningKind,
} from '../types/listening-lifecycle'
import { Notice, failureText } from '@/features/practice/components/practice-ui'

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
  const media = useWritingImage(group.audio),
    player = useAudioPlayer(media.data ? { uri: media.data } : null, {
      updateInterval: 250,
    }),
    status = useAudioPlayerStatus(player)
  const [pending, setPending] = useState(false),
    [error, setError] = useState(''),
    [plays, setPlays] = useState<{ starts: number; completed: boolean; remaining?: number | null }>({
      starts: group.playCount || 0,
      completed: group.playbackCompleted ?? !!group.hasListened,
      remaining: group.replaysRemaining,
    })
  const authorized = useRef(false),
    completing = useRef(false),
    restored = useRef(false),
    lock = useRef(false)
  const [completionFailed, setCompletionFailed] = useState(false)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])
  const latest = useRef(props)
  useEffect(() => {
    latest.current = props
  })
  const remaining = group.allowReplay === false ? 0 : plays.remaining ?? Math.max(0, (group.replayLimit ?? 1) - Math.max(0, plays.starts - 1))
  const exhausted =
    !group.unlimitedReplay &&
    plays.completed &&
    remaining <= 0
  useEffect(() => {
    if (authorized.current || lock.current) return
    setPlays(previous => {
      const next = { starts: group.playCount || 0, completed: group.playbackCompleted ?? !!group.hasListened, remaining: group.replaysRemaining }
      if (next.starts < previous.starts || (next.starts === previous.starts && previous.completed && !next.completed)) return previous
      return { ...next, remaining: next.remaining ?? (next.starts === previous.starts ? previous.remaining : undefined) }
    })
  }, [group.playCount, group.playbackCompleted, group.hasListened, group.replaysRemaining, pending])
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
    if (status.isLoaded) player.setPlaybackRate(speed)
  }, [speed, status.isLoaded, player])
  useEffect(() => {
    if (disabled) player.pause()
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
      try { await onRefresh() } catch { /* Keep the last acknowledged state when offline. */ }
      lock.current = false
      setPending(false)
    }
  }
  const completeRef = useRef(complete)
  useEffect(() => {
    completeRef.current = complete
  })
  useEffect(() => {
    if (status.isLoaded) onPosition(status.currentTime)
    if (
      authorized.current &&
      (status.didJustFinish ||
        (group.end !== undefined && status.currentTime >= group.end))
    )
      void completeRef.current()
  }, [
    status.isLoaded,
    status.currentTime,
    status.didJustFinish,
    group.end,
    onPosition,
  ])
  async function play() {
    if (lock.current || pending || disabled || completionFailed || !status.isLoaded) return
    if (status.playing) {
      player.pause()
      return
    }
    if (exhausted) return
    lock.current = true
    setPending(true)
    setError('')
    try {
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
        )
          await player.seekTo(group.start)
      }
      if (!mounted.current) return
      player.setPlaybackRate(speed)
      player.play()
    } catch (e) {
      setError(failureText(e))
      try { await onRefresh() } catch { /* Synchronize counters after a rejected/stale start when possible. */ }
    } finally {
      lock.current = false
      setPending(false)
    }
  }
  return (
    <View className="gap-2">
      <Text className="text-textSecondary text-sm">
        Audio · {Math.max(0, Math.floor(status.currentTime - group.start))} /{' '}
        {Math.max(0, Math.floor((group.end ?? status.duration) - group.start))}{' '}
        giây
      </Text>
      {!group.audio ? (
        <Notice error="Bài nghe chưa có audio." />
      ) : media.error ? (
        <Notice
          error={failureText(media.error)}
          onRetry={() => void media.refetch()}
        />
      ) : status.error ? (
        <Notice
          error="Không tải hoặc phát được audio."
          onRetry={() => {
            restored.current = false
            player.replace(media.data ? { uri: media.data } : null)
          }}
        />
      ) : (
        <View className="flex-row items-center gap-2 rounded-xl border border-border bg-surfaceSubtle px-2 py-1">
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Phát lại đoạn nghe" disabled={disabled || pending || completionFailed || !status.isLoaded || status.playing || !plays.completed || exhausted} onPress={() => void play()} className={`h-11 w-11 items-center justify-center rounded-xl ${disabled || pending || !status.isLoaded || status.playing || !plays.completed || exhausted ? 'opacity-35' : ''}`}><RotateCcw size={19} color={theme.colors.textPrimary} /></TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={status.playing ? 'Tạm dừng' : 'Phát audio'} disabled={disabled || pending || completionFailed || !status.isLoaded || (!status.playing && plays.completed)} onPress={() => void play()} className={`h-11 w-11 items-center justify-center rounded-xl ${disabled || pending || !status.isLoaded || (!status.playing && plays.completed) ? 'opacity-35' : ''}`}>{status.playing ? <Pause size={20} color={theme.colors.textPrimary} /> : <Play size={20} color={theme.colors.textPrimary} />}</TouchableOpacity>
          <Text className="flex-1 text-xs text-textSecondary">{pending ? 'Đang xác nhận…' : !status.isLoaded ? 'Đang tải audio…' : exhausted ? 'Đã hết lượt nghe lại' : status.playing ? 'Đang phát' : plays.completed ? 'Nhấn phát lại để nghe tiếp' : 'Sẵn sàng phát'}</Text>
        </View>
      )}
      {!group.unlimitedReplay && <Text className="text-xs leading-5 text-textSecondary">
        {group.allowReplay === false
          ? 'Chỉ nghe một lượt.'
          : `Còn ${remaining} lượt nghe lại.`}
      </Text>}
      {!!error && (
        <Notice
          error={error}
          onRetry={() =>
            void (completionFailed || status.didJustFinish ||
            (group.end !== undefined && status.currentTime >= group.end)
              ? complete()
              : play())
          }
        />
      )}
    </View>
  )
}
