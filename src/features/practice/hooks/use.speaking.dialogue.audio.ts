// Tự phát lời AI theo lượt, dùng TTS khi media lỗi và ngăn audio cũ phát sau khi chuyển lượt.
import { useCallback, useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { DialogueTurn } from '@/features/practice/types/speaking'
import { resolveDialogueAudio } from '@/features/practice/services/speaking.audio.service'
import { useDialogueAudioPlayer } from '@/features/practice/hooks/use.dialogue.audio.player'

export function useSpeakingDialogueAudio(
  turn: DialogueTurn | undefined,
  enabled: boolean,
  onFinish: () => void,
) {
  const playback = useDialogueAudioPlayer(onFinish)
  const [ttsOverride, setTtsOverride] = useState<string | null>(null)
  const turnKey = JSON.stringify([
    turn?.turn_number,
    turn?.text_en,
    turn?.prompt_audio_id,
  ])
  const generate = ttsOverride === turnKey
  const query = useQuery({
    queryKey: ['speaking-dialogue-audio', turnKey, generate],
    enabled: enabled && turn?.speaker === 'AI',
    queryFn: () => {
      if (!turn) throw new Error('Dialogue turn is missing')
      return resolveDialogueAudio(turn, generate)
    },
    staleTime: Infinity,
    retry: 1,
  })
  const { play, stop } = playback
  const blockedAutoplay = useRef<string | null>(null)
  const stopPlayback = useCallback(() => {
    blockedAutoplay.current = turnKey
    stop()
  }, [turnKey, stop])

  useEffect(() => {
    blockedAutoplay.current = null
  }, [turnKey, enabled])

  useEffect(() => {
    if (enabled && query.data && blockedAutoplay.current !== turnKey)
      void play(query.data)
    return stop
  }, [enabled, turnKey, query.data, play, stop])

  useEffect(() => {
    if (
      enabled &&
      playback.status.error &&
      query.data === playback.source &&
      !generate
    )
      setTtsOverride(turnKey)
  }, [
    enabled,
    playback.status.error,
    playback.source,
    query.data,
    generate,
    turnKey,
  ])

  async function toggle() {
    if (playback.status.playing) stopPlayback()
    else {
      blockedAutoplay.current = null
      if (query.data) await play(query.data)
      else await query.refetch()
    }
  }

  return {
    ...playback,
    stop: stopPlayback,
    toggle,
    loading: query.isFetching || playback.status.isBuffering,
    error: query.isError || (generate && !!playback.status.error),
  }
}
