// Màn hình lộ trình học tập và chinh phục mục tiêu điểm số TOEIC cá nhân hóa từ dữ liệu thật
import { useState, useMemo, useCallback } from 'react'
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
import { router } from 'expo-router'
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft,
  Compass,
  CheckCircle2,
  Lock,
  Sparkles,
  Target,
  ArrowRight,
  Edit3,
  Award,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { currentPlacementScores } from '@/features/toeic/lib/score.upgrade'
import {
  useCoursesProgressQuery,
  useExamHistoryQuery,
  useVocabProgressQuery,
} from '@/features/progress/hooks/use.progress.query'
import { UserScoreEditModal } from '@/features/user/components/user.score.edit.modal'

interface RoadmapCheckpoint {
  id: string
  title: string
  targetScore: string
  duration: string
  status: 'COMPLETED' | 'IN_PROGRESS' | 'LOCKED'
  description: string
  skills: string[]
  actionRoute: string
  actionLabel: string
}

export default function RoadmapScreen() {
  const { t } = useTranslation()
  const { colors } = useTheme()
  const user = useAuthStore((state) => state.user)
  const [showEditTargetModal, setShowEditTargetModal] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [skillsMode, setSkillsMode] = useState<'2SKILLS' | '4SKILLS'>(
    user?.placement_skills_type === '4SKILLS' ? '4SKILLS' : '2SKILLS',
  )

  const {
    data: coursesProgress = [],
    isLoading: isLoadingCourses,
    refetch: refetchCoursesProgress,
  } = useCoursesProgressQuery()
  const {
    data: rawExamHistory = [],
    isLoading: isLoadingExams,
    refetch: refetchExamHistory,
  } = useExamHistoryQuery()
  const {
    data: vocabProgress,
    isLoading: isLoadingVocab,
    refetch: refetchVocabProgress,
  } = useVocabProgressQuery()

  const handleRefresh = useCallback(async () => {
    setRefreshing(true)
    try {
      await Promise.all([
        refetchCoursesProgress(),
        refetchExamHistory(),
        refetchVocabProgress(),
      ])
    } finally {
      setRefreshing(false)
    }
  }, [refetchCoursesProgress, refetchExamHistory, refetchVocabProgress])

  const examHistory = Array.isArray(rawExamHistory) ? rawExamHistory : []
  const placement = currentPlacementScores(user, skillsMode)
  const is4Skills = skillsMode === '4SKILLS'
  const maxScore = placement.maxScore
  const rawTarget = placement.target || Number(user?.target_score) || 0
  const targetScore = rawTarget > 990 ? 990 : rawTarget
  const currentScore = placement.lrTotal || Math.min(990, Number(user?.current_estimated_score) || 0)
  const hasPlacementTested = Boolean(user?.placement_tested_at || currentScore > 0 || placement.swTotal > 0)
  const learnedWordsCount = typeof vocabProgress?.learned_words === 'number' ? Number(vocabProgress.learned_words) : 0

  const checkpoints: RoadmapCheckpoint[] = useMemo(() => {
    return [
      {
        id: 'stage-1',
        title: hasPlacementTested
          ? t('roadmapExtra.phase1DoneTitle')
          : t('roadmapExtra.phase1TodoTitle'),
        targetScore:
          currentScore > 0
            ? is4Skills
              ? `L&R ${currentScore}/990 • S&W ${placement.swTotal}/400`
              : `${currentScore}/${maxScore} TOEIC`
            : t('roadmapExtra.phase1TargetFallback'),
        duration: t('roadmapExtra.phase1Duration'),
        status: hasPlacementTested ? 'COMPLETED' : 'IN_PROGRESS',
        description: hasPlacementTested
          ? t('roadmapExtra.phase1DoneDesc', { current: currentScore, max: maxScore })
          : t('roadmapExtra.phase1TodoDesc'),
        skills: is4Skills
          ? ['Listening 495', 'Reading 495', 'Speaking 200', 'Writing 200']
          : ['Listening 100 câu', 'Reading 100 câu', 'ETS Diagnostic'],
        actionRoute: '/placement-test',
        actionLabel: hasPlacementTested ? t('roadmapExtra.phase1DoneAction') : t('roadmapExtra.phase1TodoAction'),
      },
      {
        id: 'stage-2',
        title: t('roadmapExtra.phase2Title'),
        targetScore: is4Skills ? 'L&R 450-550 • S&W 120+' : '450 - 550+',
        duration: t('roadmapExtra.phase2Duration'),
        status:
          learnedWordsCount >= 100
            ? 'COMPLETED'
            : hasPlacementTested
            ? 'IN_PROGRESS'
            : 'LOCKED',
        description:
          learnedWordsCount >= 100
            ? t('roadmapExtra.phase2DoneDesc', { count: learnedWordsCount })
            : t('roadmapExtra.phase2TodoDesc', { count: learnedWordsCount }),
        skills: is4Skills
          ? ['44 IPA', '600 ETS Words', 'Ngữ pháp cốt lõi', 'Phát âm & Câu mẫu']
          : ['44 IPA', '600 ETS Words', 'Ngữ pháp Part 5 & 6'],
        actionRoute: '/vocabulary',
        actionLabel: t('roadmapExtra.phase2Action'),
      },
      {
        id: 'stage-3',
        title: t('roadmapExtra.phase3Title'),
        targetScore: is4Skills ? 'L&R 550-750 • S&W 220+' : '550 - 750+',
        duration: t('roadmapExtra.phase3Duration'),
        status:
          coursesProgress.length > 0
            ? 'IN_PROGRESS'
            : hasPlacementTested
            ? 'IN_PROGRESS'
            : 'LOCKED',
        description:
          coursesProgress.length > 0
            ? t('roadmapExtra.phase3ActiveDesc', { count: coursesProgress.length })
            : 'Đăng ký khóa học mục tiêu phù hợp với band điểm để được giảng viên hướng dẫn chiến thuật và giải đề chi tiết.',
        skills: is4Skills
          ? ['Listening & Reading', 'Speaking AI Studio', 'Writing AI Essay', 'Time Strategy']
          : ['Part 1 - 4 Audio', 'Part 7 Passages', 'Time Strategy'],
        actionRoute: '/(tabs)/courses',
        actionLabel: coursesProgress.length > 0 ? t('roadmapExtra.phase3ActionContinue') : t('roadmapExtra.phase3ActionExplore'),
      },
      {
        id: 'stage-4',
        title: t('roadmapExtra.phase4Title'),
        targetScore:
          targetScore > 0
            ? `${Math.max(450, targetScore - 100)}+`
            : is4Skills
              ? 'L&R 750+ • S&W 280+'
              : '750+',
        duration: t('roadmapExtra.phase4Duration'),
        status:
          examHistory.length >= 3
            ? 'COMPLETED'
            : examHistory.length > 0
            ? 'IN_PROGRESS'
            : hasPlacementTested
            ? 'IN_PROGRESS'
            : 'LOCKED',
        description:
          examHistory.length > 0
            ? t('roadmapExtra.phase4DoneDesc', { count: examHistory.length, mode: is4Skills ? '4 skills' : '120m' })
            : t('roadmapExtra.phase4TodoDesc'),
        skills: ['Full Test 120m', 'AI Error Analysis', 'Score Maximizer'],
        actionRoute: '/toeic',
        actionLabel: t('roadmapExtra.phase4Action'),
      },
      {
        id: 'stage-5',
        title: t('roadmapExtra.phase5Title'),
        targetScore: targetScore > 0 ? `${targetScore} TOEIC` : t('roadmapExtra.phase5TargetFallback'),
        duration: t('roadmapExtra.phase5Duration'),
        status:
          targetScore > 0 && currentScore >= targetScore
            ? 'COMPLETED'
            : 'LOCKED',
        description:
          targetScore > 0 && currentScore >= targetScore
            ? t('roadmapExtra.phase5ReachedDesc', { current: currentScore, target: targetScore })
            : targetScore > 0
            ? t('roadmapExtra.phase5TargetDesc', { target: targetScore })
            : t('roadmapExtra.phase5NoTargetDesc'),
        skills: ['Chứng chỉ hoàn thành', 'Thống kê năng lực', 'ETS Benchmark'],
        actionRoute: '/toeic',
        actionLabel: t('roadmapExtra.phase5Action'),
      },
    ]
  }, [hasPlacementTested, currentScore, learnedWordsCount, coursesProgress, examHistory, targetScore, is4Skills, maxScore, placement.swTotal, t])

  const isLoading = isLoadingCourses || isLoadingExams || isLoadingVocab

  return (
    <SafeAreaView
      className={Platform.OS === 'ios' ? 'flex-1 bg-surface' : 'flex-1 bg-background'}
      edges={['top']}
    >
      <View className="flex-row items-center px-4 py-2.5 bg-surface border-b border-border/70">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60 mr-2.5"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <ArrowLeft size={18} color={colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 min-w-0 mr-2">
          <Text className="text-base font-black text-textPrimary" numberOfLines={1}>{t('roadmap.title')}</Text>
          <Text className="text-[11px] text-textTertiary font-medium" numberOfLines={1}>
            {targetScore > 0 ? t('roadmapExtra.headerTarget', { score: targetScore }) : t('roadmapExtra.headerDefault')}
          </Text>
        </View>
        <View className="w-9 h-9 rounded-xl bg-primarySoft items-center justify-center border border-primary/20 shrink-0">
          <Compass size={18} color={colors.primary} />
        </View>
      </View>

      <View className="flex-1 bg-background">
        <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="p-4 gap-3.5 pb-12"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <View className="bg-surface rounded-3xl border border-border/80 p-4 shadow-sm">
          <View className="flex-row justify-between items-center gap-2 mb-2.5">
            <TouchableOpacity
              onPress={() => setShowEditTargetModal(true)}
              activeOpacity={0.7}
              className="flex-row items-center gap-1.5 bg-primary px-3 py-1.5 rounded-xl shadow-sm flex-shrink"
            >
              <Target size={14} color="#ffffff" />
              <Text className="text-xs font-black text-white flex-shrink" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
                {targetScore > 0 ? t('roadmapExtra.targetBadge', { score: targetScore }) : t('roadmapExtra.setTargetBadge')}
              </Text>
              <Edit3 size={11} color="#ffffff" style={{ marginLeft: 2 }} />
            </TouchableOpacity>

            <View className="bg-surfaceSubtle px-2.5 py-1.5 rounded-xl border border-border/60 flex-row items-center gap-1 flex-shrink">
              <Award size={13} color={colors.primary} />
              <Text className="text-[11px] font-bold text-textSecondary flex-shrink" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
                {currentScore > 0 ? t('roadmapExtra.currentBadge', { current: currentScore, max: maxScore }) : t('roadmapExtra.noScoreBadge')}
              </Text>
            </View>
          </View>

          <View className="flex-row gap-2 mb-3">
            {(['2SKILLS', '4SKILLS'] as const).map((mode) => (
              <TouchableOpacity
                key={mode}
                onPress={() => setSkillsMode(mode)}
                activeOpacity={0.85}
                className={`flex-1 py-2 px-2 rounded-xl border items-center ${
                  skillsMode === mode ? 'bg-primary border-primary' : 'bg-surfaceSubtle border-border'
                }`}
              >
                <Text
                  className={`text-xs font-extrabold ${
                    skillsMode === mode ? 'text-white' : 'text-textSecondary'
                  }`}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                >
                  {mode === '4SKILLS' ? '4 kỹ năng (L&R 990 + S&W 400)' : '2 kỹ năng (/990)'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {is4Skills && (placement.listening > 0 || placement.reading > 0 || placement.speaking > 0 || placement.writing > 0) ? (
            <View className="flex-row flex-wrap gap-1.5 mb-2.5">
              <Text className="text-[11px] font-bold text-textSecondary bg-surfaceSubtle px-2 py-0.5 rounded-lg border border-border/60">
                L: {placement.listening}/495
              </Text>
              <Text className="text-[11px] font-bold text-textSecondary bg-surfaceSubtle px-2 py-0.5 rounded-lg border border-border/60">
                R: {placement.reading}/495
              </Text>
              <Text className="text-[11px] font-bold text-textSecondary bg-surfaceSubtle px-2 py-0.5 rounded-lg border border-border/60">
                S: {placement.speaking}/200
              </Text>
              <Text className="text-[11px] font-bold text-textSecondary bg-surfaceSubtle px-2 py-0.5 rounded-lg border border-border/60">
                W: {placement.writing}/200
              </Text>
            </View>
          ) : null}

          <Text className="text-sm font-black text-textPrimary mb-1.5">{t('roadmap.etsRoadmap')}</Text>
          <Text className="text-xs text-textSecondary leading-5">
            {t('roadmapExtra.heroDesc')}
          </Text>
        </View>

        <Text className="text-xs font-extrabold text-textPrimary px-1 uppercase tracking-wide">
          {t('roadmapExtra.milestonesTitle')}
        </Text>

        {isLoading ? (
          <View className="py-12 items-center justify-center">
            <ActivityIndicator size="small" color={colors.primary} />
            <Text className="text-xs text-textTertiary mt-2 font-medium">{t('roadmapExtra.syncing')}</Text>
          </View>
        ) : (
          <View className="gap-3">
            {checkpoints.map((checkpoint, index) => {
              const isCompleted = checkpoint.status === 'COMPLETED'
              const isInProgress = checkpoint.status === 'IN_PROGRESS'
              const isLocked = checkpoint.status === 'LOCKED'

              return (
                <View key={checkpoint.id} className="flex-row">
                  <View className="items-center mr-3 w-8">
                    <View
                      className={`w-8 h-8 rounded-full items-center justify-center border ${
                        isCompleted
                          ? 'bg-success border-success'
                          : isInProgress
                          ? 'bg-primary border-primary shadow-sm'
                          : 'bg-surfaceSubtle border-border'
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle2 size={16} color="#ffffff" />
                      ) : isInProgress ? (
                        <Sparkles size={16} color="#ffffff" />
                      ) : (
                        <Lock size={14} color={colors.textTertiary} />
                      )}
                    </View>
                    {index < checkpoints.length - 1 ? (
                      <View
                        className={`w-[2px] flex-1 my-1 ${
                          isCompleted ? 'bg-success/50' : 'bg-border'
                        }`}
                      />
                    ) : null}
                  </View>

                  <View
                    className={`flex-1 bg-surface rounded-2xl p-4 border shadow-sm ${
                      isInProgress ? 'border-primary/80 bg-primarySoft/20' : 'border-border/80'
                    }`}
                  >
                    <View className="flex-row justify-between items-center mb-2">
                      <View className="bg-primarySoft px-2 py-0.5 rounded-md border border-primary/20">
                        <Text className="text-[10px] font-extrabold text-primary">{checkpoint.targetScore}</Text>
                      </View>
                      <Text className="text-[10px] text-textTertiary font-medium">{checkpoint.duration}</Text>
                    </View>

                    <Text className="text-xs font-black text-textPrimary mb-1.5 leading-5">{checkpoint.title}</Text>
                    <Text className="text-xs leading-5 text-textSecondary mb-3 font-normal">{checkpoint.description}</Text>

                    <View className="flex-row flex-wrap gap-1.5 mb-3.5">
                      {checkpoint.skills.map((skill) => (
                        <View key={skill} className="bg-surfaceSubtle rounded-lg px-2 py-0.5 border border-border/60">
                          <Text className="text-[10px] font-semibold text-textSecondary">{skill}</Text>
                        </View>
                      ))}
                    </View>

                    <TouchableOpacity
                      onPress={() => router.push(checkpoint.actionRoute as never)}
                      className={`flex-row items-center justify-center gap-1.5 py-2.5 rounded-xl shadow-sm ${
                        isCompleted
                          ? 'bg-success'
                          : isInProgress
                          ? 'bg-primary'
                          : 'bg-surfaceSubtle border border-border/60 opacity-60'
                      }`}
                      disabled={isLocked}
                      activeOpacity={0.85}
                    >
                      <Text
                        className={`text-xs font-extrabold ${
                          isCompleted || isInProgress ? 'text-white' : 'text-textTertiary'
                        }`}
                      >
                        {checkpoint.actionLabel}
                      </Text>
                      <ArrowRight
                        size={15}
                        color={
                          isCompleted || isInProgress
                            ? colors.white
                            : colors.textTertiary
                        }
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              )
            })}
          </View>
        )}
        </ScrollView>
      </View>

      <UserScoreEditModal
        visible={showEditTargetModal}
        onClose={() => setShowEditTargetModal(false)}
      />
    </SafeAreaView>
  )
}
