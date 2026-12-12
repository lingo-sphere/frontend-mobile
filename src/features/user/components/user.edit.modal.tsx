// Modal chỉnh sửa thông tin cá nhân người dùng kèm trình chọn ảnh đại diện phong cách Zalo
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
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
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg'
import {
  User,
  Phone,
  Check,
  Camera,
  Trash2,
  X,
  CalendarDays,
  Mars,
  Venus,
  Sparkles,
  PenLine,
  Cake,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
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

// Ngày sinh hiển thị dạng DD/MM/YYYY cho người Việt, lưu xuống API dạng ISO YYYY-MM-DD
function isoToDisplay(iso?: string | null): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''))
  return m ? `${m[3]}/${m[2]}/${m[1]}` : ''
}

function maskDateInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8)
  if (digits.length <= 2) return digits
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`
}

function displayToIso(display: string): string | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(display)
  if (!m) return null
  const [, dd, mm, yyyy] = m
  const date = new Date(Number(yyyy), Number(mm) - 1, Number(dd))
  const valid =
    date.getFullYear() === Number(yyyy) &&
    date.getMonth() === Number(mm) - 1 &&
    date.getDate() === Number(dd) &&
    date.getTime() <= Date.now() &&
    Number(yyyy) >= 1900
  return valid ? `${yyyy}-${mm}-${dd}` : null
}

function ageFromIso(iso: string | null): number | null {
  if (!iso) return null
  const [y, m, d] = iso.split('-').map(Number)
  const now = new Date()
  let age = now.getFullYear() - y
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age -= 1
  return age >= 0 && age < 130 ? age : null
}

const BIO_MAX = 300

interface UserEditModalProps {
  visible: boolean
  onClose: () => void
}

export function UserEditModal({ visible, onClose }: UserEditModalProps) {
  const { t } = useTranslation()
  const { colors, isDark } = useTheme()
  const user = useAuthStore((state) => state.user)
  const setUser = useAuthStore((state) => state.setUser)

  const [fullName, setFullName] = useState(user?.full_name || '')
  const [phoneNumber, setPhoneNumber] = useState(user?.phone_number || '')
  const [bio, setBio] = useState(user?.bio || '')
  const [gender, setGender] = useState<string>(user?.gender || '')
  const [dateOfBirth, setDateOfBirth] = useState(isoToDisplay(user?.date_of_birth))
  const [focusedField, setFocusedField] = useState<string | null>(null)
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
      setDateOfBirth(isoToDisplay(user?.date_of_birth))
      setFocusedField(null)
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

    const dobDisplay = dateOfBirth.trim()
    const dobTrimmed = dobDisplay ? displayToIso(dobDisplay) : ''
    if (dobTrimmed === null) {
      showToast({
        type: 'warning',
        message: t('profile.dateOfBirthDmyInvalid'),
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
  const dobIso = dateOfBirth.length === 10 ? displayToIso(dateOfBirth) : null
  const dobInvalid = dateOfBirth.length === 10 && !dobIso
  const age = ageFromIso(dobIso)
  const displayName = fullName.trim() || user?.full_name || t('auth.fullName')
  const initials = useMemo(
    () =>
      displayName
        .split(/\s+/)
        .filter(Boolean)
        .slice(-2)
        .map((w) => w[0]?.toUpperCase())
        .join(''),
    [displayName],
  )

  const genderOptions = [
    { value: 'MALE', label: t('profile.genderMale', { defaultValue: 'Nam' }), Icon: Mars, tint: '#3B82F6' },
    { value: 'FEMALE', label: t('profile.genderFemale', { defaultValue: 'Nữ' }), Icon: Venus, tint: '#EC4899' },
    { value: 'OTHER', label: t('profile.genderOther', { defaultValue: 'Khác' }), Icon: Sparkles, tint: '#8B5CF6' },
  ] as const

  const gradFrom = colors.primary
  const gradTo = isDark ? '#7C3AED' : '#8B5CF6'

  return (
    <>
      <AppModal
        visible={visible && !isPickerSessionActive}
        onClose={onClose}
        showCloseButton={false}
        footer={
          <View className="flex-row gap-2.5">
            <TouchableOpacity
              className="px-5 py-3.5 rounded-2xl items-center justify-center"
              onPress={onClose}
              disabled={isBusy}
              activeOpacity={0.6}
            >
              <Text className="text-[13px] font-bold text-textSecondary">{t('common.cancel')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              className={`flex-1 rounded-2xl overflow-hidden ${isBusy ? 'opacity-60' : ''}`}
              style={{
                shadowColor: gradFrom,
                shadowOffset: { width: 0, height: 6 },
                shadowOpacity: 0.35,
                shadowRadius: 12,
                elevation: 5,
              }}
              onPress={handleSave}
              disabled={isBusy}
              activeOpacity={0.85}
            >
              <Svg style={{ position: 'absolute', width: '100%', height: '100%' }}>
                <Defs>
                  <LinearGradient id="ueSaveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <Stop offset="0%" stopColor={gradFrom} />
                    <Stop offset="100%" stopColor={gradTo} />
                  </LinearGradient>
                </Defs>
                <Rect width="100%" height="100%" fill="url(#ueSaveGrad)" />
              </Svg>
              <View className="flex-row py-3.5 items-center justify-center">
                {isSubmitting ? (
                  <ActivityIndicator size="small" color={theme.colors.white} />
                ) : (
                  <>
                    <Check size={16} color={theme.colors.white} strokeWidth={2.75} style={{ marginRight: 6 }} />
                    <Text className="text-[13px] font-extrabold text-white">{t('common.saveChanges')}</Text>
                  </>
                )}
              </View>
            </TouchableOpacity>
          </View>
        }
      >
        {/* Hero: dải gradient + avatar nổi đè lên mép dưới */}
        <View style={{ marginHorizontal: -18, marginTop: -18 }}>
          <View className="h-[112px] overflow-hidden">
            <Svg style={{ position: 'absolute', width: '100%', height: '100%' }}>
              <Defs>
                <LinearGradient id="ueHeroGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <Stop offset="0%" stopColor={gradFrom} />
                  <Stop offset="100%" stopColor={gradTo} />
                </LinearGradient>
                <RadialGradient id="ueGlow" cx="50%" cy="50%" r="50%">
                  <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.35} />
                  <Stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Rect width="100%" height="100%" fill="url(#ueHeroGrad)" />
              <Circle cx="88%" cy="10%" r="70" fill="url(#ueGlow)" />
              <Circle cx="8%" cy="95%" r="54" fill="url(#ueGlow)" />
              <Circle cx="72%" cy="78%" r="5" fill="#FFFFFF" fillOpacity={0.35} />
              <Circle cx="22%" cy="28%" r="3" fill="#FFFFFF" fillOpacity={0.4} />
              <Circle cx="60%" cy="20%" r="2" fill="#FFFFFF" fillOpacity={0.5} />
            </Svg>

            <View className="flex-row items-start justify-between px-5 pt-4">
              <View className="flex-1 pr-3">
                <Text className="text-white text-[17px] font-black">{t('modals.editInfoTitle')}</Text>
                <Text className="text-white/75 text-[11px] font-medium mt-0.5" numberOfLines={1}>
                  {t('modals.editInfoSubtitle')}
                </Text>
              </View>
              <TouchableOpacity
                onPress={onClose}
                disabled={isBusy}
                className="w-8 h-8 rounded-full bg-white/20 border border-white/30 items-center justify-center"
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <X size={16} color="#FFFFFF" strokeWidth={2.5} />
              </TouchableOpacity>
            </View>
          </View>

          <View className="items-center -mt-12">
            <TouchableOpacity onPress={openAvatarPicker} disabled={isBusy} activeOpacity={0.85}>
              <View
                className="w-[100px] h-[100px] rounded-full bg-surface p-1"
                style={{
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 8 },
                  shadowOpacity: 0.18,
                  shadowRadius: 14,
                  elevation: 8,
                }}
              >
                <View className="flex-1 rounded-full overflow-hidden bg-primarySoft items-center justify-center">
                  {hasVisibleAvatar ? (
                    <ExpoImage
                      source={{ uri: resolvedPreviewUri }}
                      style={{ width: '100%', height: '100%' }}
                      contentFit="cover"
                      transition={150}
                      cachePolicy="memory-disk"
                      onError={() => setFailedPreviewUri(resolvedPreviewUri)}
                    />
                  ) : initials ? (
                    <Text className="text-[30px] font-black text-primary">{initials}</Text>
                  ) : (
                    <User size={38} color={colors.primary} />
                  )}
                  {isUploadingAvatar ? (
                    <View className="absolute inset-0 bg-slate-950/55 items-center justify-center">
                      <ActivityIndicator size="small" color="#ffffff" />
                    </View>
                  ) : null}
                </View>
              </View>
              <View
                className="absolute bottom-1 right-0 w-9 h-9 rounded-full items-center justify-center border-[3px] border-surface"
                style={{ backgroundColor: gradFrom }}
              >
                <Camera size={15} color="#ffffff" strokeWidth={2.4} />
              </View>
            </TouchableOpacity>

            <Text className="text-[16px] font-black text-textPrimary mt-2.5" numberOfLines={1}>
              {displayName}
            </Text>
            {user?.email ? (
              <Text className="text-[11px] text-textTertiary font-medium mt-0.5" numberOfLines={1}>
                {user.email}
              </Text>
            ) : null}

            <View className="flex-row items-center gap-2 mt-3">
              {isUploadingAvatar ? (
                <View className="flex-row items-center gap-2 px-3 py-1.5 rounded-full bg-primarySoft">
                  <ActivityIndicator size="small" color={colors.primary} />
                  <Text className="text-[11px] text-primary font-bold">
                    {t('communityExtra.uploadingImageServer')}
                  </Text>
                </View>
              ) : (
                <>
                  <TouchableOpacity
                    onPress={openAvatarPicker}
                    disabled={isBusy}
                    activeOpacity={0.7}
                    className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-full bg-primarySoft"
                  >
                    <Camera size={12} color={colors.primary} strokeWidth={2.5} />
                    <Text className="text-[11px] font-bold text-primary">{t('modals.changeAvatar')}</Text>
                  </TouchableOpacity>
                  {hasVisibleAvatar ? (
                    <TouchableOpacity
                      onPress={handleRemoveAvatar}
                      disabled={isBusy}
                      activeOpacity={0.7}
                      className="flex-row items-center gap-1 px-3 py-1.5 rounded-full bg-rose-500/10"
                    >
                      <Trash2 size={12} color={theme.colors.error} strokeWidth={2.5} />
                      <Text className="text-[11px] font-bold text-rose-500">{t('modals.removeAvatar')}</Text>
                    </TouchableOpacity>
                  ) : null}
                </>
              )}
            </View>
          </View>
        </View>

        <View className="gap-5 pt-5 pb-1">
          <View className="gap-3">
            <SectionLabel>{t('profile.editSectionBasic')}</SectionLabel>

            <FieldShell
              label={t('auth.fullName')}
              icon={<User size={16} color={focusedField === 'name' ? colors.primary : colors.textTertiary} />}
              focused={focusedField === 'name'}
              accent={colors.primary}
            >
              <TextInput
                className="flex-1 text-[13px] font-semibold text-textPrimary py-0"
                value={fullName}
                onChangeText={setFullName}
                onFocus={() => setFocusedField('name')}
                onBlur={() => setFocusedField(null)}
                placeholder={t('auth.fullNamePlaceholder')}
                placeholderTextColor={colors.textTertiary}
                maxLength={80}
              />
            </FieldShell>

            <FieldShell
              label={t('auth.phoneNumber')}
              icon={<Phone size={16} color={focusedField === 'phone' ? colors.primary : colors.textTertiary} />}
              focused={focusedField === 'phone'}
              accent={colors.primary}
            >
              <TextInput
                className="flex-1 text-[13px] font-semibold text-textPrimary py-0"
                value={phoneNumber}
                onChangeText={setPhoneNumber}
                onFocus={() => setFocusedField('phone')}
                onBlur={() => setFocusedField(null)}
                placeholder={t('auth.phoneNumberPlaceholder')}
                placeholderTextColor={colors.textTertiary}
                keyboardType="phone-pad"
                maxLength={15}
              />
            </FieldShell>

            <FieldShell
              label={t('profile.dateOfBirthShort')}
              icon={
                <CalendarDays
                  size={16}
                  color={dobInvalid ? theme.colors.error : focusedField === 'dob' ? colors.primary : colors.textTertiary}
                />
              }
              focused={focusedField === 'dob'}
              error={dobInvalid}
              accent={colors.primary}
              trailing={
                age !== null ? (
                  <View className="flex-row items-center gap-1 px-2 py-1 rounded-full bg-amber-500/15">
                    <Cake size={11} color="#F59E0B" />
                    <Text className="text-[10.5px] font-extrabold text-amber-500">
                      {t('profile.ageYears', { count: age })}
                    </Text>
                  </View>
                ) : null
              }
            >
              <TextInput
                className="flex-1 text-[13px] font-semibold text-textPrimary py-0"
                style={{ fontVariant: ['tabular-nums'], letterSpacing: 0.5 }}
                value={dateOfBirth}
                onChangeText={(v) => setDateOfBirth(maskDateInput(v))}
                onFocus={() => setFocusedField('dob')}
                onBlur={() => setFocusedField(null)}
                placeholder="DD/MM/YYYY"
                placeholderTextColor={colors.textTertiary}
                keyboardType="number-pad"
                maxLength={10}
              />
            </FieldShell>

            <View className="gap-1.5">
              <Text className="text-[11px] font-bold text-textSecondary ml-1">
                {t('profile.genderLabel', { defaultValue: 'Giới tính' })}
              </Text>
              <View className="flex-row gap-1 p-1 rounded-2xl bg-surfaceSubtle border border-border/70">
                {genderOptions.map(({ value, label, Icon, tint }) => {
                  const selected = gender === value
                  return (
                    <TouchableOpacity
                      key={value}
                      onPress={() => setGender(selected ? '' : value)}
                      activeOpacity={0.75}
                      className={`flex-1 flex-row items-center justify-center gap-1.5 py-2.5 rounded-xl ${
                        selected ? 'bg-surface' : ''
                      }`}
                      style={
                        selected
                          ? {
                              shadowColor: '#000',
                              shadowOffset: { width: 0, height: 2 },
                              shadowOpacity: 0.08,
                              shadowRadius: 6,
                              elevation: 2,
                            }
                          : undefined
                      }
                    >
                      <Icon size={14} color={selected ? tint : colors.textTertiary} strokeWidth={2.5} />
                      <Text
                        className={`text-xs font-bold ${selected ? 'text-textPrimary' : 'text-textTertiary'}`}
                      >
                        {label}
                      </Text>
                    </TouchableOpacity>
                  )
                })}
              </View>
            </View>
          </View>

          <View className="gap-3">
            <SectionLabel>{t('profile.editSectionAbout')}</SectionLabel>
            <View
              className={`rounded-2xl border px-3.5 pt-3 pb-2 ${
                focusedField === 'bio' ? 'bg-surface' : 'bg-surfaceSubtle border-border/70'
              }`}
              style={focusedField === 'bio' ? { borderColor: colors.primary, borderWidth: 1.5 } : undefined}
            >
              <View className="flex-row items-center gap-1.5 mb-1.5">
                <PenLine size={13} color={focusedField === 'bio' ? colors.primary : colors.textTertiary} />
                <Text className="text-[11px] font-bold text-textSecondary">
                  {t('profile.bioLabel', { defaultValue: 'Giới thiệu bản thân' })}
                </Text>
              </View>
              <TextInput
                className="text-[13px] font-medium text-textPrimary min-h-[72px] py-0"
                value={bio}
                onChangeText={setBio}
                onFocus={() => setFocusedField('bio')}
                onBlur={() => setFocusedField(null)}
                placeholder={t('profile.bioPlaceholder', {
                  defaultValue: 'Mục tiêu học tập, ngành nghề hoặc sở thích...',
                })}
                placeholderTextColor={colors.textTertiary}
                multiline
                textAlignVertical="top"
                maxLength={BIO_MAX}
              />
              <Text
                className={`text-[10px] font-bold text-right mt-1 ${
                  bio.length >= BIO_MAX ? 'text-rose-500' : 'text-textTertiary'
                }`}
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {bio.length}/{BIO_MAX}
              </Text>
            </View>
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

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <View className="flex-row items-center gap-2">
      <Text className="text-[10.5px] font-black text-textTertiary uppercase tracking-[1.2px]">{children}</Text>
      <View className="flex-1 h-px bg-border/70" />
    </View>
  )
}

// Ô nhập dạng "floating label": nhãn nhỏ nằm trong ô, viền đổi màu khi focus/lỗi
function FieldShell({
  label,
  icon,
  focused,
  error,
  accent,
  trailing,
  children,
}: {
  label: string
  icon: ReactNode
  focused: boolean
  error?: boolean
  accent: string
  trailing?: ReactNode
  children: ReactNode
}) {
  const borderColor = error ? theme.colors.error : focused ? accent : undefined
  return (
    <View
      className={`flex-row items-center gap-3 rounded-2xl border px-3 py-2 ${
        focused ? 'bg-surface' : 'bg-surfaceSubtle border-border/70'
      }`}
      style={borderColor ? { borderColor, borderWidth: 1.5 } : undefined}
    >
      <View
        className={`w-9 h-9 rounded-xl items-center justify-center ${focused ? 'bg-primarySoft' : 'bg-surface'}`}
      >
        {icon}
      </View>
      <View className="flex-1">
        <Text
          className={`text-[10.5px] font-bold mb-0.5 ${error ? 'text-rose-500' : focused ? 'text-primary' : 'text-textTertiary'}`}
        >
          {label}
        </Text>
        <View className="flex-row items-center">{children}</View>
      </View>
      {trailing}
    </View>
  )
}
