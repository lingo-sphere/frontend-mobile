// Màn hình hồ sơ học viên hiển thị thông tin tài khoản, thống kê điểm số và các tùy chọn cài đặt
import { useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Image,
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
  Sparkles,
  ShieldCheck,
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
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="relative overflow-hidden rounded-3xl bg-[#0f172a] p-5 shadow-sm border border-slate-800 mb-5">
          <View className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-emerald-500/15 pointer-events-none" />
          <View className="absolute -left-8 -bottom-8 w-28 h-28 rounded-full bg-indigo-500/15 pointer-events-none" />

          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center gap-1.5 bg-slate-800/80 px-2.5 py-1 rounded-xl border border-slate-700">
              <ShieldCheck size={12} color="#10b981" />
              <Text className="text-[10px] font-black text-slate-300 uppercase tracking-wider">
                Học viên chính thức
              </Text>
            </View>

            {isPremium ? (
              <View className="flex-row items-center bg-amber-400 px-2.5 py-1 rounded-xl gap-1">
                <Crown size={12} color="#451a03" />
                <Text className="text-[10px] font-black text-amber-950 uppercase tracking-wider">VIP PRO</Text>
              </View>
            ) : (
              <TouchableOpacity
                onPress={() => router.push('/upgrade')}
                className="flex-row items-center bg-amber-500/20 px-2.5 py-1 rounded-xl border border-amber-500/30 gap-1"
                activeOpacity={0.8}
              >
                <Sparkles size={11} color="#f59e0b" />
                <Text className="text-[10px] font-black text-amber-400 uppercase">Nâng cấp VIP</Text>
              </TouchableOpacity>
            )}
          </View>

          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center flex-1 mr-3">
              <View className="w-14 h-14 rounded-full bg-slate-800 border-2 border-emerald-500/40 items-center justify-center mr-3.5 overflow-hidden">
                {user?.avatar_url ? (
                  <Image source={{ uri: user.avatar_url }} className="w-full h-full" resizeMode="cover" />
                ) : (
                  <UserIcon size={26} color="#34d399" />
                )}
              </View>

              <View className="flex-1">
                <Text className="text-lg font-black text-white leading-6" numberOfLines={1}>
                  {user?.full_name || 'Học viên LingoSphere'}
                </Text>
                <Text className="text-xs text-slate-400 mt-0.5" numberOfLines={1}>
                  {user?.email || 'learner@lingosphere.vn'}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              className="w-10 h-10 rounded-2xl bg-slate-800 border border-slate-700 items-center justify-center"
              onPress={() => setShowEditModal(true)}
              activeOpacity={0.7}
            >
              <Edit3 size={16} color="#34d399" />
            </TouchableOpacity>
          </View>
        </View>

        <View className="bg-surface rounded-3xl p-4 border border-border/60 shadow-xs mb-5 flex-row items-center justify-between">
          <View className="flex-1 flex-row items-center justify-center gap-2 py-1">
            <View className="w-9 h-9 rounded-2xl bg-orange-500/10 border border-orange-500/20 items-center justify-center">
              <Flame size={18} color="#ea580c" />
            </View>
            <View>
              <Text className="text-base font-black text-textPrimary leading-snug">{user?.streak_count || 0}</Text>
              <Text className="text-[10px] font-bold text-textTertiary">Chuỗi ngày</Text>
            </View>
          </View>

          <View className="w-[1px] h-7 bg-border" />

          <View className="flex-1 flex-row items-center justify-center gap-2 py-1">
            <View className="w-9 h-9 rounded-2xl bg-amber-500/10 border border-amber-500/20 items-center justify-center">
              <Zap size={18} color="#f59e0b" />
            </View>
            <View>
              <Text className="text-base font-black text-textPrimary leading-snug">{user?.xp || 0}</Text>
              <Text className="text-[10px] font-bold text-textTertiary">Điểm XP</Text>
            </View>
          </View>

          <View className="w-[1px] h-7 bg-border" />

          <TouchableOpacity
            className="flex-1 flex-row items-center justify-center gap-2 py-1"
            onPress={() => setShowScoreModal(true)}
            activeOpacity={0.7}
          >
            <View className="w-9 h-9 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 items-center justify-center">
              <Target size={18} color="#059669" />
            </View>
            <View>
              <Text className="text-base font-black text-primary leading-snug">{targetScore}+</Text>
              <Text className="text-[10px] font-bold text-primary">Mục tiêu ✎</Text>
            </View>
          </TouchableOpacity>
        </View>

        <View className="bg-surface rounded-3xl p-5 border border-primary/20 mb-5 shadow-xs">
          <View className="flex-row items-center justify-between mb-3.5">
            <View className="flex-row items-center gap-2.5">
              <View className="w-9 h-9 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 items-center justify-center">
                <Award size={18} color="#059669" />
              </View>
              <View>
                <Text className="text-sm font-black text-textPrimary leading-snug">Đánh Giá Đầu Vào</Text>
                <Text className="text-[10px] text-textTertiary font-semibold">TOEIC Diagnostic Test</Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={() => router.push('/toeic')}
              className="bg-primary px-3.5 py-1.5 rounded-xl shadow-xs"
              activeOpacity={0.8}
            >
              <Text className="text-[11px] font-black text-white">
                {user?.placement_test_score ? 'Thi lại' : 'Làm bài thi'}
              </Text>
            </TouchableOpacity>
          </View>

          {user?.placement_test_score ? (
            <View className="flex-row items-center justify-around bg-surfaceSubtle py-3 px-2 rounded-2xl border border-border/60">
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
              Chưa hoàn thành bài đánh giá phân loại. Hãy làm bài kiểm tra để AI lập lộ trình học chuẩn nhất.
            </Text>
          )}
        </View>

        <TouchableOpacity
          className="flex-row items-center bg-surface rounded-3xl p-4 border border-amber-500/25 mb-5 shadow-xs"
          onPress={() => router.push('/leaderboard')}
          activeOpacity={0.88}
        >
          <View className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 items-center justify-center mr-3.5">
            <Award size={22} color="#f59e0b" />
          </View>
          <View className="flex-1 mr-2">
            <View className="flex-row items-center gap-1.5 mb-0.5">
              <Text className="text-sm font-black text-textPrimary">Bảng Vinh Danh Học Viên</Text>
              <View className="bg-amber-100 px-1.5 py-0.5 rounded-md">
                <Text className="text-[9px] font-black text-amber-900">TOP XP</Text>
              </View>
            </View>
            <Text className="text-xs text-textTertiary leading-4">
              Xem bảng xếp hạng tuần & thi đua tích lũy XP cùng cộng đồng
            </Text>
          </View>
          <View className="w-8 h-8 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60">
            <ChevronRight size={16} color={theme.colors.textTertiary} />
          </View>
        </TouchableOpacity>

        <View className="flex-row items-center justify-between mt-2.5 mb-3.5 px-1">
          <View className="flex-row items-center gap-2">
            <View className="w-1.5 h-4 bg-amber-500 rounded-full" />
            <Text className="text-sm font-black text-textPrimary tracking-wide">
              DANH HIỆU & HUY HIỆU
            </Text>
          </View>
        </View>

        {achievements && achievements.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, marginBottom: 20 }}>
            {achievements.map((ach, idx) => (
              <View
                key={(ach._id as string) || (ach.id as string) || String(idx)}
                className="w-28 bg-surface rounded-2xl p-3 items-center border border-border/80 shadow-xs"
              >
                <View className="w-10 h-10 rounded-2xl items-center justify-center mb-1.5 bg-amber-500/10 border border-amber-500/20">
                  <Award size={20} color="#f59e0b" />
                </View>
                <Text className="text-xs font-black text-textPrimary text-center" numberOfLines={1}>
                  {(ach.title as string) || (ach.name as string) || 'Huy hiệu'}
                </Text>
                <Text className="text-[10px] font-bold text-amber-600 mt-0.5 text-center" numberOfLines={1}>
                  {ach.reward_xp ? `+${ach.reward_xp} XP` : 'Đã đạt'}
                </Text>
              </View>
            ))}
          </ScrollView>
        ) : (
          <View className="flex-row justify-between mb-5">
            <View className="w-[31.5%] bg-surface rounded-3xl py-3.5 px-2 items-center border border-border/60 shadow-xs">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mb-1.5 bg-orange-500/10 border border-orange-500/20">
                <Flame size={19} color="#ea580c" />
              </View>
              <Text className="text-xs font-black text-textPrimary">Kiên Trì</Text>
              <View className="bg-orange-100/90 px-2 py-0.5 rounded-md mt-1">
                <Text className="text-[10px] font-extrabold text-orange-900">{user?.streak_count || 0} ngày</Text>
              </View>
            </View>

            <View className="w-[31.5%] bg-surface rounded-3xl py-3.5 px-2 items-center border border-border/60 shadow-xs">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mb-1.5 bg-amber-500/10 border border-amber-500/20">
                <Zap size={19} color="#f59e0b" />
              </View>
              <Text className="text-xs font-black text-textPrimary">Tích Cực</Text>
              <View className="bg-amber-100/90 px-2 py-0.5 rounded-md mt-1">
                <Text className="text-[10px] font-extrabold text-amber-900">{user?.xp || 0} XP</Text>
              </View>
            </View>

            <View className="w-[31.5%] bg-surface rounded-3xl py-3.5 px-2 items-center border border-border/60 shadow-xs">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mb-1.5 bg-emerald-500/10 border border-emerald-500/20">
                <Target size={19} color="#059669" />
              </View>
              <Text className="text-xs font-black text-textPrimary">Mục Tiêu</Text>
              <View className="bg-emerald-100/90 px-2 py-0.5 rounded-md mt-1">
                <Text className="text-[10px] font-extrabold text-emerald-900">{targetScore}+ TOEIC</Text>
              </View>
            </View>
          </View>
        )}

        <View className="flex-row items-center justify-between mt-2.5 mb-3.5 px-1">
          <View className="flex-row items-center gap-2">
            <View className="w-1.5 h-4 bg-primary rounded-full" />
            <Text className="text-sm font-black text-textPrimary tracking-wide">
              TIẾN ĐỘ & HỌC TẬP
            </Text>
          </View>
        </View>

        <View className="bg-surface rounded-3xl border border-border/60 mb-5 overflow-hidden shadow-xs">
          <TouchableOpacity
            className="flex-row items-center justify-between p-4 border-b border-border/50"
            onPress={() => router.push('/progress')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-emerald-500/10 border border-emerald-500/20">
                <TrendingUp size={18} color="#059669" />
              </View>
              <Text className="text-xs font-black text-textPrimary">Tiến độ & Phân tích năng lực</Text>
            </View>
            <ChevronRight size={16} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-4 border-b border-border/50"
            onPress={() => router.push('/roadmap')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-sky-500/10 border border-sky-500/20">
                <Compass size={18} color="#0284c7" />
              </View>
              <Text className="text-xs font-black text-textPrimary">Lộ trình mục tiêu TOEIC</Text>
            </View>
            <ChevronRight size={16} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-4 border-b border-border/50"
            onPress={() => router.push('/notes')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-orange-500/10 border border-orange-500/20">
                <FileEdit size={18} color="#ea580c" />
              </View>
              <Text className="text-xs font-black text-textPrimary">Sổ tay ghi chú cá nhân</Text>
            </View>
            <ChevronRight size={16} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-4 border-b border-border/50"
            onPress={() => router.push('/exam-history')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-purple-500/10 border border-purple-500/20">
                <History size={18} color="#9333ea" />
              </View>
              <Text className="text-xs font-black text-textPrimary">Lịch sử kiểm tra & thi thử</Text>
            </View>
            <ChevronRight size={16} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-4 border-b border-border/50"
            onPress={() => router.push('/community')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-teal-500/10 border border-teal-500/20">
                <MessageSquare size={18} color="#0d9488" />
              </View>
              <Text className="text-xs font-black text-textPrimary">Phòng chat cộng đồng</Text>
            </View>
            <ChevronRight size={16} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-4 border-b border-border/50"
            onPress={() => router.push('/wishlist')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-rose-500/10 border border-rose-500/20">
                <Heart size={18} color="#e11d48" />
              </View>
              <Text className="text-xs font-black text-textPrimary">Khóa học yêu thích</Text>
            </View>
            <ChevronRight size={16} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-4"
            onPress={() => router.push('/upgrade')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-amber-500/10 border border-amber-500/20">
                <Crown size={18} color="#f59e0b" />
              </View>
              <Text className="text-xs font-black text-textPrimary">Nâng cấp tài khoản VIP PRO</Text>
            </View>
            <View className="flex-row items-center gap-1 bg-amber-100/90 px-2.5 py-1 rounded-full border border-amber-300/70">
              <Text className="text-[10px] font-black text-amber-900">PRO</Text>
              <ArrowRight size={12} color="#f59e0b" />
            </View>
          </TouchableOpacity>
        </View>

        <View className="flex-row items-center justify-between mt-2.5 mb-3.5 px-1">
          <View className="flex-row items-center gap-2">
            <View className="w-1.5 h-4 bg-sky-500 rounded-full" />
            <Text className="text-sm font-black text-textPrimary tracking-wide">
              NHẬT KÝ TÍCH LŨY XP
            </Text>
          </View>
          <Text className="text-xs text-textTertiary font-semibold">Gần đây</Text>
        </View>

        <View className="bg-surface rounded-3xl border border-border/60 p-4 mb-5 shadow-xs">
          {xpLogs && xpLogs.length > 0 ? (
            xpLogs.slice(0, 5).map((log, idx) => {
              const reason = (log.reason as string) || (log.action as string) || (log.title as string) || 'Hoạt động học tập'
              const amount = Number(log.xp_amount || log.amount || log.xp || 10)
              const createdAt = log.created_at ? new Date(log.created_at as string).toLocaleDateString('vi-VN') : 'Hôm nay'
              return (
                <View
                  key={(log.id as string) || (log._id as string) || String(idx)}
                  className={`flex-row items-center justify-between py-2.5 ${idx !== 0 ? 'border-t border-border/50' : ''}`}
                >
                  <View className="flex-row items-center flex-1 mr-2">
                    <View className="w-8 h-8 rounded-2xl bg-amber-500/10 border border-amber-500/20 items-center justify-center mr-2.5">
                      <Zap size={14} color="#f59e0b" />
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
                  <Text className="text-xs font-black text-emerald-600">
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

        <View className="flex-row items-center justify-between mt-2.5 mb-3.5 px-1">
          <View className="flex-row items-center gap-2">
            <View className="w-1.5 h-4 bg-slate-500 rounded-full" />
            <Text className="text-sm font-black text-textPrimary tracking-wide">
              CÀI ĐẶT & HỆ THỐNG
            </Text>
          </View>
        </View>

        <View className="bg-surface rounded-3xl border border-border/60 mb-5 overflow-hidden shadow-xs">
          <TouchableOpacity
            className="flex-row items-center justify-between p-4 border-b border-border/50"
            onPress={() => router.push('/settings')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-slate-100 border border-slate-200">
                <Settings size={18} color={theme.colors.textPrimary} />
              </View>
              <Text className="text-xs font-black text-textPrimary">Cài đặt hệ thống</Text>
            </View>
            <ChevronRight size={16} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-4 border-b border-border/50"
            onPress={() => setShowPasswordModal(true)}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-amber-500/10 border border-amber-500/20">
                <Lock size={18} color="#d97706" />
              </View>
              <Text className="text-xs font-black text-textPrimary">Đổi mật khẩu</Text>
            </View>
            <ChevronRight size={16} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-4 border-b border-border/50"
            onPress={handleToggleLanguage}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-sky-500/10 border border-sky-500/20">
                <Globe size={18} color="#0284c7" />
              </View>
              <Text className="text-xs font-black text-textPrimary">Ngôn ngữ hiển thị</Text>
            </View>
            <View className="flex-row items-center">
              <Text className="text-xs font-bold text-textSecondary mr-1.5">{currentLang === 'vi' ? 'Tiếng Việt' : 'English'}</Text>
              <ChevronRight size={16} color={theme.colors.textTertiary} />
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
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-slate-100 border border-slate-200">
                <HelpCircle size={18} color={theme.colors.textSecondary} />
              </View>
              <Text className="text-xs font-black text-textPrimary">Trợ giúp & Hỗ trợ</Text>
            </View>
            <ChevronRight size={16} color={theme.colors.textTertiary} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          className="flex-row items-center justify-center bg-rose-50 border border-rose-200 py-4 rounded-2xl mb-5 shadow-xs"
          onPress={handleLogout}
          disabled={isLoading}
          activeOpacity={0.8}
        >
          {isLoading ? (
            <ActivityIndicator color={theme.colors.error} />
          ) : (
            <>
              <LogOut size={16} color="#e11d48" style={{ marginRight: 8 }} />
              <Text className="text-xs font-black text-rose-600">Đăng xuất khỏi tài khoản</Text>
            </>
          )}
        </TouchableOpacity>

        <Text className="text-[11px] text-textTertiary text-center mb-6">LingoSphere Mobile • Phiên bản 1.0.0 (Build 57)</Text>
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
