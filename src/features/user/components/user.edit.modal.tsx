// Modal chỉnh sửa thông tin cá nhân người dùng kèm trình chọn ảnh đại diện phong cách Zalo
import { useEffect, useRef, useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from 'react-native'
import { Image as ExpoImage } from 'expo-image'
import { useTranslation } from 'react-i18next'
import { User, Phone, Check, Camera, Image as ImageIcon, Trash2 } from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { userService } from '@/features/user/services/user.service'
import { resolveMediaUrl } from '@/lib/media.utils'
import { AppModal } from '@/components/ui/modal/app.modal'
import { showToast } from '@/components/ui/feedback/feedback.service'
import {
  ZaloImagePickerModal,
  type SelectedPhoto,
} from '@/features/community/components/zalo.image.picker.modal'

const MAX_AVATAR_SIZE_BYTES = 5 * 1024 * 1024
const IOS_MODAL_TRANSITION_MS = 220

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
  const [bio, setBio] = useState(user?.bio || '')
  const [gender, setGender] = useState<string>(user?.gender || '')
  const [dateOfBirth, setDateOfBirth] = useState(
    user?.date_of_birth ? String(user.date_of_birth).slice(0, 10) : '',
  )
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || '')
  const [localPreviewUri, setLocalPreviewUri] = useState<string | null>(null)
  const [failedPreviewUri, setFailedPreviewUri] = useState<string | null>(null)
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isPickerSessionActive, setIsPickerSessionActive] = useState(false)
  const [isPickerVisible, setIsPickerVisible] = useState(false)

  const prevVisibleRef = useRef(false)
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const wasVisible = prevVisibleRef.current
    prevVisibleRef.current = visible

    if (visible && !wasVisible) {
      setFullName(user?.full_name || '')
      setPhoneNumber(user?.phone_number || '')
      setBio(user?.bio || '')
      setGender(user?.gender || '')
      setDateOfBirth(user?.date_of_birth ? String(user.date_of_birth).slice(0, 10) : '')
      setAvatarUrl(user?.avatar_url || '')
      setLocalPreviewUri(null)
      setFailedPreviewUri(null)
      setIsPickerSessionActive(false)
      setIsPickerVisible(false)
    } else if (!visible && wasVisible) {
      if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current)
      setIsPickerVisible(false)
      setIsPickerSessionActive(false)
    }
  }, [
    visible,
    user?.full_name,
    user?.phone_number,
    user?.bio,
    user?.gender,
    user?.date_of_birth,
    user?.avatar_url,
  ])

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current)
    }
  }, [])

  const openAvatarPicker = () => {
    if (isUploadingAvatar || isSubmitting) return
    if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current)

    setIsPickerSessionActive(true)
    const delay = Platform.OS === 'ios' ? IOS_MODAL_TRANSITION_MS : 0
    if (delay === 0) {
      setIsPickerVisible(true)
    } else {
      transitionTimerRef.current = setTimeout(() => {
        setIsPickerVisible(true)
      }, delay)
    }
  }

  const closeAvatarPicker = () => {
    if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current)

    setIsPickerVisible(false)
    const delay = Platform.OS === 'ios' ? IOS_MODAL_TRANSITION_MS : 0
    if (delay === 0) {
      setIsPickerSessionActive(false)
    } else {
      transitionTimerRef.current = setTimeout(() => {
        setIsPickerSessionActive(false)
      }, delay)
    }
  }

  const handleSelectPhotoFromPicker = async (photos: SelectedPhoto[]) => {
    const selected = photos[0]
    if (!selected) return

    if (selected.fileSize && selected.fileSize > MAX_AVATAR_SIZE_BYTES) {
      showToast({
        type: 'error',
        message: t('modals.avatarTooLarge'),
      })
      return
    }

    const previousPreview = localPreviewUri
    setLocalPreviewUri(selected.uri)
    setFailedPreviewUri(null)
    setIsUploadingAvatar(true)

    try {
      const storageKey = await userService.uploadAvatar(
        selected.uri,
        selected.mimeType || 'image/jpeg',
      )
      if (!storageKey) {
        throw new Error('EMPTY_STORAGE_KEY')
      }
      setAvatarUrl(storageKey)
    } catch {
      setLocalPreviewUri(previousPreview)
      showToast({
        type: 'error',
        message: t('modals.uploadAvatarError'),
      })
    } finally {
      setIsUploadingAvatar(false)
    }
  }

  const handleRemoveAvatar = () => {
    if (isUploadingAvatar || isSubmitting) return
    setLocalPreviewUri(null)
    setAvatarUrl('')
    setFailedPreviewUri(null)
  }

  const handleSave = async () => {
    if (isUploadingAvatar) return

    if (!fullName.trim() || fullName.trim().length < 2) {
      showToast({
        type: 'warning',
        title: t('modals.invalidNameTitle'),
        message: t('modals.invalidNameMessage'),
      })
      return
    }

    const dobTrimmed = dateOfBirth.trim()
    if (dobTrimmed && !/^\d{4}-\d{2}-\d{2}$/.test(dobTrimmed)) {
      showToast({
        type: 'warning',
        message: t('profile.dateOfBirthInvalid'),
      })
      return
    }

    try {
      setIsSubmitting(true)
      const updatedUser = await userService.updateProfile({
        full_name: fullName.trim(),
        phone_number: phoneNumber.trim() || undefined,
        bio: bio.trim(),
        gender: gender || undefined,
        date_of_birth: dobTrimmed || undefined,
        avatar_url: avatarUrl,
      })

      if (user) {
        setUser({
          ...user,
          full_name: updatedUser.full_name || fullName.trim(),
          phone_number: updatedUser.phone_number ?? (phoneNumber.trim() || undefined),
          bio: updatedUser.bio ?? bio.trim(),
          gender: updatedUser.gender ?? (gender || undefined),
          date_of_birth: updatedUser.date_of_birth ?? (dobTrimmed || undefined),
          avatar_url: updatedUser.avatar_url ?? avatarUrl,
        })
      }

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

  const resolvedPreviewUri = localPreviewUri || resolveMediaUrl(avatarUrl)
  const hasVisibleAvatar = Boolean(resolvedPreviewUri && failedPreviewUri !== resolvedPreviewUri)
  const isBusy = isUploadingAvatar || isSubmitting

  return (
    <>
      <AppModal
        visible={visible && !isPickerSessionActive}
        onClose={onClose}
        title={t('modals.editInfoTitle')}
        subtitle={t('modals.editInfoSubtitle')}
        footer={
          <View className="flex-row gap-2.5">
            <TouchableOpacity
              className="flex-1 py-3 rounded-xl bg-surfaceSubtle items-center border border-border"
              onPress={onClose}
              disabled={isBusy}
              activeOpacity={0.7}
            >
              <Text className="text-xs font-bold text-textSecondary">{t('common.cancel')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              className={`flex-1 flex-row py-3 rounded-xl bg-primary items-center justify-center shadow-xs ${
                isBusy ? 'opacity-60' : ''
              }`}
              onPress={handleSave}
              disabled={isBusy}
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
        <View className="gap-4 pb-1">
          <View className="items-center gap-3 pt-1">
            <TouchableOpacity
              onPress={openAvatarPicker}
              disabled={isBusy}
              activeOpacity={0.85}
              className="relative"
            >
              <View className="w-24 h-24 rounded-full bg-surfaceSubtle border-2 border-primary/40 items-center justify-center overflow-hidden shadow-xs">
                {hasVisibleAvatar ? (
                  <ExpoImage
                    source={{ uri: resolvedPreviewUri }}
                    style={{ width: '100%', height: '100%' }}
                    contentFit="cover"
                    transition={150}
                    cachePolicy="memory-disk"
                    onError={() => setFailedPreviewUri(resolvedPreviewUri)}
                  />
                ) : (
                  <User size={36} color={theme.colors.primary} />
                )}

                {isUploadingAvatar ? (
                  <View className="absolute inset-0 bg-slate-950/55 items-center justify-center">
                    <ActivityIndicator size="small" color="#ffffff" />
                  </View>
                ) : null}
              </View>

              <View className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-primary border-2 border-white items-center justify-center shadow-xs">
                <Camera size={14} color="#ffffff" />
              </View>
            </TouchableOpacity>

            {isUploadingAvatar ? (
              <View className="w-full flex-row items-center justify-center px-3.5 py-2 bg-surfaceSubtle border border-border/80 rounded-xl gap-2">
                <ActivityIndicator size="small" color={theme.colors.primary} />
                <Text className="text-xs text-primary font-bold">
                  {t('communityExtra.uploadingImageServer')}
                </Text>
              </View>
            ) : (
              <View className="flex-row items-center justify-center gap-2 flex-wrap">
                <TouchableOpacity
                  onPress={openAvatarPicker}
                  disabled={isBusy}
                  activeOpacity={0.75}
                  className="flex-row items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primarySoft border border-primary/25"
                >
                  <ImageIcon size={14} color={theme.colors.primary} />
                  <Text className="text-xs font-bold text-primary">
                    {t('modals.changeAvatar')}
                  </Text>
                </TouchableOpacity>

                {hasVisibleAvatar ? (
                  <TouchableOpacity
                    onPress={handleRemoveAvatar}
                    disabled={isBusy}
                    activeOpacity={0.75}
                    className="flex-row items-center gap-1 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200"
                  >
                    <Trash2 size={13} color={theme.colors.error} />
                    <Text className="text-xs font-bold text-rose-600">
                      {t('modals.removeAvatar')}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            )}
          </View>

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

          <View className="gap-1.5">
            <Text className="text-xs font-bold text-textSecondary">
              {t('profile.genderLabel', { defaultValue: 'Giới tính' })}
            </Text>
            <View className="flex-row gap-2">
              {(
                [
                  { value: 'MALE', label: t('profile.genderMale', { defaultValue: 'Nam' }) },
                  { value: 'FEMALE', label: t('profile.genderFemale', { defaultValue: 'Nữ' }) },
                  { value: 'OTHER', label: t('profile.genderOther', { defaultValue: 'Khác' }) },
                ] as const
              ).map((opt) => {
                const selected = gender === opt.value
                return (
                  <TouchableOpacity
                    key={opt.value}
                    onPress={() => setGender(opt.value)}
                    className={`flex-1 py-2.5 rounded-xl border items-center ${
                      selected ? 'bg-primarySoft border-primary' : 'bg-background border-border'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        selected ? 'text-primary' : 'text-textSecondary'
                      }`}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                )
              })}
            </View>
          </View>

          <View className="gap-1.5">
            <Text className="text-xs font-bold text-textSecondary">
              {t('profile.dateOfBirthLabel', { defaultValue: 'Ngày sinh (YYYY-MM-DD)' })}
            </Text>
            <View className="flex-row items-center bg-background border border-border rounded-xl px-3 h-11">
              <TextInput
                className="flex-1 text-xs font-semibold text-textPrimary"
                value={dateOfBirth}
                onChangeText={setDateOfBirth}
                placeholder="2002-08-15"
                placeholderTextColor={theme.colors.textTertiary}
              />
            </View>
          </View>

          <View className="gap-1.5">
            <Text className="text-xs font-bold text-textSecondary">
              {t('profile.bioLabel', { defaultValue: 'Giới thiệu bản thân' })}
            </Text>
            <TextInput
              className="bg-background border border-border rounded-xl px-3 py-2.5 text-xs font-medium text-textPrimary min-h-[76px]"
              value={bio}
              onChangeText={setBio}
              placeholder={t('profile.bioPlaceholder', {
                defaultValue: 'Mục tiêu học tập, ngành nghề hoặc sở thích...',
              })}
              placeholderTextColor={theme.colors.textTertiary}
              multiline
              textAlignVertical="top"
              maxLength={300}
            />
          </View>
        </View>
      </AppModal>

      <ZaloImagePickerModal
        visible={isPickerVisible}
        onClose={closeAvatarPicker}
        onSend={handleSelectPhotoFromPicker}
        maxSelection={1}
        isUploading={isUploadingAvatar}
        title={t('modals.chooseAvatarTitle')}
        confirmLabel={t('modals.chooseAvatarConfirm')}
        showHdToggle={false}
        maxFileSizeBytes={MAX_AVATAR_SIZE_BYTES}
        sizeLimitErrorMessage={t('modals.avatarTooLarge')}
      />
    </>
  )
}
