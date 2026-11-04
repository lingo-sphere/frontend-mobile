// Component hiển thị kết quả học tập từ vựng, tỷ lệ chính xác, phân tích kỹ năng và danh sách từ yếu
import { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
} from 'react-native'
import { useTranslation } from 'react-i18next'
import { useAudioPlayer } from 'expo-audio'
import {
  Award,
  TrendingUp,
  BookOpen,
  RotateCcw,
  Home,
  Volume2,
  Sparkles,
  AlertTriangle,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import type { LearningResult, WeakVocabularyItem } from '../types/vocabulary.session'

interface LearningResultViewProps {
  result: LearningResult
  onRetry: () => void
  onBackToHome: () => void
  onReviewWeakWords?: (weakWords: WeakVocabularyItem[]) => void
}

function SkillProgressBar({
  label,
  value,
  color,
}: {
  label: string
  value: number
  color: string
}) {
  const safeValue = Math.min(100, Math.max(0, Math.round(value)))

  return (
    <View className="gap-1.5 mb-3">
      <View className="flex-row justify-between items-center">
        <Text className="text-xs font-bold text-textPrimary">{label}</Text>
        <Text className="text-xs font-black" style={{ color }}>
          {safeValue}%
        </Text>
      </View>
      <View className="h-2 w-full bg-surfaceSubtle rounded-full overflow-hidden border border-border/40">
        <View
          className="h-full rounded-full"
          style={{ width: `${safeValue}%`, backgroundColor: color }}
        />
      </View>
    </View>
  )
}

export function LearningResultView({
  result,
  onRetry,
  onBackToHome,
  onReviewWeakWords,
}: LearningResultViewProps) {
  const { i18n } = useTranslation()
  const isEn = i18n.language === 'en'

  const [activeAudio, setActiveAudio] = useState<string | null>(null)
  const player = useAudioPlayer(activeAudio)

  const {
    totalWords,
    correctAnswers,
    accuracy,
    xpEarned = 0,
    skillBreakdown,
    weakWords = [],
  } = result

  const safeTotal = Math.max(1, totalWords || 1)
  const safeCorrect = Math.min(safeTotal, Math.max(0, correctAnswers || 0))
  const safeAccuracy = Math.min(100, Math.max(0, Math.round(accuracy || 0)))

  const handlePlayWord = (word?: string) => {
    if (!word) return
    const url = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(word)}&type=2`
    setActiveAudio(url)
    player.replace(url)
    player.play()
  }

  const getAccuracyMessage = (acc: number) => {
    if (acc >= 90) return isEn ? 'Excellent!' : 'Xuất sắc! 🎉'
    if (acc >= 80) return isEn ? 'Great job!' : 'Tuyệt vời! 🌟'
    if (acc >= 70) return isEn ? 'Good work!' : 'Làm tốt lắm! 👍'
    if (acc >= 50) return isEn ? 'Keep practicing!' : 'Tiếp tục luyện tập! 💪'
    return isEn ? "Don't give up!" : 'Đừng bỏ cuộc, hãy thử lại! 🔥'
  }

  const getAccuracyColor = (acc: number) => {
    if (acc >= 80) return theme.colors.success
    if (acc >= 60) return theme.colors.primary
    if (acc >= 40) return '#f59e0b'
    return theme.colors.error
  }

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Header Card */}
      <View className="items-center py-6">
        <View
          className="w-20 h-20 rounded-3xl items-center justify-center mb-4 border shadow-sm"
          style={{
            backgroundColor: `${getAccuracyColor(safeAccuracy)}15`,
            borderColor: `${getAccuracyColor(safeAccuracy)}30`,
          }}
        >
          {safeAccuracy >= 80 ? (
            <Award size={40} color={getAccuracyColor(safeAccuracy)} />
          ) : safeAccuracy >= 50 ? (
            <TrendingUp size={40} color={getAccuracyColor(safeAccuracy)} />
          ) : (
            <BookOpen size={40} color={getAccuracyColor(safeAccuracy)} />
          )}
        </View>

        <Text className="text-2xl font-black text-textPrimary tracking-tight">
          {getAccuracyMessage(safeAccuracy)}
        </Text>
        <Text className="text-xs text-textSecondary text-center mt-1.5 max-w-[280px]">
          {isEn
            ? 'You have completed the interactive vocabulary session.'
            : 'Bạn đã hoàn thành phiên học từ vựng tương tác.'}
        </Text>

        {xpEarned > 0 && (
          <View className="flex-row items-center gap-1.5 bg-amber-500/15 border border-amber-500/30 px-3.5 py-1.5 rounded-full mt-3">
            <Sparkles size={14} color="#d97706" />
            <Text className="text-xs font-black text-amber-700 dark:text-amber-300">
              +{xpEarned} XP {isEn ? 'Earned' : 'thưởng'}
            </Text>
          </View>
        )}
      </View>

      {/* 3 Metric Cards */}
      <View className="flex-row gap-3 mb-5">
        <View className="flex-1 bg-surface p-4 rounded-3xl border border-border/80 items-center shadow-xs">
          <Text className="text-2xl font-black text-textPrimary">{safeTotal}</Text>
          <Text className="text-[11px] text-textSecondary font-medium mt-1">
            {isEn ? 'Words' : 'Từ đã học'}
          </Text>
        </View>
        <View className="flex-1 bg-surface p-4 rounded-3xl border border-border/80 items-center shadow-xs">
          <Text className="text-2xl font-black text-success">{safeCorrect}</Text>
          <Text className="text-[11px] text-textSecondary font-medium mt-1">
            {isEn ? 'Correct' : 'Đúng'}
          </Text>
        </View>
        <View className="flex-1 bg-surface p-4 rounded-3xl border border-border/80 items-center shadow-xs">
          <Text className="text-2xl font-black" style={{ color: getAccuracyColor(safeAccuracy) }}>
            {safeAccuracy}%
          </Text>
          <Text className="text-[11px] text-textSecondary font-medium mt-1">
            {isEn ? 'Accuracy' : 'Độ chính xác'}
          </Text>
        </View>
      </View>

      {/* Skill Breakdown */}
      <View className="bg-surface p-5 rounded-3xl border border-border/80 mb-5 shadow-xs">
        <View className="flex-row items-center gap-2 mb-4">
          <TrendingUp size={16} color={theme.colors.primary} />
          <Text className="text-sm font-black text-textPrimary">
            {isEn ? 'Skill Breakdown' : 'Tiến bộ theo 4 kỹ năng'}
          </Text>
        </View>

        <SkillProgressBar
          label={isEn ? 'Meaning (Đoán nghĩa)' : 'Nghĩa từ vựng'}
          value={skillBreakdown?.meaning ?? safeAccuracy}
          color={theme.colors.primary}
        />
        <SkillProgressBar
          label={isEn ? 'Spelling (Chính tả)' : 'Chính tả (Gõ từ)'}
          value={skillBreakdown?.spelling ?? safeAccuracy}
          color="#06b6d4"
        />
        <SkillProgressBar
          label={isEn ? 'Listening (Nghe hiểu)' : 'Nghe & Chép chính tả'}
          value={skillBreakdown?.listening ?? safeAccuracy}
          color="#f59e0b"
        />
        <SkillProgressBar
          label={isEn ? 'Context (Ngữ cảnh câu)' : 'Điền từ vào ngữ cảnh'}
          value={skillBreakdown?.context ?? safeAccuracy}
          color="#8b5cf6"
        />
      </View>

      {/* Weak Words Section (nếu có từ cần cải thiện) */}
      {weakWords.length > 0 && (
        <View className="bg-surface p-5 rounded-3xl border border-border/80 mb-6 shadow-xs">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center gap-2">
              <AlertTriangle size={16} color={theme.colors.error} />
              <Text className="text-sm font-black text-textPrimary">
                {isEn ? `Needs Review (${weakWords.length})` : `Từ cần củng cố (${weakWords.length})`}
              </Text>
            </View>
          </View>

          <View className="gap-2">
            {weakWords.slice(0, 5).map((w, idx) => (
              <View
                key={w.id || idx}
                className="flex-row items-center justify-between p-3 rounded-2xl bg-surfaceSubtle border border-border/60"
              >
                <View className="flex-1 pr-2">
                  <View className="flex-row items-baseline gap-1.5">
                    <Text className="text-sm font-black text-textPrimary">{w.word}</Text>
                    {w.ipa ? (
                      <Text className="text-xs text-textTertiary font-mono">/{w.ipa}/</Text>
                    ) : null}
                  </View>
                  {w.meaningVi ? (
                    <Text className="text-xs text-textSecondary mt-0.5" numberOfLines={1}>
                      {w.meaningVi}
                    </Text>
                  ) : null}
                </View>

                <TouchableOpacity
                  className="w-8 h-8 rounded-xl bg-primarySoft items-center justify-center border border-primary/20"
                  onPress={() => handlePlayWord(w.word)}
                  activeOpacity={0.7}
                >
                  <Volume2 size={14} color={theme.colors.primary} />
                </TouchableOpacity>
              </View>
            ))}
          </View>

          {onReviewWeakWords && (
            <TouchableOpacity
              className="mt-4 py-2.5 rounded-2xl bg-primarySoft border border-primary/20 flex-row items-center justify-center gap-2"
              onPress={() => onReviewWeakWords(weakWords)}
              activeOpacity={0.7}
            >
              <RotateCcw size={14} color={theme.colors.primary} />
              <Text className="text-xs font-bold text-primary">
                {isEn ? 'Practice Weak Words Only' : 'Luyện riêng các từ yếu này'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Action Buttons */}
      <View className="gap-3">
        <TouchableOpacity
          className="bg-primary py-4 rounded-2xl flex-row items-center justify-center gap-2 shadow-sm"
          onPress={onRetry}
          activeOpacity={0.85}
        >
          <RotateCcw size={16} color="#ffffff" />
          <Text className="text-sm font-black text-white">
            {isEn ? 'Practice Again' : 'Luyện tập lại phiên này'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          className="bg-surfaceSubtle py-4 rounded-2xl flex-row items-center justify-center gap-2 border border-border/80"
          onPress={onBackToHome}
          activeOpacity={0.7}
        >
          <Home size={16} color={theme.colors.textPrimary} />
          <Text className="text-sm font-bold text-textPrimary">
            {isEn ? 'Back to Vocabulary' : 'Hoàn tất & Về Từ vựng'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  )
}

