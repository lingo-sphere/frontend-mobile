// Màn hình hồ sơ học viên hiển thị thông tin tài khoản, thống kê điểm số và các tùy chọn cài đặt
import { useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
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
  LogOut,
  ChevronRight,
  HelpCircle,
  Edit3,
  Award,
  Settings,
  Lock,
  TrendingUp,
  Compass,
  FileEdit,
  History,
  MessageSquare,
  Heart,
  ArrowRight,
} from 'lucide-react-native'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { changeLanguage, getCurrentLanguage } from '@/i18n/i18n.config'
import { theme } from '@/styles/theme'
import { UserEditModal } from '@/features/user/components/user.edit.modal'
import { UserScoreEditModal } from '@/features/user/components/user.score.edit.modal'
import { showConfirm, showAlert } from '@/components/ui/feedback/feedback.service'
import { ChangePasswordModal } from '@/features/user/components/change.password.modal'
import { useMyXpLogsQuery, useMyAchievementsQuery } from '@/features/user/hooks/use.user.query'

export default function ProfileScreen() {
  const router = useRouter()
  const { user, logout, isLoading } = useAuthStore()
  const [currentLang, setCurrentLang] = useState<'vi' | 'en'>(getCurrentLanguage())
  const [showEditModal, setShowEditModal] = useState(false)
  const [showScoreModal, setShowScoreModal] = useState(false)
  const [showPasswordModal, setShowPasswordModal] = useState(false)

  const { data: xpLogs } = useMyXpLogsQuery()
  const { data: achievements } = useMyAchievementsQuery()

  const handleToggleLanguage = async () => {
    const nextLang = currentLang === 'vi' ? 'en' : 'vi'
    await changeLanguage(nextLang)
    setCurrentLang(nextLang)
  }

  const handleLogout = () => {
    showConfirm({
      title: 'Đăng xuất',
      message: 'Bạn có chắc chắn muốn đăng xuất khỏi tài khoản LingoSphere?',
      confirmText: 'Đăng xuất',
      cancelText: 'Hủy',
      variant: 'destructive',
      onConfirm: async () => {
        await logout()
        router.replace('/(auth)/login')
      },
    })
  }

  const isPremium = Boolean(user?.is_premium)
  const targetScore = user?.target_toeic_score ?? user?.target_score ?? 650

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'left', 'right']}>
      <ScrollView contentContainerClassName="px-5 pt-3 pb-28" showsVerticalScrollIndicator={false}>
        <View className="flex-row items-center bg-surface p-5 rounded-3xl border border-border/80 mb-5 shadow-xs">
          <View className="w-16 h-16 rounded-full bg-primarySoft border-2 border-primary/20 items-center justify-center mr-4">
            <UserIcon size={30} color={theme.colors.primary} />
          </View>

          <View className="flex-1">
            <View className="flex-row items-center mb-1">
              <Text className="text-lg font-black text-textPrimary mr-2" numberOfLines={1}>
                {user?.full_name || 'Học viên LingoSphere'}
              </Text>
              {isPremium && (
                <View className="flex-row items-center bg-amber-500 px-2 py-0.5 rounded-full">
                  <Crown size={10} color="#ffffff" />
                  <Text className="text-[9px] font-black text-white ml-1">VIP</Text>
                </View>
              )}
            </View>
            <Text className="text-xs text-textTertiary" numberOfLines={1}>{user?.email || 'learner@lingosphere.vn'}</Text>
          </View>

          <TouchableOpacity
            className="w-10 h-10 rounded-2xl bg-surfaceSubtle border border-border/80 items-center justify-center shadow-xs"
            onPress={() => setShowEditModal(true)}
            activeOpacity={0.7}
          >
            <Edit3 size={16} color={theme.colors.primary} />
          </TouchableOpacity>
        </View>

        <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-xs mb-5 flex-row items-center justify-between">
          <View className="flex-1 flex-row items-center justify-center gap-2">
            <View className="w-9 h-9 rounded-2xl bg-streakSoft items-center justify-center">
              <Flame size={18} color={theme.colors.streak} />
            </View>
            <View>
              <Text className="text-base font-black text-textPrimary">{user?.streak_count || 0}</Text>
              <Text className="text-[10px] font-bold text-textTertiary">Streak</Text>
            </View>
          </View>

          <View className="w-[1px] h-7 bg-border" />

          <View className="flex-1 flex-row items-center justify-center gap-2">
            <View className="w-9 h-9 rounded-2xl bg-warningSoft items-center justify-center">
              <Zap size={18} color={theme.colors.warning} />
            </View>
            <View>
              <Text className="text-base font-black text-textPrimary">{user?.xp || 0}</Text>
              <Text className="text-[10px] font-bold text-textTertiary">Điểm XP</Text>
            </View>
          </View>

          <View className="w-[1px] h-7 bg-border" />

          <TouchableOpacity
            className="flex-1 flex-row items-center justify-center gap-2"
            onPress={() => setShowScoreModal(true)}
            activeOpacity={0.7}
          >
            <View className="w-9 h-9 rounded-2xl bg-primarySoft items-center justify-center">
              <Target size={18} color={theme.colors.primary} />
            </View>
            <View>
              <Text className="text-base font-black text-primary">{targetScore}+</Text>
              <Text className="text-[10px] font-bold text-primary">Mục tiêu ✎</Text>
            </View>
          </TouchableOpacity>
        </View>

        <View className="bg-surface rounded-3xl p-5 border border-primary/20 mb-5 shadow-xs">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center gap-2">
              <View className="w-9 h-9 rounded-2xl bg-primarySoft items-center justify-center">
                <Award size={18} color={theme.colors.primary} />
              </View>
              <Text className="text-sm font-black text-textPrimary">Đánh Giá Đầu Vào</Text>
            </View>
            <TouchableOpacity
              onPress={() => router.push('/toeic')}
              className="bg-primary px-3.5 py-1.5 rounded-xl shadow-xs"
              activeOpacity={0.8}
            >
              <Text className="text-[11px] font-bold text-white">
                {user?.placement_test_score ? 'Thi lại' : 'Làm bài thi'}
              </Text>
            </TouchableOpacity>
          </View>

          {user?.placement_test_score ? (
            <View className="flex-row items-center justify-around bg-surfaceSubtle py-3 rounded-2xl border border-border/60">
              <View className="items-center">
                <Text className="text-lg font-black text-primary">{user.placement_test_score}</Text>
                <Text className="text-[10px] font-bold text-textTertiary mt-0.5">Tổng điểm</Text>
              </View>
              <View className="w-[1px] h-7 bg-border" />
              <View className="items-center">
                <Text className="text-lg font-black text-textPrimary">{user.placement_listening_score ?? '-'}</Text>
                <Text className="text-[10px] font-bold text-textTertiary mt-0.5">Listening</Text>
              </View>
              <View className="w-[1px] h-7 bg-border" />
              <View className="items-center">
                <Text className="text-lg font-black text-textPrimary">{user.placement_reading_score ?? '-'}</Text>
                <Text className="text-[10px] font-bold text-textTertiary mt-0.5">Reading</Text>
              </View>
            </View>
          ) : (
            <Text className="text-xs text-textSecondary leading-5">
              Chưa hoàn thành bài đánh giá phân loại. Hãy làm bài kiểm tra 60 phút để AI gợi ý lộ trình phù hợp nhất.
            </Text>
          )}
        </View>

        <TouchableOpacity
          className="flex-row items-center bg-surface rounded-3xl p-4 border border-warning/30 mb-5 shadow-xs"
          onPress={() => router.push('/leaderboard')}
          activeOpacity={0.88}
        >
          <View className="w-12 h-12 rounded-2xl bg-warningSoft items-center justify-center mr-3.5">
            <Award size={22} color={theme.colors.warning} />
          </View>
          <View className="flex-1 mr-2">
            <Text className="text-sm font-extrabold text-textPrimary">Bảng Vinh Danh Học Viên</Text>
            <Text className="text-xs text-textTertiary mt-0.5">Xem thứ hạng và thi đua tích lũy XP cùng cộng đồng</Text>
          </View>
          <ChevronRight size={18} color={theme.colors.textTertiary} />
        </TouchableOpacity>

        <View className="mb-3">
          <Text className="text-base font-extrabold text-textPrimary tracking-tight">Danh hiệu & Huy hiệu</Text>
        </View>

        {achievements && achievements.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2.5 mb-5">
            {achievements.map((ach, idx) => (
              <View
                key={(ach._id as string) || (ach.id as string) || String(idx)}
                className="w-28 bg-surface rounded-2xl p-3 items-center border border-border/80 shadow-xs"
              >
                <View className="w-10 h-10 rounded-full items-center justify-center mb-1.5 bg-amber-50">
                  <Award size={20} color={theme.colors.warning} />
                </View>
                <Text className="text-xs font-bold text-textPrimary text-center" numberOfLines={1}>
                  {(ach.title as string) || (ach.name as string) || 'Huy hiệu'}
                </Text>
                <Text className="text-[10px] text-textTertiary mt-0.5 text-center" numberOfLines={1}>
                  {ach.reward_xp ? `+${ach.reward_xp} XP` : 'Đã đạt'}
                </Text>
              </View>
            ))}
          </ScrollView>
        ) : (
          <View className="flex-row gap-2.5 mb-5">
            <View className="flex-1 bg-surface rounded-2xl p-3 items-center border border-border/80 shadow-xs">
              <View className="w-10 h-10 rounded-full items-center justify-center mb-1.5 bg-streakSoft">
                <Flame size={20} color={theme.colors.streak} />
              </View>
              <Text className="text-xs font-bold text-textPrimary">Kiên Trì</Text>
              <Text className="text-[10px] text-textTertiary mt-0.5 text-center">{user?.streak_count || 0} ngày</Text>
            </View>

            <View className="flex-1 bg-surface rounded-2xl p-3 items-center border border-border/80 shadow-xs">
              <View className="w-10 h-10 rounded-full items-center justify-center mb-1.5 bg-warningSoft">
                <Zap size={20} color={theme.colors.warning} />
              </View>
              <Text className="text-xs font-bold text-textPrimary">Tích Cực</Text>
              <Text className="text-[10px] text-textTertiary mt-0.5 text-center">{user?.xp || 0} XP</Text>
            </View>

            <View className="flex-1 bg-surface rounded-2xl p-3 items-center border border-border/80 shadow-xs">
              <View className="w-10 h-10 rounded-full items-center justify-center mb-1.5 bg-successSoft">
                <Target size={20} color={theme.colors.success} />
              </View>
              <Text className="text-xs font-bold text-textPrimary">Mục Tiêu</Text>
              <Text className="text-[10px] text-textTertiary mt-0.5 text-center">{targetScore}+ TOEIC</Text>
            </View>
          </View>
        )}

        <View className="mb-3">
          <Text className="text-base font-extrabold text-textPrimary tracking-tight">Tiến độ & Học tập</Text>
        </View>

        <View className="bg-surface rounded-3xl border border-border/80 mb-5 overflow-hidden shadow-xs">
          <TouchableOpacity
            className="flex-row items-center justify-between p-4 border-b border-surfaceSubtle"
            onPress={() => router.push('/progress')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-primarySoft">
                <TrendingUp size={18} color={theme.colors.primary} />
              </View>
              <Text className="text-xs font-bold text-textPrimary">Tiến độ & Phân tích năng lực</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-4 border-b border-surfaceSubtle"
            onPress={() => router.push('/roadmap')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-successSoft">
                <Compass size={18} color={theme.colors.success} />
              </View>
              <Text className="text-xs font-bold text-textPrimary">Lộ trình mục tiêu TOEIC</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-4 border-b border-surfaceSubtle"
            onPress={() => router.push('/notes')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-streakSoft">
                <FileEdit size={18} color={theme.colors.streak} />
              </View>
              <Text className="text-xs font-bold text-textPrimary">Sổ tay ghi chú cá nhân</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-4 border-b border-surfaceSubtle"
            onPress={() => router.push('/exam-history')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-aiSoft">
                <History size={18} color={theme.colors.ai} />
              </View>
              <Text className="text-xs font-bold text-textPrimary">Lịch sử kiểm tra & thi thử</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-4 border-b border-surfaceSubtle"
            onPress={() => router.push('/community')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-successSoft">
                <MessageSquare size={18} color={theme.colors.success} />
              </View>
              <Text className="text-xs font-bold text-textPrimary">Phòng chat cộng đồng</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-4 border-b border-surfaceSubtle"
            onPress={() => router.push('/wishlist')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-errorSoft">
                <Heart size={18} color={theme.colors.error} />
              </View>
              <Text className="text-xs font-bold text-textPrimary">Khóa học yêu thích</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-4"
            onPress={() => router.push('/upgrade')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-warningSoft">
                <Crown size={18} color={theme.colors.warning} />
              </View>
              <Text className="text-xs font-bold text-textPrimary">Nâng cấp tài khoản VIP PRO</Text>
            </View>
            <View className="flex-row items-center gap-1 bg-amber-100 px-2.5 py-1 rounded-full">
              <Text className="text-[10px] font-black text-amber-800">PRO</Text>
              <ArrowRight size={12} color={theme.colors.warning} />
            </View>
          </TouchableOpacity>
        </View>

        <View className="mb-3 flex-row items-center justify-between">
          <Text className="text-base font-extrabold text-textPrimary tracking-tight">Nhật ký tích lũy XP</Text>
          <Text className="text-xs text-textTertiary">Gần đây</Text>
        </View>

        <View className="bg-surface rounded-3xl border border-border/80 p-4 mb-5 shadow-xs">
          {xpLogs && xpLogs.length > 0 ? (
            xpLogs.slice(0, 5).map((log, idx) => {
              const reason = (log.reason as string) || (log.action as string) || (log.title as string) || 'Hoạt động học tập'
              const amount = Number(log.xp_amount || log.amount || log.xp || 10)
              const createdAt = log.created_at ? new Date(log.created_at as string).toLocaleDateString('vi-VN') : 'Hôm nay'
              return (
                <View
                  key={(log.id as string) || (log._id as string) || String(idx)}
                  className={`flex-row items-center justify-between py-2.5 ${idx !== 0 ? 'border-t border-surfaceSubtle' : ''}`}
                >
                  <View className="flex-row items-center flex-1 mr-2">
                    <View className="w-8 h-8 rounded-full bg-warningSoft items-center justify-center mr-2.5">
                      <Zap size={14} color={theme.colors.warning} />
                    </View>
                    <View className="flex-1">
                      <Text className="text-xs font-bold text-textPrimary" numberOfLines={1}>
                        {reason}
                      </Text>
                      <Text className="text-[10px] text-textTertiary mt-0.5">
                        {createdAt}
                      </Text>
                    </View>
                  </View>
                  <Text className="text-xs font-black text-success">
                    +{amount} XP
                  </Text>
                </View>
              )
            })
          ) : (
            <Text className="text-xs text-textTertiary text-center py-2">
              Chưa có dữ liệu lịch sử tích lũy XP
            </Text>
          )}
        </View>

        <View className="mb-3">
          <Text className="text-base font-extrabold text-textPrimary tracking-tight">Cài đặt & Tiện ích</Text>
        </View>

        <View className="bg-surface rounded-3xl border border-border/80 mb-5 overflow-hidden shadow-xs">
          <TouchableOpacity
            className="flex-row items-center justify-between p-4 border-b border-surfaceSubtle"
            onPress={() => router.push('/settings')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-primarySoft">
                <Settings size={18} color={theme.colors.primary} />
              </View>
              <Text className="text-xs font-bold text-textPrimary">Cài đặt hệ thống</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-4 border-b border-surfaceSubtle"
            onPress={() => setShowPasswordModal(true)}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-warningSoft">
                <Lock size={18} color={theme.colors.warning} />
              </View>
              <Text className="text-xs font-bold text-textPrimary">Đổi mật khẩu</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-4 border-b border-surfaceSubtle"
            onPress={handleToggleLanguage}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-infoSoft">
                <Globe size={18} color={theme.colors.info} />
              </View>
              <Text className="text-xs font-bold text-textPrimary">Ngôn ngữ hiển thị</Text>
            </View>
            <View className="flex-row items-center">
              <Text className="text-xs font-bold text-textSecondary mr-1.5">{currentLang === 'vi' ? 'Tiếng Việt' : 'English'}</Text>
              <ChevronRight size={18} color={theme.colors.textTertiary} />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-4"
            onPress={() =>
              showAlert({
                title: 'Trợ giúp & Hỗ trợ',
                message: 'Liên hệ đội ngũ hỗ trợ LingoSphere qua email: support@lingosphere.vn',
                type: 'info',
              })
            }
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-surfaceSubtle">
                <HelpCircle size={18} color={theme.colors.textSecondary} />
              </View>
              <Text className="text-xs font-bold text-textPrimary">Trợ giúp & Hỗ trợ</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          className="flex-row items-center justify-center bg-errorSoft border border-error/20 py-3.5 rounded-2xl mb-5 shadow-xs"
          onPress={handleLogout}
          disabled={isLoading}
          activeOpacity={0.8}
        >
          {isLoading ? (
            <ActivityIndicator color={theme.colors.error} />
          ) : (
            <>
              <LogOut size={18} color={theme.colors.error} style={{ marginRight: 8 }} />
              <Text className="text-xs font-bold text-error">Đăng xuất khỏi tài khoản</Text>
            </>
          )}
        </TouchableOpacity>

        <Text className="text-[11px] text-textTertiary text-center mb-4">LingoSphere Mobile • Phiên bản 1.0.0 (Build 57)</Text>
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
