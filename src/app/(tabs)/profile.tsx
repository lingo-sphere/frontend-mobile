// Màn hình hồ sơ học viên hiển thị thông tin tài khoản, thống kê điểm số và các tùy chọn cài đặt
import { useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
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
} from 'lucide-react-native'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { changeLanguage, getCurrentLanguage } from '@/i18n/i18n.config'
import { theme } from '@/styles/theme'
import { UserEditModal } from '@/features/user/components/user.edit.modal'
import { UserScoreEditModal } from '@/features/user/components/user.score.edit.modal'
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
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView contentContainerClassName="px-6 pt-4 pb-12">
        <View className="flex-row items-center bg-surface p-4 rounded-2xl border border-border mb-4">
          <View className="w-16 h-16 rounded-full bg-primarySoft items-center justify-center mr-3.5">
            <UserIcon size={36} color={theme.colors.primary} />
          </View>

          <View className="flex-1">
            <View className="flex-row items-center mb-1">
              <Text className="text-[17px] font-bold text-textPrimary mr-2">{user?.full_name || 'Học viên LingoSphere'}</Text>
              {isPremium && (
                <View className="flex-row items-center bg-[#eab308] px-2 py-0.5 rounded-sm">
                  <Crown size={12} color="#ffffff" />
                  <Text className="text-[10px] font-extrabold text-white ml-[3px]">PRO</Text>
                </View>
              )}
            </View>
            <Text className="text-[13px] text-textSecondary">{user?.email || 'learner@lingosphere.vn'}</Text>
          </View>

          <TouchableOpacity
            className="w-9 h-9 rounded-full bg-primaryLight items-center justify-center"
            onPress={() => setShowEditModal(true)}
            activeOpacity={0.7}
          >
            <Edit3 size={16} color={theme.colors.primary} />
          </TouchableOpacity>
        </View>

        <View className="flex-row items-center justify-around bg-surface rounded-xl p-4 border border-border mb-3">
          <View className="items-center">
            <Flame size={20} color={theme.colors.streak} />
            <Text className="text-base font-bold text-textPrimary mt-1">{user?.streak_count || 0}</Text>
            <Text className="text-[11px] text-textTertiary mt-0.5">Streak</Text>
          </View>
          <View className="w-[1px] h-9 bg-border" />
          <View className="items-center">
            <Zap size={20} color={theme.colors.warning} />
            <Text className="text-base font-bold text-textPrimary mt-1">{user?.xp || 0}</Text>
            <Text className="text-[11px] text-textTertiary mt-0.5">XP Tích lũy</Text>
          </View>
          <View className="w-[1px] h-9 bg-border" />
          <TouchableOpacity
            className="items-center"
            onPress={() => setShowScoreModal(true)}
            activeOpacity={0.7}
          >
            <Target size={20} color={theme.colors.primary} />
            <Text className="text-base font-bold text-textPrimary mt-1">{targetScore}+</Text>
            <Text className="text-[11px] text-textTertiary mt-0.5">Mục tiêu ✎</Text>
          </TouchableOpacity>
        </View>

        <View className="bg-card rounded-2xl p-4 border border-[#c7d2fe] mb-4">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center gap-2">
              <View className="w-8 h-8 rounded-lg bg-[#e0e7ff] items-center justify-center">
                <Award size={18} color="#4338ca" />
              </View>
              <Text className="text-sm font-bold text-textPrimary">Đánh Giá Trình Độ Đầu Vào</Text>
            </View>
            <TouchableOpacity
              onPress={() => router.push('/toeic')}
              className="bg-[#4338ca] px-3 py-1 rounded-full"
              activeOpacity={0.8}
            >
              <Text className="text-[11px] font-bold text-white">
                {user?.placement_test_score ? 'Thi lại' : 'Làm bài thi'}
              </Text>
            </TouchableOpacity>
          </View>
          {user?.placement_test_score ? (
            <View className="flex-row items-center justify-around bg-[#f8fafc] py-2.5 rounded-xl border border-border mt-1">
              <View className="items-center">
                <Text className="text-base font-extrabold text-[#4338ca]">{user.placement_test_score}</Text>
                <Text className="text-[10px] text-textTertiary">Tổng điểm</Text>
              </View>
              <View className="w-[1px] h-6 bg-border" />
              <View className="items-center">
                <Text className="text-base font-extrabold text-textPrimary">{user.placement_listening_score ?? '-'}</Text>
                <Text className="text-[10px] text-textTertiary">Listening</Text>
              </View>
              <View className="w-[1px] h-6 bg-border" />
              <View className="items-center">
                <Text className="text-base font-extrabold text-textPrimary">{user.placement_reading_score ?? '-'}</Text>
                <Text className="text-[10px] text-textTertiary">Reading</Text>
              </View>
            </View>
          ) : (
            <Text className="text-xs text-textSecondary leading-4 mt-1">
              Chưa hoàn thành bài đánh giá phân loại. Hãy làm bài kiểm tra 60 phút để AI gợi ý lộ trình phù hợp nhất cho bạn.
            </Text>
          )}
        </View>

        <TouchableOpacity
          className="flex-row items-center bg-card rounded-xl p-3.5 border border-[#fef08a] mb-4"
          onPress={() => router.push('/leaderboard')}
          activeOpacity={0.8}
        >
          <View className="w-10 h-10 rounded-full bg-[#fef9c3] items-center justify-center mr-3">
            <Award size={22} color="#eab308" />
          </View>
          <View className="flex-1">
            <Text className="text-sm font-bold text-textPrimary">Bảng Vinh Danh Học Viên</Text>
            <Text className="text-[11px] text-textTertiary mt-0.5">Xem thứ hạng và thi đua tích lũy XP cùng cộng đồng</Text>
          </View>
          <ChevronRight size={18} color={theme.colors.textTertiary} />
        </TouchableOpacity>

        <View className="mb-2">
          <Text className="text-base font-bold text-textPrimary">Danh hiệu & Huy hiệu</Text>
        </View>

        {achievements && achievements.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2.5 mb-4">
            {achievements.map((ach, idx) => (
              <View
                key={(ach._id as string) || (ach.id as string) || String(idx)}
                className="w-28 bg-card rounded-xl p-3 items-center border border-border"
              >
                <View className="w-9 h-9 rounded-full items-center justify-center mb-1.5 bg-[#fef3c7]">
                  <Award size={20} color="#eab308" />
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
          <View className="flex-row gap-2.5 mb-4">
            <View className="flex-1 bg-card rounded-xl p-3 items-center border border-border">
              <View className="w-9 h-9 rounded-full items-center justify-center mb-1.5 bg-[#fef3c7]">
                <Flame size={20} color={theme.colors.streak} />
              </View>
              <Text className="text-xs font-bold text-textPrimary">Kiên Trì</Text>
              <Text className="text-[10px] text-textTertiary mt-0.5 text-center">{user?.streak_count || 0} ngày</Text>
            </View>

            <View className="flex-1 bg-card rounded-xl p-3 items-center border border-border">
              <View className="w-9 h-9 rounded-full items-center justify-center mb-1.5 bg-[#e0e7ff]">
                <Zap size={20} color="#4f46e5" />
              </View>
              <Text className="text-xs font-bold text-textPrimary">Tích Cực</Text>
              <Text className="text-[10px] text-textTertiary mt-0.5 text-center">{user?.xp || 0} XP</Text>
            </View>

            <View className="flex-1 bg-card rounded-xl p-3 items-center border border-border">
              <View className="w-9 h-9 rounded-full items-center justify-center mb-1.5 bg-[#ecfdf5]">
                <Target size={20} color={theme.colors.success} />
              </View>
              <Text className="text-xs font-bold text-textPrimary">Mục Tiêu</Text>
              <Text className="text-[10px] text-textTertiary mt-0.5 text-center">{targetScore}+ TOEIC</Text>
            </View>
          </View>
        )}

        <View className="mb-2">
          <Text className="text-base font-bold text-textPrimary">Tiến độ & Học tập</Text>
        </View>

        <View className="bg-surface rounded-xl border border-border mb-6">
          <TouchableOpacity
            className="flex-row items-center justify-between p-4 border-b border-surfaceSubtle"
            onPress={() => router.push('/progress')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center">
              <View className="w-8 h-8 rounded-sm items-center justify-center mr-2.5 bg-primaryLight">
                <TrendingUp size={18} color={theme.colors.primary} />
              </View>
              <Text className="text-sm font-semibold text-textPrimary">Tiến độ & Phân tích năng lực</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-4 border-b border-surfaceSubtle"
            onPress={() => router.push('/roadmap')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center">
              <View className="w-8 h-8 rounded-sm items-center justify-center mr-2.5 bg-[#ecfdf5]">
                <Compass size={18} color="#059669" />
              </View>
              <Text className="text-sm font-semibold text-textPrimary">Lộ trình mục tiêu TOEIC</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-4 border-b border-surfaceSubtle"
            onPress={() => router.push('/notes')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center">
              <View className="w-8 h-8 rounded-sm items-center justify-center mr-2.5 bg-[#fff7ed]">
                <FileEdit size={18} color="#ea580c" />
              </View>
              <Text className="text-sm font-semibold text-textPrimary">Sổ tay ghi chú cá nhân</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-4 border-b border-surfaceSubtle"
            onPress={() => router.push('/toeic/history')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center">
              <View className="w-8 h-8 rounded-sm items-center justify-center mr-2.5 bg-[#f5f3ff]">
                <History size={18} color="#7c3aed" />
              </View>
              <Text className="text-sm font-semibold text-textPrimary">Lịch sử thi TOEIC</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-4 border-b border-surfaceSubtle"
            onPress={() => router.push('/community')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center">
              <View className="w-8 h-8 rounded-sm items-center justify-center mr-2.5 bg-[#ecfdf5]">
                <MessageSquare size={18} color="#059669" />
              </View>
              <Text className="text-sm font-semibold text-textPrimary">Phòng chat cộng đồng</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-4 border-b border-surfaceSubtle"
            onPress={() => router.push('/wishlist')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center">
              <View className="w-8 h-8 rounded-sm items-center justify-center mr-2.5 bg-[#fef2f2]">
                <Heart size={18} color="#ef4444" />
              </View>
              <Text className="text-sm font-semibold text-textPrimary">Khóa học yêu thích</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-4"
            onPress={() => router.push('/upgrade')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center">
              <View className="w-8 h-8 rounded-sm items-center justify-center mr-2.5 bg-[#fef3c7]">
                <Crown size={18} color="#eab308" />
              </View>
              <Text className="text-sm font-semibold text-textPrimary">Nâng cấp tài khoản VIP PRO</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>
        </View>

        <View className="mb-2 flex-row items-center justify-between">
          <Text className="text-base font-bold text-textPrimary">Nhật ký tích lũy XP</Text>
          <Text className="text-xs text-textTertiary">Gần đây</Text>
        </View>

        <View className="bg-surface rounded-xl border border-border p-3 mb-6">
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
                    <View className="w-8 h-8 rounded-full bg-[#fef3c7] items-center justify-center mr-2.5">
                      <Zap size={14} color="#f59e0b" />
                    </View>
                    <View className="flex-1">
                      <Text className="text-xs font-semibold text-textPrimary" numberOfLines={1}>
                        {reason}
                      </Text>
                      <Text className="text-[10px] text-textTertiary mt-0.5">
                        {createdAt}
                      </Text>
                    </View>
                  </View>
                  <Text className="text-xs font-bold text-[#059669]">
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

        <View className="mb-2">
          <Text className="text-base font-bold text-textPrimary">Cài đặt & Tiện ích</Text>
        </View>

        <View className="bg-surface rounded-xl border border-border mb-6">
          <TouchableOpacity
            className="flex-row items-center justify-between p-4 border-b border-surfaceSubtle"
            onPress={() => router.push('/settings')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center">
              <View className="w-8 h-8 rounded-sm items-center justify-center mr-2.5 bg-primaryLight">
                <Settings size={18} color={theme.colors.primary} />
              </View>
              <Text className="text-sm font-semibold text-textPrimary">Cài đặt hệ thống</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-4 border-b border-surfaceSubtle"
            onPress={() => setShowPasswordModal(true)}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center">
              <View className="w-8 h-8 rounded-sm items-center justify-center mr-2.5 bg-warningSoft">
                <Lock size={18} color={theme.colors.warning} />
              </View>
              <Text className="text-sm font-semibold text-textPrimary">Đổi mật khẩu</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity className="flex-row items-center justify-between p-4 border-b border-surfaceSubtle" onPress={handleToggleLanguage}>
            <View className="flex-row items-center">
              <View className="w-8 h-8 rounded-sm items-center justify-center mr-2.5 bg-infoSoft">
                <Globe size={18} color={theme.colors.info} />
              </View>
              <Text className="text-sm font-semibold text-textPrimary">Ngôn ngữ hiển thị</Text>
            </View>
            <View className="flex-row items-center">
              <Text className="text-[13px] text-textSecondary mr-1.5">{currentLang === 'vi' ? 'Tiếng Việt' : 'English'}</Text>
              <ChevronRight size={18} color={theme.colors.textTertiary} />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-4"
            onPress={() =>
              Alert.alert(
                'Hỗ trợ',
                'Liên hệ đội ngũ hỗ trợ LingoSphere qua email: support@lingosphere.vn',
              )
            }
          >
            <View className="flex-row items-center">
              <View className="w-8 h-8 rounded-sm items-center justify-center mr-2.5 bg-surfaceSubtle">
                <HelpCircle size={18} color={theme.colors.textSecondary} />
              </View>
              <Text className="text-sm font-semibold text-textPrimary">Trợ giúp & Hỗ trợ</Text>
            </View>
            <ChevronRight size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          className="flex-row items-center justify-center bg-errorSoft border border-[#fca5a5] py-3 rounded-lg mb-6"
          onPress={handleLogout}
          disabled={isLoading}
          activeOpacity={0.8}
        >
          {isLoading ? (
            <ActivityIndicator color={theme.colors.error} />
          ) : (
            <>
              <LogOut size={18} color={theme.colors.error} style={{ marginRight: 8 }} />
              <Text className="text-sm font-bold text-error">Đăng xuất khỏi tài khoản</Text>
            </>
          )}
        </TouchableOpacity>

        <Text className="text-xs text-textTertiary text-center mb-5">LingoSphere Mobile • Phiên bản 1.0.0 (Build 57)</Text>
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
