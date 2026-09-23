// Màn hình Cài đặt hệ thống tùy chọn thông báo mục tiêu học tập và bảo mật tài khoản
import React, { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Switch,
  Alert,
  StyleSheet,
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
          <Text style={styles.headerTitle}>Cài đặt hệ thống</Text>
          <Text style={styles.headerSubtitle}>Tùy chỉnh trải nghiệm học tập của bạn</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.section}>
          <View style={styles.sectionTitleRow}>
            <Clock size={16} color={theme.colors.primary} />
            <Text style={styles.sectionTitle}>Mục tiêu học tập hàng ngày</Text>
          </View>
          <View style={styles.goalRow}>
            {[10, 20, 30, 45].map((mins) => (
              <TouchableOpacity
                key={mins}
                style={[
                  styles.goalChip,
                  dailyGoal === mins && styles.goalChipActive,
                ]}
                onPress={() => setDailyGoal(mins)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.goalChipText,
                    dailyGoal === mins && styles.goalChipTextActive,
                  ]}
                >
                  {mins} phút
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionTitleRow}>
            <Bell size={16} color={theme.colors.primary} />
            <Text style={styles.sectionTitle}>Thông báo & Nhắc nhở</Text>
          </View>
          <View style={styles.cardGroup}>
            <View style={styles.settingRow}>
              <View style={styles.rowTextWrap}>
                <Text style={styles.rowTitle}>Nhắc nhở học tập hàng ngày</Text>
                <Text style={styles.rowDesc}>Thông báo duy trì chuỗi Streak mỗi buổi tối</Text>
              </View>
              <Switch
                value={studyReminder}
                onValueChange={setStudyReminder}
                trackColor={{ false: theme.colors.borderLight, true: theme.colors.primary }}
              />
            </View>

            <View style={styles.settingRow}>
              <View style={styles.rowTextWrap}>
                <Text style={styles.rowTitle}>Thông báo bài kiểm tra & Sự kiện</Text>
                <Text style={styles.rowDesc}>Nhận tin tức khi có đề thi TOEIC mới</Text>
              </View>
              <Switch
                value={examNotification}
                onValueChange={setExamNotification}
                trackColor={{ false: theme.colors.borderLight, true: theme.colors.primary }}
              />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionTitleRow}>
            <Volume2 size={16} color={theme.colors.primary} />
            <Text style={styles.sectionTitle}>Âm thanh & Phát âm</Text>
          </View>
          <View style={styles.cardGroup}>
            <View style={styles.settingRow}>
              <View style={styles.rowTextWrap}>
                <Text style={styles.rowTitle}>Tự động phát âm từ vựng</Text>
                <Text style={styles.rowDesc}>Phát âm tiếng Anh ngay khi mở thẻ flashcard</Text>
              </View>
              <Switch
                value={autoPlayAudio}
                onValueChange={setAutoPlayAudio}
                trackColor={{ false: theme.colors.borderLight, true: theme.colors.primary }}
              />
            </View>

            <View style={styles.settingRow}>
              <View style={styles.rowTextWrap}>
                <Text style={styles.rowTitle}>Âm thanh hiệu ứng</Text>
                <Text style={styles.rowDesc}>Âm thanh vui nhộn khi trả lời đúng bài tập</Text>
              </View>
              <Switch
                value={soundEffects}
                onValueChange={setSoundEffects}
                trackColor={{ false: theme.colors.borderLight, true: theme.colors.primary }}
              />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionTitleRow}>
            <Shield size={16} color={theme.colors.primary} />
            <Text style={styles.sectionTitle}>Tài khoản & Bảo mật</Text>
          </View>
          <View style={styles.cardGroup}>
            <TouchableOpacity
              style={styles.clickableRow}
              onPress={() => setShowEditProfileModal(true)}
              activeOpacity={0.7}
            >
              <View style={styles.rowLeft}>
                <User size={18} color={theme.colors.textSecondary} />
                <Text style={styles.clickableRowText}>Chỉnh sửa thông tin cá nhân</Text>
              </View>
              <ChevronRight size={18} color={theme.colors.textTertiary} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.clickableRow}
              onPress={() => setShowPasswordModal(true)}
              activeOpacity={0.7}
            >
              <View style={styles.rowLeft}>
                <Lock size={18} color={theme.colors.textSecondary} />
                <Text style={styles.clickableRowText}>Đổi mật khẩu</Text>
              </View>
              <ChevronRight size={18} color={theme.colors.textTertiary} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.clickableRow, { borderBottomWidth: 0 }]}
              onPress={() =>
                Alert.alert(
                  'Hỗ trợ',
                  'Liên hệ đội ngũ hỗ trợ LingoSphere qua email: support@lingosphere.vn',
                )
              }
              activeOpacity={0.7}
            >
              <View style={styles.rowLeft}>
                <HelpCircle size={18} color={theme.colors.textSecondary} />
                <Text style={styles.clickableRowText}>Trung tâm trợ giúp</Text>
              </View>
              <ChevronRight size={18} color={theme.colors.textTertiary} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.appInfoSection}>
          <Info size={16} color={theme.colors.textTertiary} />
          <Text style={styles.appInfoText}>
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
  scrollContent: {
    padding: 16,
    gap: 20,
  },
  section: {
    gap: 10,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  goalRow: {
    flexDirection: 'row',
    gap: 10,
  },
  goalChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
  },
  goalChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  goalChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  goalChipTextActive: {
    color: '#FFF',
    fontWeight: '700',
  },
  cardGroup: {
    backgroundColor: theme.colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderLight,
  },
  rowTextWrap: {
    flex: 1,
    marginRight: 10,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  rowDesc: {
    fontSize: 11,
    color: theme.colors.textTertiary,
    marginTop: 2,
  },
  clickableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.borderLight,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  clickableRowText: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  appInfoSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 20,
  },
  appInfoText: {
    fontSize: 11,
    color: theme.colors.textTertiary,
  },
})
