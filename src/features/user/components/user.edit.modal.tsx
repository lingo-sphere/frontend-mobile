// Modal chỉnh sửa thông tin cá nhân người dùng bao gồm họ tên và số điện thoại
import { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native'
import { useTranslation } from 'react-i18next'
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
  const { t } = useTranslation()
  const user = useAuthStore((state) => state.user)
  const setUser = useAuthStore((state) => state.setUser)

  const [fullName, setFullName] = useState(user?.full_name || '')
  const [phoneNumber, setPhoneNumber] = useState(user?.phone_number || '')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSave = async () => {
    if (!fullName.trim() || fullName.trim().length < 2) {
      showAlert({
        type: 'warning',
        title: t('modals.invalidNameTitle'),
        message: t('modals.invalidNameMessage'),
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
        message: t('modals.updateProfileSuccess'),
      })
      onClose()
    } catch {
      showToast({
        type: 'error',
        message: t('modals.updateProfileError'),
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AppModal
      visible={visible}
      onClose={onClose}
      title={t('modals.editInfoTitle')}
      subtitle={t('modals.editInfoSubtitle')}
      footer={
        <View className="flex-row gap-2.5">
          <TouchableOpacity
            className="flex-1 py-3 rounded-xl bg-surfaceSubtle items-center border border-border"
            onPress={onClose}
            disabled={isSubmitting}
            activeOpacity={0.7}
          >
            <Text className="text-xs font-bold text-textSecondary">{t('common.cancel')}</Text>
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
                <Text className="text-xs font-bold text-white">{t('common.saveChanges')}</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      }
    >
      <View className="gap-3.5 pb-1">
        <View className="gap-1.5">
          <Text className="text-xs font-bold text-textSecondary">{t('auth.fullName')}</Text>
          <View className="flex-row items-center bg-background border border-border rounded-xl px-3 h-11">
            <User size={18} color={theme.colors.textTertiary} />
            <TextInput
              className="flex-1 ml-2 text-xs font-semibold text-textPrimary"
              value={fullName}
              onChangeText={setFullName}
              placeholder={t('auth.fullNamePlaceholder')}
              placeholderTextColor={theme.colors.textTertiary}
            />
          </View>
        </View>

        <View className="gap-1.5">
          <Text className="text-xs font-bold text-textSecondary">{t('auth.phoneNumber')}</Text>
          <View className="flex-row items-center bg-background border border-border rounded-xl px-3 h-11">
            <Phone size={18} color={theme.colors.textTertiary} />
            <TextInput
              className="flex-1 ml-2 text-xs font-semibold text-textPrimary"
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              placeholder={t('auth.phoneNumberPlaceholder')}
              placeholderTextColor={theme.colors.textTertiary}
              keyboardType="phone-pad"
            />
          </View>
        </View>
      </View>
    </AppModal>
  )
}
