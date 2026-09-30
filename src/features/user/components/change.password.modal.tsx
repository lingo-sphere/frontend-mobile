// Hộp thoại đổi mật khẩu đăng nhập cho học viên trên ứng dụng di động
import { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native'
import { Lock, Eye, EyeOff, AlertCircle } from 'lucide-react-native'
import { authService } from '@/features/auth/services/auth.service'
import { theme } from '@/styles/theme'
import { AppModal } from '@/components/ui/modal/app.modal'
import { showToast } from '@/components/ui/feedback/feedback.service'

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
      showToast({
        type: 'success',
        message: 'Đổi mật khẩu thành công!',
      })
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
    <AppModal
      visible={visible}
      onClose={onClose}
      title="Đổi mật khẩu"
      subtitle="Thiết lập mật khẩu bảo mật cho tài khoản"
      footer={
        <View className="flex-row gap-2.5">
          <TouchableOpacity
            className="flex-1 py-3 rounded-xl bg-surfaceSubtle items-center border border-border"
            onPress={onClose}
            disabled={loading}
            activeOpacity={0.7}
          >
            <Text className="text-xs font-bold text-textSecondary">Hủy</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 py-3 rounded-xl bg-primary items-center justify-center shadow-xs"
            onPress={handleSubmit}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text className="text-xs font-bold text-white">Lưu thay đổi</Text>
            )}
          </TouchableOpacity>
        </View>
      }
    >
      <View className="gap-3.5 pb-1">
        {errorMessage && (
          <View className="flex-row items-center bg-errorSoft border border-error/20 rounded-xl p-3">
            <AlertCircle size={16} color={theme.colors.error} />
            <Text className="text-xs font-medium text-error ml-2 flex-1">{errorMessage}</Text>
          </View>
        )}

        <View className="gap-1.5">
          <Text className="text-xs font-bold text-textSecondary">Mật khẩu hiện tại</Text>
          <View className="flex-row items-center bg-background border border-border rounded-xl px-3.5 h-11">
            <Lock size={16} color={theme.colors.textTertiary} />
            <TextInput
              className="flex-1 ml-2 text-xs font-semibold text-textPrimary"
              placeholder="Nhập mật khẩu hiện tại"
              placeholderTextColor={theme.colors.textDisabled}
              secureTextEntry={!showOld}
              value={oldPassword}
              onChangeText={setOldPassword}
            />
            <TouchableOpacity onPress={() => setShowOld(!showOld)} activeOpacity={0.7}>
              {showOld ? (
                <EyeOff size={16} color={theme.colors.textTertiary} />
              ) : (
                <Eye size={16} color={theme.colors.textTertiary} />
              )}
            </TouchableOpacity>
          </View>
        </View>

        <View className="gap-1.5">
          <Text className="text-xs font-bold text-textSecondary">Mật khẩu mới</Text>
          <View className="flex-row items-center bg-background border border-border rounded-xl px-3.5 h-11">
            <Lock size={16} color={theme.colors.textTertiary} />
            <TextInput
              className="flex-1 ml-2 text-xs font-semibold text-textPrimary"
              placeholder="Tối thiểu 6 ký tự"
              placeholderTextColor={theme.colors.textDisabled}
              secureTextEntry={!showNew}
              value={newPassword}
              onChangeText={setNewPassword}
            />
            <TouchableOpacity onPress={() => setShowNew(!showNew)} activeOpacity={0.7}>
              {showNew ? (
                <EyeOff size={16} color={theme.colors.textTertiary} />
              ) : (
                <Eye size={16} color={theme.colors.textTertiary} />
              )}
            </TouchableOpacity>
          </View>
        </View>

        <View className="gap-1.5">
          <Text className="text-xs font-bold text-textSecondary">Xác nhận mật khẩu mới</Text>
          <View className="flex-row items-center bg-background border border-border rounded-xl px-3.5 h-11">
            <Lock size={16} color={theme.colors.textTertiary} />
            <TextInput
              className="flex-1 ml-2 text-xs font-semibold text-textPrimary"
              placeholder="Nhập lại mật khẩu mới"
              placeholderTextColor={theme.colors.textDisabled}
              secureTextEntry={!showConfirm}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
            />
            <TouchableOpacity onPress={() => setShowConfirm(!showConfirm)} activeOpacity={0.7}>
              {showConfirm ? (
                <EyeOff size={16} color={theme.colors.textTertiary} />
              ) : (
                <Eye size={16} color={theme.colors.textTertiary} />
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </AppModal>
  )
}
