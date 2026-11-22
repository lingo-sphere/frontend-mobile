// Component Vocabulary Intelligence Dashboard cho mobile - hiển thị 4 KPIs, Memory Stability, CEFR Profile, Rescue Station & Quick Review
import { useState } from 'react'
import { View, Text, TouchableOpacity, ScrollView } from 'react-native'
import { useTranslation } from 'react-i18next'
import { router } from 'expo-router'
import { useAudioPlayer } from 'expo-audio'
import {
  Brain,
  Layers,
  Target,
  ShieldAlert,
  TrendingUp,
  Award,
  ChevronRight,
  Volume2,
  RotateCcw,
  ArrowRight,
  Activity,
  CheckCircle2,
  Play,
  Zap,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import type { VocabularyDashboardData } from '@/features/progress/types/progress.types'

interface VocabularyIntelligenceTabProps {
  data: VocabularyDashboardData | null
  period?: '7d' | '30d' | '90d' | 'all'
  isLoading?: boolean
  onRefresh?: () => void
}

export function VocabularyIntelligenceTab({ data, period = '30d' }: VocabularyIntelligenceTabProps) {
  const { i18n } = useTranslation()
  const isVietnamese = i18n.language === 'vi'

  const [activeAudio, setActiveAudio] = useState<string | null>(null)
  const player = useAudioPlayer(activeAudio)

  const handlePlayWord = (word?: string) => {
    if (!word) return
    const url = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(word)}&type=2`
    setActiveAudio(url)
    player.replace(url)
    player.play()
  }

  // Helper: format date
  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return `${date.getDate()}/${date.getMonth() + 1}`
  }

  // Helper: get retention status
  const getRetentionStatus = (rate: number | null) => {
    if (rate === null) return { text: isVietnamese ? 'Chưa đủ dữ liệu' : 'Not enough data', color: 'text-textTertiary', bg: 'bg-surfaceSubtle' }
    if (rate >= 85) return { text: isVietnamese ? 'Xuất sắc' : 'Excellent', color: 'text-emerald-500', bg: 'bg-emerald-500/10' }
    if (rate >= 70) return { text: isVietnamese ? 'Ổn định' : 'Good', color: 'text-blue-500', bg: 'bg-blue-500/10' }
    return { text: isVietnamese ? 'Cần củng cố' : 'Needs Focus', color: 'text-amber-500', bg: 'bg-amber-500/10' }
  }

  if (!data) {
    return (
      <View className="flex-1 items-center justify-center py-12">
        <Brain size={48} color={theme.colors.primary} />
        <Text className="text-base font-bold text-textPrimary mt-3">
          {isVietnamese ? 'Chưa có dữ liệu từ vựng' : 'No Vocabulary Data'}
        </Text>
        <Text className="text-xs text-textSecondary text-center mt-1 max-w-[250px]">
          {isVietnamese
            ? 'Học từ vựng để xem phân tích trí nhớ.'
            : 'Learn vocabulary to see memory analysis.'}
        </Text>
      </View>
    )
  }

  const { summary, memory_strength, cefr_breakdown, activity_30d, top_weak_words } = data
  const accuracy = data.period_summary?.accuracy ?? (period === '30d' ? summary.retention_rate_30d : null)
  const activity = data.activity_period || (period === '30d' ? activity_30d : [])
  const retentionStatus = getRetentionStatus(accuracy)

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 16, paddingBottom: 20 }}>
      {/* Quick Actions Header */}
      <View className="flex-row gap-2">
        {summary.due_today_count > 0 && (
          <TouchableOpacity
            onPress={() =>
              router.push({
                pathname: '/vocabulary/srs-review',
                params: { sourceType: 'DUE_SRS' },
              })
            }
            className="flex-1 bg-rose-600 py-3 rounded-2xl flex-row items-center justify-center gap-2 shadow-md"
            activeOpacity={0.85}
          >
            <RotateCcw size={15} color="#ffffff" />
            <Text className="text-white text-xs font-black">
              {isVietnamese
                ? `Ôn ${summary.due_today_count} từ đến hạn`
                : `Review ${summary.due_today_count} due`}
            </Text>
            <ArrowRight size={13} color="#ffffff" />
          </TouchableOpacity>
        )}

        {summary.active_weak_count > 0 && (
          <TouchableOpacity
            onPress={() =>
              router.push({
                pathname: '/vocabulary/srs-review',
                params: { sourceType: 'WRONG_WORDS' },
              })
            }
            className="flex-1 bg-amber-600 py-3 rounded-2xl flex-row items-center justify-center gap-2 shadow-md"
            activeOpacity={0.85}
          >
            <ShieldAlert size={15} color="#ffffff" />
            <Text className="text-white text-xs font-black">
              {isVietnamese
                ? `Cứu ${summary.active_weak_count} từ yếu`
                : `Rescue ${summary.active_weak_count} weak`}
            </Text>
            <ArrowRight size={13} color="#ffffff" />
          </TouchableOpacity>
        )}

        <TouchableOpacity
          onPress={() => router.push('/(tabs)/vocabulary')}
          className="px-3.5 py-3 rounded-2xl bg-surfaceSubtle border border-border/80 flex-row items-center justify-center gap-1.5"
          activeOpacity={0.7}
        >
          <Play size={13} color={theme.colors.primary} fill={theme.colors.primary} />
          <Text className="text-xs font-bold text-primary">
            {isVietnamese ? 'Kho thẻ' : 'Decks'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* 4 KPI Cards */}
      <View className="grid grid-cols-2 gap-3">
        {/* KPI 1: Net Retained Words */}
        <View className="bg-surface rounded-2xl p-4 border border-border/80 shadow-xs">
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-[10px] font-bold text-textTertiary uppercase">
              {isVietnamese ? 'Vốn từ thực giữ' : 'Net Retained'}
            </Text>
            <Brain size={16} color={theme.colors.primary} />
          </View>
          <Text className="text-2xl font-black text-textPrimary">
            {summary.net_retained_words}
          </Text>
          <Text className="text-[10px] text-textSecondary">
            / {summary.total_words} {isVietnamese ? 'đã học' : 'learned'}
          </Text>
          <View className="h-1.5 bg-surfaceSubtle rounded-full mt-2 overflow-hidden">
            <View
              className="h-full bg-primary rounded-full"
              style={{
                width: `${
                  summary.total_words > 0
                    ? Math.min(100, (summary.net_retained_words / summary.total_words) * 100)
                    : 0
                }%`,
              }}
            />
          </View>
        </View>

        {/* KPI 2: 30-Day Retention */}
        <View className="bg-surface rounded-2xl p-4 border border-border/80 shadow-xs">
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-[10px] font-bold text-textTertiary uppercase">
              {isVietnamese ? 'Độ chính xác ôn tập' : 'Review accuracy'}
            </Text>
            <Award size={16} color={theme.colors.success} />
          </View>
          <Text className="text-2xl font-black text-textPrimary">
            {accuracy === null ? '--' : `${accuracy}%`}
          </Text>
          <View className={`inline-flex self-start px-2 py-0.5 rounded-full mt-1 ${retentionStatus.bg}`}>
            <Text className={`text-[9px] font-bold ${retentionStatus.color}`}>
              {retentionStatus.text}
            </Text>
          </View>
        </View>

        {/* KPI 3: Net Mastered Growth */}
        <View className="bg-surface rounded-2xl p-4 border border-border/80 shadow-xs">
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-[10px] font-bold text-textTertiary uppercase">
              {isVietnamese ? 'Tăng trưởng 30 ngày' : '30d Growth'}
            </Text>
            <TrendingUp size={16} color="#4f46e5" />
          </View>
          <Text className="text-2xl font-black text-indigo-600">
            +{summary.net_mastered_growth_30d}
          </Text>
          <Text className="text-[10px] text-textSecondary">
            {isVietnamese ? 'từ trong 30 ngày' : 'words in 30 days'}
          </Text>
        </View>

        {/* KPI 4: At-Risk Words */}
        <View className="bg-surface rounded-2xl p-4 border border-border/80 shadow-xs">
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-[10px] font-bold text-textTertiary uppercase">
              {isVietnamese ? 'Từ yếu cần cứu' : 'At-Risk Words'}
            </Text>
            <ShieldAlert size={16} color={theme.colors.error} />
          </View>
          <Text className="text-2xl font-black text-rose-600">
            {summary.active_weak_count}
          </Text>
          <Text className="text-[10px] text-textSecondary">
            {isVietnamese ? 'từ cần phục hồi' : 'words need rescue'}
          </Text>
        </View>
      </View>

      {/* Memory Stability Distribution */}
      <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-sm">
        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-row items-center gap-2">
            <Layers size={16} color={theme.colors.primary} />
            <Text className="text-sm font-black text-textPrimary">
              {isVietnamese ? 'Phân bổ Độ bền Trí nhớ' : 'Memory Stability Distribution'}
            </Text>
          </View>
          <Text className="text-[10px] text-textTertiary">
            {summary.total_words} {isVietnamese ? 'tổng mục từ' : 'total items'}
          </Text>
        </View>

        {/* Stacked Bar */}
        <View className="h-4 w-full flex-row overflow-hidden rounded-xl bg-surfaceSubtle mb-3">
          {memory_strength.deep_memory.percentage > 0 && (
            <View
              style={{ width: `${memory_strength.deep_memory.percentage}%` }}
              className="h-full bg-emerald-500 first:rounded-l-xl last:rounded-r-xl"
            />
          )}
          {memory_strength.stable.percentage > 0 && (
            <View
              style={{ width: `${memory_strength.stable.percentage}%` }}
              className="h-full bg-blue-500"
            />
          )}
          {memory_strength.learning.percentage > 0 && (
            <View
              style={{ width: `${memory_strength.learning.percentage}%` }}
              className="h-full bg-amber-500"
            />
          )}
          {memory_strength.fragile.percentage > 0 && (
            <View
              style={{ width: `${memory_strength.fragile.percentage}%` }}
              className="h-full bg-rose-500 last:rounded-r-xl"
            />
          )}
        </View>

        {/* Legend Grid */}
        <View className="grid grid-cols-2 gap-2 mb-3">
          <View className="flex-row items-center gap-2 bg-surfaceSubtle p-2.5 rounded-xl border border-border/60">
            <View className="w-3 h-3 rounded-full bg-emerald-500" />
            <View className="flex-1">
              <Text className="text-[10px] font-bold text-textPrimary">
                {isVietnamese ? 'Bền vững' : 'Deep'} ≥30d
              </Text>
              <Text className="text-xs font-black text-emerald-600">
                {memory_strength.deep_memory.count} ({memory_strength.deep_memory.percentage}%)
              </Text>
            </View>
          </View>

          <View className="flex-row items-center gap-2 bg-surfaceSubtle p-2.5 rounded-xl border border-border/60">
            <View className="w-3 h-3 rounded-full bg-blue-500" />
            <View className="flex-1">
              <Text className="text-[10px] font-bold text-textPrimary">
                {isVietnamese ? 'Ổn định' : 'Stable'} 7-30d
              </Text>
              <Text className="text-xs font-black text-blue-600">
                {memory_strength.stable.count} ({memory_strength.stable.percentage}%)
              </Text>
            </View>
          </View>

          <View className="flex-row items-center gap-2 bg-surfaceSubtle p-2.5 rounded-xl border border-border/60">
            <View className="w-3 h-3 rounded-full bg-amber-500" />
            <View className="flex-1">
              <Text className="text-[10px] font-bold text-textPrimary">
                {isVietnamese ? 'Đang rèn' : 'Learning'} 1-7d
              </Text>
              <Text className="text-xs font-black text-amber-600">
                {memory_strength.learning.count} ({memory_strength.learning.percentage}%)
              </Text>
            </View>
          </View>

          <View className="flex-row items-center gap-2 bg-surfaceSubtle p-2.5 rounded-xl border border-border/60">
            <View className="w-3 h-3 rounded-full bg-rose-500" />
            <View className="flex-1">
              <Text className="text-[10px] font-bold text-textPrimary">
                {isVietnamese ? 'Mong manh' : 'Fragile'} &lt;1d
              </Text>
              <Text className="text-xs font-black text-rose-600">
                {memory_strength.fragile.count} ({memory_strength.fragile.percentage}%)
              </Text>
            </View>
          </View>
        </View>

        {/* Lời khuyên SRS (Learning Advice Banner) */}
        <View className="flex-row items-start gap-2.5 bg-primarySoft/50 p-3 rounded-2xl border border-primary/20">
          <Zap size={15} color={theme.colors.primary} style={{ marginTop: 2 }} />
          <Text className="text-[11px] text-textSecondary flex-1 leading-4">
            {isVietnamese
              ? `Mục tiêu quan trọng nhất là đẩy nhóm "Đang rèn" (${memory_strength.learning.count} từ) sang "Ổn định" và "Bền vững" bằng cách duy trì ôn đúng hạn Spaced Repetition.`
              : `Your main goal is transitioning "Learning" words (${memory_strength.learning.count}) into "Stable" and "Deep" stages through on-time spaced reviews.`}
          </Text>
        </View>
      </View>

      {/* CEFR Profile */}
      <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-sm">
        <View className="flex-row items-center gap-2 mb-3">
          <Target size={16} color="#4f46e5" />
          <Text className="text-sm font-black text-textPrimary">
            {isVietnamese ? 'Phổ Vốn từ theo CEFR' : 'CEFR Vocabulary Profile'}
          </Text>
        </View>

        <View className="gap-2.5">
          {['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map((lvl) => {
            const item = cefr_breakdown[lvl] || { total: 0, mastered: 0, learning: 0 }
            const masteredPercent = item.total > 0 ? (item.mastered / item.total) * 100 : 0
            const learningPercent = item.total > 0 ? (item.learning / item.total) * 100 : 0

            return (
              <View key={lvl}>
                <View className="flex-row items-center justify-between mb-1">
                  <Text className="text-xs font-extrabold text-textPrimary">{lvl}</Text>
                  <Text className="text-[10px] text-textSecondary">
                    <Text className="font-bold text-emerald-600">{item.mastered}</Text>/{item.total} {isVietnamese ? 'từ' : 'words'}
                  </Text>
                </View>
                <View className="h-2 flex-row overflow-hidden rounded-full bg-surfaceSubtle">
                  <View
                    style={{ width: `${masteredPercent}%` }}
                    className="h-full bg-emerald-500"
                  />
                  <View
                    style={{ width: `${learningPercent}%` }}
                    className="h-full bg-blue-500"
                  />
                </View>
              </View>
            )
          })}
        </View>
      </View>

      {/* Vocabulary Rescue Station */}
      <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-sm">
        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-row items-center gap-2">
            <ShieldAlert size={16} color={theme.colors.error} />
            <Text className="text-sm font-black text-textPrimary">
              {isVietnamese ? 'Trạm Cứu hộ Từ vựng' : 'Vocabulary Rescue Station'}
            </Text>
          </View>
          {top_weak_words.length > 0 && (
            <TouchableOpacity
              onPress={() =>
                router.push({
                  pathname: '/vocabulary/srs-review',
                  params: { sourceType: 'WRONG_WORDS' },
                })
              }
              className="flex-row items-center gap-1 bg-rose-500/10 px-2.5 py-1 rounded-xl border border-rose-500/20"
            >
              <Text className="text-xs font-bold text-rose-600">
                {isVietnamese ? 'Ôn từ sai' : 'Rescue'}
              </Text>
              <ChevronRight size={12} color={theme.colors.error} />
            </TouchableOpacity>
          )}
        </View>

        {top_weak_words.length === 0 ? (
          <View className="flex-row items-center gap-3 bg-successSoft p-3.5 rounded-2xl border border-success/20">
            <CheckCircle2 size={20} color={theme.colors.success} />
            <Text className="text-xs text-success font-medium flex-1">
              {isVietnamese
                ? 'Tuyệt vời! Bạn đang duy trì phong độ ghi nhớ rất tốt, không có từ nào bị lapse nhiều lần.'
                : 'Great! No weak words requiring critical rescue.'}
            </Text>
          </View>
        ) : (
          <View className="gap-2">
            {top_weak_words.slice(0, 6).map((word) => (
              <View
                key={word.lexical_item_id}
                className="flex-row items-center bg-surfaceSubtle p-3 rounded-2xl border border-border/60"
              >
                <TouchableOpacity
                  className="w-8 h-8 rounded-xl bg-primarySoft items-center justify-center mr-2.5 border border-primary/20"
                  onPress={() => handlePlayWord(word.word)}
                  activeOpacity={0.7}
                >
                  <Volume2 size={14} color={theme.colors.primary} />
                </TouchableOpacity>

                <View className="flex-1 mr-2">
                  <View className="flex-row items-baseline gap-1.5 mb-0.5">
                    <Text className="text-sm font-black text-textPrimary">{word.word}</Text>
                    {word.ipa ? (
                      <Text className="text-[10px] text-textTertiary font-mono">/{word.ipa}/</Text>
                    ) : null}
                  </View>
                  <Text className="text-xs text-textSecondary" numberOfLines={1}>
                    {word.part_of_speech ? (
                      <Text className="font-bold text-[10px] uppercase text-textTertiary">
                        {word.part_of_speech}{' '}
                      </Text>
                    ) : null}
                    {word.meaning_vi}
                  </Text>
                </View>

                <View className="flex-row items-center gap-1.5">
                  <View className="bg-rose-500/10 px-2 py-0.5 rounded-lg border border-rose-500/20">
                    <Text className="text-[10px] font-black text-rose-600">
                      {word.wrong_count}x
                    </Text>
                  </View>
                  <View className="bg-emerald-500/10 px-2 py-0.5 rounded-lg border border-emerald-500/20">
                    <Text className="text-[10px] font-black text-emerald-600">
                      ✓{word.consecutive_correct}
                    </Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* 30-Day Activity Timeline */}
      {activity.length > 0 && (
        <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-sm">
          <View className="flex-row items-center gap-2 mb-3">
            <Activity size={16} color={theme.colors.primary} />
            <Text className="text-sm font-black text-textPrimary">
              {period === 'all' ? (isVietnamese ? 'Hoạt động toàn thời gian' : 'All-time activity') : (isVietnamese ? `Hoạt động ${period.replace('d', '')} ngày` : `${period.replace('d', '')}-day activity`)}
            </Text>
          </View>

          <View className="flex-row items-end gap-1 h-16">
            {activity.map((day, idx) => {
              const maxCount = Math.max(...activity.map((d) => d.reviews_count), 1)
              const heightPercent =
                day.reviews_count > 0 ? Math.max(8, (day.reviews_count / maxCount) * 100) : 4

              return (
                <View key={idx} className="flex-1 flex-col items-center">
                  <View
                    className="w-full rounded-t-sm"
                    style={{
                      height: `${heightPercent}%`,
                      backgroundColor:
                        day.reviews_count > 0 ? theme.colors.primary : theme.colors.surfaceSubtle,
                    }}
                  />
                </View>
              )
            })}
          </View>

          <View className="flex-row justify-between mt-2 pt-2 border-t border-border/60">
            <Text className="text-[9px] text-textTertiary">
              {activity[0]?.date ? formatDate(activity[0].date) : ''}
            </Text>
            <Text className="text-[9px] text-textTertiary">
              {isVietnamese ? 'Hôm nay' : 'Today'}
            </Text>
          </View>
        </View>
      )}
    </ScrollView>
  )
}
