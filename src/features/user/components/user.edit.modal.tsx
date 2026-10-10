// Modal chỉnh sửa thông tin cá nhân người dùng bao gồm họ tên và số điện thoại
import React, { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native'
import { User, Phone, Check } from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { userService } from '@/features/user/services/user.service'
import { AppModal } from '@/components/ui/modal/app.modal'
import { showToast, showAlert } from '@/components/ui/feedback/feedback.service'

interface UserEditModalProps {
  visible: boolean
  onClose: () => void
}

export function UserEditModal({ visible, onClose }: UserEditModalProps) {
  const user = useAuthStore((state) => state.user)
  const setUser = useAuthStore((state) => state.setUser)

  const [fullName, setFullName] = useState(user?.full_name || '')
  const [phoneNumber, setPhoneNumber] = useState(user?.phone_number || '')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSave = async () => {
    if (!fullName.trim() || fullName.trim().length < 2) {
      showAlert({
        type: 'warning',
        title: 'Họ tên không hợp lệ',
        message: 'Vui lòng nhập tối thiểu 2 ký tự cho họ tên.',
      })
      return
    }

    try {
      setIsSubmitting(true)
      const updatedUser = await userService.updateProfile({
        full_name: fullName.trim(),
        phone_number: phoneNumber.trim() || undefined,
      })

      if (user) {
        setUser({
          ...user,
          full_name: updatedUser.full_name || fullName.trim(),
          phone_number: updatedUser.phone_number || phoneNumber.trim(),
        })
      }

      showToast({
        type: 'success',
        message: 'Thông tin cá nhân đã được cập nhật thành công.',
      })
      onClose()
    } catch {
      showToast({
        type: 'error',
        message: 'Không thể cập nhật thông tin. Vui lòng thử lại.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AppModal
      visible={visible}
      onClose={onClose}
      title="Chỉnh sửa thông tin"
      subtitle="Cập nhật thông tin cá nhân tài khoản học viên"
      footer={
        <View className="flex-row gap-2.5">
          <TouchableOpacity
            className="flex-1 py-3 rounded-xl bg-surfaceSubtle items-center border border-border"
            onPress={onClose}
            disabled={isSubmitting}
            activeOpacity={0.7}
          >
            <Text className="text-xs font-bold text-textSecondary">Hủy</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 flex-row py-3 rounded-xl bg-primary items-center justify-center shadow-xs"
            onPress={handleSave}
            disabled={isSubmitting}
            activeOpacity={0.85}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color={theme.colors.white} />
            ) : (
              <>
                <Check size={15} color={theme.colors.white} style={{ marginRight: 6 }} />
                <Text className="text-xs font-bold text-white">Lưu thay đổi</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      }
    >
      <View className="gap-3.5 pb-1">
        <View className="gap-1.5">
          <Text className="text-xs font-bold text-textSecondary">Họ và tên</Text>
          <View className="flex-row items-center bg-background border border-border rounded-xl px-3 h-11">
            <User size={18} color={theme.colors.textTertiary} />
            <TextInput
              className="flex-1 ml-2 text-xs font-semibold text-textPrimary"
              value={fullName}
              onChangeText={setFullName}
              placeholder="Nhập họ và tên của bạn"
              placeholderTextColor={theme.colors.textTertiary}
            />
          </View>
        </View>

        <View className="gap-1.5">
          <Text className="text-xs font-bold text-textSecondary">Số điện thoại</Text>
          <View className="flex-row items-center bg-background border border-border rounded-xl px-3 h-11">
            <Phone size={18} color={theme.colors.textTertiary} />
            <TextInput
              className="flex-1 ml-2 text-xs font-semibold text-textPrimary"
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              placeholder="Nhập số điện thoại"
              placeholderTextColor={theme.colors.textTertiary}
              keyboardType="phone-pad"
            />
          </View>
        </View>
      </View>
    </AppModal>
  )
}
