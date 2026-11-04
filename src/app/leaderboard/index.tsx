// Màn hình Bảng xếp hạng vinh danh học viên theo tuần tháng và toàn thời gian
import { useState, useMemo } from 'react'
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
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft,
  Crown,
  Zap,
  Flame,
  Award,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  useLeaderboardQuery,
  type LeaderboardPeriod,
} from '@/features/leaderboard/hooks/use.leaderboard.query'
import type { LeaderboardEntry } from '@/features/user/services/user.service'

function PodiumItem({
  entry,
  rank,
  defaultName,
}: {
  entry?: LeaderboardEntry
  rank: 1 | 2 | 3
  defaultName: string
}) {
  if (!entry) return <View className="flex-1 items-center" />

  const crownColors = {
    1: theme.colors.warning,
    2: theme.colors.textDisabled,
    3: theme.colors.streak,
  }

  const baseHeights = {
    1: 'h-20 bg-warningSoft border-t-2 border-warning/40',
    2: 'h-14 bg-surfaceSubtle border-t-2 border-primary/20',
    3: 'h-10 bg-streakSoft border-t-2 border-streak/30',
  }

  return (
    <View className={`flex-1 items-center ${rank === 1 ? 'z-10' : ''}`}>
      <View className="relative items-center">
        {rank === 1 && (
          <Crown size={24} color={crownColors[1]} className="absolute -top-6 z-20" />
        )}
        <View
          className="w-14 h-14 rounded-full bg-surface border-2 items-center justify-center shadow-sm"
          style={{ borderColor: crownColors[rank] }}
        >
          <Text className="text-xl font-black text-primary">
            {entry.full_name?.charAt(0)?.toUpperCase() || 'U'}
          </Text>
        </View>
        <View
          className="absolute -bottom-1.5 w-5 h-5 rounded-full items-center justify-center shadow-sm"
          style={{ backgroundColor: crownColors[rank] }}
        >
          <Text className="text-[11px] font-black text-white">{rank}</Text>
        </View>
      </View>

      <Text className="text-xs font-bold text-textPrimary mt-2.5 text-center" numberOfLines={1}>
        {entry.full_name || defaultName}
      </Text>

      <View className="flex-row items-center gap-1 mt-1 mb-2">
        <Zap size={12} color={theme.colors.warning} />
        <Text className="text-[11px] font-black text-primary">{entry.xp || 0} XP</Text>
      </View>

      <View className={`w-full rounded-t-xl ${baseHeights[rank]}`} />
    </View>
  )
}

export default function LeaderboardScreen() {
  const { t } = useTranslation()
  const currentUser = useAuthStore((state) => state.user)
  const [period, setPeriod] = useState<LeaderboardPeriod>('weekly')
  const { data: leaderboard = [], isLoading, refetch } = useLeaderboardQuery(period)

  const top1 = leaderboard[0]
  const top2 = leaderboard[1]
  const top3 = leaderboard[2]
  const restEntries = leaderboard.slice(3)

  const currentUserEntry = leaderboard.find(
    (e) => e.user_id === currentUser?.user_id,
  )

  const periodTabs = useMemo(
    () => [
      { key: 'weekly', label: t('leaderboard.weekly') },
      { key: 'monthly', label: t('leaderboard.monthly') },
      { key: 'all-time', label: t('leaderboard.allTime') },
    ],
    [t],
  )

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center px-4 py-3.5 border-b border-primary/10 bg-surface">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full items-center justify-center bg-surfaceSubtle border border-primary/10"
          activeOpacity={0.7}
        >
          <ArrowLeft size={20} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 ml-3">
          <Text className="text-lg font-bold text-textPrimary">{t('leaderboard.hallOfFame')}</Text>
          <Text className="text-xs text-textSecondary font-medium">{t('leaderboard.competeSubtitle')}</Text>
        </View>
        <View className="w-10" />
      </View>

      <View className="flex-row px-4 py-3 bg-surface gap-2 border-b border-primary/10">
        {periodTabs.map((tab) => {
          const isSelected = period === tab.key
          return (
            <TouchableOpacity
              key={tab.key}
              className={`flex-1 py-2.5 rounded-2xl items-center border transition-all ${
                isSelected
                  ? 'bg-primary border-primary shadow-sm'
                  : 'bg-surfaceSubtle border-primary/10'
              }`}
              onPress={() => setPeriod(tab.key as LeaderboardPeriod)}
              activeOpacity={0.7}
            >
              <Text
                className={`text-xs font-bold ${
                  isSelected ? 'text-white' : 'text-textSecondary'
                }`}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          )
        })}
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-3 text-sm font-medium text-textSecondary">{t('leaderboard.loading')}</Text>
        </View>
      ) : (
        <FlatList
          data={restEntries}
          keyExtractor={(item) => item.user_id}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={() => { void refetch() }}
              colors={[theme.colors.primary]}
            />
          }
          contentContainerClassName="p-4 pb-24 gap-2.5"
          ListHeaderComponent={
            leaderboard.length >= 3 ? (
              <View className="bg-surface rounded-3xl p-4 border border-primary/10 shadow-sm mb-2">
                <View className="flex-row justify-center items-end py-4 gap-2">
                  <PodiumItem entry={top2} rank={2} defaultName={t('leaderboard.student')} />
                  <PodiumItem entry={top1} rank={1} defaultName={t('leaderboard.student')} />
                  <PodiumItem entry={top3} rank={3} defaultName={t('leaderboard.student')} />
                </View>
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            leaderboard.length === 0 ? (
              <View className="items-center py-16">
                <View className="w-16 h-16 rounded-full bg-primarySoft items-center justify-center mb-3">
                  <Award size={32} color={theme.colors.primary} />
                </View>
                <Text className="text-base font-bold text-textPrimary">{t('leaderboard.emptyTitle')}</Text>
                <Text className="text-xs text-textSecondary text-center mt-1.5 px-8 leading-relaxed">
                  {t('leaderboard.emptyDesc')}
                </Text>
              </View>
            ) : undefined
          }
          renderItem={({ item, index }) => {
            const actualRank = index + 4
            const isMe = item.user_id === currentUser?.user_id
            const studentFallback = t('leaderboard.student')
            const youLabel = t('leaderboard.you')

            return (
              <View className={`flex-row items-center px-4 py-3 rounded-2xl border shadow-sm ${
                isMe ? 'border-primary bg-primarySoft/40' : 'bg-surface border-primary/10'
              }`}>
                <Text className="w-7 text-sm font-black text-textSecondary">{actualRank}</Text>
                <View className="w-10 h-10 rounded-full bg-primarySoft items-center justify-center mr-3">
                  <Text className="text-sm font-black text-primary">
                    {item.full_name?.charAt(0)?.toUpperCase() || 'U'}
                  </Text>
                </View>
                <View className="flex-1">
                  <Text className={`text-sm font-bold ${isMe ? 'text-primary' : 'text-textPrimary'}`}>
                    {item.full_name || studentFallback} {isMe ? youLabel : ''}
                  </Text>
                  {item.streak_count ? (
                    <View className="flex-row items-center gap-1 mt-0.5">
                      <Flame size={12} color={theme.colors.streak} />
                      <Text className="text-[11px] text-streak font-bold">{`${item.streak_count} ${t('common.streakDays')}`}</Text>
                    </View>
                  ) : null}
                </View>
                <View className="flex-row items-center gap-1.5 bg-surfaceSubtle px-2.5 py-1 rounded-xl border border-primary/10">
                  <Zap size={14} color={theme.colors.warning} />
                  <Text className="text-xs font-black text-textPrimary">{`${item.xp || 0} XP`}</Text>
                </View>
              </View>
            )
          }}
        />
      )}

      {currentUserEntry ? (
        <View className="absolute bottom-0 left-0 right-0 flex-row items-center bg-surface border-t border-primary/10 px-5 py-4 shadow-lg">
          <Text className="text-2xl font-black text-primary mr-3.5">#{currentUserEntry.rank || '—'}</Text>
          <View className="flex-1">
            <Text className="text-sm font-bold text-textPrimary">{t('leaderboard.yourPosition')}</Text>
            <Text className="text-xs text-textSecondary font-medium">{t('leaderboard.keepLearning')}</Text>
          </View>
          <View className="flex-row items-center gap-1.5 bg-primarySoft px-3 py-1.5 rounded-xl border border-primary/20">
            <Zap size={15} color={theme.colors.warning} />
            <Text className="text-sm font-black text-primary">{currentUserEntry.xp || 0} XP</Text>
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  )
}
