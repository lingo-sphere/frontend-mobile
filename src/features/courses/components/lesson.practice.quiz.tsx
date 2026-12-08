// Bài tập trắc nghiệm ôn tập ngắn ngay trong chi tiết bài học khóa học.
import { useState } from 'react'
import { Text, TouchableOpacity, View } from 'react-native'
import { Image } from 'expo-image'
import { useTranslation } from 'react-i18next'
import type { LessonQuestion } from '@/types/api.types'
import { useImperativeAudioPlayer } from '@/lib/audio.playback'
import { playLearningSoundEffect } from '@/lib/learning.sound.effects'
import { resolveMediaUrl } from '@/lib/media.utils'

export function LessonPracticeQuiz({ questions }: { questions: LessonQuestion[] }) {
  const { i18n } = useTranslation()
  const vi = i18n.language.startsWith('vi')
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [submitted, setSubmitted] = useState(false)
  const { playUrl } = useImperativeAudioPlayer()
  const options = (q: LessonQuestion) => q.options.map((o, index) => typeof o === 'string' ? { key: String.fromCharCode(65 + index), text: o } : o)
  const correct = (q: LessonQuestion, key: string) => {
    const expected = (q.correct_option || q.correct_answer || '').trim().toLowerCase()
    const option = options(q).find(o => o.key === key)
    return Boolean(expected && (expected === key.toLowerCase() || expected === option?.text.trim().toLowerCase()))
  }
  const score = questions.filter((q, index) => answers[index] && correct(q, answers[index])).length
  return <View className="bg-surface rounded-2xl p-4 border border-border gap-4">
    <Text className="font-bold text-textPrimary">{vi ? 'Ôn tập bài học' : 'Lesson practice'} · {Object.keys(answers).length}/{questions.length}</Text>
    {submitted ? <Text accessibilityRole="status" className="font-bold text-primary">{score}/{questions.length} · {Math.round(score / questions.length * 100)}%</Text> : null}
    {questions.map((q, index) => <View key={q._id || index} className="gap-2">
      <Text className="font-bold text-textPrimary">{index + 1}. {q.prompt || q.question_text}</Text>
      {q.image_url ? <Image source={{ uri: resolveMediaUrl(q.image_url) }} style={{ width: '100%', height: 180 }} contentFit="contain" /> : null}
      {q.audio_url || q.media_url ? <TouchableOpacity accessibilityRole="button" onPress={() => void playUrl(q.audio_url || q.media_url)}><Text className="text-primary">{vi ? 'Nghe câu hỏi' : 'Play question audio'}</Text></TouchableOpacity> : null}
      {options(q).map(o => <TouchableOpacity key={o.key} disabled={submitted} onPress={() => setAnswers(value => ({ ...value, [index]: o.key }))} className={`p-3 rounded-xl border ${submitted && correct(q, o.key) ? 'bg-successSoft border-success' : submitted && answers[index] === o.key ? 'bg-errorSoft border-error' : answers[index] === o.key ? 'bg-primarySoft border-primary' : 'bg-surfaceSubtle border-border'}`}><Text className="text-textPrimary">{o.key}. {o.text}</Text></TouchableOpacity>)}
      {submitted && q.explanation ? <Text className="text-textSecondary">{q.explanation}</Text> : null}
    </View>)}
    <TouchableOpacity accessibilityRole="button" onPress={() => { if (submitted) { setAnswers({}); setSubmitted(false) } else { setSubmitted(true); playLearningSoundEffect(score === questions.length ? 'correct' : 'incorrect') } }} className="bg-primary rounded-xl p-3 items-center"><Text className="font-bold text-white">{submitted ? vi ? 'Luyện lại' : 'Practice again' : vi ? 'Kiểm tra đáp án' : 'Check answers'}</Text></TouchableOpacity>
  </View>
}
