import { listeningText as lt } from '@/features/practice/lib/listening.text'
import { useTranslation } from 'react-i18next'
import { useEffect, useState } from 'react'
import { Image, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio'
import { useTheme } from '@/contexts/theme.context'
import { useWritingImage } from '@/features/practice/hooks/use.writing.image'
import type { UserMistakeItem } from '@/features/practice/types/mistake'
import { ensurePlaybackAudioMode } from '@/lib/audio.playback'
import { playLearningSoundEffect } from '@/lib/learning.sound.effects'
import { Action, Notice } from '@/features/practice/components/practice.ui'

const normalize = (s: string) =>
  s
    .normalize('NFC')
    .trim()
    .toLowerCase()
    .replace(/[.,!?;:'"()]/g, '')
    .replace(/\s+/g, ' ')

export function ListeningMistakeReview({
  item,
  onReview,
  busy,
}: {
  item: UserMistakeItem
  onReview: (correct: boolean, answers: string) => Promise<void>
  busy: boolean
}) {
  useTranslation('listening')
  const { colors } = useTheme()

  const review = item.question_data?.listening_review
  const [open, setOpen] = useState(false)
  const audio = useWritingImage(review?.audio_url, open && Boolean(review))
  const image = useWritingImage(review?.image_url, open && Boolean(review))
  const player = useAudioPlayer(audio.data ? { uri: audio.data } : null, { updateInterval: 250 })
  const status = useAudioPlayerStatus(player)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [revealed, setRevealed] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    if (review?.end_time !== undefined && status.playing && status.currentTime >= review.end_time)
      player.pause()
  }, [status.currentTime, status.playing, review?.end_time, player])
  useEffect(
    () => () => {
      player.pause()
    },
    [player],
  )
  if (!review) return null
  const toggle = async () => {
    try {
      setError('')
      if (status.playing) {
        player.pause()
        return
      }
      const start = review.start_time || 0
      if (
        status.didJustFinish ||
        status.currentTime < start ||
        (review.end_time !== undefined && status.currentTime >= review.end_time)
      )
        await player.seekTo(start)
      await ensurePlaybackAudioMode()
      player.play()
    } catch {
      setError(lt('Không phát được audio. Hãy thử lại.'))
    }
  }
  const submit = async () => {
    const correct = review.questions.every(
      (q, i) => normalize(answers[i] || '') === normalize(q.correct_answer),
    )
    try {
      setError('')
      await onReview(correct, JSON.stringify(answers))
      playLearningSoundEffect(correct ? 'correct' : 'incorrect')
      setRevealed(true)
    } catch {
      setError(lt('Chưa lưu được kết quả ôn tập. Hãy thử lại.'))
    }
  }
  if (!open) return <Action secondary label={lt('Ôn lại bài nghe')} onPress={() => setOpen(true)} />
  return (
    <View className="gap-3 rounded-2xl border border-border bg-surfaceSubtle p-3">
      {image.data ? (
        <Image
          accessibilityLabel={lt('Hình minh họa')}
          source={{ uri: image.data }}
          resizeMode="contain"
          style={{ width: '100%', height: 180, borderRadius: 12 }}
        />
      ) : null}
      {review.audio_url ? (
        audio.error || status.error ? (
          <Notice error={lt('Không tải được audio.')} onRetry={() => void audio.refetch()} />
        ) : (
          <Action
            secondary
            label={status.playing ? lt('Tạm dừng') : lt('Phát đoạn nghe')}
            disabled={!status.isLoaded}
            onPress={() => void toggle()}
          />
        )
      ) : (
        <Text className="text-error text-xs">{lt('Không tìm thấy audio của bài nghe.')}</Text>
      )}
      {review.questions.map((q, i) => (
        <View key={i} className="gap-2 rounded-xl border border-border bg-surface p-3">
          <Text className="font-semibold text-textPrimary">
            {lt('Câu')} {i + 1}
            {q.was_incorrect ? ` ${lt('· Đã sai lần trước')}` : ''}
          </Text>
          <Text className="text-textPrimary">{q.question_text}</Text>
          {q.options?.length ? (
            q.options.map((option) => (
              <TouchableOpacity
                key={option.key}
                disabled={revealed || busy}
                accessibilityRole="radio"
                accessibilityState={{ checked: answers[i] === option.key }}
                onPress={() => setAnswers((prev) => ({ ...prev, [i]: option.key }))}
                className={`rounded-xl border p-3 ${answers[i] === option.key ? 'border-primary bg-primarySoft' : 'border-border bg-surface'}`}
              >
                <Text className="text-textPrimary">
                  {option.key}. {option.text}
                </Text>
              </TouchableOpacity>
            ))
          ) : (
            <TextInput
              accessibilityLabel={q.question_text}
              value={answers[i] || ''}
              editable={!revealed && !busy}
              autoCapitalize="none"
              autoCorrect={false}
              onChangeText={(value) => setAnswers((prev) => ({ ...prev, [i]: value }))}
              className="rounded-xl border border-border p-3 text-textPrimary"
              placeholder={lt('Nhập từ nghe được')}
              placeholderTextColor={colors.textTertiary}
            />
          )}
          {revealed && (
            <Text className="text-success font-semibold">
              {lt('Đáp án:')} {q.correct_answer}
            </Text>
          )}
        </View>
      ))}
      {!!error && <Notice error={error} />}
      {!revealed && (
        <Action
          label={lt('Kiểm tra và lưu')}
          busy={busy}
          disabled={
            !review.questions.length || review.questions.some((_, i) => !answers[i]?.trim())
          }
          onPress={() => void submit()}
        />
      )}
      <Action
        secondary
        label={lt('Đóng')}
        onPress={() => {
          player.pause()
          setOpen(false)
        }}
      />
    </View>
  )
}
