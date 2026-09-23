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
} from 'lucide-react-native'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { changeLanguage, getCurrentLanguage } from '@/i18n/i18n.config'
import { theme } from '@/styles/theme'

export default function ProfileScreen() {
  const router = useRouter()
  const { user, logout, isLoading } = useAuthStore()
  const [currentLang, setCurrentLang] = useState<'vi' | 'en'>(getCurrentLanguage())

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
          <View style={styles.statCol}>
            <Target size={20} color={theme.colors.primary} />
            <Text style={styles.statValue}>{targetScore}+</Text>
            <Text style={styles.statLabel}>Mục tiêu</Text>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Cài đặt & Tiện ích</Text>
        </View>

        <View style={styles.settingsGroup}>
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

          <TouchableOpacity style={styles.settingsRow}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconWrapper, { backgroundColor: theme.colors.streakSoft }]}>
                <Bell size={18} color={theme.colors.streak} />
              </View>
              <Text style={styles.rowTitle}>Thông báo nhắc học</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.settingsRow}>
            <View style={styles.rowLeft}>
              <View style={[styles.iconWrapper, { backgroundColor: theme.colors.successSoft }]}>
                <Shield size={18} color={theme.colors.success} />
              </View>
              <Text style={styles.rowTitle}>Bảo mật & Quyền riêng tư</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity style={[styles.settingsRow, { borderBottomWidth: 0 }]}>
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
  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.lg,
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
