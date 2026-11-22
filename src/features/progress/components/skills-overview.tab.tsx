// Component hiển thị tab tổng quan kỹ năng - Rolling Performance & Growth Velocity
import { View, Text, TouchableOpacity } from 'react-native'
import { useTranslation } from 'react-i18next'
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Activity,
  Clock,
  Target,
  AlertTriangle,
  Sparkles,
  Brain,
  Lightbulb,
  Headphones,
  Mic,
  PenTool,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { SkillRadarChart, type RadarDataPoint } from './skill-radar-chart'
import type {
  RollingPerformance,
  DayActivity,
  ActivityOverview,
  WeaknessAnalysis,
  TimePeriod,
  AdvancedInsights,
} from '@/features/progress/types/progress.types'

interface SkillsOverviewTabProps {
  rollingPerformance: RollingPerformance | null
  activityOverview: ActivityOverview | null
  dailyBreakdown: DayActivity[]
  topWeaknesses: WeaknessAnalysis[]
  period: TimePeriod
  radarData?: RadarDataPoint[]
  advancedInsights?: AdvancedInsights | null
  onPeriodChange: (period: TimePeriod) => void
  onWeaknessPress?: (weakness: WeaknessAnalysis) => void
}

// Mảng các period options
const PERIOD_OPTIONS: { value: TimePeriod; label: string; labelEn: string }[] = [
  { value: '7d', label: '7 ngày', labelEn: '7 days' },
  { value: '30d', label: '30 ngày', labelEn: '30 days' },
  { value: '90d', label: '90 ngày', labelEn: '90 days' },
]

export function SkillsOverviewTab({
  rollingPerformance,
  activityOverview,
  dailyBreakdown,
  topWeaknesses,
  period,
  radarData,
  advancedInsights,
  onPeriodChange,
  onWeaknessPress,
}: SkillsOverviewTabProps) {
  const { i18n } = useTranslation()
  const isVietnamese = i18n.language === 'vi'

  // Helper: render trend icon
  const renderTrendIcon = (status: string) => {
    if (status === 'ACCELERATING') {
      return <TrendingUp size={14} color={theme.colors.success} />
    }
    if (status === 'DECLINING') {
      return <TrendingDown size={14} color={theme.colors.error} />
    }
    return <Minus size={14} color={theme.colors.textTertiary} />
  }

  // Helper: get trend color
  const getTrendColor = (status: string) => {
    if (status === 'ACCELERATING') return 'text-success'
    if (status === 'DECLINING') return 'text-error'
    return 'text-textTertiary'
  }

  // Helper: get trend text
  const getTrendText = (status: string) => {
    if (status === 'ACCELERATING') return isVietnamese ? 'Tăng trưởng' : 'Accelerating'
    if (status === 'DECLINING') return isVietnamese ? 'Giảm sút' : 'Declining'
    return isVietnamese ? 'Ổn định' : 'Stable'
  }

  // Helper: format date
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return `${date.getDate()}/${date.getMonth() + 1}`
  }

  // Helper: get accuracy color
  const getAccuracyColor = (accuracy: number) => {
    if (accuracy >= 80) return theme.colors.success
    if (accuracy >= 60) return theme.colors.warning
    return theme.colors.error
  }

  // Calculate activity chart data
  const maxActivity = Math.max(...dailyBreakdown.map(d => d.questions_count), 1)

  return (
    <View className="gap-4">
      {/* Period Filter */}
      <View className="flex-row gap-2">
        {PERIOD_OPTIONS.map((opt) => (
          <TouchableOpacity
            key={opt.value}
            onPress={() => onPeriodChange(opt.value)}
            className={`px-4 py-2 rounded-xl border ${
              period === opt.value
                ? 'bg-primary border-primary'
                : 'bg-surface border-border/80'
            }`}
            activeOpacity={0.8}
          >
            <Text
              className={`text-xs font-bold ${
                period === opt.value ? 'text-white' : 'text-textSecondary'
              }`}
            >
              {isVietnamese ? opt.label : opt.labelEn}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Skill Radar Chart */}
      {radarData && radarData.length >= 3 && (
        <SkillRadarChart
          data={radarData}
          title={isVietnamese ? 'Biểu đồ năng lực kỹ năng' : 'Skills Competency Radar'}
          subtitle={isVietnamese ? 'Các kỹ năng đã có dữ liệu' : 'Skills with recorded results'}
          accentColor={theme.colors.primary}
        />
      )}

      {/* Rolling Performance Card */}
      <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-sm">
        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-row items-center gap-2">
            <Activity size={16} color={theme.colors.primary} />
            <Text className="text-sm font-black text-textPrimary">
              {isVietnamese ? 'Phong độ gần đây' : 'Recent Performance'}
            </Text>
          </View>
          <View className="flex-row items-center gap-1">
            {rollingPerformance && renderTrendIcon(rollingPerformance.momentum_status)}
            <Text className={`text-xs font-bold ${getTrendColor(rollingPerformance?.momentum_status || 'STABLE')}`}>
              {rollingPerformance ? getTrendText(rollingPerformance.momentum_status) : '—'}
            </Text>
          </View>
        </View>

        <View className="flex-row gap-3 mb-3">
          <View className="flex-1 bg-surfaceSubtle rounded-2xl p-3 border border-border/60">
            <Text className="text-[10px] text-textTertiary font-bold uppercase">
              {isVietnamese ? 'Gần đây' : 'Recent'}
            </Text>
            <Text className="text-xl font-black text-textPrimary mt-0.5">
              {rollingPerformance && rollingPerformance.questions_in_window > 0 ? `${rollingPerformance.recent_accuracy}%` : '—'}
            </Text>
            <Text className="text-[10px] text-textTertiary">
              {rollingPerformance?.questions_in_window ?? 0} {isVietnamese ? 'câu' : 'questions'}
            </Text>
          </View>

          <View className="flex-1 bg-surfaceSubtle rounded-2xl p-3 border border-border/60">
            <Text className="text-[10px] text-textTertiary font-bold uppercase">
              {isVietnamese ? 'Toàn thời gian' : 'Lifetime'}
            </Text>
            <Text className="text-xl font-black text-textPrimary mt-0.5">
              {rollingPerformance ? `${rollingPerformance.lifetime_accuracy}%` : '—'}
            </Text>
            <Text className="text-[10px] text-textTertiary">
              {isVietnamese ? 'Trung bình' : 'Average'}
            </Text>
          </View>

          <View className="flex-1 bg-surfaceSubtle rounded-2xl p-3 border border-border/60">
            <Text className="text-[10px] text-textTertiary font-bold uppercase">
              Momentum
            </Text>
            <Text className={`text-xl font-black mt-0.5 ${getTrendColor(rollingPerformance?.momentum_status || 'STABLE')}`}>
              {rollingPerformance && rollingPerformance.questions_in_window > 0 ? `${rollingPerformance.momentum_delta > 0 ? '+' : ''}${rollingPerformance.momentum_delta}%` : '—'}
            </Text>
            <Text className="text-[10px] text-textTertiary">
              {isVietnamese ? 'Thay đổi' : 'Delta'}
            </Text>
          </View>
        </View>

        {/* Sparkline Mini Chart */}
        {rollingPerformance && rollingPerformance.recent_scores_sparkline.length > 0 && (
          <View className="mt-2">
            <Text className="text-[10px] text-textTertiary font-bold uppercase mb-2">
              {isVietnamese ? 'Chuỗi câu gần nhất' : 'Recent Question Streak'}
            </Text>
            <View className="flex-row items-end gap-1 h-10">
              {rollingPerformance.recent_scores_sparkline.slice(0, 20).map((score, idx) => (
                <View
                  key={idx}
                  className="flex-1 rounded-sm"
                  style={{
                    height: `${Math.max(10, (score / 100) * 100)}%`,
                    backgroundColor: score >= 70 ? theme.colors.success : theme.colors.error,
                  }}
                />
              ))}
            </View>
          </View>
        )}
      </View>

      {/* Activity Overview Card */}
      <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-sm">
        <View className="flex-row items-center gap-2 mb-3">
          <Clock size={16} color={theme.colors.primary} />
          <Text className="text-sm font-black text-textPrimary">
            {isVietnamese ? 'Nhịp độ học tập' : 'Learning Rhythm'}
          </Text>
        </View>

        <View className="flex-row gap-2 mb-3">
          <View className="flex-1 bg-surfaceSubtle rounded-xl p-2.5 border border-border/60 items-center">
            <Text className="text-lg font-black text-textPrimary">
              {activityOverview?.this_week_questions ?? 0}
            </Text>
            <Text className="text-[10px] text-textTertiary text-center">
              {isVietnamese ? 'Câu hỏi' : 'Questions'}
            </Text>
          </View>

          <View className="flex-1 bg-surfaceSubtle rounded-xl p-2.5 border border-border/60 items-center">
            <Text className="text-lg font-black text-textPrimary">
              {activityOverview?.this_week_exercises ?? 0}
            </Text>
            <Text className="text-[10px] text-textTertiary text-center">
              {isVietnamese ? 'Bài tập' : 'Exercises'}
            </Text>
          </View>

          <View className="flex-1 bg-surfaceSubtle rounded-xl p-2.5 border border-border/60 items-center">
            <Text
              className="text-lg font-black"
              style={{ color: getAccuracyColor(activityOverview?.this_week_accuracy ?? 0) }}
            >
              {activityOverview?.this_week_accuracy ?? 0}%
            </Text>
            <Text className="text-[10px] text-textTertiary text-center">
              {isVietnamese ? 'Độ chính xác' : 'Accuracy'}
            </Text>
          </View>
        </View>

        {/* Activity Bar Chart */}
        {dailyBreakdown.length > 0 && (
          <View className="mt-2">
            <Text className="text-[10px] text-textTertiary font-bold uppercase mb-2">
              {isVietnamese ? 'Hoạt động 7 ngày qua' : '7-Day Activity'}
            </Text>
            <View className="flex-row items-end gap-1 h-16">
              {dailyBreakdown.slice(-7).map((day, idx) => {
                const heightPercent = maxActivity > 0 ? (day.questions_count / maxActivity) * 100 : 0
                return (
                  <View key={idx} className="flex-1 flex-col items-center gap-1">
                    <View
                      className="w-full rounded-t-sm"
                      style={{
                        height: `${Math.max(4, heightPercent)}%`,
                        backgroundColor: day.accuracy >= 70 ? theme.colors.primary : theme.colors.warning,
                      }}
                    />
                    <Text className="text-[8px] text-textTertiary">
                      {formatDate(day.date)}
                    </Text>
                  </View>
                )
              })}
            </View>
          </View>
        )}
      </View>

      {/* Top Weaknesses Card */}
      {topWeaknesses.length > 0 && (
        <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-sm">
          <View className="flex-row items-center gap-2 mb-3">
            <AlertTriangle size={16} color={theme.colors.warning} />
            <Text className="text-sm font-black text-textPrimary">
              {isVietnamese ? 'Điểm cần củng cố' : 'Areas to Focus'}
            </Text>
            <View className="ml-auto bg-warningSoft px-2 py-0.5 rounded-md">
              <Text className="text-[10px] font-bold text-warning">
                {topWeaknesses.length} {isVietnamese ? 'điểm' : 'items'}
              </Text>
            </View>
          </View>

          <View className="gap-2">
            {topWeaknesses.slice(0, 5).map((weakness, idx) => (
              <TouchableOpacity
                key={idx}
                onPress={() => onWeaknessPress?.(weakness)}
                className="flex-row items-center bg-surfaceSubtle rounded-xl p-3 border border-border/60"
                activeOpacity={0.8}
              >
                <View className="flex-1">
                  <View className="flex-row items-center gap-1.5 mb-1">
                    <View className="bg-primary/10 px-1.5 py-0.5 rounded">
                      <Text className="text-[9px] font-black text-primary uppercase">
                        {weakness.skill}
                      </Text>
                    </View>
                    <Text className="text-xs font-bold text-textSecondary" numberOfLines={1}>
                      {weakness.dimension_name}
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-2">
                    <View className="flex-row items-center gap-1">
                      <Target size={10} color={theme.colors.textTertiary} />
                      <Text className="text-[10px] text-textTertiary">
                        {weakness.accuracy}% {isVietnamese ? 'đúng' : 'accuracy'}
                      </Text>
                    </View>
                    <View className="flex-row items-center gap-1">
                      <Clock size={10} color={theme.colors.textTertiary} />
                      <Text className="text-[10px] text-textTertiary">
                        {weakness.attempts} {isVietnamese ? 'lượt' : 'attempts'}
                      </Text>
                    </View>
                  </View>
                </View>
                <View
                  className="w-8 h-8 rounded-full items-center justify-center"
                  style={{
                    backgroundColor: weakness.accuracy >= 60 ? theme.colors.warning + '20' : theme.colors.error + '20',
                  }}
                >
                  <Text
                    className="text-xs font-black"
                    style={{
                      color: weakness.accuracy >= 60 ? theme.colors.warning : theme.colors.error,
                    }}
                  >
                    {weakness.weakness_score}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {topWeaknesses.length > 5 && (
            <TouchableOpacity className="mt-3 py-2 items-center border-t border-border/60">
              <Text className="text-xs font-bold text-primary">
                {isVietnamese ? 'Xem tất cả' : 'View all'} ({topWeaknesses.length})
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Advanced Insights Section */}
      {advancedInsights && (
        <View className="gap-3">
          {/* Card 1: Độ tự tin & Điểm mù */}
          {advancedInsights.confidence_accuracy && (
            <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-sm">
              <View className="flex-row items-center justify-between mb-3">
                <View className="flex-row items-center gap-2">
                  <Brain size={16} color="#8b5cf6" />
                  <Text className="text-sm font-black text-textPrimary">
                    {isVietnamese ? 'Độ Tự Tin & Điểm Mù' : 'Confidence & Blind Spots'}
                  </Text>
                </View>
                {(advancedInsights.confidence_accuracy.blind_spots_count ?? 0) > 0 ? (
                  <View className="bg-errorSoft px-2 py-0.5 rounded-full border border-error/20">
                    <Text className="text-[10px] font-bold text-error">
                      {advancedInsights.confidence_accuracy.blind_spots_count} {isVietnamese ? 'Điểm mù' : 'Blind spots'}
                    </Text>
                  </View>
                ) : (
                  <View className="bg-successSoft px-2 py-0.5 rounded-full">
                    <Text className="text-[10px] font-bold text-success">
                      {isVietnamese ? 'Nhận thức chuẩn' : 'Accurate'}
                    </Text>
                  </View>
                )}
              </View>

              <View className="gap-2">
                {/* High */}
                <View className="p-2.5 rounded-xl bg-surfaceSubtle border border-border/60 flex-row items-center justify-between">
                  <View>
                    <Text className="text-xs font-bold text-textPrimary">
                      🟢 {isVietnamese ? 'Tự tin cao' : 'High Confidence'}
                    </Text>
                    <Text className="text-[10px] text-textTertiary">
                      {advancedInsights.confidence_accuracy.high_confidence?.attempts ?? 0} {isVietnamese ? 'câu đã làm' : 'attempts'}
                    </Text>
                  </View>
                  <Text className="text-sm font-black text-success">
                    {(advancedInsights.confidence_accuracy.high_confidence?.attempts ?? 0) > 0
                      ? `${advancedInsights.confidence_accuracy.high_confidence.accuracy}%`
                      : '—'}
                  </Text>
                </View>

                {/* Medium */}
                <View className="p-2.5 rounded-xl bg-surfaceSubtle border border-border/60 flex-row items-center justify-between">
                  <View>
                    <Text className="text-xs font-bold text-textPrimary">
                      🟡 {isVietnamese ? 'Tự tin vừa' : 'Medium Confidence'}
                    </Text>
                    <Text className="text-[10px] text-textTertiary">
                      {advancedInsights.confidence_accuracy.medium_confidence?.attempts ?? 0} {isVietnamese ? 'câu đã làm' : 'attempts'}
                    </Text>
                  </View>
                  <Text className="text-sm font-black text-warning">
                    {(advancedInsights.confidence_accuracy.medium_confidence?.attempts ?? 0) > 0
                      ? `${advancedInsights.confidence_accuracy.medium_confidence.accuracy}%`
                      : '—'}
                  </Text>
                </View>

                {/* Low */}
                <View className="p-2.5 rounded-xl bg-surfaceSubtle border border-border/60 flex-row items-center justify-between">
                  <View>
                    <Text className="text-xs font-bold text-textPrimary">
                      ⚪ {isVietnamese ? 'Tự tin thấp' : 'Low Confidence'}
                    </Text>
                    <Text className="text-[10px] text-textTertiary">
                      {advancedInsights.confidence_accuracy.low_confidence?.attempts ?? 0} {isVietnamese ? 'câu đã làm' : 'attempts'}
                    </Text>
                  </View>
                  <Text className="text-sm font-black text-textSecondary">
                    {(advancedInsights.confidence_accuracy.low_confidence?.attempts ?? 0) > 0
                      ? `${advancedInsights.confidence_accuracy.low_confidence.accuracy}%`
                      : '—'}
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* Card 2: Mức độ dùng gợi ý */}
          {advancedInsights.hint_analysis && (
            <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-sm">
              <View className="flex-row items-center justify-between mb-3">
                <View className="flex-row items-center gap-2">
                  <Lightbulb size={16} color="#f59e0b" />
                  <Text className="text-sm font-black text-textPrimary">
                    {isVietnamese ? 'Mức Độ Dùng Gợi Ý' : 'Hint Dependency'}
                  </Text>
                </View>
                <View className="bg-warningSoft px-2 py-0.5 rounded-full">
                  <Text className="text-[10px] font-bold text-warning">
                    {advancedInsights.hint_analysis.hint_dependency_pct}% {isVietnamese ? 'câu dùng hint' : 'hint used'}
                  </Text>
                </View>
              </View>

              <View className="gap-2">
                <View className="p-2.5 rounded-xl bg-surfaceSubtle border border-border/60 flex-row items-center justify-between">
                  <View>
                    <Text className="text-xs font-bold text-textPrimary">
                      {isVietnamese ? 'Tự làm (Không gợi ý)' : 'Self-reliant (No Hint)'}
                    </Text>
                    <Text className="text-[10px] text-textTertiary">
                      {advancedInsights.hint_analysis.total_without_hints} {isVietnamese ? 'câu' : 'questions'}
                    </Text>
                  </View>
                  <Text className="text-sm font-black text-success">
                    {advancedInsights.hint_analysis.total_without_hints > 0
                      ? `${advancedInsights.hint_analysis.accuracy_without_hints}%`
                      : '—'}
                  </Text>
                </View>

                <View className="p-2.5 rounded-xl bg-surfaceSubtle border border-border/60 flex-row items-center justify-between">
                  <View>
                    <Text className="text-xs font-bold text-textPrimary">
                      {isVietnamese ? 'Có mở gợi ý' : 'With Hints'}
                    </Text>
                    <Text className="text-[10px] text-textTertiary">
                      {advancedInsights.hint_analysis.total_with_hints} {isVietnamese ? 'câu' : 'questions'}
                    </Text>
                  </View>
                  <Text className="text-sm font-black text-warning">
                    {advancedInsights.hint_analysis.total_with_hints > 0
                      ? `${advancedInsights.hint_analysis.accuracy_with_hints}%`
                      : '—'}
                  </Text>
                </View>

                <Text className="text-[10px] text-textTertiary italic mt-1">
                  {advancedInsights.hint_analysis.hint_dependency_pct > 30
                    ? isVietnamese
                      ? '⚠️ Cần hạn chế phụ thuộc vào gợi ý khi luyện thi Part 5 & 6.'
                      : '⚠️ Try to rely less on hints when practicing Part 5 & 6.'
                    : isVietnamese
                      ? '💡 Khả năng giải đề độc lập đang duy trì rất tốt!'
                      : '💡 Excellent self-reliance in answering questions!'}
                </Text>
              </View>
            </View>
          )}

          {/* Card 3: Thói quen & Tốc độ thực hành */}
          {advancedInsights.behavioral_metrics && (
            <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-sm">
              <View className="flex-row items-center justify-between mb-3">
                <View className="flex-row items-center gap-2">
                  <Activity size={16} color="#3b82f6" />
                  <Text className="text-sm font-black text-textPrimary">
                    {isVietnamese ? 'Hành Vi & Tốc Độ Thực Hành' : 'Behavior & Practice Speed'}
                  </Text>
                </View>
                <View className="bg-primary/10 px-2 py-0.5 rounded-full">
                  <Text className="text-[10px] font-bold text-primary">
                    {isVietnamese ? 'Thói quen' : 'Habits'}
                  </Text>
                </View>
              </View>

              <View className="gap-2">
                <View className="p-2.5 rounded-xl bg-surfaceSubtle border border-border/60 flex-row items-center justify-between">
                  <View className="flex-row items-center gap-2">
                    <PenTool size={14} color="#ea580c" />
                    <Text className="text-xs text-textSecondary">
                      {isVietnamese ? 'Tốc độ viết bài:' : 'Writing speed:'}
                    </Text>
                  </View>
                  <Text className="text-xs font-black text-textPrimary">
                    {(advancedInsights.behavioral_metrics.writing?.words_per_minute ?? 0) > 0
                      ? `${advancedInsights.behavioral_metrics.writing?.words_per_minute} ${isVietnamese ? 'từ/phút' : 'wpm'}`
                      : `${advancedInsights.behavioral_metrics.writing?.avg_word_count ?? 0} ${isVietnamese ? 'từ/bài' : 'words/task'}`}
                  </Text>
                </View>

                <View className="p-2.5 rounded-xl bg-surfaceSubtle border border-border/60 flex-row items-center justify-between">
                  <View className="flex-row items-center gap-2">
                    <Mic size={14} color="#9333ea" />
                    <Text className="text-xs text-textSecondary">
                      {isVietnamese ? 'Thời lượng nói TB:' : 'Avg speaking duration:'}
                    </Text>
                  </View>
                  <Text className="text-xs font-black text-textPrimary">
                    {(advancedInsights.behavioral_metrics.speaking?.avg_speaking_time_seconds ?? 0) > 0
                      ? `${advancedInsights.behavioral_metrics.speaking?.avg_speaking_time_seconds}s`
                      : '—'}
                  </Text>
                </View>

                <View className="p-2.5 rounded-xl bg-surfaceSubtle border border-border/60 flex-row items-center justify-between">
                  <View className="flex-row items-center gap-2">
                    <Headphones size={14} color="#059669" />
                    <Text className="text-xs text-textSecondary">
                      {isVietnamese ? 'Số lần nghe lại:' : 'Avg audio replays:'}
                    </Text>
                  </View>
                  <Text className="text-xs font-black text-textPrimary">
                    {(advancedInsights.behavioral_metrics.listening?.avg_replays ?? 0) > 0
                      ? `${advancedInsights.behavioral_metrics.listening?.avg_replays} ${isVietnamese ? 'lần/câu' : 'times/q'}`
                      : '—'}
                  </Text>
                </View>
              </View>
            </View>
          )}
        </View>
      )}

      {/* Empty State */}
      {(!rollingPerformance || rollingPerformance.questions_in_window === 0) && (
        <View className="bg-surface rounded-3xl p-6 border border-border/80 shadow-sm items-center">
          <Sparkles size={32} color={theme.colors.primary} />
          <Text className="text-sm font-bold text-textPrimary mt-2">
            {isVietnamese ? 'Chưa có dữ liệu' : 'No Data Yet'}
          </Text>
          <Text className="text-xs text-textSecondary text-center mt-1">
            {isVietnamese
              ? 'Hãy bắt đầu luyện tập để theo dõi tiến độ của bạn!'
              : 'Start practicing to track your progress!'}
          </Text>
        </View>
      )}
    </View>
  )
}
