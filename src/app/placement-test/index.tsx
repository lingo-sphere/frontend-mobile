// Màn hình đánh giá năng lực đầu vào TOEIC chuẩn ETS với hồ sơ baseline, danh sách đề thi và quy trình định vị trình độ trên di động
import { useCallback, useMemo, useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useFocusEffect } from 'expo-router'
import { useTranslation } from 'react-i18next'
import {
  ChevronLeft,
  Sparkles,
  Edit3,
  FileText,
  History,
  Compass,
  ClipboardCheck,
  Target,
  ChevronRight,
  RefreshCw,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useActivePlacementExamsQuery } from '@/features/toeic/hooks/use.toeic.query'
import type { BackendToeicExam } from '@/features/toeic/schemas/exam.schema'
import { PlacementExamCard } from '@/features/toeic/components/placement.exam.card'
import { UserScoreEditModal } from '@/features/user/components/user.score.edit.modal'
import { currentPlacementScores } from '@/features/toeic/lib/score.upgrade'
import { getExamQuestionCount } from '@/features/toeic/lib/exam.question.parser'
import { userService } from '@/features/user/services/user.service'
import { showConfirm, showToast } from '@/components/ui/feedback/feedback.service'

function getQuestionCount(exam: BackendToeicExam): number {
  return getExamQuestionCount(exam as unknown as Record<string, unknown>)
}

function getLevelInfo(score: number, tested: boolean) {
  if (!tested && score === 0) {
    return { name: 'placementUi.levelNone', color: '#CBD5E1', bg: 'rgba(148, 163, 184, 0.16)', border: 'rgba(148, 163, 184, 0.35)' }
  }
  if (score < 450) {
    return { name: 'placementUi.levelBasic', color: '#FBBF24', bg: 'rgba(251, 191, 36, 0.16)', border: 'rgba(251, 191, 36, 0.35)' }
  }
  if (score < 650) {
    return { name: 'placementUi.levelMid', color: '#818CF8', bg: 'rgba(129, 140, 248, 0.18)', border: 'rgba(129, 140, 248, 0.4)' }
  }
  if (score < 850) {
    return { name: 'placementUi.levelHigh', color: '#60A5FA', bg: 'rgba(96, 165, 250, 0.18)', border: 'rgba(96, 165, 250, 0.4)' }
  }
  return { name: 'placementUi.levelTop', color: '#C4B5FD', bg: 'rgba(196, 181, 253, 0.18)', border: 'rgba(196, 181, 253, 0.4)' }
}

const ASSESSMENT_STEPS = [
  {
    step: '1',
    title: 'placementUi.step1Title',
    desc: 'placementUi.step1Desc',
    icon: ClipboardCheck,
    tone: 'primary' as const,
  },
  {
    step: '2',
    title: 'placementUi.step2Title',
    desc: 'placementUi.step2Desc',
    icon: Sparkles,
    tone: 'ai' as const,
  },
  {
    step: '3',
    title: 'placementUi.step3Title',
    desc: 'placementUi.step3Desc',
    icon: Compass,
    tone: 'info' as const,
  },
] as const

function isFourSkillsPlacementExam(exam: BackendToeicExam): boolean {
  return (
    exam.placement_type === '4SKILLS' ||
    exam.skills_enabled === 'ALL' ||
    exam.skills_enabled === '4SKILLS' ||
    exam.skills_enabled === 'LRSW'
  )
}

export default function PlacementTestScreen() {
  const { t } = useTranslation()
  const { colors, isDark } = useTheme()
  const user = useAuthStore((state) => state.user)
  const [showEditScoreModal, setShowEditScoreModal] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  // Web có tab 2 kỹ năng / 4 kỹ năng; mặc định theo loại bài đã làm gần nhất.
  const [skillsTab, setSkillsTab] = useState<'2SKILLS' | '4SKILLS'>(
    user?.placement_skills_type === '4SKILLS' ? '4SKILLS' : '2SKILLS',
  )

  const [isScreenFocused, setIsScreenFocused] = useState(true)
  const { data: rawExams = [], isLoading, refetch } = useActivePlacementExamsQuery(true, {
    refetchInterval: isScreenFocused ? 5000 : false,
  })

  useFocusEffect(
    useCallback(() => {
      setIsScreenFocused(true)
      void refetch()
      return () => setIsScreenFocused(false)
    }, [refetch]),
  )

  const placementExams = useMemo(() => {
    const list = (Array.isArray(rawExams) ? rawExams : []).filter(
      (exam: BackendToeicExam) => exam.is_published !== false,
    )
    return [...list]
      .filter((exam) => (skillsTab === '4SKILLS' ? isFourSkillsPlacementExam(exam) : !isFourSkillsPlacementExam(exam)))
      .sort((a, b) => {
        const aIsFour = isFourSkillsPlacementExam(a) ? 1 : 0
        const bIsFour = isFourSkillsPlacementExam(b) ? 1 : 0
        return aIsFour - bIsFour
      })
  }, [rawExams, skillsTab])

  const placementInfo = currentPlacementScores(user, skillsTab)
  const lrScore = placementInfo.lrTotal
  const swScore = placementInfo.swTotal
  const rawTarget = placementInfo.target || Number(user?.target_toeic_score ?? user?.target_score) || 0
  const userTargetScore = rawTarget > 990 ? 990 : rawTarget
  const hasTested = Boolean(lrScore > 0 || swScore > 0 || user?.placement_tested_at)
  // Đánh giá hạng năng lực theo chuẩn ETS L&R (/990).
  const levelInfo = getLevelInfo(lrScore, hasTested)

  const skillChips = [
    { label: 'Listening', value: placementInfo.listening },
    { label: 'Reading', value: placementInfo.reading },
    ...(skillsTab === '4SKILLS'
      ? [
          { label: 'Speaking', value: placementInfo.speaking },
          { label: 'Writing', value: placementInfo.writing },
        ]
      : []),
  ].filter((item) => typeof item.value === 'number' && item.value > 0)

  const handleRefresh = async () => {
    setRefreshing(true)
    await refetch()
    setRefreshing(false)
  }

  const handleStartExam = async (exam: BackendToeicExam) => {
    if (exam.is_being_edited) {
      showToast({
        type: 'warning',
        message: t('toeic.beingEditedNotice'),
      })
      return
    }
    const refreshed = await refetch()
    const latestExam =
      (Array.isArray(refreshed.data)
        ? refreshed.data.find((item) => item._id === exam._id)
        : undefined) || exam
    if (latestExam.is_being_edited) {
      showToast({
        type: 'warning',
        message: t('toeic.beingEditedNotice'),
      })
      return
    }
    const totalQ = getQuestionCount(latestExam)
    const durationMins = latestExam.duration_minutes
    showConfirm({
      title: t('courseExam.startConfirmTitle'),
      message: t('courseExam.startConfirmWithMetaMsg', {
        title: latestExam.title,
        questions: totalQ,
        minutes: durationMins,
      }),
      confirmText: t('courseExam.startConfirmBtn'),
      cancelText: t('courseExam.startCancelBtn'),
      variant: 'primary',
      onConfirm: () => {
        router.push({
          pathname: '/toeic/[examId]',
          params: { examId: latestExam._id },
        })
      },
    })
  }

  return (
    <SafeAreaView className={Platform.OS === 'ios' ? 'flex-1 bg-surface' : 'flex-1 bg-background'} edges={['top']}>
      <View className="flex-row items-center justify-between px-4 py-3 bg-surface border-b border-border/70">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-full bg-surfaceSubtle items-center justify-center border border-border/70"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          activeOpacity={0.75}
        >
          <ChevronLeft size={20} color={colors.textPrimary} strokeWidth={2.2} />
        </TouchableOpacity>

        <View className="flex-1 min-w-0 items-center mx-2">
          <Text className="text-[15px] font-black text-textPrimary tracking-tight" numberOfLines={1}>
            {t('placementUi.heroTitle')}
          </Text>
          <Text className="text-[11px] text-textSecondary font-medium mt-0.5" numberOfLines={1}>
            {t('placementUi.heroSub')}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => router.push('/exam-history')}
          className="w-9 h-9 rounded-full bg-primarySoft items-center justify-center border border-primary/20"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          activeOpacity={0.75}
        >
          <History size={17} color={colors.primary} strokeWidth={2.1} />
        </TouchableOpacity>
      </View>

      <View className="flex-1 bg-background">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="px-4 pt-4 pb-12"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <View
          className="rounded-3xl p-5 overflow-hidden border mb-5 shadow-md"
          style={{ backgroundColor: '#0D152E', borderColor: 'rgba(99, 102, 241, 0.35)' }}
        >
          <View
            className="absolute -top-12 -right-10 w-40 h-40 rounded-full"
            style={{ backgroundColor: 'rgba(43, 53, 206, 0.38)' }}
          />
          <View
            className="absolute -bottom-14 -left-10 w-36 h-36 rounded-full"
            style={{ backgroundColor: 'rgba(99, 102, 241, 0.18)' }}
          />

          <View className="flex-row items-center justify-between mb-3.5">
            <View
              className="flex-row items-center gap-1.5 px-3 py-1 rounded-full border"
              style={{
                backgroundColor: 'rgba(99, 102, 241, 0.22)',
                borderColor: 'rgba(129, 140, 248, 0.4)',
              }}
            >
              <Sparkles size={12} color="#A5B4FC" />
              <Text className="text-[11px] font-black text-indigo-200 tracking-wide">
                {t('placementUi.baselineTitle')}
              </Text>
            </View>

            <View
              className="px-2.5 py-1 rounded-full border"
              style={{ borderColor: levelInfo.border, backgroundColor: levelInfo.bg }}
            >
              <Text className="text-[10px] font-extrabold" style={{ color: levelInfo.color }}>
                {t(levelInfo.name)}
              </Text>
            </View>
          </View>

          <View className="flex-row items-baseline flex-wrap gap-2">
            {hasTested ? (
              skillsTab === '4SKILLS' ? (
                <>
                  <Text className="text-2xl font-black text-white tracking-tight">
                    L&R {lrScore} / 990
                  </Text>
                  <View
                    className="px-2.5 py-0.5 rounded-full border"
                    style={{
                      backgroundColor: 'rgba(168, 85, 247, 0.24)',
                      borderColor: 'rgba(196, 181, 253, 0.45)',
                    }}
                  >
                    <Text className="text-xs font-black text-purple-200">
                      S&W {swScore} / 400
                    </Text>
                  </View>
                </>
              ) : (
                <Text className="text-2xl font-black text-white tracking-tight">
                  {lrScore} / 990 TOEIC
                </Text>
              )
            ) : (
              <Text className="text-2xl font-black text-white tracking-tight">
                {t('placementUi.noResult')}
              </Text>
            )}
          </View>

          {userTargetScore > 0 ? (
            <View className="flex-row items-center gap-1.5 mt-2">
              <Target size={13} color="#A5B4FC" />
              <Text className="text-xs font-bold text-indigo-200">
                {t('placementUi.currentTarget', { score: userTargetScore })}
              </Text>
            </View>
          ) : null}

          <Text className="text-xs text-slate-300 mt-1.5 leading-5">
            {hasTested
              ? t('placementUi.baselineSaved')
              : t('placementUi.baselineHint')}
          </Text>

          {hasTested && skillChips.length > 0 ? (
            <View className="flex-row flex-wrap gap-2 mt-3.5">
              {skillChips.map((chip) => (
                <View
                  key={chip.label}
                  className="px-2.5 py-1 rounded-xl border"
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.08)',
                    borderColor: 'rgba(255, 255, 255, 0.14)',
                  }}
                >
                  <Text className="text-[11px] font-bold text-slate-100">
                    {chip.label}: <Text className="text-indigo-300 font-black">{chip.value}</Text>
                  </Text>
                </View>
              ))}
            </View>
          ) : null}

          <View
            className="flex-row items-center gap-2.5 mt-4 pt-3.5 border-t"
            style={{ borderTopColor: 'rgba(255, 255, 255, 0.1)' }}
          >
            <TouchableOpacity
              onPress={() => setShowEditScoreModal(true)}
              activeOpacity={0.78}
              className="flex-1 flex-row items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                borderColor: 'rgba(255, 255, 255, 0.18)',
              }}
            >
              <Edit3 size={14} color="#E0E7FF" />
              <Text className="text-xs font-extrabold text-white">
                {hasTested ? t('placementUi.editScore') : t('placementUi.enterScore')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => router.push('/exam-history')}
              activeOpacity={0.78}
              className="flex-row items-center justify-center gap-1.5 py-2.5 px-3.5 rounded-xl border"
              style={{
                backgroundColor: 'rgba(79, 70, 229, 0.25)',
                borderColor: 'rgba(129, 140, 248, 0.4)',
              }}
            >
              <History size={14} color="#C7D2FE" />
              <Text className="text-xs font-extrabold text-indigo-100">{t('placementUi.history')}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View className="flex-row items-center justify-between px-1 mb-3">
          <Text className="text-[11px] font-black text-textSecondary uppercase tracking-wider">
            {t('placementUi.examList')}
          </Text>
          <View className="px-2.5 py-1 rounded-full bg-primarySoft border border-primary/20">
            <Text className="text-[11px] font-extrabold text-primary">
              {t('placementUi.examCount', { count: placementExams.length })}
            </Text>
          </View>
        </View>

        <View className="flex-row gap-2 mb-3">
          {(['2SKILLS', '4SKILLS'] as const).map((tab) => (
            <TouchableOpacity
              key={tab}
              accessibilityRole="tab"
              accessibilityState={{ selected: skillsTab === tab }}
              onPress={() => {
                setSkillsTab(tab)
                if (user?.user_id) {
                  void userService.updateProfile({ placement_skills_type: tab }).catch(() => {})
                }
              }}
              activeOpacity={0.85}
              className={`flex-1 items-center py-2.5 rounded-xl border ${skillsTab === tab ? 'bg-primary border-primary' : 'bg-surface border-border'}`}
            >
              <Text className={`text-xs font-extrabold ${skillsTab === tab ? 'text-white' : 'text-textSecondary'}`}>
                {t(tab === '2SKILLS' ? 'placementUi.tab2' : 'placementUi.tab4')}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        {isLoading ? (
          <View className="py-12 items-center justify-center bg-surface rounded-3xl border border-border/80 mb-5">
            <ActivityIndicator size="small" color={colors.primary} />
            <Text className="text-xs text-textSecondary mt-2.5 font-semibold">
              {t('placementUi.loadingExams')}
            </Text>
          </View>
        ) : placementExams.length === 0 ? (
          <View className="py-10 px-5 items-center justify-center bg-surface rounded-3xl border border-border/80 mb-5">
            <View className="w-12 h-12 rounded-2xl bg-surfaceSubtle items-center justify-center mb-2.5">
              <FileText size={24} color={colors.textTertiary} />
            </View>
            <Text className="text-sm text-textPrimary font-extrabold text-center">
              {t('placementUi.noExams')}
            </Text>
            <TouchableOpacity
              onPress={handleRefresh}
              className="mt-3.5 flex-row items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary"
              activeOpacity={0.85}
            >
              <RefreshCw size={14} color="#ffffff" />
              <Text className="text-xs font-extrabold text-white">{t('placementUi.reload')}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View className="mb-1">
            {placementExams.map((exam) => {
              const questionCount = getQuestionCount(exam)
              const ready = exam.is_published !== false && questionCount > 0
              return (
                <PlacementExamCard
                  key={exam._id}
                  exam={exam}
                  ready={ready}
                  questionCount={questionCount}
                  onPress={handleStartExam}
                />
              )
            })}
          </View>
        )}

        <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-xs mb-4">
          <Text className="text-[11px] font-black text-textSecondary uppercase tracking-wider mb-4">
            {t('placementUi.processTitle')}
          </Text>

          <View className="gap-4">
            {ASSESSMENT_STEPS.map((item, idx) => {
              const Icon = item.icon
              const isLast = idx === ASSESSMENT_STEPS.length - 1
              const stepColor =
                item.tone === 'ai'
                  ? colors.ai
                  : item.tone === 'info'
                    ? colors.info
                    : colors.primary
              const stepBg =
                item.tone === 'ai'
                  ? colors.aiSoft
                  : item.tone === 'info'
                    ? colors.infoSoft
                    : colors.primarySoft

              return (
                <View key={item.step} className="flex-row items-start">
                  <View className="items-center mr-3.5">
                    <View
                      className="w-10 h-10 rounded-2xl items-center justify-center"
                      style={{ backgroundColor: stepBg }}
                    >
                      <Icon size={18} color={stepColor} strokeWidth={2.1} />
                    </View>
                    {!isLast ? (
                      <View className="w-[1.5px] h-7 bg-border mt-1.5 rounded-full" />
                    ) : null}
                  </View>

                  <View className="flex-1 pt-0.5">
                    <Text className="text-[13px] font-extrabold text-textPrimary">
                      {item.step}. {t(item.title)}
                    </Text>
                    <Text className="text-xs text-textSecondary leading-5 mt-0.5">
                      {t(item.desc)}
                    </Text>
                  </View>
                </View>
              )
            })}
          </View>
        </View>

        <View className="flex-row gap-3">
          <TouchableOpacity
            onPress={() => router.push('/exam-history')}
            activeOpacity={0.85}
            className="flex-1 bg-surface rounded-2xl p-4 border border-border/80 shadow-2xs"
          >
            <View className="flex-row items-center justify-between mb-2.5">
              <View className="w-9 h-9 rounded-xl bg-primarySoft items-center justify-center border border-primary/20">
                <History size={17} color={colors.primary} strokeWidth={2.1} />
              </View>
              <ChevronRight size={16} color={colors.textTertiary} />
            </View>
            <Text className="text-xs font-extrabold text-textPrimary">{t('placementUi.examHistory')}</Text>
            <Text className="text-[11px] text-textSecondary mt-0.5 leading-4">
              {t('placementUi.historyDesc')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push('/roadmap')}
            activeOpacity={0.85}
            className="flex-1 bg-surface rounded-2xl p-4 border border-border/80 shadow-2xs"
          >
            <View className="flex-row items-center justify-between mb-2.5">
              <View
                className="w-9 h-9 rounded-xl items-center justify-center border"
                style={{
                  backgroundColor: colors.aiSoft,
                  borderColor: isDark ? 'rgba(168, 85, 247, 0.35)' : '#DDD6FE',
                }}
              >
                <Compass size={17} color={colors.ai} strokeWidth={2.1} />
              </View>
              <ChevronRight size={16} color={colors.textTertiary} />
            </View>
            <Text className="text-xs font-extrabold text-textPrimary">{t('placementUi.targetRoadmap')}</Text>
            <Text className="text-[11px] text-textSecondary mt-0.5 leading-4">
              {t('placementUi.roadmapDesc')}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
      </View>

      <UserScoreEditModal
        visible={showEditScoreModal}
        onClose={() => setShowEditScoreModal(false)}
      />
    </SafeAreaView>
  )
}
