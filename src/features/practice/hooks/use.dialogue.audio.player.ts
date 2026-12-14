// Player hội thoại phát trực tiếp URI và chỉ dừng khi được yêu cầu hoặc rời màn hình.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  useAudioPlayer,
  useAudioPlayerStatus,
  setAudioModeAsync,
} from 'expo-audio'
import { showToast } from '@/components/ui/feedback/feedback.service'
import { createDialogueAudioController } from '@/features/practice/lib/dialogue.audio.controller'
import { tUi } from '@/i18n/ui.text'

export async function setDialogueAudioMode(recording: boolean) {
  await setAudioModeAsync({
    allowsRecording: recording,
    playsInSilentMode: true,
    shouldRouteThroughEarpiece: false,
    shouldPlayInBackground: false,
    interruptionMode: 'doNotMix',
  })
}

export function useDialogueAudioPlayer(onFinish?: () => void) {
  const player = useAudioPlayer(null, { updateInterval: 150 })
  const status = useAudioPlayerStatus(player)
  const [source, setSource] = useState<string | null>(null)
  const controller = useMemo(
    () =>
      createDialogueAudioController(player, () => setDialogueAudioMode(false)),
    [player],
  )
  const finishRef = useRef(onFinish)
  useEffect(() => {
    finishRef.current = onFinish
  }, [onFinish])
  const play = useCallback(
    async (uri: string) => {
      try {
        if (await controller.play(uri)) setSource(uri)
      } catch {
        showToast({
          type: 'error',
          message: tUi('Không thể phát âm thanh. Vui lòng thử lại.'),
        })
      }
    },
    [controller],
  )
  useEffect(() => {
    if (status.didJustFinish) finishRef.current?.()
  }, [status.didJustFinish])
  useEffect(() => controller.stop, [controller])
  return { play, stop: controller.stop, status, source }
}
