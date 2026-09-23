// Màn hình Bảng xếp hạng vinh danh học viên theo tuần tháng và toàn thời gian
import React, { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  Crown,
  Zap,
  Flame,
  User as UserIcon,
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
  if (!entry) return <View style={[styles.podiumCol, styles[`podiumCol${rank}`]]} />

  const crownColors = {
    1: '#eab308',
    2: '#94a3b8',
    3: '#b45309',
  }

  return (
    <View style={[styles.podiumCol, styles[`podiumCol${rank}`]]}>
      <View style={styles.podiumAvatarWrap}>
        {rank === 1 && (
          <Crown size={22} color={crownColors[1]} style={styles.goldCrown} />
        )}
        <View
          style={[
            styles.podiumAvatar,
            { borderColor: crownColors[rank] },
          ]}
        >
          <Text style={styles.podiumAvatarInitial}>
            {entry.full_name?.charAt(0)?.toUpperCase() || 'U'}
          </Text>
        </View>
        <View
          style={[
            styles.rankBadge,
            { backgroundColor: crownColors[rank] },
          ]}
        >
          <Text style={styles.rankBadgeText}>{rank}</Text>
        </View>
      </View>

      <Text style={styles.podiumName} numberOfLines={1}>
        {entry.full_name || 'Học viên'}
      </Text>

      <View style={styles.podiumXpWrap}>
        <Zap size={12} color={theme.colors.warning} />
        <Text style={styles.podiumXpText}>{entry.xp || 0} XP</Text>
      </View>

      <View style={[styles.podiumBase, styles[`podiumBase${rank}`]]} />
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
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
          activeOpacity={0.7}
        >
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle}>Bảng Vinh Danh</Text>
          <Text style={styles.headerSubtitle}>Thi đua học tập & tích lũy XP</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.periodTabs}>
        {[
          { key: 'weekly', label: 'Tuần này' },
          { key: 'monthly', label: 'Tháng này' },
          { key: 'all-time', label: 'Toàn thời gian' },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[
              styles.periodTab,
              period === tab.key && styles.periodTabActive,
            ]}
            onPress={() => setPeriod(tab.key as LeaderboardPeriod)}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.periodTabText,
                period === tab.key && styles.periodTabTextActive,
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {isLoading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Đang tải bảng xếp hạng...</Text>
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
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            leaderboard.length >= 3 ? (
              <View style={styles.podiumContainer}>
                <PodiumItem entry={top2} rank={2} />
                <PodiumItem entry={top1} rank={1} />
                <PodiumItem entry={top3} rank={3} />
              </View>
            ) : null
          }
          ListEmptyComponent={
            leaderboard.length === 0 ? (
              <View style={styles.emptyBox}>
                <Award size={48} color={theme.colors.textTertiary} />
                <Text style={styles.emptyTitle}>Chưa có dữ liệu bảng vinh danh</Text>
                <Text style={styles.emptyDesc}>
                  Hãy học bài hoặc làm đề thi để trở thành người dẫn đầu tuần này!
                </Text>
              </View>
            ) : null
          }
          renderItem={({ item, index }) => {
            const actualRank = index + 4
            const isMe = item.user_id === currentUser?.user_id

            return (
              <View style={[styles.rankRow, isMe && styles.rankRowMe]}>
                <Text style={styles.rankNumberText}>{actualRank}</Text>
                <View style={styles.avatarWrap}>
                  <Text style={styles.avatarInitial}>
                    {item.full_name?.charAt(0)?.toUpperCase() || 'U'}
                  </Text>
                </View>
                <View style={styles.entryInfo}>
                  <Text style={[styles.entryName, isMe && styles.entryNameMe]}>
                    {item.full_name || 'Học viên'} {isMe ? '(Bạn)' : ''}
                  </Text>
                  {item.streak_count ? (
                    <View style={styles.streakWrap}>
                      <Flame size={12} color={theme.colors.streak} />
                      <Text style={styles.streakText}>{`${item.streak_count} ngày`}</Text>
                    </View>
                  ) : null}
                </View>
                <View style={styles.xpBadge}>
                  <Zap size={14} color={theme.colors.warning} />
                  <Text style={styles.xpText}>{`${item.xp || 0} XP`}</Text>
                </View>
              </View>
            )
          }}
        />
      )}

      {currentUserEntry ? (
        <View style={styles.myRankBanner}>
          <Text style={styles.myRankNum}>#{currentUserEntry.rank || '—'}</Text>
          <View style={styles.myRankInfo}>
            <Text style={styles.myRankTitle}>Vị trí hiện tại của bạn</Text>
            <Text style={styles.myRankSub}>Tiếp tục học để thăng hạng!</Text>
          </View>
          <View style={styles.myXpWrap}>
            <Zap size={16} color={theme.colors.warning} />
            <Text style={styles.myXpText}>{currentUserEntry.xp || 0} XP</Text>
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.card,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleWrap: {
    flex: 1,
    marginLeft: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: 12,
    color: theme.colors.textTertiary,
    marginTop: 2,
  },
  periodTabs: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: theme.colors.card,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderLight,
  },
  periodTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 20,
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  periodTabActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  periodTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  periodTabTextActive: {
    color: '#FFF',
    fontWeight: '700',
  },
  loadingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  listContent: {
    padding: 16,
    paddingBottom: 80,
    gap: 8,
  },
  podiumContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingVertical: 20,
    gap: 8,
    marginBottom: 10,
  },
  podiumCol: {
    flex: 1,
    alignItems: 'center',
  },
  podiumCol1: {
    zIndex: 2,
  },
  podiumCol2: {},
  podiumCol3: {},
  podiumAvatarWrap: {
    position: 'relative',
    alignItems: 'center',
  },
  goldCrown: {
    position: 'absolute',
    top: -20,
    zIndex: 3,
  },
  podiumAvatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: theme.colors.card,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  podiumAvatarInitial: {
    fontSize: 20,
    fontWeight: '800',
    color: theme.colors.primary,
  },
  rankBadge: {
    position: 'absolute',
    bottom: -6,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFF',
  },
  podiumName: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginTop: 10,
    textAlign: 'center',
  },
  podiumXpWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 3,
    marginBottom: 8,
  },
  podiumXpText: {
    fontSize: 11,
    fontWeight: '800',
    color: theme.colors.primary,
  },
  podiumBase: {
    width: '100%',
    borderRadius: 8,
  },
  podiumBase1: {
    height: 64,
    backgroundColor: '#fef08a',
  },
  podiumBase2: {
    height: 48,
    backgroundColor: '#e2e8f0',
  },
  podiumBase3: {
    height: 36,
    backgroundColor: '#ffedd5',
  },
  rankRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.card,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  rankRowMe: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight,
  },
  rankNumberText: {
    width: 26,
    fontSize: 14,
    fontWeight: '800',
    color: theme.colors.textTertiary,
  },
  avatarWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  avatarInitial: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  entryInfo: {
    flex: 1,
  },
  entryName: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  entryNameMe: {
    color: theme.colors.primary,
  },
  streakWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 2,
  },
  streakText: {
    fontSize: 11,
    color: theme.colors.streak,
    fontWeight: '600',
  },
  xpBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  xpText: {
    fontSize: 13,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 50,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginTop: 14,
  },
  emptyDesc: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    paddingHorizontal: 30,
  },
  myRankBanner: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.card,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingHorizontal: 20,
    paddingVertical: 14,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 8,
  },
  myRankNum: {
    fontSize: 20,
    fontWeight: '800',
    color: theme.colors.primary,
    marginRight: 12,
  },
  myRankInfo: {
    flex: 1,
  },
  myRankTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  myRankSub: {
    fontSize: 12,
    color: theme.colors.textTertiary,
  },
  myXpWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  myXpText: {
    fontSize: 15,
    fontWeight: '800',
    color: theme.colors.textPrimary,
  },
})
