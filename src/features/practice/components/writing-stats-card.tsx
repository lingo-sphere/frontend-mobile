/**
 * @file writing-stats-card.tsx
 * @description Thành phần hiển thị thẻ thống kê kỹ năng viết (Writing Stats) và Đề xuất bài tập thông minh từ AI trên Mobile
 */

import { useState } from 'react'
import { View, Text, TouchableOpacity } from 'react-native'
import {
  Trophy,
  PenTool,
  Clock,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Target,
  ArrowRight,
  BookOpen,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import {
  REASON_LABELS,
  SKILL_LABELS,
  type WritingStats,
  type WritingRecommendation,
  type WritingSkillType,
} from '../types/writing-practice'

interface WritingStatsCardProps {
  stats: WritingStats
  recommendation?: WritingRecommendation | null
  onSelectRecommendation?: (exerciseId: string) => void
}

export function WritingStatsCard({
  stats,
  recommendation,
  onSelectRecommendation,
}: WritingStatsCardProps) {
  const [showSkillBreakdown, setShowSkillBreakdown] = useState(false)

  const hasSubmissions = stats.total_submissions > 0

  const skillItems: Array<{
    key: WritingSkillType
    label: string
    score: number | null
  }> = [
    {
      key: 'task_achievement',
      label: SKILL_LABELS.task_achievement.vi,
      score: stats.score_breakdown.task_achievement,
    },
    {
      key: 'grammatical_accuracy',
      label: SKILL_LABELS.grammatical_accuracy.vi,
      score: stats.score_breakdown.grammar,
    },
    {
      key: 'lexical_resource',
      label: SKILL_LABELS.lexical_resource.vi,
      score: stats.score_breakdown.vocabulary,
    },
    {
      key: 'coherence',
      label: SKILL_LABELS.coherence.vi,
      score: stats.score_breakdown.coherence,
    },
    {
      key: 'naturalness',
      label: SKILL_LABELS.naturalness.vi,
      score: stats.score_breakdown.naturalness,
    },
    {
      key: 'register',
      label: SKILL_LABELS.register.vi,
      score: stats.score_breakdown.register,
    },
  ]

  return (
    <View className="gap-3 mb-4">
      {/* AI Recommendation Card if available */}
      {recommendation ? (
        <View className="bg-orange-500/10 rounded-3xl p-4 border border-orange-500/25 shadow-sm">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center gap-1.5 bg-orange-500/20 px-2.5 py-0.5 rounded-full">
              <Sparkles size={12} color="#ea580c" />
              <Text className="text-[10px] font-black text-orange-950 uppercase tracking-wider">
                {REASON_LABELS[recommendation.reason]?.vi ||
                  'AI Đề Xuất Cho Bạn'}
              </Text>
            </View>

            {recommendation.target_skill ? (
              <Text className="text-[10px] font-bold text-orange-900">
                {SKILL_LABELS[recommendation.target_skill]?.vi}
              </Text>
            ) : null}
          </View>

          <Text
            className="text-xs font-black text-textPrimary leading-5 mb-1"
            numberOfLines={2}
          >
            {recommendation.title_vi || recommendation.title}
          </Text>

          <View className="flex-row items-center justify-between mt-2 pt-2 border-t border-orange-500/15">
            <View className="flex-row items-center gap-2">
              <View className="bg-surface px-2 py-0.5 rounded-md border border-border/60">
                <Text className="text-[10px] font-bold text-textSecondary">
                  {recommendation.cefr_level || 'B1'}
                </Text>
              </View>
              {recommendation.min_words ? (
                <Text className="text-[10px] text-textTertiary font-medium">
                  {recommendation.min_words} - {recommendation.max_words || 200}{' '}
                  từ
                </Text>
              ) : null}
            </View>

            {onSelectRecommendation ? (
              <TouchableOpacity
                onPress={() =>
                  onSelectRecommendation(recommendation.exercise_id)
                }
                className="flex-row items-center gap-1 bg-orange-600 px-3 py-1.5 rounded-xl shadow-xs"
                activeOpacity={0.8}
              >
                <Text className="text-[11px] font-extrabold text-white">
                  Luyện Ngay
                </Text>
                <ArrowRight size={12} color="#ffffff" />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      ) : null}

      {/* Main Stats Card */}
      <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-sm">
        <View className="flex-row items-center justify-between mb-3 pb-2.5 border-b border-border/60">
          <View className="flex-row items-center gap-2">
            <PenTool size={16} color="#ea580c" />
            <Text className="text-xs font-black text-textPrimary uppercase tracking-wider">
              Chỉ Số Luyện Viết
            </Text>
          </View>

          {hasSubmissions ? (
            <TouchableOpacity
              onPress={() => setShowSkillBreakdown((prev) => !prev)}
              className="flex-row items-center gap-1 py-0.5 px-2 rounded-lg bg-surfaceSubtle border border-border/50"
              activeOpacity={0.7}
            >
              <Text className="text-[10px] font-bold text-textSecondary">
                {showSkillBreakdown ? 'Thu gọn' : '6 Tiêu chí'}
              </Text>
              {showSkillBreakdown ? (
                <ChevronUp size={12} color={theme.colors.textSecondary} />
              ) : (
                <ChevronDown size={12} color={theme.colors.textSecondary} />
              )}
            </TouchableOpacity>
          ) : null}
        </View>

        {/* 4 Summary Stats */}
        <View className="flex-row items-center justify-between">
          <View className="items-center flex-1">
            <View className="flex-row items-center gap-1 mb-0.5">
              <Trophy size={12} color="#ea580c" />
              <Text className="text-[10px] font-bold text-textTertiary uppercase">
                Điểm thực tế gần đây
              </Text>
            </View>
            <Text className="text-base font-black text-orange-600">
              {stats.average_score === null
                ? '—'
                : `${stats.average_score}/100`}
            </Text>
          </View>

          <View className="w-px h-7 bg-border/70" />

          <View className="items-center flex-1">
            <View className="flex-row items-center gap-1 mb-0.5">
              <BookOpen size={12} color={theme.colors.textTertiary} />
              <Text className="text-[10px] font-bold text-textTertiary uppercase">
                Bài nộp
              </Text>
            </View>
            <Text className="text-base font-black text-textPrimary">
              {stats.total_submissions}
            </Text>
          </View>

          <View className="w-px h-7 bg-border/70" />

          <View className="items-center flex-1">
            <View className="flex-row items-center gap-1 mb-0.5">
              <Target size={12} color={theme.colors.textTertiary} />
              <Text className="text-[10px] font-bold text-textTertiary uppercase">
                Tổng từ
              </Text>
            </View>
            <Text className="text-base font-black text-textPrimary">
              {stats.total_words_written}
            </Text>
          </View>

          <View className="w-px h-7 bg-border/70" />

          <View className="items-center flex-1">
            <View className="flex-row items-center gap-1 mb-0.5">
              <Clock size={12} color={theme.colors.textTertiary} />
              <Text className="text-[10px] font-bold text-textTertiary uppercase">
                Thời gian
              </Text>
            </View>
            <Text className="text-base font-black text-textPrimary">
              {stats.average_writing_time_minutes > 0
                ? `${stats.average_writing_time_minutes}p`
                : '--'}
            </Text>
          </View>
        </View>

        {/* 6 Skills Breakdown Collapsible */}
        {showSkillBreakdown && hasSubmissions ? (
          <View className="mt-4 pt-3.5 border-t border-border/60 gap-2.5">
            <Text className="text-[11px] font-black text-textPrimary uppercase tracking-wider mb-0.5">
              Chi Tiết 6 Tiêu Chí Đánh Giá AI
            </Text>
            {skillItems.map((item) => {
              const score =
                typeof item.score === 'number' ? Math.round(item.score) : null
              const scoreColor =
                (score ?? -1) >= 80
                  ? 'text-emerald-600'
                  : (score ?? -1) >= 60
                  ? 'text-orange-600'
                  : 'text-rose-600'
              const barBg =
                (score ?? -1) >= 80
                  ? 'bg-emerald-500'
                  : (score ?? -1) >= 60
                  ? 'bg-orange-500'
                  : 'bg-rose-500'

              return (
                <View key={item.key} className="gap-1">
                  <View className="flex-row items-center justify-between">
                    <Text className="text-xs font-bold text-textSecondary">
                      {item.label}
                    </Text>
                    <Text className={`text-xs font-black ${scoreColor}`}>
                      {score === null ? '—' : `${score}%`}
                    </Text>
                  </View>
                  <View className="h-1.5 w-full bg-surfaceSubtle rounded-full overflow-hidden border border-border/30">
                    <View
                      className={`h-full rounded-full ${barBg}`}
                      style={{
                        width: `${Math.min(100, Math.max(0, score ?? 0))}%`,
                      }}
                    />
                  </View>
                </View>
              )
            })}
          </View>
        ) : null}
      </View>
    </View>
  )
}
