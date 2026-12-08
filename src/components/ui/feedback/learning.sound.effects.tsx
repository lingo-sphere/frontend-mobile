// Một audio player duy nhất cho hiệu ứng bài tập, tự dừng khi tắt cấu hình hoặc xuống nền.
import { useEffect, useRef } from 'react'
import { AppState } from 'react-native'
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio'
import { settingsStore } from '@/features/user/store/settings.store'
import { subscribeLearningSoundEffects } from '@/lib/learning.sound.effects'

const sounds = {
  correct: require('@/assets/audio/answer.correct.wav'),
  incorrect: require('@/assets/audio/answer.incorrect.wav'),
}

export function LearningSoundEffects() {
  const player = useAudioPlayer(null)
  const status = useAudioPlayerStatus(player)
  const pending = useRef(false)
  const lastEffect = useRef<'correct' | 'incorrect' | null>(null)
  const isLoadedRef = useRef(false)

  useEffect(() => {
    isLoadedRef.current = status.isLoaded
  }, [status.isLoaded])

  useEffect(() => {
    const enabled = () =>
      AppState.currentState === 'active' &&
      settingsStore.getSnapshot().status === 'ready' &&
      settingsStore.getSnapshot().data?.soundEffects === true
    const stop = () => {
      pending.current = false
      try {
        player.pause()
      } catch {
        void 0
      }
    }
    const unsubscribe = subscribeLearningSoundEffects((effect) => {
      if (!enabled()) return
      try {
        player.pause()
        if (lastEffect.current === effect && isLoadedRef.current) {
          pending.current = false
          void player.seekTo(0)
          player.play()
        } else {
          lastEffect.current = effect
          pending.current = true
          player.replace(sounds[effect])
        }
      } catch {
        pending.current = false
      }
    })
    const settings = settingsStore.subscribe(() => {
      if (!enabled()) stop()
    })
    const appState = AppState.addEventListener('change', (state) => {
      if (state !== 'active') stop()
    })
    return () => {
      unsubscribe()
      settings()
      appState.remove()
      stop()
    }
  }, [player])

  useEffect(() => {
    if (
      pending.current &&
      status.isLoaded &&
      settingsStore.getSnapshot().status === 'ready' &&
      settingsStore.getSnapshot().data?.soundEffects === true &&
      AppState.currentState === 'active'
    ) {
      pending.current = false
      try {
        void player.seekTo(0)
        player.play()
      } catch {
        void 0
      }
    }
  }, [status.isLoaded, player])

  return null
}
