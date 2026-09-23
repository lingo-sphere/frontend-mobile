// Modal chỉnh sửa thông tin cá nhân người dùng bao gồm họ tên và số điện thoại
import React, { useState } from 'react'
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native'
import { X, User, Phone, Check } from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { userService } from '@/features/user/services/user.service'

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
      Alert.alert('Họ tên không hợp lệ', 'Vui lòng nhập tối thiểu 2 ký tự cho họ tên.')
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

      Alert.alert('Thành công', 'Thông tin cá nhân đã được cập nhật.')
      onClose()
    } catch {
      Alert.alert('Lỗi', 'Không thể cập nhật thông tin. Vui lòng thử lại.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        className="flex-1 bg-black/50 justify-center items-center p-5"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View className="w-full max-w-[400px] bg-card rounded-2xl p-5 gap-4 border border-border">
          <View className="flex-row justify-between items-center mb-1">
            <Text className="text-[17px] font-bold text-textPrimary">Chỉnh sửa thông tin</Text>
            <TouchableOpacity onPress={onClose} className="w-8 h-8 rounded-full items-center justify-center" activeOpacity={0.7}>
              <X size={20} color={theme.colors.textTertiary} />
            </TouchableOpacity>
          </View>

          <View className="gap-1.5">
            <Text className="text-[13px] font-semibold text-textSecondary">Họ và tên</Text>
            <View className="flex-row items-center bg-background border border-border rounded-xl px-3 h-11">
              <User size={18} color={theme.colors.textTertiary} />
              <TextInput
                className="flex-1 ml-2 text-sm text-textPrimary"
                value={fullName}
                onChangeText={setFullName}
                placeholder="Nhập họ và tên của bạn"
                placeholderTextColor={theme.colors.textTertiary}
              />
            </View>
          </View>

          <View className="gap-1.5">
            <Text className="text-[13px] font-semibold text-textSecondary">Số điện thoại</Text>
            <View className="flex-row items-center bg-background border border-border rounded-xl px-3 h-11">
              <Phone size={18} color={theme.colors.textTertiary} />
              <TextInput
                className="flex-1 ml-2 text-sm text-textPrimary"
                value={phoneNumber}
                onChangeText={setPhoneNumber}
                placeholder="Nhập số điện thoại"
                placeholderTextColor={theme.colors.textTertiary}
                keyboardType="phone-pad"
              />
            </View>
          </View>

          <View className="flex-row gap-2.5 mt-1.5">
            <TouchableOpacity
              className="flex-1 py-3 rounded-xl bg-background items-center border border-border"
              onPress={onClose}
              disabled={isSubmitting}
              activeOpacity={0.7}
            >
              <Text className="text-sm font-semibold text-textSecondary">Hủy</Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="flex-1 flex-row py-3 rounded-xl bg-primary items-center justify-center"
              onPress={handleSave}
              disabled={isSubmitting}
              activeOpacity={0.8}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <>
                  <Check size={16} color="#FFF" style={{ marginRight: 6 }} />
                  <Text className="text-sm font-bold text-white">Lưu thay đổi</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}
