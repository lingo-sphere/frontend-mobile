// Component hiển thị kết quả luyện tập từ vựng gọn gàng, trực quan trên Mobile
import React from 'react'
import { View, Text, TouchableOpacity, ScrollView } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useImperativeAudioPlayer } from '@/lib/audio.playback'
import {
  RotateCcw,
  Home,
  Volume2,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import type { LearningResult, WeakVocabularyItem } from '../types/vocabulary.session'

interface LearningResultViewProps {
  result: LearningResult
  onRetry: () => void
  onBackToHome: () => void
  onReviewWeakWords?: (weakWords: WeakVocabularyItem[]) => void
}

export function LearningResultView({
  result,
  onRetry,
  onBackToHome,
  onReviewWeakWords,
}: LearningResultViewProps) {
  const { i18n } = useTranslation()
  const isEn = i18n.language === 'en'
  const { playPronunciation } = useImperativeAudioPlayer()

  const {
    totalWords,
    totalItems,
    correctAnswers,
    firstTryCorrectCount,
    recoveredCount = 0,
    accuracy,
    skillBreakdown,
    weakWords = [],
  } = result

  const safeTotal = Math.max(1, totalWords || totalItems || 1)
  const safeFirstTry = Math.min(safeTotal, Math.max(0, firstTryCorrectCount ?? correctAnswers ?? 0))
  const safeAccuracy = Math.min(100, Math.max(0, Math.round(accuracy || 0)))
  const isPassed = safeAccuracy >= 80

  const handlePlayWord = (word?: string) => {
    if (!word) return
    void playPronunciation({ word, accent: 'us' })
  }

  const headline =
    safeAccuracy >= 90
      ? isEn
        ? 'Outstanding!'
        : 'Xuất sắc!'
      : safeAccuracy >= 80
      ? isEn
        ? 'Great Job!'
        : 'Làm rất tốt!'
      : safeAccuracy >= 60
      ? isEn
        ? 'Good Progress!'
        : 'Khá tốt!'
      : isEn
      ? 'Keep Practicing!'
      : 'Cần ôn thêm'

  const accentTone = isPassed
    ? {
        ringBg: 'bg-emerald-500/10',
        ringBorder: 'border-emerald-500/30',
        scoreText: 'text-emerald-600',
      }
    : safeAccuracy >= 60
    ? {
        ringBg: 'bg-amber-500/10',
        ringBorder: 'border-amber-500/30',
        scoreText: 'text-amber-600',
      }
    : {
        ringBg: 'bg-rose-500/10',
        ringBorder: 'border-rose-500/30',
        scoreText: 'text-rose-600',
      }

  const testedSkills = [
    {
      key: 'meaning',
      label: isEn ? 'Meaning' : 'Nghĩa từ',
      value: skillBreakdown?.meaning,
      color: theme.colors.primary,
    },
    {
      key: 'spelling',
      label: isEn ? 'Spelling' : 'Chính tả',
      value: skillBreakdown?.spelling,
      color: '#06b6d4',
    },
    {
      key: 'listening',
      label: isEn ? 'Listening' : 'Nghe chép',
      value: skillBreakdown?.listening,
      color: '#f59e0b',
    },
    {
      key: 'context',
      label: isEn ? 'Context' : 'Ngữ cảnh',
      value: skillBreakdown?.context,
      color: '#8b5cf6',
    },
  ].filter(
    (item): item is { key: string; label: string; value: number; color: string } =>
      typeof item.value === 'number' && !Number.isNaN(item.value),
  )

  return (
    <ScrollView
      className="flex-1 bg-surfaceSubtle"
      contentContainerStyle={{ padding: 16, paddingBottom: 36 }}
      showsVerticalScrollIndicator={false}
    >
      {/* 1. Tổng quan kết quả (Gộp gọn điểm + 3 chỉ số chính + kỹ năng đã luyện) */}
      <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-xs mb-4">
        <View className="flex-row items-center gap-4">
          <View
            className={`w-20 h-20 rounded-2xl border-2 items-center justify-center shrink-0 ${accentTone.ringBg} ${accentTone.ringBorder}`}
          >
            <Text className={`text-2xl font-black ${accentTone.scoreText}`} numberOfLines={1}>
              {safeAccuracy}%
            </Text>
            <Text className="text-[9.5px] font-bold text-textTertiary uppercase mt-0.5" numberOfLines={1}>
              {isEn ? 'Accuracy' : 'Chính xác'}
            </Text>
          </View>

          <View className="flex-1 min-w-0">
            <Text className="text-lg font-black text-textPrimary" numberOfLines={1}>
              {headline}
            </Text>
            <Text className="text-xs text-textSecondary mt-1 leading-4" numberOfLines={2}>
              {weakWords.length === 0
                ? isEn
                  ? `You mastered all ${safeTotal} words in this session.`
                  : `Bạn đã hoàn thành trọn vẹn ${safeTotal} từ trong phiên này.`
                : recoveredCount > 0
                ? isEn
                  ? `Recovered ${recoveredCount} words. Review ${weakWords.length} weak words below.`
                  : `Đã phục hồi ${recoveredCount} từ. Ôn lại ${weakWords.length} từ cần chú ý bên dưới.`
                : isEn
                ? `${weakWords.length} words need another look to stick.`
                : `Có ${weakWords.length} từ bạn nên xem lại để nhớ lâu hơn.`}
            </Text>
          </View>
        </View>

        {/* 3 chỉ số cốt lõi dạng lưới đều */}
        <View className="flex-row gap-2.5 mt-4 pt-4 border-t border-border/60">
          <View className="flex-1 bg-surfaceSubtle rounded-2xl py-2.5 px-2 items-center border border-border/50">
            <Text className="text-base font-black text-textPrimary" numberOfLines={1}>
              {safeTotal}
            </Text>
            <Text className="text-[10.5px] font-semibold text-textSecondary mt-0.5" numberOfLines={1}>
              {isEn ? 'Reviewed' : 'Đã luyện'}
            </Text>
          </View>

          <View className="flex-1 bg-emerald-500/10 rounded-2xl py-2.5 px-2 items-center border border-emerald-500/20">
            <Text className="text-base font-black text-emerald-700" numberOfLines={1}>
              {safeFirstTry}
            </Text>
            <Text className="text-[10.5px] font-semibold text-emerald-700/80 mt-0.5" numberOfLines={1}>
              {isEn ? 'First try' : 'Thuộc ngay'}
            </Text>
          </View>

          <View
            className={`flex-1 rounded-2xl py-2.5 px-2 items-center border ${
              weakWords.length > 0
                ? 'bg-rose-500/10 border-rose-500/20'
                : 'bg-primarySoft/70 border-primary/20'
            }`}
          >
            <Text
              className={`text-base font-black ${
                weakWords.length > 0 ? 'text-rose-600' : 'text-primary'
              }`}
              numberOfLines={1}
            >
              {weakWords.length}
            </Text>
            <Text
              className={`text-[10.5px] font-semibold mt-0.5 ${
                weakWords.length > 0 ? 'text-rose-600/80' : 'text-primary/80'
              }`}
              numberOfLines={1}
            >
              {isEn ? 'To review' : 'Cần ôn'}
            </Text>
          </View>
        </View>

        {/* Chỉ hiện các kỹ năng thực sự có làm trong phiên */}
        {testedSkills.length > 0 && (
          <View className="mt-4 pt-3.5 border-t border-border/60 gap-2.5">
            {testedSkills.map((skill) => {
              const pct = Math.min(100, Math.max(0, Math.round(skill.value)))
              return (
                <View key={skill.key} className="gap-1">
                  <View className="flex-row items-center justify-between">
                    <Text className="text-xs font-bold text-textSecondary" numberOfLines={1}>
                      {skill.label}
                    </Text>
                    <Text className="text-xs font-black" style={{ color: skill.color }} numberOfLines={1}>
                      {pct}%
                    </Text>
                  </View>
                  <View className="h-1.5 w-full bg-surfaceSubtle rounded-full overflow-hidden">
                    <View
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, backgroundColor: skill.color }}
                    />
                  </View>
                </View>
              )
            })}
          </View>
        )}
      </View>

      {/* 2. Danh sách từ cần ôn lại (hoặc banner nhớ hết 100%) */}
      {weakWords.length > 0 ? (
        <View className="bg-surface p-4 rounded-3xl border border-border/80 mb-5 shadow-xs">
          <View className="flex-row items-center gap-2 mb-3">
            <AlertTriangle size={15} color={theme.colors.error} />
            <Text className="text-sm font-black text-textPrimary" numberOfLines={1}>
              {isEn ? `Words to Review (${weakWords.length})` : `Từ cần ôn lại (${weakWords.length})`}
            </Text>
          </View>

          <View className="gap-2">
            {weakWords.slice(0, 6).map((w, idx) => (
              <View
                key={w.id || idx}
                className="flex-row items-center justify-between gap-2 px-3 py-2.5 rounded-2xl bg-surfaceSubtle border border-border/60"
              >
                <View className="flex-1 min-w-0">
                  <Text className="text-sm font-black text-textPrimary" numberOfLines={1}>
                    {w.word}
                  </Text>
                  {w.meaningVi ? (
                    <Text className="text-xs text-textSecondary mt-0.5" numberOfLines={1}>
                      {w.meaningVi}
                    </Text>
                  ) : null}
                </View>

                <TouchableOpacity
                  className="w-8 h-8 rounded-xl bg-primarySoft items-center justify-center border border-primary/20 shrink-0"
                  onPress={() => handlePlayWord(w.word)}
                  activeOpacity={0.7}
                >
                  <Volume2 size={14} color={theme.colors.primary} />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </View>
      ) : (
        <View className="bg-emerald-500/10 border border-emerald-500/25 rounded-2xl px-4 py-3.5 mb-5 flex-row items-center gap-2.5">
          <CheckCircle2 size={18} color={theme.colors.success} />
          <Text className="flex-1 text-xs font-bold text-emerald-800 leading-4">
            {isEn
              ? '100% mastered — no weak words to review!'
              : 'Nhớ trọn vẹn 100% — không có từ nào cần ôn lại!'}
          </Text>
          <Sparkles size={15} color={theme.colors.success} />
        </View>
      )}

      {/* 3. Nút hành động gọn gàng */}
      <View className="gap-2.5">
        {weakWords.length > 0 && onReviewWeakWords ? (
          <TouchableOpacity
            className="bg-primary py-3.5 px-4 rounded-2xl flex-row items-center justify-center gap-2 shadow-sm"
            onPress={() => onReviewWeakWords(weakWords)}
            activeOpacity={0.85}
          >
            <RotateCcw size={16} color="#ffffff" />
            <Text className="text-sm font-black text-white" numberOfLines={1}>
              {isEn ? `Review ${weakWords.length} Weak Words` : `Ôn lại ${weakWords.length} từ yếu`}
            </Text>
          </TouchableOpacity>
        ) : null}

        <View className="flex-row gap-2.5">
          <TouchableOpacity
            className={`flex-1 py-3.5 px-3 rounded-2xl flex-row items-center justify-center gap-1.5 ${
              weakWords.length > 0 && onReviewWeakWords
                ? 'bg-surface border border-border/80'
                : 'bg-primary shadow-sm'
            }`}
            onPress={onRetry}
            activeOpacity={0.85}
          >
            <RotateCcw
              size={15}
              color={weakWords.length > 0 && onReviewWeakWords ? theme.colors.textPrimary : '#ffffff'}
            />
            <Text
              className={`text-xs font-black ${
                weakWords.length > 0 && onReviewWeakWords ? 'text-textPrimary' : 'text-white'
              }`}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
            >
              {isEn ? 'Practice Again' : 'Luyện lại'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 bg-surface py-3.5 px-3 rounded-2xl flex-row items-center justify-center gap-1.5 border border-border/80"
            onPress={onBackToHome}
            activeOpacity={0.75}
          >
            <Home size={15} color={theme.colors.textPrimary} />
            <Text
              className="text-xs font-bold text-textPrimary"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
            >
              {isEn ? 'Vocabulary' : 'Về Từ vựng'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  )
}
