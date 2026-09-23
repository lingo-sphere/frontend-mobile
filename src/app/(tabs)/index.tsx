// Màn hình tổng quan trang chủ hiển thị chuỗi streak, điểm XP và tiến độ học tập của học viên
import { useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import {
  Flame,
  Zap,
  Award,
  Sparkles,
  BookOpen,
  Layers,
  ShieldCheck,
  ChevronRight,
  Crown,
  FileText,
  Bell,
  ShoppingCart,
  TrendingUp,
  Compass,
  FileEdit,
  Languages,
} from 'lucide-react-native'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useAllCoursesQuery } from '@/features/courses/hooks/use.courses.query'
import { useLeaderboardQuery } from '@/features/leaderboard/hooks/use.leaderboard.query'
import { userService } from '@/features/user/services/user.service'
import { theme } from '@/styles/theme'

export default function DashboardScreen() {
  const router = useRouter()
  const { user, checkAuth } = useAuthStore()

  const { data: courses = [], isLoading: coursesLoading, refetch: refetchCourses } = useAllCoursesQuery({ limit: 4 })
  const { data: leaderboard = [], isLoading: lbLoading, refetch: refetchLb } = useLeaderboardQuery('weekly')

  const [refreshing, setRefreshing] = useState(false)
  const [freezeLoading, setFreezeLoading] = useState(false)
  const [freezeSuccess, setFreezeSuccess] = useState<string | null>(null)

  const onRefresh = async () => {
    setRefreshing(true)
    await Promise.all([checkAuth(), refetchCourses(), refetchLb()])
    setRefreshing(false)
  }

  const handleStreakFreeze = async () => {
    setFreezeLoading(true)
    try {
      await userService.useStreakFreeze()
      setFreezeSuccess('Đã kích hoạt bảo vệ chuỗi ngày học thành công!')
      await checkAuth()
    } catch {
      setFreezeSuccess('Không thể kích hoạt bảo vệ chuỗi lúc này')
    } finally {
      setFreezeLoading(false)
    }
  }

  const streakCount = user?.streak_count ?? 0
  const xpCount = user?.xp ?? 0
  const isPremium = Boolean(user?.is_premium)

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.colors.primary]} />
        }
      >
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greetingSubtitle}>Hôm nay bạn muốn học gì?</Text>
            <Text style={styles.greetingTitle}>
              {user?.full_name ? `Chào, ${user.full_name}` : 'Chào mừng bạn'}
            </Text>
          </View>
          <View style={styles.headerRightActions}>
            <TouchableOpacity
              onPress={() => router.push('/notifications')}
              style={styles.headerIconBtn}
            >
              <Bell size={20} color={theme.colors.textPrimary} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => router.push('/cart')}
              style={styles.headerIconBtn}
            >
              <ShoppingCart size={20} color={theme.colors.textPrimary} />
            </TouchableOpacity>
            {isPremium && (
              <View style={styles.vipBadge}>
                <Crown size={14} color="#ffffff" />
                <Text style={styles.vipBadgeText}>VIP PRO</Text>
              </View>
            )}
          </View>
        </View>

        <View style={styles.statsCard}>
          <View style={styles.statCol}>
            <View style={[styles.statIconBadge, { backgroundColor: theme.colors.streakSoft }]}>
              <Flame size={24} color={theme.colors.streak} />
            </View>
            <Text style={styles.statValue}>{streakCount}</Text>
            <Text style={styles.statLabel}>Chuỗi ngày 🔥</Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statCol}>
            <View style={[styles.statIconBadge, { backgroundColor: theme.colors.warningSoft }]}>
              <Zap size={24} color={theme.colors.warning} />
            </View>
            <Text style={styles.statValue}>{xpCount}</Text>
            <Text style={styles.statLabel}>Điểm kinh nghiệm</Text>
          </View>

          <View style={styles.statDivider} />

          <View style={styles.statCol}>
            <View style={[styles.statIconBadge, { backgroundColor: theme.colors.primarySoft }]}>
              <Award size={24} color={theme.colors.primary} />
            </View>
            <Text style={styles.statValue}>{user?.level || 'A1'}</Text>
            <Text style={styles.statLabel}>Trình độ</Text>
          </View>
        </View>

        <View style={styles.freezeCard}>
          <View style={styles.freezeInfo}>
            <ShieldCheck size={20} color={theme.colors.info} />
            <Text style={styles.freezeText}>Bảo vệ chuỗi Streak khi bận rộn</Text>
          </View>
          <TouchableOpacity
            style={styles.freezeButton}
            onPress={handleStreakFreeze}
            disabled={freezeLoading}
          >
            {freezeLoading ? (
              <ActivityIndicator size="small" color={theme.colors.primary} />
            ) : (
              <Text style={styles.freezeButtonText}>Đóng băng chuỗi</Text>
            )}
          </TouchableOpacity>
        </View>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Lộ trình & Tiện ích</Text>
        </View>

        <View style={styles.utilitiesRow}>
          <TouchableOpacity
            style={styles.utilityItem}
            onPress={() => router.push('/progress')}
            activeOpacity={0.8}
          >
            <View style={[styles.utilityIcon, { backgroundColor: theme.colors.primaryLight }]}>
              <TrendingUp size={20} color={theme.colors.primary} />
            </View>
            <Text style={styles.utilityText}>Tiến độ</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.utilityItem}
            onPress={() => router.push('/roadmap')}
            activeOpacity={0.8}
          >
            <View style={[styles.utilityIcon, { backgroundColor: '#ecfdf5' }]}>
              <Compass size={20} color="#059669" />
            </View>
            <Text style={styles.utilityText}>Lộ trình</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.utilityItem}
            onPress={() => router.push('/notes')}
            activeOpacity={0.8}
          >
            <View style={[styles.utilityIcon, { backgroundColor: '#fff7ed' }]}>
              <FileEdit size={20} color="#ea580c" />
            </View>
            <Text style={styles.utilityText}>Ghi chú</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.utilityItem}
            onPress={() => router.push('/ai/translate')}
            activeOpacity={0.8}
          >
            <View style={[styles.utilityIcon, { backgroundColor: '#f5f3ff' }]}>
              <Languages size={20} color="#7c3aed" />
            </View>
            <Text style={styles.utilityText}>Dịch AI</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Luyện tập thông minh</Text>
        </View>

        <View style={styles.quickGrid}>
          <TouchableOpacity
            style={[styles.quickCard, { backgroundColor: theme.colors.streakSoft }]}
            onPress={() => router.push('/(tabs)/vocabulary')}
            activeOpacity={0.8}
          >
            <Layers size={28} color={theme.colors.streak} />
            <Text style={styles.quickCardTitle}>Học Từ vựng</Text>
            <Text style={styles.quickCardSubtitle}>Flashcard SRS lặp lại ngắt quãng</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.quickCard, { backgroundColor: theme.colors.primarySoft }]}
            onPress={() => router.push('/(tabs)/courses')}
            activeOpacity={0.8}
          >
            <BookOpen size={28} color={theme.colors.primary} />
            <Text style={styles.quickCardTitle}>Khóa học TOEIC</Text>
            <Text style={styles.quickCardSubtitle}>Bài giảng & Đề kiểm tra chuẩn</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.quickCard, { backgroundColor: theme.colors.aiSoft }]}
            onPress={() => router.push('/(tabs)/practice')}
            activeOpacity={0.8}
          >
            <Sparkles size={28} color={theme.colors.ai} />
            <Text style={styles.quickCardTitle}>Luyện 4 Kỹ năng</Text>
            <Text style={styles.quickCardSubtitle}>Nghe, Nói, Viết & Chấm AI</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.quickCard, { backgroundColor: theme.colors.warningSoft }]}
            onPress={() => router.push('/toeic/index')}
            activeOpacity={0.8}
          >
            <FileText size={28} color={theme.colors.warning} />
            <Text style={styles.quickCardTitle}>Thi thử TOEIC</Text>
            <Text style={styles.quickCardSubtitle}>Đề thi ETS 200 câu • 120 phút</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Khóa học đề xuất</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/courses')}>
            <Text style={styles.seeAllText}>Xem tất cả</Text>
          </TouchableOpacity>
        </View>

        {coursesLoading ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 20 }} />
        ) : courses.length > 0 ? (
          courses.slice(0, 3).map((item) => (
            <TouchableOpacity
              key={item._id || item.id}
              style={styles.courseItem}
              activeOpacity={0.7}
              onPress={() => {
                const cId = item._id || item.id
                if (cId) {
                  router.push({
                    pathname: '/course/[courseId]',
                    params: { courseId: cId },
                  })
                }
              }}
            >
              <View style={styles.courseContent}>
                <Text style={styles.courseCategory}>{item.category || 'TOEIC'}</Text>
                <Text style={styles.courseTitle} numberOfLines={2}>
                  {item.title}
                </Text>
                <Text style={styles.courseMeta}>
                  {item.total_lessons} bài học • {item.rating_avg || 5} ★ ({item.students_count || 0} học viên)
                </Text>
              </View>
              <ChevronRight size={20} color={theme.colors.textTertiary} />
            </TouchableOpacity>
          ))
        ) : (
          <Text style={styles.emptyText}>Chưa có khóa học nào hiển thị</Text>
        )}

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Bảng xếp hạng tuần</Text>
          <TouchableOpacity onPress={() => router.push('/leaderboard')}>
            <Text style={styles.seeAllText}>Xem tất cả</Text>
          </TouchableOpacity>
        </View>

        {lbLoading ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 20 }} />
        ) : leaderboard.length > 0 ? (
          leaderboard.slice(0, 3).map((entry, idx) => (
            <TouchableOpacity
              key={entry.user_id || `lb-${idx}`}
              style={styles.leaderboardItem}
              activeOpacity={0.8}
              onPress={() => router.push('/leaderboard')}
            >
              <View
                style={[
                  styles.rankCircle,
                  idx === 0 && { backgroundColor: '#facc15' },
                  idx === 1 && { backgroundColor: '#cbd5e1' },
                  idx === 2 && { backgroundColor: '#f97316' },
                ]}
              >
                <Text style={styles.rankText}>{idx + 1}</Text>
              </View>
              <Text style={styles.leaderboardName} numberOfLines={1}>
                {entry.full_name}
              </Text>
              <Text style={styles.leaderboardXp}>{entry.xp} XP</Text>
            </TouchableOpacity>
          ))
        ) : (
          <Text style={styles.emptyText}>Chưa có dữ liệu bảng xếp hạng</Text>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollContent: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.xxl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  greetingSubtitle: {
    fontSize: 13,
    color: theme.colors.textSecondary,
  },
  greetingTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    letterSpacing: -0.5,
  },
  vipBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eab308',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: theme.radius.full,
  },
  vipBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ffffff',
    marginLeft: 4,
  },
  utilitiesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.lg,
  },
  utilityItem: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    paddingVertical: 12,
    marginHorizontal: 3,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  utilityIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  utilityText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  statsCard: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'space-around',
    marginBottom: theme.spacing.md,
  },
  statCol: {
    alignItems: 'center',
  },
  statIconBadge: {
    width: 44,
    height: 44,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  statValue: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  statLabel: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: theme.colors.border,
  },
  freezeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.infoSoft,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 10,
    marginBottom: theme.spacing.lg,
    borderWidth: 1,
    borderColor: '#d0e1f9',
  },
  freezeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  freezeText: {
    fontSize: 12,
    color: theme.colors.info,
    fontWeight: '600',
    marginLeft: 8,
  },
  freezeButton: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: '#b9d5f7',
  },
  freezeButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.info,
  },
  freezeSuccessText: {
    fontSize: 12,
    color: theme.colors.success,
    textAlign: 'center',
    marginTop: -8,
    marginBottom: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.primary,
  },
  quickGrid: {
    gap: 10,
    marginBottom: theme.spacing.md,
  },
  quickCard: {
    padding: theme.spacing.md,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  quickCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginTop: 6,
  },
  quickCardSubtitle: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
  courseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 8,
  },
  courseContent: {
    flex: 1,
    marginRight: 8,
  },
  courseCategory: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.primary,
    marginBottom: 2,
  },
  courseTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    lineHeight: 18,
  },
  courseMeta: {
    fontSize: 12,
    color: theme.colors.textTertiary,
    marginTop: 4,
  },
  leaderboardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 6,
  },
  rankCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: theme.colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  rankText: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  leaderboardName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  leaderboardXp: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.warning,
  },
  emptyText: {
    fontSize: 13,
    color: theme.colors.textTertiary,
    textAlign: 'center',
    marginVertical: 12,
  },
})
