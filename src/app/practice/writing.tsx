// Màn hình luyện viết câu và đoạn văn kèm chấm điểm và sửa lỗi ngữ pháp AI
import { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  PenTool,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  RefreshCw,
  BookOpen,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useWritingExercisesQuery } from '@/features/practice/hooks/use.practice.query'
import {
  practiceService,
  type BackendWritingExercise,
  type WritingEvaluationResponse,
} from '@/features/practice/services/practice.service'

export default function WritingPracticeScreen() {
  const { data: exercises, isLoading, isError, refetch } = useWritingExercisesQuery()
  const [selectedExercise, setSelectedExercise] = useState<BackendWritingExercise | null>(null)
  const [essayText, setEssayText] = useState('')
  const [isEvaluating, setIsEvaluating] = useState(false)
  const [evaluation, setEvaluation] = useState<WritingEvaluationResponse | null>(null)

  const activeExercise = selectedExercise || (exercises && exercises.length > 0 ? exercises[0] : null)

  const words = essayText.trim().split(/\s+/).filter(Boolean)
  const wordCount = essayText.trim() ? words.length : 0
  const minWords = activeExercise?.min_words ?? 20
  const isWordCountSufficient = wordCount >= minWords

  const handleEvaluate = async () => {
    if (!activeExercise || !essayText.trim()) return
    setIsEvaluating(true)
    try {
      const topic = activeExercise.prompt_en || activeExercise.title
      const res = await practiceService.evaluateWritingEssay(essayText, topic)
      setEvaluation(res)
    } catch {
    } finally {
      setIsEvaluating(false)
    }
  }

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-[#f8fafc] items-center justify-center p-6">
        <ActivityIndicator size="large" color={theme.colors.streak} />
        <Text className="mt-3 text-sm text-[#64748b]">Đang tải đề bài viết...</Text>
      </SafeAreaView>
    )
  }

  if (isError) {
    return (
      <SafeAreaView className="flex-1 bg-[#f8fafc] items-center justify-center p-6">
        <AlertCircle size={44} color={theme.colors.error} />
        <Text className="text-lg font-bold text-[#0f172a] mt-3">Không thể tải bài tập viết</Text>
        <Text className="text-[13px] text-[#64748b] text-center mt-1.5 mb-4">Vui lòng kiểm tra kết nối mạng và thử lại</Text>
        <TouchableOpacity className="flex-row items-center bg-[#f59e0b] px-5 py-2.5 rounded-lg" onPress={() => refetch()} activeOpacity={0.8}>
          <RefreshCw size={18} color="#ffffff" className="mr-1.5" />
          <Text className="text-sm font-semibold text-white">Thử lại</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  if (!exercises || exercises.length === 0) {
    return (
      <SafeAreaView className="flex-1 bg-[#f8fafc] items-center justify-center p-6">
        <HelpCircle size={48} color={theme.colors.textTertiary} />
        <Text className="text-lg font-bold text-[#0f172a] mt-3">Chưa có bài tập viết</Text>
        <Text className="text-[13px] text-[#64748b] text-center mt-1.5 mb-4">Các chủ đề bài viết đang được bổ sung, vui lòng quay lại sau.</Text>
        <TouchableOpacity className="bg-white border border-[#e2e8f0] px-5 py-2.5 rounded-lg" onPress={() => router.back()} activeOpacity={0.8}>
          <Text className="text-sm font-semibold text-[#0f172a]">Quay lại</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]">
      <View className="flex-row items-center justify-between px-4 py-2 bg-white border-b border-[#e2e8f0]">
        <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 rounded-full items-center justify-center" activeOpacity={0.7}>
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 items-center mx-2">
          <Text className="text-base font-bold text-[#0f172a]" numberOfLines={1}>
            {activeExercise?.title || 'Luyện viết Writing'}
          </Text>
          <Text className="text-[11px] text-[#64748b] mt-0.5">
            {activeExercise?.exercise_type || 'ESSAY'} • {activeExercise?.difficulty_level || 'MEDIUM'}
          </Text>
        </View>
        <View className="w-10" />
      </View>

      <ScrollView contentContainerClassName="p-4 pb-12">
        <View className="mb-4">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
            {exercises.map((ex, index) => {
              const isSelected = (activeExercise?._id || '') === ex._id
              return (
                <TouchableOpacity
                  key={ex._id}
                  className={`px-3.5 py-2 rounded-full border ${isSelected ? 'bg-[#f59e0b] border-[#f59e0b]' : 'bg-white border-[#e2e8f0]'}`}
                  onPress={() => {
                    setSelectedExercise(ex)
                    setEssayText('')
                    setEvaluation(null)
                  }}
                  activeOpacity={0.8}
                >
                  <Text className={`text-[13px] font-semibold ${isSelected ? 'text-white' : 'text-[#64748b]'}`}>
                    Đề {index + 1}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        </View>

        <View className="bg-white rounded-xl p-4 border border-[#e2e8f0] mb-4">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center gap-1.5 bg-[#fffbeb] px-2 py-0.5 rounded">
              <PenTool size={13} color={theme.colors.streak} />
              <Text className="text-[11px] font-bold text-[#d97706]">Đề bài</Text>
            </View>
            <Text className="text-xs text-[#64748b]">
              Mục tiêu: Tối thiểu {minWords} từ
            </Text>
          </View>

          <Text className="text-[15px] font-bold text-[#0f172a] leading-[22px] mb-1.5">
            {activeExercise?.prompt_en || activeExercise?.title}
          </Text>

          {activeExercise?.prompt_vi ? (
            <Text className="text-[13px] text-[#64748b] leading-[18px]">{activeExercise.prompt_vi}</Text>
          ) : null}
        </View>

        <View className="mb-4">
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-sm font-semibold text-[#0f172a]">Nội dung bài viết của bạn:</Text>
            <Text
              className={`text-[13px] font-bold ${isWordCountSufficient ? 'text-[#16a34a]' : 'text-[#64748b]'}`}
            >
              {wordCount} từ
            </Text>
          </View>

          <TextInput
            className="bg-white border border-[#e2e8f0] rounded-lg p-4 text-[15px] text-[#0f172a] min-h-[180px] leading-[22px]"
            multiline
            placeholder="Bắt đầu viết luận điểm hoặc đoạn văn của bạn bằng tiếng Anh..."
            placeholderTextColor={theme.colors.textTertiary}
            value={essayText}
            onChangeText={(text) => {
              setEssayText(text)
              if (evaluation) setEvaluation(null)
            }}
            textAlignVertical="top"
          />
        </View>

        <TouchableOpacity
          className={`flex-row items-center justify-center bg-[#f59e0b] py-3.5 rounded-lg mb-5 ${(!essayText.trim() || isEvaluating) ? 'opacity-60' : ''}`}
          onPress={handleEvaluate}
          disabled={!essayText.trim() || isEvaluating}
          activeOpacity={0.85}
        >
          {isEvaluating ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <>
              <Sparkles size={18} color="#ffffff" className="mr-2" />
              <Text className="text-[15px] font-bold text-white">Chấm điểm & Sửa lỗi cùng Gemini AI</Text>
            </>
          )}
        </TouchableOpacity>

        {evaluation && (
          <View className="bg-white rounded-xl p-4 border border-[#e2e8f0]">
            <View className="flex-row justify-around pb-4 border-b border-[#e2e8f0] mb-4">
              <View className="items-center">
                <Text className="text-[22px] font-extrabold text-[#d97706]">{evaluation.overall_score}</Text>
                <Text className="text-[11px] text-[#64748b] mt-0.5">Tổng điểm</Text>
              </View>
              <View className="items-center">
                <Text className="text-[22px] font-extrabold text-[#d97706]">{evaluation.grammar_score}</Text>
                <Text className="text-[11px] text-[#64748b] mt-0.5">Ngữ pháp</Text>
              </View>
              <View className="items-center">
                <Text className="text-[22px] font-extrabold text-[#d97706]">{evaluation.vocabulary_score}</Text>
                <Text className="text-[11px] text-[#64748b] mt-0.5">Từ vựng</Text>
              </View>
              <View className="items-center">
                <Text className="text-[22px] font-extrabold text-[#d97706]">{evaluation.coherence_score}</Text>
                <Text className="text-[11px] text-[#64748b] mt-0.5">Mạch lạc</Text>
              </View>
            </View>

            {evaluation.feedback_vi ? (
              <View className="bg-[#ecfdf5] p-3 rounded-lg mb-4">
                <View className="flex-row items-center gap-1.5 mb-1.5">
                  <CheckCircle2 size={16} color={theme.colors.primary} />
                  <Text className="text-[13px] font-bold text-[#059669]">Nhận xét chi tiết:</Text>
                </View>
                <Text className="text-[13px] text-[#0f172a] leading-[18px]">{evaluation.feedback_vi}</Text>
              </View>
            ) : null}

            {evaluation.improved_essay ? (
              <View className="bg-[#f0fdf4] p-3 rounded-lg">
                <View className="flex-row items-center gap-1.5 mb-1.5">
                  <BookOpen size={16} color={theme.colors.success} />
                  <Text className="text-[13px] font-bold text-[#16a34a]">
                    Đoạn văn được AI nâng cấp tự nhiên:
                  </Text>
                </View>
                <Text className="text-sm text-[#0f172a] leading-5 italic">{evaluation.improved_essay}</Text>
              </View>
            ) : null}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}
