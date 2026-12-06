import { useEffect, useState } from 'react'
import { Image, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio'
import { useWritingImage } from '@/features/practice/hooks/use.writing.image'
import type { UserMistakeItem } from '../types/mistake'
import { Action, Notice } from '@/features/practice/components/practice.ui'

const normalize = (s: string) => s.normalize('NFC').trim().toLowerCase().replace(/[.,!?;:'"()]/g, '').replace(/\s+/g, ' ')

export function ListeningMistakeReview({ item, onReview, busy }: { item: UserMistakeItem; onReview: (correct: boolean, answers: string) => Promise<void>; busy: boolean }) {
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const review = item.question_data!.listening_review!
  const [open, setOpen] = useState(false)
  const audio = useWritingImage(review.audio_url, open)
  const image = useWritingImage(review.image_url, open)
  const player = useAudioPlayer(audio.data ? { uri: audio.data } : null, { updateInterval: 250 })
  const status = useAudioPlayerStatus(player)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [revealed, setRevealed] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    if (review.end_time !== undefined && status.playing && status.currentTime >= review.end_time) player.pause()
  }, [status.currentTime, status.playing, review.end_time, player])
  useEffect(() => () => { player.pause() }, [player])
  const toggle = async () => {
    try {
      setError('')
      if (status.playing) { player.pause(); return }
      const start = review.start_time || 0
      if (status.didJustFinish || status.currentTime < start || (review.end_time !== undefined && status.currentTime >= review.end_time)) await player.seekTo(start)
      player.play()
    } catch { setError(isVi ? 'Không phát được audio. Hãy thử lại.' : 'Could not play audio. Please try again.') }
  }
  const submit = async () => {
    const correct = review.questions.every((q, i) => normalize(answers[i] || '') === normalize(q.correct_answer))
    try { setError(''); await onReview(correct, JSON.stringify(answers)); setRevealed(true) } catch { setError(isVi ? 'Chưa lưu được kết quả ôn tập. Hãy thử lại.' : 'Could not save review result. Please try again.') }
  }
  if (!open) return <Action secondary label={isVi ? 'Ôn lại bài nghe' : 'Review listening'} onPress={() => setOpen(true)} />
  return <View className="gap-3 rounded-2xl border border-border bg-surfaceSubtle p-3">
    {image.data && <Image accessibilityLabel={isVi ? 'Hình minh họa' : 'Illustration'} source={{ uri: image.data }} resizeMode="contain" style={{ width: '100%', height: 180, borderRadius: 12 }} />}
    {review.audio_url ? audio.error || status.error ? <Notice error={isVi ? 'Không tải được audio.' : 'Could not load audio.'} onRetry={() => void audio.refetch()} /> : <Action secondary label={status.playing ? (isVi ? 'Tạm dừng' : 'Pause') : (isVi ? 'Phát đoạn nghe' : 'Play audio')} disabled={!status.isLoaded} onPress={() => void toggle()} /> : <Text className="text-error text-xs">{isVi ? 'Không tìm thấy audio của bài nghe.' : 'Audio not found for this exercise.'}</Text>}
    {review.questions.map((q, i) => <View key={i} className="gap-2 rounded-xl border border-border bg-surface p-3">
      <Text className="font-semibold text-textPrimary">{isVi ? 'Câu' : 'Question'} {i + 1}{q.was_incorrect ? (isVi ? ' · Đã sai lần trước' : ' · Missed previously') : ''}</Text>
      <Text className="text-textPrimary">{q.question_text}</Text>
      {q.options?.length ? q.options.map(option => <TouchableOpacity key={option.key} disabled={revealed || busy} accessibilityRole="radio" accessibilityState={{ checked: answers[i] === option.key }} onPress={() => setAnswers(prev => ({ ...prev, [i]: option.key }))} className={`rounded-xl border p-3 ${answers[i] === option.key ? 'border-primary bg-primarySoft' : 'border-border bg-surface'}`}><Text className="text-textPrimary">{option.key}. {option.text}</Text></TouchableOpacity>) : <TextInput accessibilityLabel={q.question_text} value={answers[i] || ''} editable={!revealed && !busy} autoCapitalize="none" autoCorrect={false} onChangeText={value => setAnswers(prev => ({ ...prev, [i]: value }))} className="rounded-xl border border-border p-3 text-textPrimary" placeholder={isVi ? 'Nhập từ nghe được' : 'Type what you hear'} />}
      {revealed && <Text className="text-success font-semibold">{isVi ? 'Đáp án' : 'Answer'}: {q.correct_answer}</Text>}
    </View>)}
    {!!error && <Notice error={error} />}
    {!revealed && <Action label={isVi ? 'Kiểm tra và lưu' : 'Check & Save'} busy={busy} disabled={!review.questions.length || review.questions.some((_, i) => !answers[i]?.trim())} onPress={() => void submit()} />}
    <Action secondary label={isVi ? 'Đóng' : 'Close'} onPress={() => { player.pause(); setOpen(false) }} />
  </View>
}
