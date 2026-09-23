// Màn hình hồ sơ học viên hiển thị thông tin tài khoản, thống kê điểm số và các tùy chọn cài đặt
import { useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import {
  User as UserIcon,
  Crown,
  Flame,
  Zap,
  Target,
  Globe,
  Bell,
  LogOut,
  ChevronRight,
  Shield,
  HelpCircle,
  Edit3,
  Award,
  Settings,
  Lock,
  TrendingUp,
  Compass,
  FileEdit,
  History,
  Sparkles,
} from 'lucide-react-native'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { changeLanguage, getCurrentLanguage } from '@/i18n/i18n.config'
import { theme } from '@/styles/theme'
import { UserEditModal } from '@/features/user/components/user.edit.modal'
import { UserScoreEditModal } from '@/features/user/components/user.score.edit.modal'
import { ChangePasswordModal } from '@/features/user/components/change.password.modal'

export default function ProfileScreen() {
  const router = useRouter()
  const { user, logout, isLoading } = useAuthStore()
  const [currentLang, setCurrentLang] = useState<'vi' | 'en'>(getCurrentLanguage())
  const [showEditModal, setShowEditModal] = useState(false)
  const [showScoreModal, setShowScoreModal] = useState(false)
  const [showPasswordModal, setShowPasswordModal] = useState(false)


  const handleToggleLanguage = async () => {
    const nextLang = currentLang === 'vi' ? 'en' : 'vi'
    await changeLanguage(nextLang)
    setCurrentLang(nextLang)
  }

  const handleLogout = () => {
    Alert.alert(
      'Đăng xuất',
      'Bạn có chắc chắn muốn đăng xuất khỏi tài khoản LingoSphere?',
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Đăng xuất',
          style: 'destructive',
          onPress: async () => {
            await logout()
            router.replace('/(auth)/login')
          },
        },
      ],
    )
  }

  const isPremium = Boolean(user?.is_premium)
  const targetScore = user?.target_toeic_score ?? user?.target_score ?? 650

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.userCard}>
          <View style={styles.avatarCircle}>
            <UserIcon size={36} color={theme.colors.primary} />
          </View>

          <View style={styles.userInfo}>
            <View style={styles.nameRow}>
              <Text style={styles.userName}>{user?.full_name || 'Học viên LingoSphere'}</Text>
              {isPremium && (
                <View style={styles.vipBadge}>
                  <Crown size={12} color="#ffffff" />
                  <Text style={styles.vipBadgeText}>PRO</Text>
                </View>
              )}
            </View>
            <Text style={styles.userEmail}>{user?.email || 'learner@lingosphere.vn'}</Text>
          </View>

          <TouchableOpacity
            style={styles.editProfileBtn}
            onPress={() => setShowEditModal(true)}
            activeOpacity={0.7}
          >
            <Edit3 size={16} color={theme.colors.primary} />
          </TouchableOpacity>
        </View>

        <View style={styles.statsCard}>
          <View style={styles.statCol}>
            <Flame size={20} color={theme.colors.streak} />
            <Text style={styles.statValue}>{user?.streak_count || 0}</Text>
            <Text style={styles.statLabel}>Streak</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCol}>
            <Zap size={20} color={theme.colors.warning} />
            <Text style={styles.statValue}>{user?.xp || 0}</Text>
            <Text style={styles.statLabel}>XP Tích lũy</Text>
          </View>
          <View style={styles.statDivider} />
          <TouchableOpacity
            style={styles.statCol}
            onPress={() => setShowScoreModal(true)}
            activeOpacity={0.7}
          >
            <Target size={20} color={theme.colors.primary} />
            <Text style={styles.statValue}>{targetScore}+</Text>
            <Text style={styles.statLabel}>Mục tiêu ✎</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.leaderboardBanner}
          onPress={() => router.push('/leaderboard')}
          activeOpacity={0.8}
        >
          <View style={styles.leaderboardIconWrap}>
            <Award size={22} color="#eab308" />
          </View>
          <View style={styles.leaderboardTextWrap}>
            <Text style={styles.leaderboardTitle}>Bảng Vinh Danh Học Viên</Text>
            <Text style={styles.leaderboardSub}>Xem thứ hạng và thi đua tích lũy XP cùng cộng đồng</Text>
          </View>
          <ChevronRight size={18} color={theme.colors.textTertiary} />
        </TouchableOpacity>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Danh hiệu & Huy hiệu</Text>
        </View>

        <View style={styles.badgesRow}>
          <View style={styles.badgeItem}>
            <View style={[styles.badgeIcon, { backgroundColor: '#fef3c7' }]}>
              <Flame size={20} color={theme.colors.streak} />
            </View>
            <Text style={styles.badgeName}>Kiên Trì</Text>
            <Text style={styles.badgeDesc}>{user?.streak_count || 0} ngày</Text>
          </View>

          <View style={styles.badgeItem}>
            <View style={[styles.badgeIcon, { backgroundColor: '#e0e7ff' }]}>
              <Zap size={20} color="#4f46e5" />
            </View>
            <Text style={styles.badgeName}>Tích Cực</Text>
            <Text style={styles.badgeDesc}>{user?.xp || 0} XP</Text>
          </View>

          <View style={styles.badgeItem}>
            <View style={[styles.badgeIcon, { backgroundColor: '#ecfdf5' }]}>
              <Target size={20} color={theme.colors.success} />
            </View>
            <Text style={styles.badgeName}>Mục Tiêu</Text>
            <Text style={styles.badgeDesc}>{targetScore}+ TOEIC</Text>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Tiến độ & Học tập</Text>
        </View>

        <View style={styles.settingsGroup}>
          <TouchableOpacity
            style={styles.settingsRow}
            onPress={() => router.push('/progress')}
            activeOpacity={0.7}
          >
            <View style={styles.rowLeft}>
              <View style={[styles.iconWrapper, { backgroundColor: theme.colors.primaryLight }]}>
                <TrendingUp size={18} color={theme.colors.primary} />
              </View>
              <Text style={styles.rowTitle}>Tiến độ & Phân tích năng lực</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.settingsRow}
            onPress={() => router.push('/roadmap')}
            activeOpacity={0.7}
          >
            <View style={styles.rowLeft}>
              <View style={[styles.iconWrapper, { backgroundColor: '#ecfdf5' }]}>
                <Compass size={18} color="#059669" />
              </View>
              <Text style={styles.rowTitle}>Lộ trình mục tiêu TOEIC</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.settingsRow}
            onPress={() => router.push('/notes')}
            activeOpacity={0.7}
          >
            <View style={styles.rowLeft}>
              <View style={[styles.iconWrapper, { backgroundColor: '#fff7ed' }]}>
                <FileEdit size={18} color="#ea580c" />
              </View>
              <Text style={styles.rowTitle}>Sổ tay ghi chú cá nhân</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.settingsRow}
            onPress={() => router.push('/toeic/history')}
            activeOpacity={0.7}
          >
            <View style={styles.rowLeft}>
              <View style={[styles.iconWrapper, { backgroundColor: '#f5f3ff' }]}>
                <History size={18} color="#7c3aed" />
              </View>
              <Text style={styles.rowTitle}>Lịch sử thi TOEIC</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.settingsRow, { borderBottomWidth: 0 }]}
            onPress={() => router.push('/upgrade')}
            activeOpacity={0.7}
          >
            <View style={styles.rowLeft}>
              <View style={[styles.iconWrapper, { backgroundColor: '#fef3c7' }]}>
                <Crown size={18} color="#eab308" />
              </View>
              <Text style={styles.rowTitle}>Nâng cấp tài khoản VIP PRO</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Cài đặt & Tiện ích</Text>
        </View>

        <View style={styles.settingsGroup}>
          <TouchableOpacity
            style={styles.settingsRow}
            onPress={() => router.push('/settings')}
            activeOpacity={0.7}
          >
            <View style={styles.rowLeft}>
              <View style={[styles.iconWrapper, { backgroundColor: theme.colors.primaryLight }]}>
                <Settings size={18} color={theme.colors.primary} />
              </View>
              <Text style={styles.rowTitle}>Cài đặt hệ thống</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.settingsRow}
            onPress={() => setShowPasswordModal(true)}
            activeOpacity={0.7}
          >
            <View style={styles.rowLeft}>
              <View style={[styles.iconWrapper, { backgroundColor: theme.colors.warningSoft }]}>
                <Lock size={18} color={theme.colors.warning} />
              </View>
              <Text style={styles.rowTitle}>Đổi mật khẩu</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.settingsRow} onPress={handleToggleLanguage}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconWrapper, { backgroundColor: theme.colors.infoSoft }]}>
                <Globe size={18} color={theme.colors.info} />
              </View>
              <Text style={styles.rowTitle}>Ngôn ngữ hiển thị</Text>
            </View>
            <View style={styles.rowRight}>
              <Text style={styles.langValue}>{currentLang === 'vi' ? 'Tiếng Việt' : 'English'}</Text>
              <ChevronRight size={18} color={theme.colors.textTertiary} />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.settingsRow, { borderBottomWidth: 0 }]}
            onPress={() =>
              Alert.alert(
                'Hỗ trợ',
                'Liên hệ đội ngũ hỗ trợ LingoSphere qua email: support@lingosphere.vn',
              )
            }
          >
            <View style={styles.rowLeft}>
              <View style={[styles.iconWrapper, { backgroundColor: theme.colors.surfaceSubtle }]}>
                <HelpCircle size={18} color={theme.colors.textSecondary} />
              </View>
              <Text style={styles.rowTitle}>Trợ giúp & Hỗ trợ</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
          disabled={isLoading}
          activeOpacity={0.8}
        >
          {isLoading ? (
            <ActivityIndicator color={theme.colors.error} />
          ) : (
            <>
              <LogOut size={18} color={theme.colors.error} style={{ marginRight: 8 }} />
              <Text style={styles.logoutText}>Đăng xuất khỏi tài khoản</Text>
            </>
          )}
        </TouchableOpacity>

        <Text style={styles.versionText}>LingoSphere Mobile • Phiên bản 1.0.0 (Build 57)</Text>
      </ScrollView>

      {user && (
        <ChangePasswordModal
          visible={showPasswordModal}
          userId={user.user_id}
          onClose={() => setShowPasswordModal(false)}
        />
      )}

      <UserEditModal
        visible={showEditModal}
        onClose={() => setShowEditModal(false)}
      />

      <UserScoreEditModal
        visible={showScoreModal}
        onClose={() => setShowScoreModal(false)}
      />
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
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.md,
  },
  avatarCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: theme.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  userInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  userName: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginRight: 8,
  },
  vipBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eab308',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: theme.radius.xs,
  },
  vipBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#ffffff',
    marginLeft: 3,
  },
  userEmail: {
    fontSize: 13,
    color: theme.colors.textSecondary,
  },
  editProfileBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: 12,
  },
  leaderboardBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.card,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#fef08a',
    marginBottom: 16,
  },
  leaderboardIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#fef9c3',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  leaderboardTextWrap: {
    flex: 1,
  },
  leaderboardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  leaderboardSub: {
    fontSize: 11,
    color: theme.colors.textTertiary,
    marginTop: 2,
  },
  badgesRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  badgeItem: {
    flex: 1,
    backgroundColor: theme.colors.card,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  badgeIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  badgeName: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  badgeDesc: {
    fontSize: 10,
    color: theme.colors.textTertiary,
    marginTop: 2,
    textAlign: 'center',
  },

  statCol: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginTop: 4,
  },
  statLabel: {
    fontSize: 11,
    color: theme.colors.textTertiary,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 36,
    backgroundColor: theme.colors.border,
  },
  sectionHeader: {
    marginBottom: theme.spacing.sm,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  settingsGroup: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.lg,
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.surfaceSubtle,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconWrapper: {
    width: 32,
    height: 32,
    borderRadius: theme.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  langValue: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginRight: 6,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.errorSoft,
    borderWidth: 1,
    borderColor: '#fca5a5',
    paddingVertical: 12,
    borderRadius: theme.radius.md,
    marginBottom: theme.spacing.lg,
  },
  logoutText: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.error,
  },
  versionText: {
    fontSize: 12,
    color: theme.colors.textTertiary,
    textAlign: 'center',
    marginBottom: 20,
  },
})
