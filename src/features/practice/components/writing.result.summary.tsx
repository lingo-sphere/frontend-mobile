// Thẻ tổng quan Writing với điểm số nổi bật, 3 chỉ số gọn gàng và nhận xét tổng quan AI.
import type { ReactNode } from 'react'
import { Text, View, useWindowDimensions } from 'react-native'
import {
  Clock,
  Sparkles,
  Type,
  type LucideIcon,
} from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/contexts/theme.context'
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
      color: 'text-success',
      bg: 'bg-successSoft',
      border: 'border-success/30',
      barColor: 'bg-success',
    }
  }
  if (score >= 65) {
    return {
      badge: tr('Khá Tốt', 'Good Job'),
      color: 'text-primary',
      bg: 'bg-primarySoft',
      border: 'border-primary/30',
      barColor: 'bg-primary',
    }
  }
  if (score >= 50) {
    return {
      badge: tr('Đạt Chuẩn', 'Passed'),
      color: 'text-warning',
      bg: 'bg-warningSoft',
      border: 'border-warning/30',
      barColor: 'bg-warning',
    }
  }
  return {
    badge: tr('Cần Luyện Thêm', 'Needs Work'),
    color: 'text-error',
    bg: 'bg-errorSoft',
    border: 'border-error/30',
    barColor: 'bg-error',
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
  const { colors } = useTheme()
  const { width, fontScale } = useWindowDimensions()
  const stackHeading = width < 360 || fontScale > 1.3
  const vi = i18n.language.startsWith('vi')
  const tr = (a: string, b: string) => (vi ? a : b)
  const evaluation = submission.ai_evaluation
  const errors = evaluation?.errors || []
  const toeic =
    (review?.grading_standard ?? submission.grading_standard) === 'TOEIC'
  const rawScore = review?.raw_score ?? submission.raw_score
  const maxScore =
    review?.max_score ??
    submission.max_score ??
    evaluation?.rubric_snapshot?.max_score
  const scorePercent = (() => {
    const overall = review?.overall_score ?? submission.overall_score
    if (typeof overall === 'number' && Number.isFinite(overall)) {
      return Math.min(100, Math.max(0, Math.round(overall)))
    }
    if (typeof rawScore === 'number' && Number.isFinite(rawScore)) {
      if (typeof maxScore === 'number' && maxScore > 0) {
        return Math.min(100, Math.max(0, Math.round((rawScore / maxScore) * 100)))
      }
      if (!toeic) {
        return Math.min(100, Math.max(0, Math.round(rawScore)))
      }
    }
    return 0
  })()
  const scoreInfo = getWritingScoreInfo(scorePercent, tr)
  const writingSecs = Math.max(0, Math.round(submission.writing_time_seconds || 0))
  const writingMins = Math.floor(writingSecs / 60)
  const writingRemSecs = writingSecs % 60
  const standardLabel = toeic
    ? exercise?.toeic_part
      ? `TOEIC Part ${exercise.toeic_part}`
      : 'TOEIC Writing'
    : tr('Giao tiếp thực tế', 'Practical Writing')

  return (
    <View
      className={`rounded-3xl border ${scoreInfo.border} bg-surface p-4 sm:p-5 shadow-xs`}
    >
      <View
        className={
          stackHeading ? 'items-start gap-3' : 'flex-row items-center gap-3.5'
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
          percent={scorePercent}
          size={84}
          strokeWidth={7}
          strokeColor={
            scorePercent >= 80
              ? colors.success
              : scorePercent >= 60
              ? colors.primary
              : colors.warning
          }
        />
        <View
          className={stackHeading ? 'w-full min-w-0 gap-2' : 'flex-1 min-w-0 gap-2'}
        >
          <View className="flex-row items-center gap-1.5 flex-wrap">
            <View
              className={`max-w-full px-2.5 py-1 rounded-full ${scoreInfo.bg}`}
            >
              <Text className={`text-xs font-extrabold ${scoreInfo.color}`}>
                {scoreInfo.badge}
              </Text>
            </View>
            {Boolean(exercise?.cefr_level) ? (
              <View className="px-2 py-1 rounded-full bg-surfaceSubtle border border-border">
                <Text className="text-[11px] font-bold text-textSecondary">
                  CEFR {exercise?.cefr_level}
                </Text>
              </View>
            ) : null}
            {submission.version_number > 1 ? (
              <View className="px-2 py-1 rounded-full bg-primarySoft">
                <Text className="text-[11px] font-bold text-primary">
                  {tr(`Lần ${submission.version_number}`, `Attempt ${submission.version_number}`)}
                </Text>
              </View>
            ) : null}
          </View>

          <Text className="text-xs font-semibold text-textSecondary">
            {standardLabel}
            {submission.estimated_cefr || evaluation?.estimated_cefr
              ? ` · ${tr('Ước tính', 'Est.')} ${submission.estimated_cefr || evaluation?.estimated_cefr}`
              : ''}
          </Text>
        </View>
      </View>

      <View className="mt-4 pt-3 border-t border-border/60">
        <View className={stackHeading ? 'gap-2' : 'flex-row gap-2'}>
          <WritingResultStat
            icon={Type}
            color={colors.primary}
            label={tr('Số từ', 'Words')}
          >
            {submission.word_count}{' '}
            <Text className="text-xs font-normal text-textTertiary">
              {tr('từ', 'words')}
            </Text>
          </WritingResultStat>
          <WritingResultStat
            icon={Clock}
            color={colors.info}
            label={tr('Thời gian', 'Time')}
          >
            {writingSecs < 60 ? (
              <>
                {writingSecs}{' '}
                <Text className="text-xs font-normal text-textTertiary">
                  {tr('giây', 's')}
                </Text>
              </>
            ) : writingRemSecs === 0 ? (
              <>
                {writingMins}{' '}
                <Text className="text-xs font-normal text-textTertiary">
                  {tr('phút', 'min')}
                </Text>
              </>
            ) : (
              <>
                {writingMins}
                <Text className="text-xs font-normal text-textTertiary">
                  {tr('p', 'm')}{' '}
                </Text>
                {writingRemSecs}
                <Text className="text-xs font-normal text-textTertiary">
                  {tr('s', 's')}
                </Text>
              </>
            )}
          </WritingResultStat>
          <WritingResultStat
            icon={Sparkles}
            color={colors.warning}
            label={tr('Gợi ý sửa', 'Edits')}
          >
            {errors.length}{' '}
            <Text className="text-xs font-normal text-textTertiary">
              {tr('mục', 'items')}
            </Text>
          </WritingResultStat>
        </View>
      </View>
      <View className="mt-3.5 pt-3 border-t border-border/60">
        <View className="flex-row items-center gap-1.5 mb-1.5">
          <Sparkles size={13} color={colors.primary} />
          <Text className="text-xs font-bold text-primary">
            {tr('Đánh giá tổng quan từ AI', 'AI Executive Summary')}
          </Text>
        </View>
        <Text
          selectable
          style={{ fontSize: 13.5, lineHeight: 21, color: colors.textPrimary }}
        >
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
