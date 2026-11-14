import { useEffect, useRef, useState } from 'react'
import { AppState, Text, View } from 'react-native'
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio'
import { useWritingImage } from '../hooks/useWritingImage'
import { listeningLifecycleService as service } from '../services/listening-lifecycle.service'
import type {
  ListeningGroup,
  ListeningKind,
} from '../types/listening-lifecycle'
import { Action, Notice, failureText } from './PracticeUi'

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
    [plays, setPlays] = useState({
      starts: group.playCount || 0,
      completed: group.playbackCompleted ?? !!group.hasListened,
    })
  const authorized = useRef(false),
    completing = useRef(false),
    restored = useRef(false),
    lock = useRef(false)
  const latest = useRef(props)
  useEffect(() => {
    latest.current = props
  })
  const exhausted =
    plays.completed &&
    (group.allowReplay === false ||
      Math.max(0, (group.replayLimit ?? 1) - Math.max(0, plays.starts - 1)) <=
        0)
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
    if (completing.current) return
    completing.current = true
    setPending(true)
    player.pause()
    try {
      setPlays(await service.playback(kind, sessionId, group.index, 'complete'))
      authorized.current = false
      await onRefresh()
    } catch (e) {
      setError(failureText(e))
      completing.current = false
    } finally {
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
    if (lock.current || pending || disabled || !status.isLoaded) return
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
      player.setPlaybackRate(speed)
      player.play()
    } catch (e) {
      setError(failureText(e))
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
        <Action
          label={
            pending
              ? 'Đang xác nhận lượt nghe…'
              : status.playing
                ? 'Tạm dừng'
                : exhausted
                  ? 'Đã hết lượt nghe'
                  : !status.isLoaded
                    ? 'Đang tải audio…'
                    : 'Phát audio'
          }
          disabled={
            disabled ||
            pending ||
            !status.isLoaded ||
            (!status.playing && exhausted)
          }
          onPress={() => void play()}
        />
      )}
      <Text className="text-xs leading-5 text-textSecondary">
        {group.allowReplay === false
          ? 'Chỉ nghe một lượt.'
          : `Còn ${Math.max(0, (group.replayLimit ?? 1) - Math.max(0, plays.starts - 1))} lượt nghe lại.`}
      </Text>
      {!!error && (
        <Notice
          error={error}
          onRetry={() =>
            void (status.didJustFinish ||
            (group.end !== undefined && status.currentTime >= group.end)
              ? complete()
              : play())
          }
        />
      )}
    </View>
  )
}
