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
import { theme } from '@/styles/theme'
import { useToeicExamHistoryQuery } from '@/features/toeic/hooks/use.toeic.query'

export default function ToeicHistoryScreen() {
  const { t } = useTranslation()
  const { data: history = [], isLoading, isError, refetch } = useToeicExamHistoryQuery()
  const [filterType, setFilterType] = useState<string>('ALL')

  const totalAttempts = history.length
  const highestScore = history.reduce(
    (max, item) => Math.max(max, item.total_scaled_score || 0),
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
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center px-4 py-2.5 bg-surface border-b border-border/70">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60 mr-2.5"
          activeOpacity={0.7}
        >
          <ArrowLeft size={18} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1">
          <Text className="text-base font-black text-textPrimary">{t('toeicExam.historyTitle')}</Text>
          <Text className="text-[11px] text-textTertiary font-medium">{t('toeicExam.historySubtitle', { count: totalAttempts })}</Text>
        </View>
      </View>

      <FlatList
        data={filteredHistory}
        keyExtractor={(item) => item._id}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={() => { void refetch() }}
            colors={[theme.colors.primary]}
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
                  <TrendingUp size={16} color={theme.colors.primary} />
                </View>
                <View className="flex-1">
                  <Text className="text-xs font-black text-primary">{t('toeicExam.viewFullHistory')}</Text>
                  <Text className="text-[10px] text-textTertiary font-medium">{t('toeicExam.viewFullHistorySub')}</Text>
                </View>
              </View>
              <ChevronRight size={16} color={theme.colors.primary} />
            </TouchableOpacity>

            <View className="flex-row gap-2 mb-3.5">
              <View className="flex-1 bg-surface rounded-2xl p-3 items-center border border-border/80 shadow-sm">
                <View className="w-8 h-8 rounded-xl bg-primarySoft items-center justify-center mb-1.5 border border-primary/20">
                  <Award size={16} color={theme.colors.primary} />
                </View>
                <Text className="text-base font-black text-textPrimary">{highestScore || 0}</Text>
                <Text className="text-[10px] text-textTertiary font-medium mt-0.5">{t('toeicExam.highestScore')}</Text>
              </View>

              <View className="flex-1 bg-surface rounded-2xl p-3 items-center border border-border/80 shadow-sm">
                <View className="w-8 h-8 rounded-xl bg-infoSoft items-center justify-center mb-1.5 border border-info/20">
                  <Headphones size={16} color={theme.colors.info} />
                </View>
                <Text className="text-base font-black text-textPrimary">{highestListening || 0}</Text>
                <Text className="text-[10px] text-textTertiary font-medium mt-0.5">{t('toeicExam.lcMax')}</Text>
              </View>

              <View className="flex-1 bg-surface rounded-2xl p-3 items-center border border-border/80 shadow-sm">
                <View className="w-8 h-8 rounded-xl bg-amber-500/10 items-center justify-center mb-1.5 border border-amber-500/20">
                  <BookOpen size={16} color={theme.colors.streak} />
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
              <ActivityIndicator size="large" color={theme.colors.primary} />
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
              <FileQuestion size={40} color={theme.colors.textTertiary} />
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
            ? new Date(dateStr).toLocaleDateString('vi-VN', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })
            : t('practice.recent')

          const durationMins = Math.round((item.total_time_seconds || 0) / 60)

          return (
            <TouchableOpacity
              className="bg-surface rounded-2xl p-4 border border-border/80 shadow-sm"
              onPress={() => router.push(`/toeic/attempt/${item._id}`)}
              activeOpacity={0.8}
            >
              <View className="flex-row justify-between items-start">
                <View className="flex-1 mr-2.5">
                  <Text className="text-sm font-bold text-textPrimary leading-5">{item.exam_title || item.exam_code}</Text>
                  <Text className="text-[10px] text-textTertiary mt-1 font-medium">{formattedDate}</Text>
                </View>
                <View className="flex-row items-baseline bg-primarySoft px-3 py-1 rounded-xl border border-primary/20">
                  <Text className="text-lg font-black text-primary">
                    {item.total_scaled_score || 0}
                  </Text>
                  <Text className="text-[10px] font-bold text-primary ml-0.5">/990</Text>
                </View>
              </View>

              <View className="flex-row flex-wrap gap-3 mt-3 pt-2.5 border-t border-border/60">
                <View className="flex-row items-center gap-1">
                  <Headphones size={12} color={theme.colors.info} />
                  <Text className="text-[11px] font-semibold text-textSecondary">
                    LC: {item.listening_scaled_score || 0}
                  </Text>
                </View>
                <View className="flex-row items-center gap-1">
                  <BookOpen size={12} color={theme.colors.streak} />
                  <Text className="text-[11px] font-semibold text-textSecondary">
                    RC: {item.reading_scaled_score || 0}
                  </Text>
                </View>
                <View className="flex-row items-center gap-1">
                  <CheckCircle2 size={12} color={theme.colors.success} />
                  <Text className="text-[11px] font-semibold text-textSecondary">
                    {item.correct_questions || 0}/{item.total_questions || 200}
                  </Text>
                </View>
                <View className="flex-row items-center gap-1">
                  <Clock size={12} color={theme.colors.textTertiary} />
                  <Text className="text-[11px] font-semibold text-textSecondary">{durationMins}p</Text>
                </View>
              </View>

              <View className="flex-row justify-between items-center mt-3 pt-2.5 border-t border-border/60">
                <Text className="text-xs font-bold text-primary">{t('toeic.viewDetailedResults')}</Text>
                <ChevronRight size={14} color={theme.colors.primary} />
              </View>
            </TouchableOpacity>
          )
        }}
      />
    </SafeAreaView>
  )
}
