// Màn hình hồ sơ học viên hiển thị thông tin tài khoản, thống kê điểm số và các tùy chọn cài đặt
import { showProgressWebNotice } from '@/features/progress/services/progress.web.notice'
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
  Flame,
  Target,
  Globe,
  ChevronRight,
  HelpCircle,
  Edit3,
  Award,
  Settings,
  Lock,
  TrendingUp,
  Compass,
  FileEdit,
  History,
  Heart,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Camera,
  Moon,
  Sun,
} from 'lucide-react-native'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { changeLanguage } from '@/i18n/i18n.config'
import { useTheme } from '@/contexts/theme.context'
import { UserEditModal } from '@/features/user/components/user.edit.modal'
import { UserScoreEditModal } from '@/features/user/components/user.score.edit.modal'
import { ChangePasswordModal } from '@/features/user/components/change.password.modal'
import { useMyAchievementsQuery } from '@/features/user/hooks/use.user.query'
import { resolveMediaUrl } from '@/lib/media.utils'
import { useFloatingActionsStore } from '@/stores/floating.actions.store'
import { AnimatedSwitch } from '@/components/ui/motion/animated.switch'

export default function ProfileScreen() {
  const router = useRouter()
  const { t, i18n } = useTranslation()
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

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 24 }}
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
        <View className="relative overflow-hidden rounded-3xl bg-[#0f172a] p-5 shadow-sm border border-slate-800 mb-5">
          <View className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-primary/25 pointer-events-none" />
          <View className="absolute -left-8 -bottom-8 w-28 h-28 rounded-full bg-indigo-500/20 pointer-events-none" />

          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center gap-1.5 bg-slate-800/80 px-2.5 py-1 rounded-xl border border-slate-700">
              <ShieldCheck size={12} color="#38bdf8" />
              <Text className="text-[10px] font-black text-slate-300 uppercase tracking-wider">
                {t('profile.officialLearner')}
              </Text>
            </View>

            {isPremium ? (
              <View className="flex-row items-center bg-amber-400 px-2.5 py-1 rounded-xl gap-1">
                <Crown size={12} color="#451a03" />
                <Text className="text-[10px] font-black text-amber-950 uppercase tracking-wider">{t('profile.vipPro')}</Text>
              </View>
            ) : (
              <TouchableOpacity
                onPress={() => router.push('/upgrade')}
                className="flex-row items-center bg-amber-500/20 px-2.5 py-1 rounded-xl border border-amber-500/30 gap-1"
                activeOpacity={0.8}
              >
                <Sparkles size={11} color="#f59e0b" />
                <Text className="text-[10px] font-black text-amber-400 uppercase">{t('profile.upgradeVip')}</Text>
              </TouchableOpacity>
            )}
          </View>

          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center flex-1 mr-3">
              <TouchableOpacity
                onPress={() => setShowEditModal(true)}
                activeOpacity={0.8}
                className="relative mr-3.5"
              >
                <View className="w-14 h-14 rounded-full bg-slate-800 border-2 border-primary/40 items-center justify-center overflow-hidden">
                  {avatarUri && failedAvatarUri !== avatarUri ? (
                    <ExpoImage
                      source={{ uri: avatarUri }}
                      style={{ width: '100%', height: '100%' }}
                      contentFit="cover"
                      onError={() => setFailedAvatarUri(avatarUri)}
                    />
                  ) : (
                    <UserIcon size={26} color="#818cf8" />
                  )}
                </View>
                <View className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-primary border-2 border-slate-900 items-center justify-center">
                  <Camera size={11} color="#ffffff" />
                </View>
              </TouchableOpacity>

              <View className="flex-1">
                <Text className="text-lg font-black text-white leading-6" numberOfLines={1}>
                  {user?.full_name || t('profile.defaultLearnerName')}
                </Text>
                <Text className="text-xs text-slate-400 mt-0.5" numberOfLines={1}>
                  {user?.email || 'learner@lingosphere.vn'}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              className="w-10 h-10 rounded-2xl bg-slate-800 border border-slate-700 items-center justify-center"
              onPress={() => setShowEditModal(true)}
              activeOpacity={0.7}
            >
              <Edit3 size={16} color="#818cf8" />
            </TouchableOpacity>
          </View>
        </View>

        <View className="bg-surface rounded-3xl p-4 border border-border shadow-xs mb-5 flex-row items-center justify-between">
          <View className="flex-1 flex-row items-center justify-center gap-2 py-1">
            <View className="w-9 h-9 rounded-2xl bg-streakSoft border border-streak/25 items-center justify-center">
              <Flame size={18} color="#ea580c" />
            </View>
            <View>
              <Text className="text-base font-black text-textPrimary leading-snug">{user?.streak_count || 0}</Text>
              <Text className="text-[10px] font-bold text-textTertiary">{t('profile.streakTitle')}</Text>
            </View>
          </View>

          <View className="w-[1px] h-7 bg-border" />

          <TouchableOpacity
            className="flex-1 flex-row items-center justify-center gap-2 py-1"
            onPress={() => setShowScoreModal(true)}
            activeOpacity={0.7}
          >
            <View className="w-9 h-9 rounded-2xl bg-primarySoft border border-primary/20 items-center justify-center">
              <Target size={18} color={colors.primary} />
            </View>
            <View>
              <View className="flex-row items-center gap-1.5">
                <Text className="text-base font-black text-primary leading-snug">
                  {targetScore ? `${targetScore}+` : i18n.language === 'en' ? 'Set Goal' : 'Chưa đặt'}
                </Text>
                <View className="bg-primarySoft px-1.5 py-0.5 rounded-md border border-primary/20">
                  <Text className="text-[9px] font-black text-primary">
                    {is4SkillsTarget ? '4 KN' : '2 KN'}
                  </Text>
                </View>
              </View>
              <Text className="text-[10px] font-bold text-primary">{t('profile.editTargetScore')}</Text>
            </View>
          </TouchableOpacity>
        </View>

        <View className="bg-surface rounded-3xl p-5 border border-border mb-5 shadow-xs">
          <View className="flex-row items-center justify-between mb-3.5">
            <View className="flex-row items-center gap-2.5">
              <View className="w-9 h-9 rounded-2xl bg-primarySoft border border-primary/20 items-center justify-center">
                <Award size={18} color={colors.primary} />
              </View>
              <View>
                <Text className="text-sm font-black text-textPrimary leading-snug">{t('profile.diagnosticTestTitle')}</Text>
                <Text className="text-[10px] text-textTertiary font-semibold">{t('profile.diagnosticTestSubtitle')}</Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={() => router.push('/placement-test' as never)}
              className="bg-primary px-3.5 py-1.5 rounded-xl shadow-xs"
              activeOpacity={0.8}
            >
              <Text className="text-[11px] font-black text-white">
                {user?.placement_test_score ? t('profile.retakeTest') : t('profile.takeTest')}
              </Text>
            </TouchableOpacity>
          </View>

          {user?.placement_test_score ? (
            <View className="flex-row items-center justify-around bg-surfaceSubtle py-3 px-2 rounded-2xl border border-borderLight">
              <View className="items-center">
                <Text className="text-lg font-black text-primary">{user.placement_test_score}</Text>
                <Text className="text-[10px] font-bold text-textTertiary mt-0.5">{t('profile.totalScore')}</Text>
              </View>
              <View className="w-[1px] h-7 bg-border" />
              <View className="items-center">
                <Text className="text-lg font-black text-textPrimary">{user.placement_listening_score ?? '-'}</Text>
                <Text className="text-[10px] font-bold text-textTertiary mt-0.5">{t('profile.listeningScore')}</Text>
              </View>
              <View className="w-[1px] h-7 bg-border" />
              <View className="items-center">
                <Text className="text-lg font-black text-textPrimary">{user.placement_reading_score ?? '-'}</Text>
                <Text className="text-[10px] font-bold text-textTertiary mt-0.5">{t('profile.readingScore')}</Text>
              </View>
            </View>
          ) : (
            <Text className="text-xs text-textSecondary leading-5">
              {t('profile.notTakenDiagnostic')}
            </Text>
          )}
        </View>

        <View className="flex-row items-center justify-between mt-3 mb-3 px-1">
          <View className="flex-row items-center gap-2">
            <View className="w-1.5 h-3.5 bg-amber-500 rounded-full" />
            <Text className="text-xs font-extrabold text-textPrimary uppercase tracking-wider">
              {t('profile.badgesSectionTitle')}
            </Text>
          </View>
        </View>

        {achievements && achievements.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, marginBottom: 20 }}>
            {achievements.map((ach, idx) => (
              <View
                key={(ach._id as string) || (ach.id as string) || String(idx)}
                className="w-28 bg-surface rounded-2xl p-3 items-center border border-border shadow-xs"
              >
                <View className="w-10 h-10 rounded-2xl items-center justify-center mb-1.5 bg-warningSoft border border-warning/25">
                  <Award size={20} color="#f59e0b" />
                </View>
                <Text className="text-xs font-black text-textPrimary text-center" numberOfLines={1}>
                  {(ach.title as string) || (ach.name as string) || t('profile.badgeFallback', { defaultValue: 'Badge' })}
                </Text>
                <Text className="text-[10px] font-bold text-warning mt-0.5 text-center" numberOfLines={1}>
                  {t('profile.badgeEarned')}
                </Text>
              </View>
            ))}
          </ScrollView>
        ) : (
          <View className="flex-row justify-between mb-5">
            <View className="w-[48.5%] bg-surface rounded-3xl py-4 px-2 items-center border border-border shadow-xs">
              <View className="w-11 h-11 rounded-2xl items-center justify-center mb-2 bg-streakSoft border border-streak/25 shadow-2xs">
                <Flame size={20} color="#ea580c" />
              </View>
              <Text className="text-xs font-extrabold text-textPrimary text-center">{t('profile.badgePersistent')}</Text>
              <View className="bg-streakSoft px-2.5 py-0.5 rounded-full mt-1.5 border border-streak/25">
                <Text className="text-[10px] font-black text-streak">{user?.streak_count || 0} {t('profile.badgeDaysUnit')}</Text>
              </View>
            </View>

            <View className="w-[48.5%] bg-surface rounded-3xl py-4 px-2 items-center border border-border shadow-xs">
              <View className="w-11 h-11 rounded-2xl items-center justify-center mb-2 bg-successSoft border border-success/25 shadow-2xs">
                <Target size={20} color="#059669" />
              </View>
              <Text className="text-xs font-extrabold text-textPrimary text-center">{t('profile.badgeTarget')}</Text>
              <View className="bg-successSoft px-2.5 py-0.5 rounded-full mt-1.5 border border-success/25">
                <Text className="text-[10px] font-black text-success">
                  {targetScore ? `${targetScore}+ TOEIC` : is4SkillsTarget ? 'TOEIC 4 KN' : 'TOEIC 2 KN'}
                </Text>
              </View>
            </View>
          </View>
        )}

        <View className="flex-row items-center justify-between mt-3 mb-3 px-1">
          <View className="flex-row items-center gap-2">
            <View className="w-1.5 h-3.5 bg-primary rounded-full" />
            <Text className="text-xs font-extrabold text-textPrimary uppercase tracking-wider">
              {t('profile.progressSectionTitle')}
            </Text>
          </View>
        </View>

        <View className="bg-surface rounded-3xl border border-border mb-5 overflow-hidden shadow-xs">
          <TouchableOpacity
            className="flex-row items-center justify-between p-3.5 border-b border-borderLight active:bg-surfaceSubtle"
            onPress={showProgressWebNotice}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-successSoft border border-success/20 shadow-2xs">
                <TrendingUp size={18} color="#059669" />
              </View>
              <Text className="text-[13px] font-bold text-textPrimary">{t('profile.progressAnalysis')}</Text>
            </View>
            <ChevronRight size={16} color={colors.textTertiary} strokeWidth={2.2} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-3.5 border-b border-borderLight active:bg-surfaceSubtle"
            onPress={() => router.push('/roadmap')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-infoSoft border border-info/20 shadow-2xs">
                <Compass size={18} color="#0284c7" />
              </View>
              <Text className="text-[13px] font-bold text-textPrimary">{t('profile.roadmapGoal')}</Text>
            </View>
            <ChevronRight size={16} color={colors.textTertiary} strokeWidth={2.2} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-3.5 border-b border-borderLight active:bg-surfaceSubtle"
            onPress={() => router.push('/notes')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-warningSoft border border-warning/20 shadow-2xs">
                <FileEdit size={18} color="#d97706" />
              </View>
              <Text className="text-[13px] font-bold text-textPrimary">{t('profile.personalNotes')}</Text>
            </View>
            <ChevronRight size={16} color={colors.textTertiary} strokeWidth={2.2} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-3.5 border-b border-borderLight active:bg-surfaceSubtle"
            onPress={() => router.push('/exam-history')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-aiSoft border border-ai/20 shadow-2xs">
                <History size={18} color="#9333ea" />
              </View>
              <Text className="text-[13px] font-bold text-textPrimary">{t('profile.examHistory')}</Text>
            </View>
            <ChevronRight size={16} color={colors.textTertiary} strokeWidth={2.2} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-3.5 border-b border-borderLight active:bg-surfaceSubtle"
            onPress={() => router.push('/wishlist')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-errorSoft border border-error/20 shadow-2xs">
                <Heart size={18} color="#e11d48" />
              </View>
              <Text className="text-[13px] font-bold text-textPrimary">{t('profile.favoriteCourses')}</Text>
            </View>
            <ChevronRight size={16} color={colors.textTertiary} strokeWidth={2.2} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-3.5 active:bg-surfaceSubtle"
            onPress={() => router.push('/upgrade')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-warningSoft border border-warning/30 shadow-2xs">
                <Crown size={18} color="#d97706" />
              </View>
              <Text className="text-[13px] font-extrabold text-textPrimary">{t('profile.upgradeVipAccount')}</Text>
            </View>
            <View className="flex-row items-center gap-1 bg-amber-100 px-2.5 py-1 rounded-full border border-amber-300">
              <Text className="text-[10px] font-black text-amber-950 uppercase">{t('profile.upgradeVipBadge')}</Text>
              <ArrowRight size={11} color="#78350f" />
            </View>
          </TouchableOpacity>
        </View>

        <View className="flex-row items-center justify-between mt-3 mb-3 px-1">
          <View className="flex-row items-center gap-2">
            <View className="w-1.5 h-3.5 bg-textTertiary rounded-full" />
            <Text className="text-xs font-extrabold text-textPrimary uppercase tracking-wider">
              {t('profile.settingsSectionTitle')}
            </Text>
          </View>
        </View>

        <View className="bg-surface rounded-3xl border border-border mb-6 overflow-hidden shadow-xs">
          <TouchableOpacity
            className="flex-row items-center justify-between p-3.5 border-b border-borderLight active:bg-surfaceSubtle"
            onPress={() => router.push('/settings')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-surfaceSubtle border border-border shadow-2xs">
                <Settings size={18} color={colors.textSecondary} />
              </View>
              <Text className="text-[13px] font-bold text-textPrimary">{t('profile.systemSettings')}</Text>
            </View>
            <ChevronRight size={16} color={colors.textTertiary} strokeWidth={2.2} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-3.5 border-b border-borderLight active:bg-surfaceSubtle"
            onPress={() => setShowPasswordModal(true)}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-warningSoft border border-warning/20 shadow-2xs">
                <Lock size={18} color="#d97706" />
              </View>
              <Text className="text-[13px] font-bold text-textPrimary">{t('profile.changePassword')}</Text>
            </View>
            <ChevronRight size={16} color={colors.textTertiary} strokeWidth={2.2} />
          </TouchableOpacity>

          <View className="flex-row items-center justify-between p-3.5 border-b border-borderLight">
            <View className="flex-row items-center flex-1 min-w-0 mr-3">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-primarySoft border border-primary/20">
                {isDark ? <Moon size={18} color={colors.primary} /> : <Sun size={18} color={colors.primary} />}
              </View>
              <View className="flex-1 min-w-0">
                <Text className="text-[13px] font-bold text-textPrimary">{t('settings.themeModeTitle')}</Text>
                <Text className="text-[11px] font-medium text-textTertiary mt-0.5">{t('settings.themeModeDesc')}</Text>
              </View>
            </View>
            <View style={{ width: 50, flexShrink: 0 }}>
              <AnimatedSwitch
                value={isDark}
                onValueChange={(enabled) => setTheme(enabled ? 'dark' : 'light')}
                accessibilityLabel={t('settings.themeModeTitle')}
              />
            </View>
          </View>

          <View className="flex-row items-center justify-between p-3.5 border-b border-borderLight">
            <View className="flex-row items-center flex-1 min-w-0 mr-3">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-infoSoft border border-info/20 shadow-2xs">
                <Globe size={18} color="#0284c7" />
              </View>
              <View className="flex-1">
                <Text className="text-[13px] font-bold text-textPrimary">{t('profile.displayLanguage')}</Text>
                <Text className="text-[11px] font-medium text-textTertiary mt-0.5">
                  {isEnglish ? 'EN · English' : 'VI · Tiếng Việt'}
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
          </View>

          <TouchableOpacity
            className="flex-row items-center justify-between p-3.5 active:bg-surfaceSubtle"
            onPress={() => router.push('/support')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-primarySoft border border-primary/20 shadow-2xs">
                <HelpCircle size={18} color={colors.primary} />
              </View>
              <Text className="text-[13px] font-bold text-textPrimary">{t('profile.helpAndSupport')}</Text>
            </View>
            <ChevronRight size={16} color={colors.textTertiary} strokeWidth={2.2} />
          </TouchableOpacity>
        </View>

        <Text className="text-[11px] text-textTertiary text-center mb-2">{t('profile.versionInfo')}</Text>
      </ScrollView>

      {user && (
        <ChangePasswordModal
          visible={showPasswordModal}
          userId={user.user_id}
          onClose={() => setShowPasswordModal(false)}
        />
      )}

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
