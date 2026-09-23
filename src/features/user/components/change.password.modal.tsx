// Hộp thoại đổi mật khẩu đăng nhập cho học viên trên ứng dụng di động
import { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  Alert,
} from 'react-native'
import { Lock, Eye, EyeOff, X, AlertCircle } from 'lucide-react-native'
import { authService } from '@/features/auth/services/auth.service'
import { theme } from '@/styles/theme'

interface ChangePasswordModalProps {
  visible: boolean
  userId: string
  onClose: () => void
}

export function ChangePasswordModal({ visible, userId, onClose }: ChangePasswordModalProps) {
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showOld, setShowOld] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleSubmit = async () => {
    setErrorMessage(null)

    if (!oldPassword) {
      setErrorMessage('Vui lòng nhập mật khẩu hiện tại')
      return
    }
    if (!newPassword || newPassword.length < 6) {
      setErrorMessage('Mật khẩu mới phải có ít nhất 6 ký tự')
      return
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('Mật khẩu xác nhận không khớp')
      return
    }

    setLoading(true)
    try {
      await authService.changePassword(userId, {
        old_password: oldPassword,
        new_password: newPassword,
      })
      Alert.alert('Thành công', 'Đổi mật khẩu thành công!')
      setOldPassword('')
      setNewPassword('')
      setConfirmPassword('')
      onClose()
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Không thể đổi mật khẩu')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 bg-black/50 justify-center items-center p-6">
        <View className="w-full bg-surface rounded-2xl p-6 border border-border">
          <View className="flex-row justify-between items-center mb-4">
            <Text className="text-lg font-bold text-textPrimary">Đổi mật khẩu</Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <X size={20} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {errorMessage && (
            <View className="flex-row items-center bg-errorSoft rounded-md p-3 mb-4">
              <AlertCircle size={16} color={theme.colors.error} />
              <Text className="text-xs text-error ml-1.5 flex-1">{errorMessage}</Text>
            </View>
          )}

          <View className="mb-4">
            <Text className="text-[13px] font-semibold text-textPrimary mb-1">Mật khẩu hiện tại</Text>
            <View className="flex-row items-center bg-surfaceSubtle border border-border rounded-md px-4 h-11">
              <Lock size={18} color={theme.colors.textTertiary} className="mr-2" />
              <TextInput
                className="flex-1 text-sm text-textPrimary"
                placeholder="Nhập mật khẩu hiện tại"
                placeholderTextColor={theme.colors.textDisabled}
                secureTextEntry={!showOld}
                value={oldPassword}
                onChangeText={setOldPassword}
              />
              <TouchableOpacity onPress={() => setShowOld(!showOld)}>
                {showOld ? <EyeOff size={18} color={theme.colors.textTertiary} /> : <Eye size={18} color={theme.colors.textTertiary} />}
              </TouchableOpacity>
            </View>
          </View>

          <View className="mb-4">
            <Text className="text-[13px] font-semibold text-textPrimary mb-1">Mật khẩu mới</Text>
            <View className="flex-row items-center bg-surfaceSubtle border border-border rounded-md px-4 h-11">
              <Lock size={18} color={theme.colors.textTertiary} className="mr-2" />
              <TextInput
                className="flex-1 text-sm text-textPrimary"
                placeholder="Tối thiểu 6 ký tự"
                placeholderTextColor={theme.colors.textDisabled}
                secureTextEntry={!showNew}
                value={newPassword}
                onChangeText={setNewPassword}
              />
              <TouchableOpacity onPress={() => setShowNew(!showNew)}>
                {showNew ? <EyeOff size={18} color={theme.colors.textTertiary} /> : <Eye size={18} color={theme.colors.textTertiary} />}
              </TouchableOpacity>
            </View>
          </View>

          <View className="mb-4">
            <Text className="text-[13px] font-semibold text-textPrimary mb-1">Xác nhận mật khẩu mới</Text>
            <View className="flex-row items-center bg-surfaceSubtle border border-border rounded-md px-4 h-11">
              <Lock size={18} color={theme.colors.textTertiary} className="mr-2" />
              <TextInput
                className="flex-1 text-sm text-textPrimary"
                placeholder="Nhập lại mật khẩu mới"
                placeholderTextColor={theme.colors.textDisabled}
                secureTextEntry={!showConfirm}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
              />
              <TouchableOpacity onPress={() => setShowConfirm(!showConfirm)}>
                {showConfirm ? <EyeOff size={18} color={theme.colors.textTertiary} /> : <Eye size={18} color={theme.colors.textTertiary} />}
              </TouchableOpacity>
            </View>
          </View>

          <View className="flex-row justify-end gap-2.5 mt-2">
            <TouchableOpacity className="px-4 py-2.5 rounded-md bg-surfaceSubtle" onPress={onClose} disabled={loading}>
              <Text className="text-sm text-textSecondary font-semibold">Hủy</Text>
            </TouchableOpacity>
            <TouchableOpacity className="px-6 py-2.5 rounded-md bg-primary" onPress={handleSubmit} disabled={loading}>
              {loading ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text className="text-sm text-primaryForeground font-semibold">Lưu thay đổi</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  )
}
