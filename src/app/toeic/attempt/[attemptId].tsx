// Màn hình Xem lại chi tiết bài làm TOEIC, đáp án chọn, đáp án đúng và lời giải thích
import React, { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, router } from 'expo-router'
import { useAudioPlayer } from 'expo-audio'
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Volume2,
  Lightbulb,
  Headphones,
  BookOpen,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useExamAttemptResultQuery } from '@/features/toeic/hooks/use.toeic.query'

interface QuestionAnswerItem {
  question_number: number
  selected_option?: string
  correct_option: string
  is_correct: boolean
  is_skipped: boolean
  question_text?: string
  options?: Array<{ key: string; text: string }>
  explanation?: string
  audio_url?: string
}

function QuestionReviewCard({
  item,
  onPlayAudio,
}: {
  item: QuestionAnswerItem
  onPlayAudio: (url?: string) => void
}) {
  return (
    <View className="bg-white rounded-2xl p-4 border border-[#e2e8f0]">
      <View className="flex-row justify-between items-center mb-2.5">
        <View className="bg-[#ecfdf5] px-2 py-0.5 rounded-md">
          <Text className="text-xs font-bold text-[#059669]">Câu {item.question_number}</Text>
        </View>

        <View>
          {item.is_correct ? (
            <View className="flex-row items-center px-2 py-0.5 rounded-md gap-1 bg-[#dcfce7]">
              <CheckCircle2 size={14} color={theme.colors.success} />
              <Text className="text-[11px] font-bold text-[#15803d]">Chính xác</Text>
            </View>
          ) : item.is_skipped ? (
            <View className="flex-row items-center px-2 py-0.5 rounded-md gap-1 bg-[#f3f4f6]">
              <HelpCircle size={14} color={theme.colors.textTertiary} />
              <Text className="text-[11px] font-bold text-[#94a3b8]">Chưa làm</Text>
            </View>
          ) : (
            <View className="flex-row items-center px-2 py-0.5 rounded-md gap-1 bg-[#fee2e2]">
              <XCircle size={14} color={theme.colors.error} />
              <Text className="text-[11px] font-bold text-[#b91c1c]">Chưa đúng</Text>
            </View>
          )}
        </View>
      </View>

      {item.audio_url ? (
        <TouchableOpacity
          className="flex-row items-center bg-[#ecfdf5] px-2.5 py-1.5 rounded-lg gap-1.5 self-start mb-2.5"
          onPress={() => onPlayAudio(item.audio_url)}
          activeOpacity={0.7}
        >
          <Volume2 size={16} color={theme.colors.primary} />
          <Text className="text-xs font-semibold text-[#059669]">Nghe âm thanh câu hỏi</Text>
        </TouchableOpacity>
      ) : null}

      {item.question_text ? (
        <Text className="text-sm text-[#0f172a] leading-5 mb-2.5">{item.question_text}</Text>
      ) : null}

      <View className="gap-2">
        {(item.options || [
          { key: 'A', text: 'Đáp án A' },
          { key: 'B', text: 'Đáp án B' },
          { key: 'C', text: 'Đáp án C' },
          { key: 'D', text: 'Đáp án D' },
        ]).map((opt) => {
          const isSelected = item.selected_option === opt.key
          const isCorrect = item.correct_option === opt.key
          const isWrongSelection = isSelected && !isCorrect

          return (
            <View
              key={opt.key}
              className={`flex-row items-center rounded-xl p-2.5 border ${
                isCorrect
                  ? 'bg-[#ecfdf5] border-[#10b981]'
                  : isWrongSelection
                    ? 'bg-[#fef2f2] border-[#ef4444]'
                    : 'bg-[#f8fafc] border-[#f1f5f9]'
              }`}
            >
              <Text
                className={`w-6 h-6 rounded-full text-center leading-6 text-xs font-bold mr-2.5 ${
                  isCorrect
                    ? 'bg-[#10b981] text-white'
                    : isWrongSelection
                      ? 'bg-[#ef4444] text-white'
                      : 'bg-[#f1f5f9] text-[#64748b]'
                }`}
              >
                {opt.key}
              </Text>
              <Text
                className={`flex-1 text-[13px] ${
                  isCorrect
                    ? 'text-[#059669] font-semibold'
                    : isWrongSelection
                      ? 'text-[#dc2626] font-semibold'
                      : 'text-[#0f172a]'
                }`}
              >
                {opt.text}
              </Text>
            </View>
          )
        })}
      </View>

      {item.explanation ? (
        <View className="mt-3 bg-[#ecfdf5] rounded-xl p-3 border border-[#e2e8f0]">
          <View className="flex-row items-center gap-1.5 mb-1">
            <Lightbulb size={16} color={theme.colors.primary} />
            <Text className="text-[13px] font-bold text-[#059669]">Giải thích chi tiết</Text>
          </View>
          <Text className="text-xs text-[#64748b] leading-[18px]">{item.explanation}</Text>
        </View>
      ) : null}
    </View>
  )
}

export default function ExamAttemptDetailScreen() {
  const { attemptId } = useLocalSearchParams<{ attemptId: string }>()
  const { data: result, isLoading } = useExamAttemptResultQuery(attemptId || '')
  const [filter, setFilter] = useState<'ALL' | 'CORRECT' | 'INCORRECT' | 'SKIPPED'>('ALL')
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const player = useAudioPlayer(audioUrl)

  const handlePlayAudio = (url?: string) => {
    if (!url) return
    setAudioUrl(url)
    player.replace(url)
    player.play()
  }

  const rawAnswers = (result as Record<string, unknown>)?.answers || []
  const answersList: QuestionAnswerItem[] = Array.isArray(rawAnswers)
    ? rawAnswers.map((a: Record<string, unknown>, idx: number) => {
        const qObj = (a.question_id as Record<string, unknown>) || {}
        const rawOpts = (qObj.options as Array<Record<string, unknown>>) || []
        const options = rawOpts.map((o) => ({
          key: String(o.key || ''),
          text: String(o.text_en || o.text || ''),
        }))

        return {
          question_number: (a.question_number as number) || idx + 1,
          selected_option: (a.selected_option as string) || undefined,
          correct_option: String(a.correct_option || qObj.correct_option || ''),
          is_correct: Boolean(a.is_correct),
          is_skipped: !a.selected_option,
          question_text: String(qObj.question_text_en || qObj.question_text || ''),
          options: options.length > 0 ? options : undefined,
          explanation: String(qObj.explanation_vi || qObj.explanation_en || a.explanation || ''),
          audio_url: (qObj.audio_url || qObj.media_url) as string | undefined,
        }
      })
    : []

  const totalQuestions = answersList.length
  const correctCount = answersList.filter((a) => a.is_correct).length
  const incorrectCount = answersList.filter((a) => !a.is_correct && !a.is_skipped).length
  const skippedCount = answersList.filter((a) => a.is_skipped).length

  const rawAttempt = (result as Record<string, unknown>)?.attempt as Record<string, unknown> | undefined
  const totalScore = (rawAttempt?.total_scaled_score as number) ?? ((result as Record<string, unknown>)?.total_scaled_score as number) ?? 0
  const listeningScore = (rawAttempt?.listening_scaled_score as number) ?? ((result as Record<string, unknown>)?.listening_scaled_score as number) ?? 0
  const readingScore = (rawAttempt?.reading_scaled_score as number) ?? ((result as Record<string, unknown>)?.reading_scaled_score as number) ?? 0

  const filteredAnswers = answersList.filter((item) => {
    if (filter === 'ALL') return true
    if (filter === 'CORRECT') return item.is_correct
    if (filter === 'INCORRECT') return !item.is_correct && !item.is_skipped
    if (filter === 'SKIPPED') return item.is_skipped
    return true
  })

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      <View className="flex-row items-center px-4 py-3 border-b border-[#e2e8f0] bg-white">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full items-center justify-center"
          activeOpacity={0.7}
        >
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 ml-2">
          <Text className="text-lg font-bold text-[#0f172a]">Chi tiết bài làm TOEIC</Text>
          <Text className="text-xs text-[#94a3b8] mt-0.5">
            {totalQuestions} câu hỏi • Điểm {totalScore}/990
          </Text>
        </View>
        <View className="w-10" />
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-3 text-sm text-[#64748b]">Đang tải kết quả và đáp án...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredAnswers}
          keyExtractor={(item) => String(item.question_number)}
          contentContainerClassName="p-4 gap-3"
          ListHeaderComponent={
            <>
              <View className="bg-white rounded-2xl p-4 border border-[#e2e8f0] mb-3">
                <View className="flex-row justify-between items-center">
                  <View className="flex-row items-baseline">
                    <Text className="text-4xl font-extrabold text-[#059669]">{totalScore}</Text>
                    <Text className="text-base font-semibold text-[#94a3b8] ml-1">/990</Text>
                  </View>
                  <View className="gap-1.5">
                    <View className="flex-row items-center bg-[#f8fafc] px-2.5 py-1 rounded-lg gap-1">
                      <Headphones size={14} color="#4f46e5" />
                      <Text className="text-xs font-bold text-[#64748b]">LC:</Text>
                      <Text className="text-xs font-extrabold text-[#0f172a]">{listeningScore}/495</Text>
                    </View>
                    <View className="flex-row items-center bg-[#f8fafc] px-2.5 py-1 rounded-lg gap-1">
                      <BookOpen size={14} color="#d97706" />
                      <Text className="text-xs font-bold text-[#64748b]">RC:</Text>
                      <Text className="text-xs font-extrabold text-[#0f172a]">{readingScore}/495</Text>
                    </View>
                  </View>
                </View>

                <View className="h-[1px] bg-[#f1f5f9] my-3" />

                <View className="flex-row justify-around">
                  <View className="items-center">
                    <Text className="text-lg font-extrabold text-[#15803d]">
                      {correctCount}
                    </Text>
                    <Text className="text-[11px] text-[#94a3b8] mt-0.5">Đúng</Text>
                  </View>
                  <View className="items-center">
                    <Text className="text-lg font-extrabold text-[#b91c1c]">
                      {incorrectCount}
                    </Text>
                    <Text className="text-[11px] text-[#94a3b8] mt-0.5">Sai</Text>
                  </View>
                  <View className="items-center">
                    <Text className="text-lg font-extrabold text-[#94a3b8]">
                      {skippedCount}
                    </Text>
                    <Text className="text-[11px] text-[#94a3b8] mt-0.5">Bỏ qua</Text>
                  </View>
                </View>
              </View>

              <View className="flex-row flex-wrap gap-2 mb-3">
                {[
                  { key: 'ALL', label: `Tất cả (${totalQuestions})` },
                  { key: 'CORRECT', label: `Đúng (${correctCount})` },
                  { key: 'INCORRECT', label: `Sai (${incorrectCount})` },
                  { key: 'SKIPPED', label: `Bỏ qua (${skippedCount})` },
                ].map((t) => (
                  <TouchableOpacity
                    key={t.key}
                    className={`px-3 py-1.5 rounded-2xl border ${
                      filter === t.key ? 'bg-[#059669] border-[#059669]' : 'bg-white border-[#e2e8f0]'
                    }`}
                    onPress={() => setFilter(t.key as typeof filter)}
                    activeOpacity={0.7}
                  >
                    <Text
                      className={`text-xs font-semibold ${
                        filter === t.key ? 'text-white' : 'text-[#64748b]'
                      }`}
                    >
                      {t.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          }
          renderItem={({ item }) => (
            <QuestionReviewCard item={item} onPlayAudio={handlePlayAudio} />
          )}
        />
      )}
    </SafeAreaView>
  )
}
