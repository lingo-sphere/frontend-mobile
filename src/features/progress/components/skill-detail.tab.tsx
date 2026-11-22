// Component hiển thị chi tiết từng kỹ năng - Reading, Listening, Grammar, Writing, Speaking, Vocabulary, Pronunciation
import { View, Text, TouchableOpacity } from 'react-native'
import { useTranslation } from 'react-i18next'
import {
  BookOpen,
  Headphones,
  BookMarked,
  PenTool,
  Mic,
  Layers,
  Sparkles,
  Target,
  TrendingUp,
  TrendingDown,
  Minus,
  Clock,
  ChevronRight,
  AlertTriangle,
  Code2,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import type { SkillStats, SkillType, WeaknessAnalysis } from '@/features/progress/types/progress.types'

interface SkillDetailTabProps {
  skill: SkillType
  stats: SkillStats | null
  weaknesses?: WeaknessAnalysis[]
  onPracticePress?: () => void
}

const SKILL_CONFIG: Record<SkillType, {
  icon: React.ComponentType<{ size: number; color: string }>
  color: string
  bgColor: string
  titleVi: string
  titleEn: string
}> = {
  reading: {
    icon: BookOpen,
    color: theme.colors.primary,
    bgColor: 'bg-primary/10',
    titleVi: 'Đọc hiểu',
    titleEn: 'Reading',
  },
  listening: {
    icon: Headphones,
    color: '#059669',
    bgColor: 'bg-emerald-500/10',
    titleVi: 'Nghe hiểu',
    titleEn: 'Listening',
  },
  grammar: {
    icon: BookMarked,
    color: '#0284c7',
    bgColor: 'bg-sky-500/10',
    titleVi: 'Ngữ pháp',
    titleEn: 'Grammar',
  },
  writing: {
    icon: PenTool,
    color: '#ea580c',
    bgColor: 'bg-orange-500/10',
    titleVi: 'Viết',
    titleEn: 'Writing',
  },
  speaking: {
    icon: Mic,
    color: '#9333ea',
    bgColor: 'bg-purple-500/10',
    titleVi: 'Nói',
    titleEn: 'Speaking',
  },
  pronunciation: {
    icon: Layers,
    color: '#4f46e5',
    bgColor: 'bg-indigo-500/10',
    titleVi: 'Phát âm',
    titleEn: 'Pronunciation',
  },
}

export function SkillDetailTab({ skill, stats, weaknesses, onPracticePress }: SkillDetailTabProps) {
  const { i18n } = useTranslation()
  const isVietnamese = i18n.language === 'vi'
  const config = SKILL_CONFIG[skill]
  const IconComponent = config.icon

  // Helper: get trend icon
  const renderTrendIcon = (trend: string) => {
    if (trend === 'IMPROVING') {
      return <TrendingUp size={14} color={theme.colors.success} />
    }
    if (trend === 'DECLINING') {
      return <TrendingDown size={14} color={theme.colors.error} />
    }
    return <Minus size={14} color={theme.colors.textTertiary} />
  }

  // Helper: get accuracy color
  const getAccuracyColor = (accuracy: number) => {
    if (accuracy >= 80) return theme.colors.success
    if (accuracy >= 60) return theme.colors.warning
    return theme.colors.error
  }

  // Helper: get accuracy label
  const getAccuracyLabel = (accuracy: number) => {
    if (accuracy >= 90) return isVietnamese ? 'Xuất sắc' : 'Excellent'
    if (accuracy >= 80) return isVietnamese ? 'Tốt' : 'Good'
    if (accuracy >= 60) return isVietnamese ? 'Trung bình' : 'Average'
    return isVietnamese ? 'Cần cải thiện' : 'Needs Improvement'
  }

  if (!stats) {
    return (
      <View className="flex-1 items-center justify-center py-12">
        <IconComponent size={48} color={config.color} />
        <Text className="text-base font-bold text-textPrimary mt-3">
          {isVietnamese ? 'Chưa có dữ liệu' : 'No Data'}
        </Text>
        <Text className="text-xs text-textSecondary text-center mt-1 max-w-[250px]">
          {isVietnamese
            ? `Bắt đầu luyện ${config.titleVi} để xem thống kê chi tiết.`
            : `Start practicing ${config.titleEn} to see detailed stats.`}
        </Text>
        <TouchableOpacity
          onPress={onPracticePress}
          className="mt-4 px-6 py-3 rounded-2xl"
          style={{ backgroundColor: config.color }}
          activeOpacity={0.85}
        >
          <Text className="text-white text-xs font-bold">
            {isVietnamese ? 'Bắt đầu luyện tập' : 'Start Practice'}
          </Text>
        </TouchableOpacity>
      </View>
    )
  }
  const hasMeasurement = skill === 'writing' || skill === 'speaking' ? (stats.graded_attempts ?? 0) > 0 : stats.total_questions + (stats.dictation_words || 0) > 0

  return (
    <View className="gap-4">
      {/* Skill Header Card */}
      <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-sm">
        <View className="flex-row items-center gap-3 mb-4">
          <View
            className={`w-14 h-14 rounded-2xl ${config.bgColor} items-center justify-center border border-border/60`}
          >
            <IconComponent size={28} color={config.color} />
          </View>
          <View className="flex-1">
            <Text className="text-lg font-black text-textPrimary">
              {isVietnamese ? config.titleVi : config.titleEn}
            </Text>
            <View className="flex-row items-center gap-2 mt-1">
              {renderTrendIcon(stats.trend)}
              <Text className="text-xs text-textSecondary">
                {stats.trend === 'IMPROVING'
                  ? isVietnamese ? 'Đang cải thiện' : 'Improving'
                  : stats.trend === 'DECLINING'
                  ? isVietnamese ? 'Cần chú ý' : 'Needs attention'
                  : stats.trend === 'STABLE' ? (isVietnamese ? 'Ổn định' : 'Stable') : (isVietnamese ? 'Chưa đủ dữ liệu' : 'Not enough data')}
              </Text>
            </View>
          </View>
        </View>

        <View className="flex-row gap-2 mb-3">
          <View className="flex-1 bg-surfaceSubtle rounded-2xl p-3 border border-border/60">
            <Text className="text-[10px] text-textTertiary font-bold uppercase">
              {skill === 'writing' || skill === 'speaking' ? (isVietnamese ? 'Điểm trung bình' : 'Average score') : (isVietnamese ? 'Độ chính xác' : 'Accuracy')}
            </Text>
            <Text
              className="text-2xl font-black mt-0.5"
              style={{ color: getAccuracyColor(stats.accuracy) }}
            >
              {hasMeasurement ? `${stats.accuracy}${skill === 'writing' || skill === 'speaking' ? '/100' : '%'}` : '--'}
            </Text>
            <Text className="text-[10px] text-textSecondary">
              {hasMeasurement ? getAccuracyLabel(stats.accuracy) : (isVietnamese ? 'Chưa có dữ liệu' : 'No data')}
            </Text>
          </View>

          <View className="flex-1 bg-surfaceSubtle rounded-2xl p-3 border border-border/60">
            <Text className="text-[10px] text-textTertiary font-bold uppercase">
              {isVietnamese ? 'Lượt thực hiện' : 'Attempts'}
            </Text>
            <Text className="text-2xl font-black text-textPrimary mt-0.5">
              {stats.total_attempts}
            </Text>
            <Text className="text-[10px] text-textSecondary">
              {skill === 'writing' || skill === 'speaking' ? `${stats.graded_attempts ?? 0} ${isVietnamese ? 'bài có điểm' : 'graded'}` : `${stats.total_questions} ${isVietnamese ? 'câu hỏi' : 'questions'}`}
              {skill === 'listening' ? ` · ${stats.dictation_words || 0} ${isVietnamese ? 'ô chính tả' : 'dictation blanks'}` : ''}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={onPracticePress}
          className="flex-row items-center justify-center gap-2 py-3 rounded-2xl"
          style={{ backgroundColor: config.color }}
          activeOpacity={0.85}
        >
          <Sparkles size={16} color="#ffffff" />
          <Text className="text-white text-xs font-bold">
            {isVietnamese ? 'Luyện tập ngay' : 'Practice Now'}
          </Text>
          <ChevronRight size={14} color="#ffffff" />
        </TouchableOpacity>
      </View>

      {/* Dimensions Breakdown */}
      {stats.by_dimension && Object.keys(stats.by_dimension).length > 0 && (
        <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-sm">
          <View className="flex-row items-center gap-2 mb-3">
            <Target size={16} color={theme.colors.primary} />
            <Text className="text-sm font-black text-textPrimary">
              {isVietnamese ? 'Phân tích chi tiết' : 'Dimension Breakdown'}
            </Text>
          </View>

          <View className="gap-2">
            {Object.entries(stats.by_dimension).map(([dimensionId, dim]) => (
              <View
                key={dimensionId}
                className="bg-surfaceSubtle rounded-xl p-3 border border-border/60"
              >
                <View className="flex-row items-center justify-between mb-2">
                  <Text className="text-xs font-bold text-textPrimary flex-1" numberOfLines={1}>
                    {dim.name || dimensionId}
                  </Text>
                  <View
                    className="px-2 py-0.5 rounded-full"
                    style={{
                      backgroundColor: getAccuracyColor(dim.accuracy) + '20',
                    }}
                  >
                    <Text
                      className="text-[10px] font-black"
                      style={{ color: getAccuracyColor(dim.accuracy) }}
                    >
                      {dim.accuracy}%
                    </Text>
                  </View>
                </View>

                <View className="h-1.5 bg-background rounded-full overflow-hidden">
                  <View
                    className="h-full rounded-full"
                    style={{
                      width: `${dim.accuracy}%`,
                      backgroundColor: getAccuracyColor(dim.accuracy),
                    }}
                  />
                </View>

                <View className="flex-row justify-between mt-1.5">
                  <Text className="text-[10px] text-textTertiary">
                    {dim.correct}/{dim.total} {isVietnamese ? 'đúng' : 'correct'}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Context Breakdown */}
      {stats.by_context && Object.keys(stats.by_context).length > 0 && (
        <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-sm">
          <View className="flex-row items-center gap-2 mb-3">
            <Layers size={16} color={theme.colors.primary} />
            <Text className="text-sm font-black text-textPrimary">
              {isVietnamese ? 'Theo ngữ cảnh' : 'By Context'}
            </Text>
          </View>

          <View className="gap-2">
            {Object.entries(stats.by_context).slice(0, 5).map(([contextId, ctx]) => (
              <View
                key={contextId}
                className="flex-row items-center bg-surfaceSubtle rounded-xl p-3 border border-border/60"
              >
                <View className="flex-1">
                  <View className="flex-row items-center gap-2 mb-1">
                    <Text className="text-xs font-bold text-textPrimary" numberOfLines={1}>
                      {ctx.context_name || contextId}
                    </Text>
                    {ctx.cefr_level && (
                      <View className="bg-primary/10 px-1.5 py-0.5 rounded">
                        <Text className="text-[9px] font-black text-primary">
                          {ctx.cefr_level}
                        </Text>
                      </View>
                    )}
                  </View>
                  <Text className="text-[10px] text-textSecondary">
                    {ctx.correct}/{ctx.total} {isVietnamese ? 'đúng' : 'correct'}
                  </Text>
                </View>

                <View
                  className="w-12 h-12 rounded-full items-center justify-center"
                  style={{
                    backgroundColor: getAccuracyColor(ctx.accuracy) + '20',
                  }}
                >
                  <Text
                    className="text-sm font-black"
                    style={{ color: getAccuracyColor(ctx.accuracy) }}
                  >
                    {ctx.accuracy}%
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Weaknesses Breakdown */}
      {weaknesses && weaknesses.length > 0 && (
        <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-sm">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center gap-2">
              <AlertTriangle size={16} color={theme.colors.warning} />
              <Text className="text-sm font-black text-textPrimary">
                {isVietnamese ? 'Điểm cần củng cố' : 'Focus Areas'}
              </Text>
            </View>
            <View className="bg-warningSoft px-2 py-0.5 rounded-md">
              <Text className="text-[10px] font-bold text-warning">
                {weaknesses.length} {isVietnamese ? 'chủ điểm' : 'topics'}
              </Text>
            </View>
          </View>

          <View className="gap-2.5">
            {weaknesses.map((item, idx) => {
              const grammar = item.grammar_knowledge
              const displayName = grammar
                ? isVietnamese
                  ? (grammar.name_vi || item.dimension_name)
                  : (grammar.name_en || item.dimension_name)
                : item.dimension_name

              return (
                <View
                  key={idx}
                  className="bg-surfaceSubtle rounded-2xl p-3 border border-border/60"
                >
                  <View className="flex-row items-center justify-between mb-1.5">
                    <View className="flex-row items-center gap-1.5 flex-1 mr-2">
                      {grammar?.cefr_level ? (
                        <View className="bg-primary/10 px-1.5 py-0.5 rounded">
                          <Text className="text-[9px] font-black text-primary">
                            {grammar.cefr_level}
                          </Text>
                        </View>
                      ) : null}
                      <Text
                        className="text-xs font-bold text-textPrimary flex-1"
                        numberOfLines={1}
                      >
                        {displayName}
                      </Text>
                    </View>

                    <View
                      className="px-2 py-0.5 rounded-full"
                      style={{
                        backgroundColor: getAccuracyColor(item.accuracy) + '20',
                      }}
                    >
                      <Text
                        className="text-[10px] font-black"
                        style={{ color: getAccuracyColor(item.accuracy) }}
                      >
                        {item.accuracy}%
                      </Text>
                    </View>
                  </View>

                  {grammar?.structure_pattern ? (
                    <View className="bg-background/80 rounded-lg p-2 border border-border/40 mb-2">
                      <View className="flex-row items-center gap-1 mb-0.5">
                        <Code2 size={10} color={theme.colors.textTertiary} />
                        <Text className="text-[9px] font-bold text-textTertiary uppercase">
                          {isVietnamese ? 'Cấu trúc' : 'Pattern'}
                        </Text>
                      </View>
                      <Text className="text-[10px] text-textSecondary font-mono">
                        {grammar.structure_pattern}
                      </Text>
                    </View>
                  ) : null}

                  <View className="flex-row items-center justify-between mt-0.5">
                    <Text className="text-[10px] text-textTertiary">
                      {item.attempts} {isVietnamese ? 'lượt làm' : 'attempts'} • {item.questions} {isVietnamese ? 'câu hỏi' : 'questions'}
                    </Text>

                    <TouchableOpacity
                      onPress={onPracticePress}
                      className="flex-row items-center gap-1 bg-surface py-1 px-2.5 rounded-lg border border-border/80"
                      activeOpacity={0.7}
                    >
                      <Text className="text-[10px] font-bold text-primary">
                        {isVietnamese ? 'Khắc phục' : 'Review'}
                      </Text>
                      <ChevronRight size={10} color={theme.colors.primary} />
                    </TouchableOpacity>
                  </View>
                </View>
              )
            })}
          </View>
        </View>
      )}

      {/* Last Practiced */}
      {stats.last_practiced_at && (
        <View className="flex-row items-center gap-2 text-xs text-textTertiary">
          <Clock size={12} />
          <Text>
            {isVietnamese ? 'Lần cuối luyện' : 'Last practiced'}: {new Date(stats.last_practiced_at).toLocaleDateString()}
          </Text>
        </View>
      )}
    </View>
  )
}
