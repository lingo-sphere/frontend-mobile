// Component hiển thị kết quả học tập từ vựng chuẩn hóa UX/UI Promax trên Mobile
import React, { useState } from 'react'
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
  CheckCircle2,
  Check,
  ChevronRight,
  Zap,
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
  const isHigh = safeValue >= 80
  const isMed = safeValue >= 60

  return (
    <View className="gap-1.5 mb-3">
      <View className="flex-row justify-between items-center">
        <Text className="text-xs font-bold text-textPrimary">{label}</Text>
        <View className="flex-row items-center gap-1.5">
          <Text className="text-xs font-black" style={{ color }}>
            {safeValue}%
          </Text>
          <View
            className={`px-1.5 py-0.2 rounded-md ${
              isHigh ? 'bg-emerald-500/10' : isMed ? 'bg-amber-500/10' : 'bg-rose-500/10'
            }`}
          >
            <Text
              className={`text-[9px] font-extrabold ${
                isHigh ? 'text-emerald-700' : isMed ? 'text-amber-700' : 'text-rose-700'
              }`}
            >
              {isHigh ? 'Xuất sắc' : isMed ? 'Tốt' : 'Cần ôn'}
            </Text>
          </View>
        </View>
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
    totalItems,
    correctAnswers,
    firstTryCorrectCount,
    recoveredCount = 0,
    recoveryBonusXp = 0,
    accuracy,
    xpEarned = 0,
    skillBreakdown,
    weakWords = [],
    assessmentType,
  } = result

  const safeTotal = Math.max(1, totalWords || totalItems || 1)
  const safeFirstTry = firstTryCorrectCount ?? correctAnswers
  const safeAccuracy = Math.min(100, Math.max(0, Math.round(accuracy || 0)))
  const isPassed = safeAccuracy >= 80

  const handlePlayWord = (word?: string) => {
    if (!word) return
    const url = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(word)}&type=2`
    setActiveAudio(url)
    player.replace(url)
    player.play()
  }

  const getAccuracyMessage = (acc: number) => {
    if (acc >= 90) return isEn ? 'Outstanding!' : 'Xuất sắc! 🎉'
    if (acc >= 80) return isEn ? 'Great Job!' : 'Làm rất tốt! 🌟'
    if (acc >= 70) return isEn ? 'Good Progress!' : 'Tiến bộ rõ rệt! 👍'
    if (acc >= 50) return isEn ? 'Keep Practicing!' : 'Cần củng cố thêm 💪'
    return isEn ? "Don't Give Up!" : 'Hãy nỗ lực hơn nhé! 🔥'
  }

  const scoreTheme = isPassed
    ? {
        badgeBg: 'bg-emerald-500/10',
        badgeBorder: 'border-emerald-500/30',
        text: 'text-emerald-700',
        tag: 'Đạt mục tiêu',
      }
    : safeAccuracy >= 60
    ? {
        badgeBg: 'bg-amber-500/10',
        badgeBorder: 'border-amber-500/30',
        text: 'text-amber-700',
        tag: 'Khá tốt',
      }
    : {
        badgeBg: 'bg-rose-500/10',
        badgeBorder: 'border-rose-500/30',
        text: 'text-rose-700',
        tag: 'Cần ôn tập',
      }

  return (
    <ScrollView
      className="flex-1 bg-surfaceSubtle"
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Executive Hero Card */}
      <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
        <View className="flex-row items-center gap-4">
          {/* Square Accuracy Badge */}
          <View
            className={`w-20 h-20 rounded-2xl border-2 items-center justify-center ${scoreTheme.badgeBg} ${scoreTheme.badgeBorder}`}
          >
            <Text className={`text-2xl font-black ${scoreTheme.text}`}>
              {safeAccuracy}%
            </Text>
            <Text className="text-[9px] font-bold text-textTertiary uppercase mt-0.5">
              {isEn ? 'Accuracy' : 'Chính xác'}
            </Text>
          </View>

          {/* Title & Category Info */}
          <View className="flex-1">
            <View className="flex-row flex-wrap items-center gap-1.5 mb-1">
              <View className="bg-primary/10 px-2 py-0.5 rounded-md">
                <Text className="text-[10px] font-bold text-primary uppercase">
                  {assessmentType === 'SELF_REPORTED'
                    ? isEn ? 'Self-reported' : 'Tự đánh giá thẻ'
                    : isEn ? 'Vocabulary Practice' : 'Luyện tập từ vựng'}
                </Text>
              </View>
              {isPassed && (
                <View className="bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded-md">
                  <Text className="text-[10px] font-extrabold text-emerald-700">
                    {isEn ? 'Goal Met' : 'Đạt mục tiêu'}
                  </Text>
                </View>
              )}
            </View>

            <Text className="text-base font-black text-textPrimary leading-5">
              {getAccuracyMessage(safeAccuracy)}
            </Text>
            <Text className="text-xs text-textTertiary mt-0.5">
              {isEn
                ? 'Vocabulary learning session completed.'
                : 'Đã hoàn thành phiên học từ vựng tương tác.'}
            </Text>
          </View>
        </View>

        {/* 4 Quick Metric Chips */}
        <View className="flex-row flex-wrap items-center gap-2 mt-4 pt-3.5 border-t border-border/60">
          <View className="flex-row items-center gap-1 bg-surfaceSubtle px-2.5 py-1.5 rounded-xl border border-border/60">
            <BookOpen size={13} color={theme.colors.primary} />
            <Text className="text-xs font-black text-textPrimary">
              {safeTotal} {isEn ? 'words' : 'từ đã luyện'}
            </Text>
          </View>

          <View className="flex-row items-center gap-1 bg-emerald-500/10 px-2.5 py-1.5 rounded-xl border border-emerald-500/25">
            <CheckCircle2 size={13} color={theme.colors.success} />
            <Text className="text-xs font-black text-emerald-800">
              {safeFirstTry} {isEn ? 'first-try recall' : 'thuộc ngay lần 1'}
            </Text>
          </View>

          {recoveredCount > 0 && (
            <View className="flex-row items-center gap-1 bg-amber-500/10 px-2.5 py-1.5 rounded-xl border border-amber-500/25">
              <RotateCcw size={13} color={theme.colors.warning} />
              <Text className="text-xs font-black text-amber-900">
                {recoveredCount} {isEn ? 'recovered' : 'đã phục hồi'}
              </Text>
              {recoveryBonusXp > 0 && (
                <Text className="text-[10px] font-extrabold text-amber-700">
                  (+{recoveryBonusXp} XP)
                </Text>
              )}
            </View>
          )}

          {weakWords.length > 0 ? (
            <View className="flex-row items-center gap-1 bg-rose-500/10 px-2.5 py-1.5 rounded-xl border border-rose-500/25">
              <AlertTriangle size={13} color={theme.colors.error} />
              <Text className="text-xs font-black text-rose-800">
                {weakWords.length} {isEn ? 'need review' : 'từ cần củng cố'}
              </Text>
            </View>
          ) : (
            <View className="flex-row items-center gap-1 bg-emerald-500/10 px-2.5 py-1.5 rounded-xl border border-emerald-500/25">
              <Sparkles size={13} color={theme.colors.success} />
              <Text className="text-xs font-black text-emerald-800">
                {isEn ? '100% Mastered' : 'Nhớ trọn vẹn 100%'}
              </Text>
            </View>
          )}
        </View>

        {/* Pedagogical Motivational Snippet */}
        <View className="mt-3 bg-surfaceSubtle p-3 rounded-2xl border border-border/60">
          <Text className="text-xs text-textSecondary leading-5">
            <Text className="font-bold text-textPrimary">
              {isPassed ? '🎉 Đánh giá: ' : '💡 Lời khuyên: '}
            </Text>
            {isPassed
              ? isEn
                ? 'Excellent vocabulary retention! Keep up the daily streak to solidify words into long-term memory.'
                : 'Khả năng ghi nhớ từ vựng của bạn rất xuất sắc! Duy trì chuỗi học đều đặn để đưa từ vào trí nhớ dài hạn.'
              : safeAccuracy >= 60
              ? isEn
                ? 'Good effort! Some words challenged you on first attempt. Reviewing them below will boost your mastery.'
                : 'Nỗ lực rất tốt! Một số từ mới khiến bạn bỡ ngỡ ở lần thử đầu. Xem lại danh sách bên dưới sẽ giúp bạn khắc sâu hơn.'
              : isEn
                ? 'Take time to revisit the weak words and practice spelling or context exercises to strengthen retention.'
                : 'Hãy dành thêm thời gian luyện lại các từ yếu và thử sức với dạng bài chính tả hoặc ngữ cảnh để nhớ lâu hơn.'}
          </Text>
        </View>

        {/* XP Total Banner */}
        {xpEarned > 0 && (
          <View className="flex-row items-center justify-between mt-3 bg-amber-500/10 px-3.5 py-2.5 rounded-2xl border border-amber-500/20">
            <View className="flex-row items-center gap-2">
              <Sparkles size={16} color="#d97706" />
              <Text className="text-xs font-bold text-amber-950">
                {isEn ? 'Session Reward' : 'Thưởng hoàn thành phiên:'}
              </Text>
            </View>
            <Text className="text-xs font-black text-amber-800">
              +{xpEarned} XP
            </Text>
          </View>
        )}
      </View>

      {/* Grit & Recovery Bonus Box (nếu có từ phục hồi) */}
      {recoveredCount > 0 && (
        <View className="bg-amber-500/10 rounded-2xl p-4 border border-amber-500/25 mb-4 shadow-xs">
          <View className="flex-row items-start gap-2.5">
            <Zap size={18} color={theme.colors.warning} className="mt-0.5" />
            <View className="flex-1">
              <Text className="text-xs font-black text-amber-950">
                {isEn ? 'Grit & Active Recovery Bonus' : 'Tinh Thần Bền Bỉ (Grit Bonus)'}
              </Text>
              <Text className="text-xs text-amber-900 leading-4 mt-1 font-medium">
                {isEn
                  ? `You successfully recovered ${recoveredCount} words through active recall after an initial mistake (+${recoveryBonusXp} bonus XP).`
                  : `Bạn đã phục hồi thành công ${recoveredCount} từ vựng thông qua bài tập kiểm tra đảo (Active Recall) và nhận thêm +${recoveryBonusXp} XP thưởng!`}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Skill Breakdown (4 vi kỹ năng) */}
      <View className="bg-surface p-5 rounded-3xl border border-border/80 mb-4 shadow-xs">
        <View className="flex-row items-center gap-2 mb-4">
          <TrendingUp size={16} color={theme.colors.primary} />
          <Text className="text-sm font-black text-textPrimary">
            {isEn ? 'Skill Breakdown' : 'Tiến bộ theo 4 vi kỹ năng'}
          </Text>
        </View>

        <SkillProgressBar
          label={isEn ? 'Meaning (Nghĩa từ vựng)' : 'Nghĩa từ vựng (Nhận diện)'}
          value={skillBreakdown?.meaning ?? safeAccuracy}
          color={theme.colors.primary}
        />
        <SkillProgressBar
          label={isEn ? 'Spelling (Chính tả)' : 'Chính tả (Gõ từ chuẩn)'}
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

      {/* Weak Words Section */}
      {weakWords.length > 0 && (
        <View className="bg-surface p-5 rounded-3xl border border-border/80 mb-5 shadow-xs">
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
              className="mt-4 py-3 rounded-2xl bg-rose-500/10 border border-rose-500/25 flex-row items-center justify-center gap-2"
              onPress={() => onReviewWeakWords(weakWords)}
              activeOpacity={0.7}
            >
              <RotateCcw size={14} color={theme.colors.error} />
              <Text className="text-xs font-black text-rose-700">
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
