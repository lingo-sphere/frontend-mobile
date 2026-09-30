// Màn hình Cài đặt hệ thống tùy chọn thông báo mục tiêu học tập và bảo mật tài khoản
import React, { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Switch,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
  ArrowLeft,
  Bell,
  Clock,
  Volume2,
  Lock,
  User,
  Shield,
  HelpCircle,
  ChevronRight,
  Info,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { ChangePasswordModal } from '@/features/user/components/change.password.modal'
import { showAlert } from '@/components/ui/feedback/feedback.service'
import { UserEditModal } from '@/features/user/components/user.edit.modal'

export default function SettingsScreen() {
  const user = useAuthStore((state) => state.user)

  const [dailyGoal, setDailyGoal] = useState<number>(20)
  const [studyReminder, setStudyReminder] = useState<boolean>(true)
  const [examNotification, setExamNotification] = useState<boolean>(true)
  const [autoPlayAudio, setAutoPlayAudio] = useState<boolean>(true)
  const [soundEffects, setSoundEffects] = useState<boolean>(true)

  const [showPasswordModal, setShowPasswordModal] = useState<boolean>(false)
  const [showEditProfileModal, setShowEditProfileModal] = useState<boolean>(false)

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
          <Text className="text-base font-black text-textPrimary">Cài đặt hệ thống</Text>
          <Text className="text-[11px] text-textTertiary font-medium">Tùy chỉnh trải nghiệm học tập của bạn</Text>
        </View>
        <View className="w-9" />
      </View>

      <ScrollView contentContainerClassName="p-4 gap-4 pb-12" showsVerticalScrollIndicator={false}>
        <View className="gap-2.5">
          <View className="flex-row items-center gap-1.5 px-1">
            <Clock size={15} color={theme.colors.primary} />
            <Text className="text-xs font-extrabold text-textPrimary uppercase tracking-wide">Mục tiêu học tập hàng ngày</Text>
          </View>
          <View className="flex-row gap-2">
            {[10, 20, 30, 45].map((mins) => (
              <TouchableOpacity
                key={mins}
                className={`flex-1 py-2.5 rounded-2xl border items-center shadow-sm ${
                  dailyGoal === mins ? 'bg-primary border-primary' : 'bg-surface border-border/80'
                }`}
                onPress={() => setDailyGoal(mins)}
                activeOpacity={0.7}
              >
                <Text
                  className={`text-xs ${
                    dailyGoal === mins ? 'text-primaryForeground font-black' : 'font-semibold text-textSecondary'
                  }`}
                >
                  {mins} phút
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View className="gap-2.5">
          <View className="flex-row items-center gap-1.5 px-1">
            <Bell size={15} color={theme.colors.primary} />
            <Text className="text-xs font-extrabold text-textPrimary uppercase tracking-wide">Thông báo & Nhắc nhở</Text>
          </View>
          <View className="bg-surface rounded-3xl border border-border/80 shadow-sm overflow-hidden">
            <View className="flex-row justify-between items-center px-4 py-3.5 border-b border-border/60">
              <View className="flex-1 mr-2.5">
                <Text className="text-xs font-bold text-textPrimary">Nhắc nhở học tập hàng ngày</Text>
                <Text className="text-[11px] text-textTertiary mt-0.5">Thông báo duy trì chuỗi Streak mỗi buổi tối</Text>
              </View>
              <Switch
                value={studyReminder}
                onValueChange={setStudyReminder}
                trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
              />
            </View>

            <View className="flex-row justify-between items-center px-4 py-3.5">
              <View className="flex-1 mr-2.5">
                <Text className="text-xs font-bold text-textPrimary">Thông báo bài kiểm tra & Sự kiện</Text>
                <Text className="text-[11px] text-textTertiary mt-0.5">Nhận tin tức khi có đề thi TOEIC mới</Text>
              </View>
              <Switch
                value={examNotification}
                onValueChange={setExamNotification}
                trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
              />
            </View>
          </View>
        </View>

        <View className="gap-2.5">
          <View className="flex-row items-center gap-1.5 px-1">
            <Volume2 size={15} color={theme.colors.primary} />
            <Text className="text-xs font-extrabold text-textPrimary uppercase tracking-wide">Âm thanh & Phát âm</Text>
          </View>
          <View className="bg-surface rounded-3xl border border-border/80 shadow-sm overflow-hidden">
            <View className="flex-row justify-between items-center px-4 py-3.5 border-b border-border/60">
              <View className="flex-1 mr-2.5">
                <Text className="text-xs font-bold text-textPrimary">Tự động phát âm từ vựng</Text>
                <Text className="text-[11px] text-textTertiary mt-0.5">Phát âm tiếng Anh ngay khi mở thẻ flashcard</Text>
              </View>
              <Switch
                value={autoPlayAudio}
                onValueChange={setAutoPlayAudio}
                trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
              />
            </View>

            <View className="flex-row justify-between items-center px-4 py-3.5">
              <View className="flex-1 mr-2.5">
                <Text className="text-xs font-bold text-textPrimary">Âm thanh hiệu ứng</Text>
                <Text className="text-[11px] text-textTertiary mt-0.5">Âm thanh vui nhộn khi trả lời đúng bài tập</Text>
              </View>
              <Switch
                value={soundEffects}
                onValueChange={setSoundEffects}
                trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
              />
            </View>
          </View>
        </View>

        <View className="gap-2.5">
          <View className="flex-row items-center gap-1.5 px-1">
            <Shield size={15} color={theme.colors.primary} />
            <Text className="text-xs font-extrabold text-textPrimary uppercase tracking-wide">Tài khoản & Bảo mật</Text>
          </View>
          <View className="bg-surface rounded-3xl border border-border/80 shadow-sm overflow-hidden">
            <TouchableOpacity
              className="flex-row justify-between items-center px-4 py-3.5 border-b border-border/60"
              onPress={() => setShowEditProfileModal(true)}
              activeOpacity={0.7}
            >
              <View className="flex-row items-center gap-2.5">
                <User size={16} color={theme.colors.textSecondary} />
                <Text className="text-xs font-bold text-textPrimary">Chỉnh sửa thông tin cá nhân</Text>
              </View>
              <ChevronRight size={16} color={theme.colors.textTertiary} />
            </TouchableOpacity>

            <TouchableOpacity
              className="flex-row justify-between items-center px-4 py-3.5 border-b border-border/60"
              onPress={() => setShowPasswordModal(true)}
              activeOpacity={0.7}
            >
              <View className="flex-row items-center gap-2.5">
                <Lock size={16} color={theme.colors.textSecondary} />
                <Text className="text-xs font-bold text-textPrimary">Đổi mật khẩu</Text>
              </View>
              <ChevronRight size={16} color={theme.colors.textTertiary} />
            </TouchableOpacity>

            <TouchableOpacity
              className="flex-row justify-between items-center px-4 py-3.5"
              onPress={() =>
                showAlert({
                  title: 'Trung tâm trợ giúp',
                  message: 'Liên hệ đội ngũ hỗ trợ LingoSphere qua email: support@lingosphere.vn',
                  type: 'info',
                })
              }
              activeOpacity={0.7}
            >
              <View className="flex-row items-center gap-2.5">
                <HelpCircle size={16} color={theme.colors.textSecondary} />
                <Text className="text-xs font-bold text-textPrimary">Trung tâm trợ giúp</Text>
              </View>
              <ChevronRight size={16} color={theme.colors.textTertiary} />
            </TouchableOpacity>
          </View>
        </View>

        <View className="flex-row items-center justify-center gap-1.5 py-4">
          <Info size={14} color={theme.colors.textTertiary} />
          <Text className="text-[11px] text-textTertiary font-medium">
            LingoSphere Mobile • v1.0.0 • Nền tảng học tiếng Anh chuẩn quốc tế
          </Text>
        </View>
      </ScrollView>

      {user && (
        <ChangePasswordModal
          visible={showPasswordModal}
          userId={user.user_id}
          onClose={() => setShowPasswordModal(false)}
        />
      )}

      <UserEditModal
        visible={showEditProfileModal}
        onClose={() => setShowEditProfileModal(false)}
      />
    </SafeAreaView>
  )
}
