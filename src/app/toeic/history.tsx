// Màn hình Lịch sử thi TOEIC hiển thị các bài làm trước đây, điểm số và xem lại chi tiết
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  Award,
  Clock,
  CheckCircle2,
  ChevronRight,
  TrendingUp,
  FileQuestion,
  Headphones,
  BookOpen,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { examScoreSummary } from '@/features/toeic/lib/exam.review'
import { useToeicExamHistoryQuery } from '@/features/toeic/hooks/use.toeic.query'
import { uiLocale } from '@/i18n/ui.text'

export default function ToeicHistoryScreen() {
  const { t } = useTranslation()
  const { colors } = useTheme()
  const { data: history = [], isLoading, isError, refetch } = useToeicExamHistoryQuery()
  const [filterType, setFilterType] = useState<string>('ALL')

  const totalAttempts = history.length
  const highestScore = history.reduce(
    (max, item) => Math.max(max, Math.min(990, item.total_scaled_score || 0)),
    0,
  )
  const highestListening = history.reduce(
    (max, item) => Math.max(max, item.listening_scaled_score || 0),
    0,
  )
  const highestReading = history.reduce(
    (max, item) => Math.max(max, item.reading_scaled_score || 0),
    0,
  )

  const filteredHistory = history.filter((item) => {
    if (filterType === 'ALL') return true
    if (filterType === 'FULL_TEST') return item.exam_type === 'FULL_TEST'
    if (filterType === 'PLACEMENT') return item.exam_type === 'PLACEMENT' || item.is_system_placement
    return true
  })

  return (
    <SafeAreaView className={Platform.OS === 'ios' ? 'flex-1 bg-surface' : 'flex-1 bg-background'} edges={['top']}>
      <View className="flex-row items-center px-4 py-2.5 bg-surface border-b border-border/70">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60 mr-2.5"
          activeOpacity={0.7}
        >
          <ArrowLeft size={18} color={colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-base font-black text-textPrimary">{t('toeicExam.historyTitle')}</Text>
          <Text className="text-[11px] text-textTertiary font-medium">{t('toeicExam.historySubtitle', { count: totalAttempts })}</Text>
        </View>
      </View>

      <View className="flex-1 bg-background">
      <FlatList
        data={filteredHistory}
        keyExtractor={(item) => item._id}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={() => { void refetch() }}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        contentContainerClassName="p-4 gap-3 pb-8"
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <>
            <TouchableOpacity
              onPress={() => router.push('/exam-history')}
              className="flex-row items-center justify-between p-3.5 bg-primary/10 border border-primary/20 rounded-2xl mb-3.5"
              activeOpacity={0.8}
            >
              <View className="flex-row items-center gap-2.5 flex-1 mr-2">
                <View className="w-8 h-8 rounded-xl bg-primary/20 items-center justify-center">
                  <TrendingUp size={16} color={colors.primary} />
                </View>
                <View className="flex-1">
                  <Text className="text-xs font-black text-primary">{t('toeicExam.viewFullHistory')}</Text>
                  <Text className="text-[10px] text-textTertiary font-medium">{t('toeicExam.viewFullHistorySub')}</Text>
                </View>
              </View>
              <ChevronRight size={16} color={colors.primary} />
            </TouchableOpacity>

            <View className="flex-row gap-2 mb-3.5">
              <View className="flex-1 bg-surface rounded-2xl p-3 items-center border border-border/80 shadow-sm">
                <View className="w-8 h-8 rounded-xl bg-primarySoft items-center justify-center mb-1.5 border border-primary/20">
                  <Award size={16} color={colors.primary} />
                </View>
                <Text className="text-base font-black text-textPrimary">{highestScore || 0}</Text>
                <Text className="text-[10px] text-textTertiary font-medium mt-0.5">{t('toeicExam.highestScore')}</Text>
              </View>

              <View className="flex-1 bg-surface rounded-2xl p-3 items-center border border-border/80 shadow-sm">
                <View className="w-8 h-8 rounded-xl bg-infoSoft items-center justify-center mb-1.5 border border-info/20">
                  <Headphones size={16} color={colors.info} />
                </View>
                <Text className="text-base font-black text-textPrimary">{highestListening || 0}</Text>
                <Text className="text-[10px] text-textTertiary font-medium mt-0.5">{t('toeicExam.lcMax')}</Text>
              </View>

              <View className="flex-1 bg-surface rounded-2xl p-3 items-center border border-border/80 shadow-sm">
                <View className="w-8 h-8 rounded-xl bg-streakSoft items-center justify-center mb-1.5 border border-streak/20">
                  <BookOpen size={16} color={colors.streak} />
                </View>
                <Text className="text-base font-black text-textPrimary">{highestReading || 0}</Text>
                <Text className="text-[10px] text-textTertiary font-medium mt-0.5">{t('toeicExam.rcMax')}</Text>
              </View>
            </View>

            <View className="flex-row gap-2 mb-3.5">
              {[
                { key: 'ALL', label: t('toeicExam.all') },
                { key: 'FULL_TEST', label: t('toeicExam.fullTest') },
                { key: 'PLACEMENT', label: t('toeicExam.placement') },
              ].map((tab) => (
                <TouchableOpacity
                  key={tab.key}
                  className={`px-3.5 py-1.5 rounded-xl border ${
                    filterType === tab.key ? 'bg-primary border-primary shadow-sm' : 'bg-surface border-border/80'
                  }`}
                  onPress={() => setFilterType(tab.key)}
                  activeOpacity={0.7}
                >
                  <Text
                    className={`text-xs font-bold ${
                      filterType === tab.key ? 'text-primaryForeground' : 'text-textSecondary'
                    }`}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        }
        ListEmptyComponent={
          isLoading ? (
            <View className="items-center py-10">
              <ActivityIndicator size="large" color={colors.primary} />
              <Text className="mt-2 text-xs text-textSecondary font-medium">{t('toeic.loadingHistory')}</Text>
            </View>
          ) : isError ? (
            <View className="items-center py-10 bg-surface rounded-3xl p-6 border border-border/80">
              <Text className="text-xs text-error font-bold">{t('toeic.cannotLoadHistory')}</Text>
              <TouchableOpacity
                className="mt-3 px-5 py-2.5 rounded-xl bg-primary shadow-sm"
                onPress={() => refetch()}
                activeOpacity={0.8}
              >
                <Text className="text-primaryForeground text-xs font-bold">{t('common.retry')}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View className="items-center px-6 py-12 bg-surface rounded-3xl border border-border/80 shadow-sm">
              <FileQuestion size={40} color={colors.textTertiary} />
              <Text className="text-sm font-bold text-textPrimary mt-3">{t('toeic.noExamsYet')}</Text>
              <Text className="text-xs text-textSecondary text-center mt-1.5 leading-5 max-w-[260px]">
                {t('toeic.noExamsDesc')}
              </Text>
              <TouchableOpacity
                className="mt-5 bg-primary px-6 py-3 rounded-2xl shadow-sm"
                onPress={() => router.push('/toeic')}
                activeOpacity={0.85}
              >
                <Text className="text-primaryForeground text-xs font-bold">{t('toeic.takeExamNow')}</Text>
              </TouchableOpacity>
            </View>
          )
        }
        renderItem={({ item }) => {
          const dateStr = item.submitted_at || item.created_at
          const formattedDate = dateStr
            ? new Date(dateStr).toLocaleDateString(uiLocale(), {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })
            : t('practice.recent')

          const durationMins = Math.round((item.total_time_seconds || 0) / 60)
          const summary = examScoreSummary(item as Record<string, unknown>)

          return (
            <TouchableOpacity
              className="bg-surface rounded-2xl p-4 border border-border/80 shadow-sm"
              onPress={() => router.push(`/toeic/attempt/${item._id}`)}
              activeOpacity={0.8}
            >
              <View className="flex-row justify-between items-start gap-2">
                <View className="flex-1 mr-1">
                  <Text className="text-sm font-bold text-textPrimary leading-5">{item.exam_title || t('toeic.toeicTestTitle')}</Text>
                  <Text className="text-[10px] text-textTertiary mt-1 font-medium">{formattedDate}</Text>
                </View>
                <View className="items-end gap-1">
                  <View className="flex-row items-baseline bg-primarySoft px-3 py-1 rounded-xl border border-primary/20">
                    {summary.is4Skills ? (
                      <Text className="text-[10px] font-extrabold text-primary mr-1">L&R</Text>
                    ) : null}
                    <Text className="text-lg font-black text-primary">
                      {summary.lrTotal ?? '—'}
                    </Text>
                    <Text className="text-[10px] font-bold text-primary ml-0.5">/990</Text>
                  </View>
                  {summary.is4Skills ? (
                    <View className="flex-row items-baseline bg-aiSoft px-2.5 py-0.5 rounded-lg border border-ai/25">
                      <Text className="text-[10px] font-extrabold text-ai mr-1">S&W</Text>
                      <Text className="text-xs font-black text-ai">{summary.swTotal ?? '—'}</Text>
                      <Text className="text-[9px] font-bold text-ai ml-0.5">/400</Text>
                    </View>
                  ) : null}
                </View>
              </View>

              <View className="flex-row flex-wrap gap-3 mt-3 pt-2.5 border-t border-border/60">
                <View className="flex-row items-center gap-1">
                  <Headphones size={12} color={colors.info} />
                  <Text className="text-[11px] font-semibold text-textSecondary">
                    LC: {item.listening_scaled_score || 0}
                  </Text>
                </View>
                <View className="flex-row items-center gap-1">
                  <BookOpen size={12} color={colors.streak} />
                  <Text className="text-[11px] font-semibold text-textSecondary">
                    RC: {item.reading_scaled_score || 0}
                  </Text>
                </View>
                {item.speaking_scaled_score != null ? (
                  <Text className="text-[11px] font-semibold text-textSecondary">
                    SP: {item.speaking_scaled_score}
                  </Text>
                ) : null}
                {item.writing_scaled_score != null ? (
                  <Text className="text-[11px] font-semibold text-textSecondary">
                    WR: {item.writing_scaled_score}
                  </Text>
                ) : null}
                <View className="flex-row items-center gap-1">
                  <CheckCircle2 size={12} color={colors.success} />
                  <Text className="text-[11px] font-semibold text-textSecondary">
                    {item.correct_questions || 0}/{item.total_questions || 200}
                  </Text>
                </View>
                <View className="flex-row items-center gap-1">
                  <Clock size={12} color={colors.textTertiary} />
                  <Text className="text-[11px] font-semibold text-textSecondary">{durationMins}p</Text>
                </View>
              </View>

              <View className="flex-row justify-between items-center mt-3 pt-2.5 border-t border-border/60">
                <Text className="text-xs font-bold text-primary">{t('toeic.viewDetailedResults')}</Text>
                <ChevronRight size={14} color={colors.primary} />
              </View>
            </TouchableOpacity>
          )
        }}
      />
      </View>
    </SafeAreaView>
  )
}
