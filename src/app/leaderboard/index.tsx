// Màn hình Bảng xếp hạng vinh danh học viên theo tuần tháng và toàn thời gian
import React, { useState } from 'react'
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
}: {
  entry?: LeaderboardEntry
  rank: 1 | 2 | 3
}) {
  if (!entry) return <View className="flex-1 items-center" />

  const crownColors = {
    1: '#eab308',
    2: '#94a3b8',
    3: '#b45309',
  }

  const baseHeights = {
    1: 'h-16 bg-[#fef08a]',
    2: 'h-12 bg-[#e2e8f0]',
    3: 'h-9 bg-[#ffedd5]',
  }

  return (
    <View className={`flex-1 items-center ${rank === 1 ? 'z-10' : ''}`}>
      <View className="relative items-center">
        {rank === 1 && (
          <Crown size={22} color={crownColors[1]} className="absolute -top-5 z-20" />
        )}
        <View
          className="w-[54px] h-[54px] rounded-full bg-white border-2 items-center justify-center"
          style={{ borderColor: crownColors[rank] }}
        >
          <Text className="text-xl font-extrabold text-[#059669]">
            {entry.full_name?.charAt(0)?.toUpperCase() || 'U'}
          </Text>
        </View>
        <View
          className="absolute -bottom-1.5 w-5 h-5 rounded-full items-center justify-center"
          style={{ backgroundColor: crownColors[rank] }}
        >
          <Text className="text-[11px] font-extrabold text-white">{rank}</Text>
        </View>
      </View>

      <Text className="text-[13px] font-bold text-[#0f172a] mt-2.5 text-center" numberOfLines={1}>
        {entry.full_name || 'Học viên'}
      </Text>

      <View className="flex-row items-center gap-1 mt-1 mb-2">
        <Zap size={12} color={theme.colors.warning} />
        <Text className="text-[11px] font-extrabold text-[#059669]">{entry.xp || 0} XP</Text>
      </View>

      <View className={`w-full rounded-lg ${baseHeights[rank]}`} />
    </View>
  )
}

export default function LeaderboardScreen() {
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

  return (
    <SafeAreaView className="flex-1 bg-[#f8fafc]" edges={['top']}>
      <View className="flex-row items-center px-4 py-3 border-b border-[#e2e8f0] bg-white">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full items-center justify-center"
          activeOpacity={0.7}
        >
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 ml-2">
          <Text className="text-lg font-bold text-[#0f172a]">Bảng Vinh Danh</Text>
          <Text className="text-xs text-[#94a3b8] mt-0.5">Thi đua học tập & tích lũy XP</Text>
        </View>
        <View className="w-10" />
      </View>

      <View className="flex-row px-4 py-3 bg-white gap-2 border-b border-[#f1f5f9]">
        {[
          { key: 'weekly', label: 'Tuần này' },
          { key: 'monthly', label: 'Tháng này' },
          { key: 'all-time', label: 'Toàn thời gian' },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.key}
            className={`flex-1 py-2 rounded-full items-center border ${
              period === tab.key
                ? 'bg-[#059669] border-[#059669]'
                : 'bg-[#f8fafc] border-[#e2e8f0]'
            }`}
            onPress={() => setPeriod(tab.key as LeaderboardPeriod)}
            activeOpacity={0.7}
          >
            <Text
              className={`text-xs font-semibold ${
                period === tab.key ? 'text-white font-bold' : 'text-[#64748b]'
              }`}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text className="mt-3 text-sm text-[#64748b]">Đang tải bảng xếp hạng...</Text>
        </View>
      ) : (
        <FlatList
          data={restEntries}
          keyExtractor={(item, idx) => item.user_id || `rank-${idx + 4}`}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={refetch}
              colors={[theme.colors.primary]}
            />
          }
          contentContainerClassName="p-4 pb-20 gap-2"
          ListHeaderComponent={
            leaderboard.length >= 3 ? (
              <View className="flex-row justify-center items-end py-5 gap-2 mb-2.5">
                <PodiumItem entry={top2} rank={2} />
                <PodiumItem entry={top1} rank={1} />
                <PodiumItem entry={top3} rank={3} />
              </View>
            ) : null
          }
          ListEmptyComponent={
            leaderboard.length === 0 ? (
              <View className="items-center py-12">
                <Award size={48} color={theme.colors.textTertiary} />
                <Text className="text-base font-bold text-[#0f172a] mt-3.5">Chưa có dữ liệu bảng vinh danh</Text>
                <Text className="text-[13px] text-[#64748b] text-center mt-1.5 px-8">
                  Hãy học bài hoặc làm đề thi để trở thành người dẫn đầu tuần này!
                </Text>
              </View>
            ) : null
          }
          renderItem={({ item, index }) => {
            const actualRank = index + 4
            const isMe = item.user_id === currentUser?.user_id

            return (
              <View className={`flex-row items-center px-3.5 py-2.5 rounded-xl border ${
                isMe ? 'border-[#059669] bg-[#ecfdf5]' : 'bg-white border-[#e2e8f0]'
              }`}>
                <Text className="w-6 text-sm font-extrabold text-[#94a3b8]">{actualRank}</Text>
                <View className="w-9 h-9 rounded-full bg-[#f8fafc] items-center justify-center mr-2.5">
                  <Text className="text-[15px] font-bold text-[#059669]">
                    {item.full_name?.charAt(0)?.toUpperCase() || 'U'}
                  </Text>
                </View>
                <View className="flex-1">
                  <Text className={`text-sm font-bold ${isMe ? 'text-[#059669]' : 'text-[#0f172a]'}`}>
                    {item.full_name || 'Học viên'} {isMe ? '(Bạn)' : ''}
                  </Text>
                  {item.streak_count ? (
                    <View className="flex-row items-center gap-1 mt-0.5">
                      <Flame size={12} color={theme.colors.streak} />
                      <Text className="text-[11px] text-[#ea580c] font-semibold">{`${item.streak_count} ngày`}</Text>
                    </View>
                  ) : null}
                </View>
                <View className="flex-row items-center gap-1">
                  <Zap size={14} color={theme.colors.warning} />
                  <Text className="text-[13px] font-extrabold text-[#0f172a]">{`${item.xp || 0} XP`}</Text>
                </View>
              </View>
            )
          }}
        />
      )}

      {currentUserEntry ? (
        <View className="absolute bottom-0 left-0 right-0 flex-row items-center bg-white border-t border-[#e2e8f0] px-5 py-3.5 shadow-lg">
          <Text className="text-xl font-extrabold text-[#059669] mr-3">#{currentUserEntry.rank || '—'}</Text>
          <View className="flex-1">
            <Text className="text-sm font-bold text-[#0f172a]">Vị trí hiện tại của bạn</Text>
            <Text className="text-xs text-[#94a3b8]">Tiếp tục học để thăng hạng!</Text>
          </View>
          <View className="flex-row items-center gap-1">
            <Zap size={16} color={theme.colors.warning} />
            <Text className="text-[15px] font-extrabold text-[#0f172a]">{currentUserEntry.xp || 0} XP</Text>
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  )
}
