// Màn hình Hồ sơ học viên tối giản chuẩn Native: gộp chỉ số Streak/Đầu vào/Mục tiêu, bỏ trùng lặp và bỏ hộp icon cầu vồng
import { useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native'
import { Image as ExpoImage } from 'expo-image'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import {
  User as UserIcon,
  Crown,
  Globe,
  ChevronRight,
  HelpCircle,
  Award,
  Settings,
  Lock,
  TrendingUp,
  FileEdit,
  History,
  Heart,
  Moon,
  Sun,
  type LucideIcon,
} from 'lucide-react-native'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { changeLanguage } from '@/i18n/i18n.config'
import { getAppVersion } from '@/lib/app.version'
import { useTheme } from '@/contexts/theme.context'
import { UserEditModal } from '@/features/user/components/user.edit.modal'
import { UserAccountActions } from '@/features/user/components/user.account.actions'
import { UserScoreEditModal } from '@/features/user/components/user.score.edit.modal'
import { ChangePasswordModal } from '@/features/user/components/change.password.modal'
import { useMyAchievementsQuery } from '@/features/user/hooks/use.user.query'
import { resolveMediaUrl } from '@/lib/media.utils'
import { useFloatingActionsStore } from '@/stores/floating.actions.store'
import { AnimatedSwitch } from '@/components/ui/motion/animated.switch'

interface ProfileRowProps {
  icon: LucideIcon
  label: string
  subtitle?: string
  badge?: string
  isLast?: boolean
  onPress: () => void
}

function ProfileMenuRow({ icon: Icon, label, subtitle, badge, isLast = false, onPress }: ProfileRowProps) {
  const { colors } = useTheme()
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.72}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 15,
        paddingVertical: 13,
        gap: 12,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }}>
        <Icon size={18} color={colors.textSecondary} strokeWidth={1.85} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }} numberOfLines={1}>
            {label}
          </Text>
          {subtitle ? (
            <Text style={{ fontSize: 11.5, color: colors.textTertiary, marginTop: 1 }} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {badge ? (
          <View
            style={{
              backgroundColor: colors.surfaceSubtle,
              paddingHorizontal: 6,
              paddingVertical: 2,
              borderRadius: 6,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <Text style={{ fontSize: 10, fontWeight: '800', color: colors.textSecondary }}>{badge}</Text>
          </View>
        ) : null}
        <ChevronRight size={16} color={colors.textTertiary} strokeWidth={2} />
      </View>
      {!isLast ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: 45,
            right: 0,
            bottom: 0,
            height: 1,
            backgroundColor: colors.borderLight,
          }}
        />
      ) : null}
    </TouchableOpacity>
  )
}

export default function ProfileScreen() {
  const router = useRouter()
  const { t, i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors, isDark, setTheme } = useTheme()
  const user = useAuthStore((s) => s.user)
  const checkAuth = useAuthStore((s) => s.checkAuth)
  const avatarUri = resolveMediaUrl(user?.avatar_url)

  const [failedAvatarUri, setFailedAvatarUri] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showScoreModal, setShowScoreModal] = useState(false)
  const [showPasswordModal, setShowPasswordModal] = useState(false)

  const { data: achievements, refetch: refetchAchievements } = useMyAchievementsQuery()

  const onRefresh = async () => {
    setRefreshing(true)
    useFloatingActionsStore.getState().restoreAll()
    await Promise.all([checkAuth(), refetchAchievements()])
    setRefreshing(false)
  }

  const isEnglish = Boolean(i18n.language && i18n.language.startsWith('en'))

  const handleToggleLanguage = async (nextIsEnglish?: boolean) => {
    const targetIsEnglish = typeof nextIsEnglish === 'boolean' ? nextIsEnglish : !isEnglish
    await changeLanguage(targetIsEnglish ? 'en' : 'vi')
  }

  const isPremium = Boolean(user?.is_premium)
  const is4SkillsTarget = user?.placement_skills_type === '4SKILLS'
  const rawActiveTarget = is4SkillsTarget
    ? user?.target_toeic_4skills_score ?? user?.target_toeic_score ?? 0
    : user?.target_toeic_2skills_score ?? user?.target_toeic_score ?? 0
  const targetScore = rawActiveTarget > 0 ? rawActiveTarget : null

  const cardSurface = {
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderCurve: 'continuous' as const,
    borderWidth: 1,
    borderColor: isDark ? colors.border : '#E6EAF2',
    overflow: 'hidden' as const,
  }

  const speakingScore = user?.placement_speaking_score ?? user?.placement_4skills_speaking_score
  const writingScore = user?.placement_writing_score ?? user?.placement_4skills_writing_score
  const placementParts: string[] = []
  if (user?.placement_listening_score != null) {
    placementParts.push(`${isVi ? 'Nghe' : 'L'} ${user.placement_listening_score}`)
  }
  if (user?.placement_reading_score != null) {
    placementParts.push(`${isVi ? 'Đọc' : 'R'} ${user.placement_reading_score}`)
  }
  if (speakingScore != null) {
    placementParts.push(`${isVi ? 'Nói' : 'S'} ${speakingScore}`)
  }
  if (writingScore != null) {
    placementParts.push(`${isVi ? 'Viết' : 'W'} ${writingScore}`)
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 14, paddingBottom: 30, gap: 18 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      >
        <View style={cardSurface}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: 16,
              gap: 12,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, minWidth: 0, gap: 13 }}>
              <TouchableOpacity onPress={() => setShowEditModal(true)} activeOpacity={0.82}>
                <View
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 28,
                    backgroundColor: colors.primarySoft,
                    borderWidth: 1,
                    borderColor: colors.border,
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                  }}
                >
                  {avatarUri && failedAvatarUri !== avatarUri ? (
                    <ExpoImage
                      source={{ uri: avatarUri }}
                      style={{ width: '100%', height: '100%' }}
                      contentFit="cover"
                      onError={() => setFailedAvatarUri(avatarUri)}
                    />
                  ) : (
                    <UserIcon size={24} color={colors.primary} strokeWidth={1.9} />
                  )}
                </View>
              </TouchableOpacity>

              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text
                    style={{
                      fontSize: 17,
                      fontWeight: '800',
                      color: colors.textPrimary,
                      letterSpacing: -0.25,
                      flexShrink: 1,
                    }}
                    numberOfLines={1}
                  >
                    {user?.full_name || t('profile.defaultLearnerName')}
                  </Text>
                  {isPremium ? (
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 3,
                        backgroundColor: '#FEF3C7',
                        paddingHorizontal: 6,
                        paddingVertical: 2,
                        borderRadius: 6,
                      }}
                    >
                      <Crown size={10} color="#B45309" strokeWidth={2.4} />
                      <Text style={{ fontSize: 10, fontWeight: '900', color: '#92400E' }}>VIP</Text>
                    </View>
                  ) : null}
                </View>

                <Text
                  style={{ fontSize: 12.5, color: colors.textSecondary, marginTop: 2 }}
                  numberOfLines={1}
                >
                  {user?.email || 'learner@lingosphere.vn'}
                </Text>

                {user?.bio ? (
                  <Text
                    style={{ fontSize: 12, color: colors.textTertiary, marginTop: 3, lineHeight: 16.5 }}
                    numberOfLines={2}
                  >
                    {user.bio}
                  </Text>
                ) : null}
              </View>
            </View>

            <TouchableOpacity
              onPress={() => setShowEditModal(true)}
              activeOpacity={0.75}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 7,
                borderRadius: 10,
                borderCurve: 'continuous',
                backgroundColor: colors.surfaceSubtle,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>
                {isVi ? 'Sửa' : 'Edit'}
              </Text>
            </TouchableOpacity>
          </View>

          {!isPremium ? (
            <TouchableOpacity
              onPress={() => router.push('/upgrade')}
              activeOpacity={0.82}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 16,
                paddingVertical: 11,
                backgroundColor: isDark ? '#171C36' : '#18181B',
                gap: 10,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
                <Crown size={15} color="#FBBF24" strokeWidth={2.2} />
                <Text
                  style={{ fontSize: 12.5, fontWeight: '700', color: '#F8FAFC', flexShrink: 1 }}
                  numberOfLines={1}
                >
                  {isVi ? 'Nâng cấp VIP mở khóa không giới hạn' : 'Upgrade to VIP for unlimited access'}
                </Text>
              </View>
              <ChevronRight size={15} color="#FDE68A" />
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={cardSurface}>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14 }}>
            <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: 6 }}>
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: '900',
                  color: '#EA580C',
                  fontVariant: ['tabular-nums'],
                }}
              >
                {user?.streak_count || 0}
              </Text>
              <Text
                style={{ fontSize: 11, fontWeight: '600', color: colors.textTertiary, marginTop: 2 }}
                numberOfLines={1}
              >
                {t('profile.streakTitle')}
              </Text>
            </View>

            <View style={{ width: 1, height: 30, backgroundColor: colors.borderLight }} />

            <TouchableOpacity
              onPress={() => router.push('/placement-test' as never)}
              activeOpacity={0.72}
              style={{ flex: 1, alignItems: 'center', paddingHorizontal: 6 }}
            >
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: '900',
                  color: colors.textPrimary,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {user?.placement_test_score ? user.placement_test_score : '—'}
              </Text>
              <Text
                style={{ fontSize: 11, fontWeight: '600', color: colors.textTertiary, marginTop: 2 }}
                numberOfLines={1}
              >
                {isVi ? 'Đầu vào' : 'Placement'}
              </Text>
            </TouchableOpacity>

            <View style={{ width: 1, height: 30, backgroundColor: colors.borderLight }} />

            <TouchableOpacity
              onPress={() => setShowScoreModal(true)}
              activeOpacity={0.72}
              style={{ flex: 1, alignItems: 'center', paddingHorizontal: 6 }}
            >
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: '900',
                  color: colors.primary,
                  fontVariant: ['tabular-nums'],
                }}
                numberOfLines={1}
              >
                {targetScore ? `${targetScore}+` : isVi ? 'Đặt' : 'Set'}
              </Text>
              <Text
                style={{ fontSize: 11, fontWeight: '600', color: colors.primary, marginTop: 2 }}
                numberOfLines={1}
              >
                {isVi ? `Mục tiêu · ${is4SkillsTarget ? '4KN' : '2KN'}` : `Goal · ${is4SkillsTarget ? '4S' : '2S'}`}
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={() => router.push('/placement-test' as never)}
            activeOpacity={0.75}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 15,
              paddingVertical: 10,
              borderTopWidth: 1,
              borderTopColor: colors.borderLight,
              backgroundColor: colors.surfaceSubtle,
              gap: 8,
            }}
          >
            <Text
              style={{
                flex: 1,
                fontSize: 12,
                fontWeight: '600',
                color: colors.textSecondary,
                fontVariant: ['tabular-nums'],
              }}
              numberOfLines={1}
            >
              {placementParts.length > 0
                ? placementParts.join(' · ')
                : isVi
                  ? 'Chưa làm bài kiểm tra đầu vào TOEIC'
                  : 'Take placement test to measure your level'}
            </Text>
            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary, flexShrink: 0 }}>
              {user?.placement_test_score ? t('profile.retakeTest') : t('profile.takeTest')} ›
            </Text>
          </TouchableOpacity>
        </View>

        {achievements && achievements.length > 0 ? (
          <View>
            <Text
              style={{
                fontSize: 15,
                fontWeight: '800',
                color: colors.textPrimary,
                letterSpacing: -0.2,
                marginBottom: 10,
              }}
            >
              {t('profile.badgesSectionTitle')}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
              {achievements.map((ach, idx) => (
                <View
                  key={(ach._id as string) || (ach.id as string) || String(idx)}
                  style={{
                    width: 112,
                    backgroundColor: colors.surface,
                    borderRadius: 16,
                    borderCurve: 'continuous',
                    padding: 12,
                    alignItems: 'center',
                    borderWidth: 1,
                    borderColor: isDark ? colors.border : '#E6EAF2',
                  }}
                >
                  <Award size={20} color="#D97706" strokeWidth={2} />
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: colors.textPrimary,
                      textAlign: 'center',
                      marginTop: 6,
                    }}
                    numberOfLines={1}
                  >
                    {(ach.title as string) || (ach.name as string) || 'Badge'}
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>
        ) : null}

        <View>
          <Text
            style={{
              fontSize: 15,
              fontWeight: '800',
              color: colors.textPrimary,
              letterSpacing: -0.2,
              marginBottom: 8,
            }}
          >
            {isVi ? 'Học tập' : 'Learning'}
          </Text>
          <View style={cardSurface}>
            <ProfileMenuRow
              icon={TrendingUp}
              label={t('profile.progressAnalysis')}
              badge="WEB"
              onPress={() => router.push('/progress')}
            />
            <ProfileMenuRow
              icon={History}
              label={t('profile.examHistory')}
              onPress={() => router.push('/exam-history')}
            />
            <ProfileMenuRow
              icon={FileEdit}
              label={t('profile.personalNotes')}
              onPress={() => router.push('/notes')}
            />
            <ProfileMenuRow
              icon={Heart}
              label={t('profile.favoriteCourses')}
              isLast
              onPress={() => router.push('/wishlist')}
            />
          </View>
        </View>

        <View>
          <Text
            style={{
              fontSize: 15,
              fontWeight: '800',
              color: colors.textPrimary,
              letterSpacing: -0.2,
              marginBottom: 8,
            }}
          >
            {isVi ? 'Cài đặt' : 'Preferences'}
          </Text>
          <View style={cardSurface}>
            <ProfileMenuRow
              icon={Settings}
              label={t('profile.systemSettings')}
              onPress={() => router.push('/settings')}
            />

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 15,
                paddingVertical: 11,
                gap: 12,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }}>
                {isDark ? (
                  <Moon size={18} color={colors.textSecondary} strokeWidth={1.85} />
                ) : (
                  <Sun size={18} color={colors.textSecondary} strokeWidth={1.85} />
                )}
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }} numberOfLines={1}>
                  {t('settings.themeModeTitle')}
                </Text>
              </View>
              <View style={{ width: 50, flexShrink: 0 }}>
                <AnimatedSwitch
                  value={isDark}
                  onValueChange={(enabled) => setTheme(enabled ? 'dark' : 'light')}
                  accessibilityLabel={t('settings.themeModeTitle')}
                />
              </View>
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: 45,
                  right: 0,
                  bottom: 0,
                  height: 1,
                  backgroundColor: colors.borderLight,
                }}
              />
            </View>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 15,
                paddingVertical: 11,
                gap: 12,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }}>
                <Globe size={18} color={colors.textSecondary} strokeWidth={1.85} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary }} numberOfLines={1}>
                    {t('profile.displayLanguage')}
                  </Text>
                  <Text style={{ fontSize: 11.5, color: colors.textTertiary }}>
                    {isEnglish ? 'English (EN)' : 'Tiếng Việt (VI)'}
                  </Text>
                </View>
              </View>
              <View style={{ width: 50, flexShrink: 0 }}>
                <AnimatedSwitch
                  value={isEnglish}
                  onValueChange={(next) => void handleToggleLanguage(next)}
                  accessibilityLabel={t('profile.displayLanguage')}
                />
              </View>
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  left: 45,
                  right: 0,
                  bottom: 0,
                  height: 1,
                  backgroundColor: colors.borderLight,
                }}
              />
            </View>

            <ProfileMenuRow
              icon={Lock}
              label={t('profile.changePassword')}
              onPress={() => setShowPasswordModal(true)}
            />
            <ProfileMenuRow
              icon={HelpCircle}
              label={t('profile.helpAndSupport')}
              isLast
              onPress={() => router.push('/support')}
            />
          </View>
        </View>

        <UserAccountActions />

        <Text style={{ fontSize: 11, color: colors.textTertiary, textAlign: 'center', marginTop: 2 }}>
          {t('profile.versionInfo', { version: getAppVersion().version ?? t('systemSettings.unknown'), build: getAppVersion().build ?? '—' })}
        </Text>
      </ScrollView>

      {user ? (
        <ChangePasswordModal
          visible={showPasswordModal}
          userId={user.user_id}
          onClose={() => setShowPasswordModal(false)}
        />
      ) : null}

      <UserEditModal
        visible={showEditModal}
        onClose={() => setShowEditModal(false)}
      />

      <UserScoreEditModal
        visible={showScoreModal}
        onClose={() => setShowScoreModal(false)}
      />
    </SafeAreaView>
  )
}
