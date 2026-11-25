// Màn hình hồ sơ học viên hiển thị thông tin tài khoản, thống kê điểm số và các tùy chọn cài đặt
import { useState } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import {
  User as UserIcon,
  Crown,
  Flame,
  Zap,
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
  MessageSquare,
  Heart,
  ArrowRight,
  Sparkles,
  ShieldCheck,
} from 'lucide-react-native'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { changeLanguage } from '@/i18n/i18n.config'
import { theme } from '@/styles/theme'
import { UserEditModal } from '@/features/user/components/user.edit.modal'
import { UserScoreEditModal } from '@/features/user/components/user.score.edit.modal'
import { showAlert } from '@/components/ui/feedback/feedback.service'
import { ChangePasswordModal } from '@/features/user/components/change.password.modal'
import { useMyXpLogsQuery, useMyAchievementsQuery } from '@/features/user/hooks/use.user.query'

export default function ProfileScreen() {
  const router = useRouter()
  const { t, i18n } = useTranslation()
  const user = useAuthStore((s) => s.user)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showScoreModal, setShowScoreModal] = useState(false)
  const [showPasswordModal, setShowPasswordModal] = useState(false)

  const { data: xpLogs } = useMyXpLogsQuery()
  const { data: achievements } = useMyAchievementsQuery()

  const handleToggleLanguage = async () => {
    const nextLang = i18n.language && i18n.language.startsWith('en') ? 'vi' : 'en'
    await changeLanguage(nextLang)
  }

  const isPremium = Boolean(user?.is_premium)
  const targetScore = user?.target_toeic_score ?? user?.target_score ?? 650

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="relative overflow-hidden rounded-3xl bg-[#0f172a] p-5 shadow-sm border border-slate-800 mb-5">
          <View className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-emerald-500/15 pointer-events-none" />
          <View className="absolute -left-8 -bottom-8 w-28 h-28 rounded-full bg-indigo-500/15 pointer-events-none" />

          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center gap-1.5 bg-slate-800/80 px-2.5 py-1 rounded-xl border border-slate-700">
              <ShieldCheck size={12} color="#10b981" />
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
              <View className="w-14 h-14 rounded-full bg-slate-800 border-2 border-emerald-500/40 items-center justify-center mr-3.5 overflow-hidden">
                {user?.avatar_url ? (
                  <Image source={{ uri: user.avatar_url }} className="w-full h-full" resizeMode="cover" />
                ) : (
                  <UserIcon size={26} color="#34d399" />
                )}
              </View>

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
              <Edit3 size={16} color="#34d399" />
            </TouchableOpacity>
          </View>
        </View>

        <View className="bg-surface rounded-3xl p-4 border border-border/60 shadow-xs mb-5 flex-row items-center justify-between">
          <View className="flex-1 flex-row items-center justify-center gap-2 py-1">
            <View className="w-9 h-9 rounded-2xl bg-orange-500/10 border border-orange-500/20 items-center justify-center">
              <Flame size={18} color="#ea580c" />
            </View>
            <View>
              <Text className="text-base font-black text-textPrimary leading-snug">{user?.streak_count || 0}</Text>
              <Text className="text-[10px] font-bold text-textTertiary">{t('profile.streakTitle')}</Text>
            </View>
          </View>

          <View className="w-[1px] h-7 bg-border" />

          <View className="flex-1 flex-row items-center justify-center gap-2 py-1">
            <View className="w-9 h-9 rounded-2xl bg-amber-500/10 border border-amber-500/20 items-center justify-center">
              <Zap size={18} color="#f59e0b" />
            </View>
            <View>
              <Text className="text-base font-black text-textPrimary leading-snug">{user?.xp || 0}</Text>
              <Text className="text-[10px] font-bold text-textTertiary">{t('profile.xpTitle')}</Text>
            </View>
          </View>

          <View className="w-[1px] h-7 bg-border" />

          <TouchableOpacity
            className="flex-1 flex-row items-center justify-center gap-2 py-1"
            onPress={() => setShowScoreModal(true)}
            activeOpacity={0.7}
          >
            <View className="w-9 h-9 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 items-center justify-center">
              <Target size={18} color="#059669" />
            </View>
            <View>
              <Text className="text-base font-black text-primary leading-snug">{targetScore}+</Text>
              <Text className="text-[10px] font-bold text-primary">{t('profile.editTargetScore')}</Text>
            </View>
          </TouchableOpacity>
        </View>

        <View className="bg-surface rounded-3xl p-5 border border-primary/20 mb-5 shadow-xs">
          <View className="flex-row items-center justify-between mb-3.5">
            <View className="flex-row items-center gap-2.5">
              <View className="w-9 h-9 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 items-center justify-center">
                <Award size={18} color="#059669" />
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
            <View className="flex-row items-center justify-around bg-surfaceSubtle py-3 px-2 rounded-2xl border border-border/60">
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

        <TouchableOpacity
          className="flex-row items-center bg-surface rounded-3xl p-4 border border-amber-500/25 mb-5 shadow-xs"
          onPress={() => router.push('/leaderboard')}
          activeOpacity={0.88}
        >
          <View className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 items-center justify-center mr-3.5">
            <Award size={22} color="#f59e0b" />
          </View>
          <View className="flex-1 mr-2">
            <View className="flex-row items-center gap-1.5 mb-0.5">
              <Text className="text-sm font-black text-textPrimary">{t('profile.leaderboardCardTitle')}</Text>
              <View className="bg-amber-100 px-1.5 py-0.5 rounded-md">
                <Text className="text-[9px] font-black text-amber-900">{t('profile.leaderboardCardBadge')}</Text>
              </View>
            </View>
            <Text className="text-xs text-textTertiary leading-4">
              {t('profile.leaderboardCardDesc')}
            </Text>
          </View>
          <View className="w-8 h-8 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60">
            <ChevronRight size={16} color={theme.colors.textTertiary} />
          </View>
        </TouchableOpacity>

        <View className="flex-row items-center justify-between mt-3 mb-3 px-1">
          <View className="flex-row items-center gap-2">
            <View className="w-1.5 h-3.5 bg-amber-500 rounded-full" />
            <Text className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
              {t('profile.badgesSectionTitle')}
            </Text>
          </View>
        </View>

        {achievements && achievements.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, marginBottom: 20 }}>
            {achievements.map((ach, idx) => (
              <View
                key={(ach._id as string) || (ach.id as string) || String(idx)}
                className="w-28 bg-surface rounded-2xl p-3 items-center border border-border/80 shadow-xs"
              >
                <View className="w-10 h-10 rounded-2xl items-center justify-center mb-1.5 bg-amber-500/10 border border-amber-500/20">
                  <Award size={20} color="#f59e0b" />
                </View>
                <Text className="text-xs font-black text-textPrimary text-center" numberOfLines={1}>
                  {(ach.title as string) || (ach.name as string) || t('profile.badgeFallback', { defaultValue: 'Badge' })}
                </Text>
                <Text className="text-[10px] font-bold text-amber-600 mt-0.5 text-center" numberOfLines={1}>
                  {ach.reward_xp ? `+${ach.reward_xp} XP` : t('profile.badgeEarned')}
                </Text>
              </View>
            ))}
          </ScrollView>
        ) : (
          <View className="flex-row justify-between mb-5">
            <View className="w-[31.5%] bg-white rounded-3xl py-4 px-2 items-center border border-orange-100 shadow-xs">
              <View className="w-11 h-11 rounded-2xl items-center justify-center mb-2 bg-orange-50 border border-orange-200/70 shadow-2xs">
                <Flame size={20} color="#ea580c" />
              </View>
              <Text className="text-xs font-extrabold text-slate-800 text-center">{t('profile.badgePersistent')}</Text>
              <View className="bg-orange-50 px-2.5 py-0.5 rounded-full mt-1.5 border border-orange-200/60">
                <Text className="text-[10px] font-black text-orange-800">{user?.streak_count || 0} {t('profile.badgeDaysUnit')}</Text>
              </View>
            </View>

            <View className="w-[31.5%] bg-white rounded-3xl py-4 px-2 items-center border border-amber-100 shadow-xs">
              <View className="w-11 h-11 rounded-2xl items-center justify-center mb-2 bg-amber-50 border border-amber-200/70 shadow-2xs">
                <Zap size={20} color="#d97706" />
              </View>
              <Text className="text-xs font-extrabold text-slate-800 text-center">{t('profile.badgeActive')}</Text>
              <View className="bg-amber-50 px-2.5 py-0.5 rounded-full mt-1.5 border border-amber-200/60">
                <Text className="text-[10px] font-black text-amber-800">{user?.xp || 0} {t('profile.badgeXpUnit')}</Text>
              </View>
            </View>

            <View className="w-[31.5%] bg-white rounded-3xl py-4 px-2 items-center border border-emerald-100 shadow-xs">
              <View className="w-11 h-11 rounded-2xl items-center justify-center mb-2 bg-emerald-50 border border-emerald-200/70 shadow-2xs">
                <Target size={20} color="#059669" />
              </View>
              <Text className="text-xs font-extrabold text-slate-800 text-center">{t('profile.badgeTarget')}</Text>
              <View className="bg-emerald-50 px-2.5 py-0.5 rounded-full mt-1.5 border border-emerald-200/60">
                <Text className="text-[10px] font-black text-emerald-800">{targetScore}+ TOEIC</Text>
              </View>
            </View>
          </View>
        )}

        <View className="flex-row items-center justify-between mt-3 mb-3 px-1">
          <View className="flex-row items-center gap-2">
            <View className="w-1.5 h-3.5 bg-emerald-500 rounded-full" />
            <Text className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
              {t('profile.progressSectionTitle')}
            </Text>
          </View>
        </View>

        <View className="bg-white rounded-3xl border border-slate-150/80 mb-5 overflow-hidden shadow-xs">
          <TouchableOpacity
            className="flex-row items-center justify-between p-3.5 border-b border-slate-100 active:bg-slate-50"
            onPress={() => router.push('/progress')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-emerald-50 border border-emerald-100 shadow-2xs">
                <TrendingUp size={18} color="#059669" />
              </View>
              <Text className="text-[13px] font-bold text-slate-800">{t('profile.progressAnalysis')}</Text>
            </View>
            <ChevronRight size={16} color="#94a3b8" strokeWidth={2.2} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-3.5 border-b border-slate-100 active:bg-slate-50"
            onPress={() => router.push('/roadmap')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-sky-50 border border-sky-100 shadow-2xs">
                <Compass size={18} color="#0284c7" />
              </View>
              <Text className="text-[13px] font-bold text-slate-800">{t('profile.roadmapGoal')}</Text>
            </View>
            <ChevronRight size={16} color="#94a3b8" strokeWidth={2.2} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-3.5 border-b border-slate-100 active:bg-slate-50"
            onPress={() => router.push('/notes')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-amber-50 border border-amber-100 shadow-2xs">
                <FileEdit size={18} color="#d97706" />
              </View>
              <Text className="text-[13px] font-bold text-slate-800">{t('profile.personalNotes')}</Text>
            </View>
            <ChevronRight size={16} color="#94a3b8" strokeWidth={2.2} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-3.5 border-b border-slate-100 active:bg-slate-50"
            onPress={() => router.push('/exam-history')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-purple-50 border border-purple-100 shadow-2xs">
                <History size={18} color="#9333ea" />
              </View>
              <Text className="text-[13px] font-bold text-slate-800">{t('profile.examHistory')}</Text>
            </View>
            <ChevronRight size={16} color="#94a3b8" strokeWidth={2.2} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-3.5 border-b border-slate-100 active:bg-slate-50"
            onPress={() => router.push('/community')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-teal-50 border border-teal-100 shadow-2xs">
                <MessageSquare size={18} color="#0d9488" />
              </View>
              <Text className="text-[13px] font-bold text-slate-800">{t('profile.communityChat')}</Text>
            </View>
            <ChevronRight size={16} color="#94a3b8" strokeWidth={2.2} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-3.5 border-b border-slate-100 active:bg-slate-50"
            onPress={() => router.push('/wishlist')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-rose-50 border border-rose-100 shadow-2xs">
                <Heart size={18} color="#e11d48" />
              </View>
              <Text className="text-[13px] font-bold text-slate-800">{t('profile.favoriteCourses')}</Text>
            </View>
            <ChevronRight size={16} color="#94a3b8" strokeWidth={2.2} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-3.5 active:bg-amber-50/50"
            onPress={() => router.push('/upgrade')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-amber-50 border border-amber-200 shadow-2xs">
                <Crown size={18} color="#d97706" />
              </View>
              <Text className="text-[13px] font-extrabold text-slate-900">{t('profile.upgradeVipAccount')}</Text>
            </View>
            <View className="flex-row items-center gap-1 bg-amber-100 px-2.5 py-1 rounded-full border border-amber-300">
              <Text className="text-[10px] font-black text-amber-950 uppercase">{t('profile.upgradeVipBadge')}</Text>
              <ArrowRight size={11} color="#78350f" />
            </View>
          </TouchableOpacity>
        </View>

        <View className="flex-row items-center justify-between mt-3 mb-3 px-1">
          <View className="flex-row items-center gap-2">
            <View className="w-1.5 h-3.5 bg-sky-500 rounded-full" />
            <Text className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
              {t('profile.xpLogSectionTitle')}
            </Text>
          </View>
          <Text className="text-xs text-slate-400 font-semibold">{t('profile.xpLogRecent')}</Text>
        </View>

        <View className="bg-white rounded-3xl border border-slate-150/80 p-3.5 mb-5 shadow-xs">
          {xpLogs && xpLogs.length > 0 ? (
            xpLogs.slice(0, 5).map((log, idx) => {
              const reason = (log.reason as string) || (log.action as string) || (log.title as string) || t('profile.xpLogDefaultReason')
              const amount = Number(log.xp_amount || log.amount || log.xp || 10)
              const createdAt = log.created_at ? new Date(log.created_at as string).toLocaleDateString(i18n.language.startsWith('en') ? 'en-US' : 'vi-VN') : t('profile.xpLogToday')
              return (
                <View
                  key={(log.id as string) || (log._id as string) || String(idx)}
                  className={`flex-row items-center justify-between py-2.5 px-1 ${idx !== 0 ? 'border-t border-slate-100' : ''}`}
                >
                  <View className="flex-row items-center flex-1 mr-2">
                    <View className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-100 items-center justify-center mr-3 shadow-2xs">
                      <Zap size={14} color="#d97706" />
                    </View>
                    <View className="flex-1">
                      <Text className="text-xs font-bold text-slate-800 leading-snug" numberOfLines={1}>
                        {reason}
                      </Text>
                      <Text className="text-[10px] text-slate-400 mt-0.5">
                        {createdAt}
                      </Text>
                    </View>
                  </View>
                  <View className="bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100">
                    <Text className="text-xs font-black text-emerald-600">
                      +{amount} XP
                    </Text>
                  </View>
                </View>
              )
            })
          ) : (
            <Text className="text-xs text-slate-400 text-center py-2">
              {t('profile.xpLogNoData')}
            </Text>
          )}
        </View>

        <View className="flex-row items-center justify-between mt-3 mb-3 px-1">
          <View className="flex-row items-center gap-2">
            <View className="w-1.5 h-3.5 bg-slate-500 rounded-full" />
            <Text className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
              {t('profile.settingsSectionTitle')}
            </Text>
          </View>
        </View>

        <View className="bg-white rounded-3xl border border-slate-150/80 mb-6 overflow-hidden shadow-xs">
          <TouchableOpacity
            className="flex-row items-center justify-between p-3.5 border-b border-slate-100 active:bg-slate-50"
            onPress={() => router.push('/settings')}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-slate-50 border border-slate-200/80 shadow-2xs">
                <Settings size={18} color="#475569" />
              </View>
              <Text className="text-[13px] font-bold text-slate-800">{t('profile.systemSettings')}</Text>
            </View>
            <ChevronRight size={16} color="#94a3b8" strokeWidth={2.2} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-3.5 border-b border-slate-100 active:bg-slate-50"
            onPress={() => setShowPasswordModal(true)}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-amber-50 border border-amber-100 shadow-2xs">
                <Lock size={18} color="#d97706" />
              </View>
              <Text className="text-[13px] font-bold text-slate-800">{t('profile.changePassword')}</Text>
            </View>
            <ChevronRight size={16} color="#94a3b8" strokeWidth={2.2} />
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-3.5 border-b border-slate-100 active:bg-slate-50"
            onPress={handleToggleLanguage}
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-sky-50 border border-sky-100 shadow-2xs">
                <Globe size={18} color="#0284c7" />
              </View>
              <Text className="text-[13px] font-bold text-slate-800">{t('profile.displayLanguage')}</Text>
            </View>
            <View className="flex-row items-center gap-1.5">
              <View className="bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200/80">
                <Text className="text-[11px] font-bold text-slate-600">
                  {i18n.language && i18n.language.startsWith('en') ? 'English' : 'Tiếng Việt'}
                </Text>
              </View>
              <ChevronRight size={16} color="#94a3b8" strokeWidth={2.2} />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-between p-3.5 active:bg-slate-50"
            onPress={() =>
              showAlert({
                title: t('profile.helpAndSupport'),
                message: t('settings.helpCenterDesc'),
                type: 'info',
              })
            }
            activeOpacity={0.7}
          >
            <View className="flex-row items-center flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl items-center justify-center mr-3 bg-indigo-50 border border-indigo-100 shadow-2xs">
                <HelpCircle size={18} color="#4f46e5" />
              </View>
              <Text className="text-[13px] font-bold text-slate-800">{t('profile.helpAndSupport')}</Text>
            </View>
            <ChevronRight size={16} color="#94a3b8" strokeWidth={2.2} />
          </TouchableOpacity>
        </View>

        <Text className="text-[11px] text-slate-400 text-center mb-6">{t('profile.versionInfo')}</Text>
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
