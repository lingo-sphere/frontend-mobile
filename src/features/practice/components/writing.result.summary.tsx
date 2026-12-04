// Thẻ tổng quan Writing với thống kê hai cột và nội dung tự xuống dòng.
import type { ReactNode } from 'react'
import { Text, View, useWindowDimensions } from 'react-native'
import {
  Award,
  Clock,
  Sparkles,
  Type,
  type LucideIcon,
} from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { theme } from '@/styles/theme'
import { CircularScoreGauge } from '@/features/practice/components/circular.score.gauge'
import { writingScoreLabel } from '@/features/practice/lib/writing.mobile'
import type { PracticeReviewResult } from '@/features/practice/hooks/use.practice.review'
import type {
  WritingExercise,
  WritingSubmission,
} from '@/features/practice/types/writing.practice'

export function getWritingScoreInfo(
  score: number,
  tr: (vi: string, en: string) => string,
) {
  if (score >= 80) {
    return {
      badge: tr('Xuất Sắc', 'Excellent'),
      color: 'text-emerald-700',
      bg: 'bg-emerald-500/10',
      border: 'border-emerald-500/30',
      barColor: 'bg-emerald-500',
    }
  }
  if (score >= 65) {
    return {
      badge: tr('Khá Tốt', 'Good Job'),
      color: 'text-primary',
      bg: 'bg-primary/10',
      border: 'border-primary/30',
      barColor: 'bg-primary',
    }
  }
  if (score >= 50) {
    return {
      badge: tr('Đạt Chuẩn', 'Passed'),
      color: 'text-amber-700',
      bg: 'bg-amber-500/10',
      border: 'border-amber-500/30',
      barColor: 'bg-amber-500',
    }
  }
  return {
    badge: tr('Cần Luyện Thêm', 'Needs Work'),
    color: 'text-rose-700',
    bg: 'bg-rose-500/10',
    border: 'border-rose-500/30',
    barColor: 'bg-rose-500',
  }
}

function WritingResultStat({
  icon: Icon,
  color,
  label,
  children,
  valueClassName = 'text-textPrimary',
}: {
  icon: LucideIcon
  color: string
  label: string
  children: ReactNode
  valueClassName?: string
}) {
  return (
    <View className="flex-1 min-w-0 bg-surfaceSubtle/70 p-3 rounded-xl border border-border/60 gap-1">
      <View className="flex-row items-start gap-2">
        <Text className="flex-1 min-w-0 text-[10px] font-bold text-textTertiary uppercase">
          {label}
        </Text>
        <Icon size={13} color={color} />
      </View>
      <Text className={`text-base font-black ${valueClassName}`}>
        {children}
      </Text>
    </View>
  )
}

export function WritingResultSummary({
  submission,
  exercise,
  review,
}: {
  submission: WritingSubmission
  exercise: WritingExercise | null
  review?: PracticeReviewResult
}) {
  const { i18n } = useTranslation()
  const { width, fontScale } = useWindowDimensions()
  const stackHeading = width < 360 || fontScale > 1.3
  const vi = i18n.language.startsWith('vi')
  const tr = (a: string, b: string) => (vi ? a : b)
  const evaluation = submission.ai_evaluation
  const errors = evaluation?.errors || []
  const scoreNum =
    review?.overall_score ??
    submission.overall_score ??
    submission.raw_score ??
    0
  const scoreInfo = getWritingScoreInfo(scoreNum, tr)
  const toeic =
    (review?.grading_standard ?? submission.grading_standard) === 'TOEIC'
  return (
    <View
      className={`rounded-3xl border ${scoreInfo.border} bg-surface p-4 sm:p-5 shadow-xs`}
    >
      <View
        className={
          stackHeading ? 'items-start gap-3' : 'flex-row items-start gap-3'
        }
      >
        <CircularScoreGauge
          score={
            review
              ? review.grading_standard === 'TOEIC' && review.raw_score !== null
                ? `${review.raw_score}/${review.max_score}`
                : `${review.overall_score}`
              : writingScoreLabel(submission)
          }
          sublabel={toeic ? tr('BAND', 'BAND') : tr('OVERALL', 'OVERALL')}
          percent={scoreNum}
          size={84}
          strokeWidth={7}
          strokeColor={
            scoreNum >= 80
              ? theme.colors.success
              : scoreNum >= 60
              ? theme.colors.primary
              : theme.colors.warning
          }
          trackColor="#e2e8f0"
        />
        <View className={stackHeading ? 'w-full min-w-0' : 'flex-1 min-w-0'}>
          <View className="flex-row items-center gap-2 flex-wrap mb-1">
            <View
              className={`max-w-full px-2.5 py-0.5 rounded-full ${scoreInfo.bg}`}
            >
              <Text className={`text-[11px] font-bold ${scoreInfo.color}`}>
                {scoreInfo.badge}
              </Text>
            </View>
            {exercise?.cefr_level && (
              <View className="px-2 py-0.5 rounded-full bg-surfaceSubtle border border-border">
                <Text className="text-[11px] font-bold text-textSecondary">
                  CEFR {exercise.cefr_level}
                </Text>
              </View>
            )}
          </View>

          <Text className="text-sm font-black text-textPrimary leading-5">
            {vi ? exercise?.title_vi || exercise?.title : exercise?.title}
          </Text>
        </View>
      </View>

      <View className="gap-2 mt-4 pt-3 border-t border-border/60">
        <View className="flex-row gap-2">
          <WritingResultStat
            icon={Type}
            color={theme.colors.primary}
            label={tr('Số từ bài viết', 'Word count')}
          >
            {submission.word_count}{' '}
            <Text className="text-xs font-normal text-textTertiary">
              {tr('từ', 'words')}
            </Text>
          </WritingResultStat>
          <WritingResultStat
            icon={Clock}
            color={theme.colors.info}
            label={tr('Thời gian viết', 'Writing time')}
          >
            {Math.round((submission.writing_time_seconds || 0) / 60)}{' '}
            <Text className="text-xs font-normal text-textTertiary">
              {tr('phút', 'min')}
            </Text>
          </WritingResultStat>
        </View>
        <View className="flex-row gap-2">
          <WritingResultStat
            icon={Sparkles}
            color={theme.colors.warning}
            label={tr('Gợi ý sửa lỗi', 'Corrections')}
          >
            {errors.length}{' '}
            <Text className="text-xs font-normal text-textTertiary">
              {tr('vị trí', 'items')}
            </Text>
          </WritingResultStat>
          <WritingResultStat
            icon={Award}
            color={theme.colors.success}
            label={tr('Đánh giá đạt', 'Level')}
            valueClassName={scoreInfo.color}
          >
            {scoreInfo.badge}
          </WritingResultStat>
        </View>
      </View>
      <View className="mt-3.5 pt-3 border-t border-border/60">
        <View className="flex-row items-center gap-1.5 mb-1">
          <Sparkles size={13} color={theme.colors.primary} />
          <Text className="text-xs font-bold text-primary">
            {tr('Đánh giá tổng quan từ AI', 'AI Executive Summary')}
          </Text>
        </View>
        <Text selectable className="text-xs leading-5 text-textPrimary">
          {evaluation?.score_reason ||
            evaluation?.overall_feedback ||
            tr(
              'Bài viết đã được phân tích theo 6 tiêu chuẩn quốc tế.',
              'Essay analyzed against international rubrics.',
            )}
        </Text>
      </View>
    </View>
  )
}
