// Hộp thoại đổi mật khẩu đăng nhập cho học viên trên ứng dụng di động
import { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native'
import { useTranslation } from 'react-i18next'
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
  const { t } = useTranslation()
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
      setErrorMessage(t('modals.enterCurrentPassword'))
      return
    }
    if (!newPassword || newPassword.length < 6) {
      setErrorMessage(t('auth.passwordMinLength'))
      return
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage(t('modals.passwordMismatch'))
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
        message: t('modals.passwordChangedSuccess'),
      })
      setOldPassword('')
      setNewPassword('')
      setConfirmPassword('')
      onClose()
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : t('modals.changePasswordError'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AppModal
      visible={visible}
      onClose={onClose}
      title={t('modals.changePasswordTitle')}
      subtitle={t('modals.changePasswordSubtitle')}
      footer={
        <View className="flex-row gap-2.5">
          <TouchableOpacity
            className="flex-1 py-3 rounded-xl bg-surfaceSubtle items-center border border-border"
            onPress={onClose}
            disabled={loading}
            activeOpacity={0.7}
          >
            <Text className="text-xs font-bold text-textSecondary">{t('common.cancel')}</Text>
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
              <Text className="text-xs font-bold text-white">{t('common.saveChanges')}</Text>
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
          <Text className="text-xs font-bold text-textSecondary">{t('modals.currentPassword')}</Text>
          <View className="flex-row items-center bg-background border border-border rounded-xl px-3.5 h-11">
            <Lock size={16} color={theme.colors.textTertiary} />
            <TextInput
              className="flex-1 ml-2 text-xs font-semibold text-textPrimary"
              placeholder={t('modals.enterCurrentPassword')}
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
          <Text className="text-xs font-bold text-textSecondary">{t('modals.newPassword')}</Text>
          <View className="flex-row items-center bg-background border border-border rounded-xl px-3.5 h-11">
            <Lock size={16} color={theme.colors.textTertiary} />
            <TextInput
              className="flex-1 ml-2 text-xs font-semibold text-textPrimary"
              placeholder={t('auth.passwordPlaceholder')}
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
          <Text className="text-xs font-bold text-textSecondary">{t('modals.confirmNewPassword')}</Text>
          <View className="flex-row items-center bg-background border border-border rounded-xl px-3.5 h-11">
            <Lock size={16} color={theme.colors.textTertiary} />
            <TextInput
              className="flex-1 ml-2 text-xs font-semibold text-textPrimary"
              placeholder={t('auth.confirmPasswordPlaceholder')}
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
