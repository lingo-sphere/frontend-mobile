// Màn hình luyện viết câu và đoạn văn kèm chấm điểm và sửa lỗi ngữ pháp AI
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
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
  const { t } = useTranslation()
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
      <SafeAreaView className="flex-1 bg-background justify-center items-center p-6">
        <View className="w-14 h-14 rounded-2xl bg-surface items-center justify-center border border-border/80 shadow-sm mb-3">
          <ActivityIndicator size="large" color={theme.colors.streak} />
        </View>
        <Text className="text-xs text-textSecondary font-semibold">{t('practice.preparingWriting')}</Text>
      </SafeAreaView>
    )
  }

  if (isError) {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center p-6">
        <View className="w-16 h-16 rounded-3xl bg-errorSoft items-center justify-center mb-4 border border-error/20">
          <AlertCircle size={30} color={theme.colors.error} />
        </View>
        <Text className="text-base font-bold text-textPrimary">{t('practice.cannotLoadWriting')}</Text>
        <Text className="text-xs text-textSecondary text-center mt-1.5 mb-5 max-w-[280px] leading-5">
          {t('practice.checkNetworkRetry')}
        </Text>
        <TouchableOpacity
          className="flex-row items-center bg-primary px-6 py-3 rounded-2xl shadow-sm gap-2"
          onPress={() => refetch()}
          activeOpacity={0.85}
        >
          <RefreshCw size={16} color="#ffffff" />
          <Text className="text-xs font-bold text-primaryForeground">{t('common.retry')}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  if (!exercises || exercises.length === 0) {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center p-6">
        <View className="w-16 h-16 rounded-3xl bg-surfaceSubtle items-center justify-center mb-4 border border-border">
          <HelpCircle size={30} color={theme.colors.textTertiary} />
        </View>
        <Text className="text-base font-bold text-textPrimary">{t('practice.noWritingExercises')}</Text>
        <Text className="text-xs text-textSecondary text-center mt-1.5 mb-5 max-w-[280px] leading-5">
          {t('practice.writingTopicsUpdating')}
        </Text>
        <TouchableOpacity
          className="bg-primary px-6 py-3 rounded-2xl shadow-sm"
          onPress={() => router.back()}
          activeOpacity={0.85}
        >
          <Text className="text-xs font-bold text-primaryForeground">{t('common.back')}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-4 py-2.5 bg-surface border-b border-border/70">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60"
          activeOpacity={0.7}
        >
          <ArrowLeft size={18} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 items-center mx-2">
          <Text className="text-base font-black text-textPrimary" numberOfLines={1}>
            {activeExercise?.title || t('practice.writingPracticeTitle')}
          </Text>
          <Text className="text-[11px] text-textTertiary font-medium">
            {activeExercise?.exercise_type || 'ESSAY'} • {activeExercise?.difficulty_level || 'MEDIUM'}
          </Text>
        </View>
        <View className="w-9" />
      </View>

      <ScrollView contentContainerClassName="p-4 pb-12" showsVerticalScrollIndicator={false}>
        <View className="mb-4">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
            {exercises.map((ex, index) => {
              const isSelected = (activeExercise?._id || '') === ex._id
              return (
                <TouchableOpacity
                  key={ex._id}
                  className={`px-3.5 py-1.5 rounded-xl border ${
                    isSelected ? 'bg-primary border-primary shadow-sm' : 'bg-surface border-border/80'
                  }`}
                  onPress={() => {
                    setSelectedExercise(ex)
                    setEssayText('')
                    setEvaluation(null)
                  }}
                  activeOpacity={0.8}
                >
                  <Text className={`text-xs font-bold ${isSelected ? 'text-primaryForeground' : 'text-textSecondary'}`}>
                    {t('practice.promptNum', { num: index + 1 })}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
        </View>

        <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
          <View className="flex-row items-center justify-between mb-2.5">
            <View className="flex-row items-center gap-1.5 bg-amber-500/10 px-2.5 py-1 rounded-xl border border-amber-500/20">
              <PenTool size={12} color={theme.colors.streak} />
              <Text className="text-[10px] font-extrabold text-amber-900 uppercase">{t('practice.writingPromptHeader')}</Text>
            </View>
            <Text className="text-[11px] text-textTertiary font-medium">
              {t('practice.promptReqMinWords', { min: minWords })}
            </Text>
          </View>

          <Text className="text-sm font-bold text-textPrimary leading-6 mb-1.5">
            {activeExercise?.prompt_en || activeExercise?.title}
          </Text>

          {activeExercise?.prompt_vi ? (
            <Text className="text-xs text-textSecondary leading-5">{activeExercise.prompt_vi}</Text>
          ) : null}
        </View>

        <View className="mb-4">
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-xs font-extrabold text-textPrimary uppercase tracking-wide">
              {t('practice.yourWritingContent')}
            </Text>
            <View
              className={`px-2.5 py-0.5 rounded-md border ${
                isWordCountSufficient ? 'bg-successSoft border-success/30' : 'bg-surfaceSubtle border-border/60'
              }`}
            >
              <Text
                className={`text-[11px] font-bold ${isWordCountSufficient ? 'text-success' : 'text-textTertiary'}`}
              >
                {t('practice.wordsCountCheck', { count: wordCount })} {isWordCountSufficient ? '✓' : ''}
              </Text>
            </View>
          </View>

          <TextInput
            className="bg-surface border border-border/80 rounded-2xl p-4 text-xs text-textPrimary min-h-[180px] leading-6 shadow-sm"
            multiline
            placeholder={t("practice.writingPlaceholder")}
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
          className={`flex-row items-center justify-center bg-primary py-3.5 rounded-2xl shadow-sm mb-4 ${
            (!essayText.trim() || isEvaluating) ? 'opacity-40' : ''
          }`}
          onPress={handleEvaluate}
          disabled={!essayText.trim() || isEvaluating}
          activeOpacity={0.85}
        >
          {isEvaluating ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <>
              <Sparkles size={16} color="#ffffff" className="mr-2" />
              <Text className="text-xs font-extrabold text-primaryForeground">{t('practice.evaluateWithGemini')}</Text>
            </>
          )}
        </TouchableOpacity>

        {evaluation && (
          <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm">
            <View className="flex-row justify-around pb-4 border-b border-border/60 mb-4">
              <View className="items-center">
                <Text className="text-2xl font-black text-primary">{evaluation.overall_score}</Text>
                <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">{t('practice.totalScoreMetric')}</Text>
              </View>
              <View className="w-[1px] bg-border" />
              <View className="items-center">
                <Text className="text-2xl font-black text-textPrimary">{evaluation.grammar_score}</Text>
                <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">{t('practice.grammarMetric')}</Text>
              </View>
              <View className="w-[1px] bg-border" />
              <View className="items-center">
                <Text className="text-2xl font-black text-textPrimary">{evaluation.vocabulary_score}</Text>
                <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">{t('practice.vocabMetric')}</Text>
              </View>
              <View className="w-[1px] bg-border" />
              <View className="items-center">
                <Text className="text-2xl font-black text-textPrimary">{evaluation.coherence_score}</Text>
                <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">{t('practice.coherenceMetric')}</Text>
              </View>
            </View>

            {evaluation.feedback_vi ? (
              <View className="bg-primarySoft/60 p-3.5 rounded-2xl mb-3 border border-primary/20">
                <View className="flex-row items-center gap-1.5 mb-1">
                  <CheckCircle2 size={15} color={theme.colors.primary} />
                  <Text className="text-xs font-bold text-primary">{t('practice.detailedReview')}</Text>
                </View>
                <Text className="text-xs text-textSecondary leading-5">{evaluation.feedback_vi}</Text>
              </View>
            ) : null}

            {evaluation.improved_essay ? (
              <View className="bg-successSoft p-3.5 rounded-2xl border border-success/30">
                <View className="flex-row items-center gap-1.5 mb-1">
                  <BookOpen size={15} color={theme.colors.success} />
                  <Text className="text-xs font-bold text-success">
                    {t('practice.aiUpgradedParagraph')}
                  </Text>
                </View>
                <Text className="text-xs text-textPrimary leading-5 italic">{evaluation.improved_essay}</Text>
              </View>
            ) : null}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}
