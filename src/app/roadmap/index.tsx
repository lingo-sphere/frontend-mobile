// Màn hình lộ trình học tập (giao diện thẻ tổng quan + trục thời gian các chặng) và chinh phục mục tiêu điểm số TOEIC cá nhân hóa từ dữ liệu thật
import { useState, useMemo, useCallback, useEffect, useRef } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  Easing,
} from 'react-native-reanimated'
import { router } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, Compass, Check, Clock, Lock, Target, ArrowRight, Edit3, Trophy } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { currentPlacementScores } from '@/features/toeic/lib/score.upgrade'
import {
  useCoursesProgressQuery,
  useVocabProgressQuery,
} from '@/features/progress/hooks/use.progress.query'
import { UserScoreEditModal } from '@/features/user/components/user.score.edit.modal'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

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
  useUiLanguage()
  const { t, i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors, isDark } = useTheme()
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
    data: vocabProgress,
    isLoading: isLoadingVocab,
    refetch: refetchVocabProgress,
  } = useVocabProgressQuery()

  const handleRefresh = useCallback(async () => {
    setRefreshing(true)
    try {
      await Promise.all([
        refetchCoursesProgress(),
        refetchVocabProgress(),
      ])
    } finally {
      setRefreshing(false)
    }
  }, [refetchCoursesProgress, refetchVocabProgress])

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
            : tUi('Đăng ký khóa học mục tiêu phù hợp với band điểm để được giảng viên hướng dẫn chiến thuật và giải đề chi tiết.'),
        skills: is4Skills
          ? ['Listening & Reading', 'Speaking AI Studio', 'Writing AI Essay', 'Time Strategy']
          : ['Part 1 - 4 Audio', 'Part 7 Passages', 'Time Strategy'],
        actionRoute: '/(tabs)/courses',
        actionLabel: coursesProgress.length > 0 ? t('roadmapExtra.phase3ActionContinue') : t('roadmapExtra.phase3ActionExplore'),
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
            ? isVi
              ? `Mục tiêu của bạn là ${targetScore} điểm. Duy trì chuỗi học và làm lại bài thi đầu vào để cập nhật điểm khi sẵn sàng.`
              : `Your goal is ${targetScore} points. Keep your streak and retake the placement test to update your score when ready.`
            : t('roadmapExtra.phase5NoTargetDesc'),
        skills: ['Chứng chỉ hoàn thành', 'Thống kê năng lực', 'ETS Benchmark'],
        // Không có đề thi mô phỏng: xác nhận điểm bằng cách làm lại bài thi đầu vào
        actionRoute: '/placement-test',
        actionLabel: isVi ? 'Làm lại bài thi đầu vào' : 'Retake placement test',
      },
    ]
  }, [hasPlacementTested, currentScore, learnedWordsCount, coursesProgress, targetScore, is4Skills, maxScore, placement.swTotal, t, isVi])

  const isLoading = isLoadingCourses || isLoadingVocab

  // Thanh chọn 2/4 kỹ năng: nền trắng trượt mượt giữa 2 tab
  const [segmentWidth, setSegmentWidth] = useState(0)
  const segmentX = useSharedValue(0)
  const segmentReady = useRef(false)
  useEffect(() => {
    if (segmentWidth <= 0) return
    const target = skillsMode === '4SKILLS' ? segmentWidth : 0
    // Lần đo đầu tiên đặt thẳng vị trí, các lần đổi tab sau mới trượt
    if (!segmentReady.current) {
      segmentX.value = target
      segmentReady.current = true
      return
    }
    segmentX.value = withTiming(target, { duration: 260, easing: Easing.out(Easing.cubic) })
  }, [skillsMode, segmentWidth, segmentX])
  const segmentIndicatorStyle = useAnimatedStyle(() => ({ transform: [{ translateX: segmentX.value }] }))
  const completedCount = checkpoints.filter((c) => c.status === 'COMPLETED').length
  const scoreProgress = targetScore > 0 ? Math.min(100, Math.round((currentScore / targetScore) * 100)) : 0
  const remainingPoints = targetScore > 0 ? Math.max(0, targetScore - currentScore) : 0

  const card = {
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderCurve: 'continuous' as const,
    borderWidth: 1,
    borderColor: isDark ? colors.border : '#E6EAF2',
  }

  const statusMeta = (status: RoadmapCheckpoint['status']) =>
    status === 'COMPLETED'
      ? { label: isVi ? 'Hoàn thành' : 'Completed', fg: colors.success, bg: colors.successSoft }
      : status === 'IN_PROGRESS'
        ? { label: isVi ? 'Đang học' : 'In progress', fg: colors.primary, bg: colors.primarySoft }
        : { label: isVi ? 'Chưa mở' : 'Locked', fg: colors.textTertiary, bg: colors.surfaceSubtle }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={['top']}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingHorizontal: 16,
          paddingVertical: 10,
          backgroundColor: colors.surface,
          borderBottomWidth: 1,
          borderBottomColor: colors.borderLight,
        }}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          activeOpacity={0.75}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={{
            width: 36,
            height: 36,
            borderRadius: 12,
            borderCurve: 'continuous',
            backgroundColor: colors.surfaceSubtle,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ArrowLeft size={18} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: colors.textPrimary, letterSpacing: -0.2 }} numberOfLines={1}>
            {t('roadmap.title')}
          </Text>
          <Text style={{ fontSize: 11.5, color: colors.textTertiary, marginTop: 1 }} numberOfLines={1}>
            {targetScore > 0 ? t('roadmapExtra.headerTarget', { score: targetScore }) : t('roadmapExtra.headerDefault')}
          </Text>
        </View>
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: 12,
            borderCurve: 'continuous',
            backgroundColor: colors.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Compass size={18} color={colors.primary} />
        </View>
      </View>

      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: 40, gap: 16 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.primary} colors={[colors.primary]} />
        }
      >
        {/* Thẻ tổng quan: điểm hiện tại → mục tiêu, tiến độ các chặng */}
        <Animated.View
          layout={LinearTransition.duration(260).easing(Easing.out(Easing.cubic))}
          style={{
            borderRadius: 24,
            borderCurve: 'continuous',
            padding: 18,
            backgroundColor: isDark ? '#141A3D' : '#1E2A8A',
            overflow: 'hidden',
          }}
        >
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              right: -40,
              top: -50,
              width: 170,
              height: 170,
              borderRadius: 85,
              backgroundColor: 'rgba(129,140,248,0.28)',
            }}
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Trophy size={14} color="#FCD34D" strokeWidth={2.2} />
              <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#C7D2FE', letterSpacing: 0.4 }}>
                {isVi ? 'HÀNH TRÌNH TOEIC' : 'TOEIC JOURNEY'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setShowEditTargetModal(true)}
              activeOpacity={0.8}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 999,
                backgroundColor: 'rgba(255,255,255,0.14)',
              }}
            >
              <Edit3 size={11} color="#ffffff" />
              <Text style={{ fontSize: 11, fontWeight: '800', color: '#ffffff' }}>
                {targetScore > 0 ? (isVi ? 'Đổi mục tiêu' : 'Edit goal') : t('roadmapExtra.setTargetBadge')}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 14 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#A5B4FC' }}>{isVi ? 'Hiện tại' : 'Current'}</Text>
              <Text style={{ fontSize: 30, fontWeight: '900', color: '#ffffff', fontVariant: ['tabular-nums'], letterSpacing: -0.5 }}>
                {currentScore > 0 ? currentScore : '—'}
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#A5B4FC' }}>{` /${maxScore}`}</Text>
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Target size={12} color="#A5B4FC" />
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#A5B4FC' }}>{isVi ? 'Mục tiêu' : 'Goal'}</Text>
              </View>
              <Text style={{ fontSize: 22, fontWeight: '900', color: '#FCD34D', fontVariant: ['tabular-nums'] }}>
                {targetScore > 0 ? targetScore : '—'}
              </Text>
              {is4Skills && Number(user?.target_toeic_4skills_sw_score) > 0 ? (
                <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#FDE68A', fontVariant: ['tabular-nums'] }}>
                  {`S&W ${Math.min(400, Number(user?.target_toeic_4skills_sw_score))}/400`}
                </Text>
              ) : null}
            </View>
          </View>

          <View style={{ height: 8, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.14)', marginTop: 12, overflow: 'hidden' }}>
            <View
              style={{
                height: '100%',
                width: `${Math.max(scoreProgress, currentScore > 0 ? 4 : 0)}%`,
                borderRadius: 999,
                backgroundColor: scoreProgress >= 100 ? '#34D399' : '#FCD34D',
              }}
            />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
            <Text style={{ fontSize: 11.5, fontWeight: '600', color: '#C7D2FE' }}>
              {targetScore <= 0
                ? isVi
                  ? 'Đặt mục tiêu để theo dõi tiến độ'
                  : 'Set a goal to track progress'
                : remainingPoints > 0
                  ? isVi
                    ? `Còn ${remainingPoints} điểm nữa`
                    : `${remainingPoints} points to go`
                  : isVi
                    ? 'Đã đạt mục tiêu 🎉'
                    : 'Goal reached 🎉'}
            </Text>
            <Text style={{ fontSize: 11.5, fontWeight: '800', color: '#ffffff' }}>
              {isVi ? `${completedCount}/${checkpoints.length} chặng` : `${completedCount}/${checkpoints.length} stages`}
            </Text>
          </View>

          {is4Skills && (placement.listening > 0 || placement.reading > 0 || placement.speaking > 0 || placement.writing > 0) ? (
            <Animated.View
              entering={FadeIn.duration(240)}
              exiting={FadeOut.duration(160)}
              style={{ flexDirection: 'row', gap: 6, marginTop: 14 }}
            >
              {[
                { k: 'L', v: placement.listening, m: 495 },
                { k: 'R', v: placement.reading, m: 495 },
                { k: 'S', v: placement.speaking, m: 200 },
                { k: 'W', v: placement.writing, m: 200 },
              ].map((item) => (
                <View
                  key={item.k}
                  style={{
                    flex: 1,
                    alignItems: 'center',
                    paddingVertical: 7,
                    borderRadius: 12,
                    backgroundColor: 'rgba(255,255,255,0.1)',
                  }}
                >
                  <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#A5B4FC' }}>{item.k}</Text>
                  <Text style={{ fontSize: 13, fontWeight: '900', color: '#ffffff', fontVariant: ['tabular-nums'] }}>
                    {item.v}
                    <Text style={{ fontSize: 10, fontWeight: '600', color: '#A5B4FC' }}>{`/${item.m}`}</Text>
                  </Text>
                </View>
              ))}
            </Animated.View>
          ) : null}
        </Animated.View>

        {/* Chọn thang điểm 2 / 4 kỹ năng */}
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: isDark ? colors.surfaceSubtle : '#ECEFF4',
            borderRadius: 14,
            borderCurve: 'continuous',
            padding: 3,
          }}
          onLayout={(e) => setSegmentWidth((e.nativeEvent.layout.width - 6) / 2)}
        >
          {segmentWidth > 0 ? (
            <Animated.View
              pointerEvents="none"
              style={[
                {
                  position: 'absolute',
                  top: 3,
                  bottom: 3,
                  left: 3,
                  width: segmentWidth,
                  borderRadius: 11,
                  borderCurve: 'continuous',
                  backgroundColor: colors.surface,
                  shadowColor: '#0f172a',
                  shadowOpacity: isDark ? 0 : 0.08,
                  shadowRadius: 6,
                  shadowOffset: { width: 0, height: 2 },
                  elevation: 2,
                },
                segmentIndicatorStyle,
              ]}
            />
          ) : null}
          {(['2SKILLS', '4SKILLS'] as const).map((mode) => {
            const active = skillsMode === mode
            return (
              <TouchableOpacity
                key={mode}
                onPress={() => setSkillsMode(mode)}
                activeOpacity={0.85}
                style={{
                  flex: 1,
                  paddingVertical: 8,
                  borderRadius: 11,
                  borderCurve: 'continuous',
                  alignItems: 'center',
                  backgroundColor: segmentWidth > 0 || !active ? 'transparent' : colors.surface,
                }}
              >
                <Text
                  style={{ fontSize: 12.5, fontWeight: active ? '800' : '600', color: active ? colors.textPrimary : colors.textSecondary }}
                  numberOfLines={1}
                >
                  {mode === '4SKILLS' ? (isVi ? '4 kỹ năng · L&R + S&W' : '4 skills · L&R + S&W') : isVi ? '2 kỹ năng · L&R /990' : '2 skills · L&R /990'}
                </Text>
              </TouchableOpacity>
            )
          })}
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 2 }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: colors.textPrimary, letterSpacing: -0.25 }}>
            {t('roadmapExtra.milestonesTitle')}
          </Text>
          <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textTertiary }}>
            {isVi ? `${checkpoints.length} chặng` : `${checkpoints.length} stages`}
          </Text>
        </View>

        {isLoading ? (
          <View style={{ paddingVertical: 48, alignItems: 'center' }}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text style={{ fontSize: 12, color: colors.textTertiary, marginTop: 8 }}>{t('roadmapExtra.syncing')}</Text>
          </View>
        ) : (
          <Animated.View key={skillsMode} entering={FadeIn.duration(280)}>
            {checkpoints.map((checkpoint, index) => {
              const isCompleted = checkpoint.status === 'COMPLETED'
              const isInProgress = checkpoint.status === 'IN_PROGRESS'
              const isLocked = checkpoint.status === 'LOCKED'
              const meta = statusMeta(checkpoint.status)
              const isLast = index === checkpoints.length - 1

              return (
                <View key={checkpoint.id} style={{ flexDirection: 'row', gap: 12 }}>
                  {/* Trục thời gian */}
                  <View style={{ width: 30, alignItems: 'center' }}>
                    <View
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: 15,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: isCompleted ? colors.success : isInProgress ? colors.primary : colors.surface,
                        borderWidth: isLocked ? 1.5 : 0,
                        borderColor: colors.border,
                      }}
                    >
                      {isCompleted ? (
                        <Check size={16} color="#ffffff" strokeWidth={3} />
                      ) : isLocked ? (
                        <Lock size={13} color={colors.textTertiary} />
                      ) : (
                        <Text style={{ fontSize: 13, fontWeight: '900', color: '#ffffff' }}>{index + 1}</Text>
                      )}
                    </View>
                    {!isLast ? (
                      <View
                        style={{
                          width: 2,
                          flex: 1,
                          marginVertical: 4,
                          borderRadius: 1,
                          backgroundColor: isCompleted ? colors.success : colors.border,
                          opacity: isCompleted ? 0.55 : 1,
                        }}
                      />
                    ) : null}
                  </View>

                  {/* Thẻ chặng */}
                  <View
                    style={[
                      card,
                      {
                        flex: 1,
                        padding: 14,
                        marginBottom: isLast ? 0 : 14,
                        borderColor: isInProgress ? colors.primary : card.borderColor,
                        borderWidth: isInProgress ? 1.5 : 1,
                        opacity: isLocked ? 0.78 : 1,
                      },
                    ]}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <Text style={{ fontSize: 11, fontWeight: '800', color: colors.textTertiary, letterSpacing: 0.3 }}>
                        {isVi ? `CHẶNG ${index + 1}` : `STAGE ${index + 1}`}
                      </Text>
                      <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: meta.bg }}>
                        <Text style={{ fontSize: 10.5, fontWeight: '800', color: meta.fg }}>{meta.label}</Text>
                      </View>
                    </View>

                    <Text style={{ fontSize: 14.5, fontWeight: '800', color: colors.textPrimary, marginTop: 6, lineHeight: 20 }}>
                      {checkpoint.title}
                    </Text>

                    <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginTop: 6 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Target size={12} color={colors.primary} />
                        <Text style={{ fontSize: 11.5, fontWeight: '800', color: colors.primary }}>{checkpoint.targetScore}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Clock size={12} color={colors.textTertiary} />
                        <Text style={{ fontSize: 11.5, fontWeight: '600', color: colors.textTertiary }}>{checkpoint.duration}</Text>
                      </View>
                    </View>

                    <Text style={{ fontSize: 12.5, lineHeight: 19, color: colors.textSecondary, marginTop: 8 }}>
                      {checkpoint.description}
                    </Text>

                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                      {checkpoint.skills.map((skill) => (
                        <View
                          key={skill}
                          style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: colors.surfaceSubtle }}
                        >
                          <Text style={{ fontSize: 10.5, fontWeight: '600', color: colors.textSecondary }}>{skill}</Text>
                        </View>
                      ))}
                    </View>

                    {isLocked ? (
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 6,
                          marginTop: 12,
                          paddingTop: 10,
                          borderTopWidth: 1,
                          borderTopColor: colors.borderLight,
                        }}
                      >
                        <Lock size={12} color={colors.textTertiary} />
                        <Text style={{ fontSize: 11.5, fontWeight: '600', color: colors.textTertiary, flex: 1 }}>
                          {isVi ? 'Hoàn thành các chặng trước để mở khóa' : 'Finish previous stages to unlock'}
                        </Text>
                      </View>
                    ) : (
                      <TouchableOpacity
                        onPress={() =>
                          checkpoint.actionRoute === '/(tabs)/courses' && coursesProgress.length > 0
                            ? router.push({ pathname: '/(tabs)/courses', params: { tab: 'my-courses', at: String(Date.now()) } })
                            : router.push(checkpoint.actionRoute as never)
                        }
                        activeOpacity={0.85}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 6,
                          marginTop: 12,
                          paddingVertical: 10,
                          borderRadius: 12,
                          borderCurve: 'continuous',
                          backgroundColor: isInProgress ? colors.primary : colors.successSoft,
                        }}
                      >
                        <Text style={{ fontSize: 12.5, fontWeight: '800', color: isInProgress ? '#ffffff' : colors.success }}>
                          {checkpoint.actionLabel}
                        </Text>
                        <ArrowRight size={14} color={isInProgress ? '#ffffff' : colors.success} strokeWidth={2.4} />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              )
            })}
          </Animated.View>
        )}
      </ScrollView>

      <UserScoreEditModal visible={showEditTargetModal} onClose={() => setShowEditTargetModal(false)} />
    </SafeAreaView>
  )
}
