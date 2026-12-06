// Màn hình đánh giá năng lực đầu vào TOEIC chuẩn ETS với hồ sơ baseline, danh sách đề thi và quy trình định vị trình độ trên di động
import { useCallback, useMemo, useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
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
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useActivePlacementExamsQuery } from '@/features/toeic/hooks/use.toeic.query'
import type { BackendToeicExam } from '@/features/toeic/schemas/exam.schema'
import { PlacementExamCard } from '@/features/toeic/components/placement.exam.card'
import { UserScoreEditModal } from '@/features/user/components/user.score.edit.modal'
import { showConfirm } from '@/components/ui/feedback/feedback.service'

function getQuestionCount(exam: BackendToeicExam): number {
  if (Array.isArray(exam.parts) && exam.parts.length > 0) {
    return exam.parts.reduce(
      (sum, part) => sum + (Array.isArray(part.questions) ? part.questions.length : 0),
      0,
    )
  }
  if (Array.isArray(exam.questions)) {
    return exam.questions.length
  }
  return exam.total_questions ?? 0
}

function getLevelInfo(score: number, tested: boolean, isVi: boolean) {
  if (!tested && score === 0) {
    return {
      name: isVi ? 'Chưa đánh giá' : 'Not Assessed',
      color: '#CBD5E1',
      bg: 'rgba(148, 163, 184, 0.16)',
      border: 'rgba(148, 163, 184, 0.35)',
    }
  }
  if (score < 450) {
    return {
      name: isVi ? 'Sơ cấp (Cơ bản)' : 'Beginner (Basic)',
      color: '#FBBF24',
      bg: 'rgba(251, 191, 36, 0.16)',
      border: 'rgba(251, 191, 36, 0.35)',
    }
  }
  if (score < 650) {
    return {
      name: isVi ? 'Trung cấp (Giao tiếp)' : 'Intermediate (Conversational)',
      color: '#818CF8',
      bg: 'rgba(129, 140, 248, 0.18)',
      border: 'rgba(129, 140, 248, 0.4)',
    }
  }
  if (score < 850) {
    return {
      name: isVi ? 'Cao cấp (Chuyên nghiệp)' : 'Advanced (Professional)',
      color: '#60A5FA',
      bg: 'rgba(96, 165, 250, 0.18)',
      border: 'rgba(96, 165, 250, 0.4)',
    }
  }
  return {
    name: isVi ? 'Xuất sắc (Thành thạo)' : 'Proficient (Mastery)',
    color: '#C4B5FD',
    bg: 'rgba(196, 181, 253, 0.18)',
    border: 'rgba(196, 181, 253, 0.4)',
  }
}

const ASSESSMENT_STEPS = [
  {
    step: '1',
    titleVi: 'Chọn bài thi 2 hoặc 4 kỹ năng',
    titleEn: 'Choose a 2-skill or 4-skill test',
    descVi: 'Làm bài trực tiếp trên ứng dụng với âm thanh chuẩn và đồng hồ bấm giờ tự động.',
    descEn: 'Take the test directly in the app with standard audio and an automatic timer.',
    icon: ClipboardCheck,
    color: '#2B35CE',
    bg: '#EEF2FF',
  },
  {
    step: '2',
    titleVi: 'Chấm điểm & phân tích AI tức thì',
    titleEn: 'Instant AI scoring & analysis',
    descVi: 'Hệ thống quy đổi điểm TOEIC và chỉ rõ điểm mạnh, lỗ hổng kiến thức ở từng kỹ năng.',
    descEn: 'Automatically converts your TOEIC score and highlights strengths and gaps in each skill.',
    icon: Sparkles,
    color: '#5B21B6',
    bg: '#F3E8FF',
  },
  {
    step: '3',
    titleVi: 'Mở khóa lộ trình học cá nhân hóa',
    titleEn: 'Unlock your personalized roadmap',
    descVi: 'Gợi ý ngay khóa học, bộ từ vựng SRS và bài luyện tập sát mục tiêu điểm của bạn.',
    descEn: 'Get instant course, SRS vocabulary, and practice recommendations tailored to your score goal.',
    icon: Compass,
    color: '#0284C7',
    bg: '#E0F2FE',
  },
] as const

export default function PlacementTestScreen() {
  const { t, i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const user = useAuthStore((state) => state.user)
  const [showEditScoreModal, setShowEditScoreModal] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const { data: rawExams = [], isLoading, refetch } = useActivePlacementExamsQuery()

  useFocusEffect(
    useCallback(() => {
      void refetch()
    }, [refetch]),
  )

  const placementExams = useMemo(() => {
    const list = (Array.isArray(rawExams) ? rawExams : []).filter(
      (exam: BackendToeicExam) => exam.is_published !== false,
    )
    return [...list].sort((a, b) => {
      const aIsFour = a.placement_type === '4SKILLS' || a.skills_enabled === 'ALL' ? 1 : 0
      const bIsFour = b.placement_type === '4SKILLS' || b.skills_enabled === 'ALL' ? 1 : 0
      return aIsFour - bIsFour
    })
  }, [rawExams])

  const is4Skills = user?.placement_skills_type === '4SKILLS'
  const userPlacementScore =
    Number(
      is4Skills
        ? user?.placement_4skills_test_score ||
            user?.placement_test_score ||
            user?.placement_2skills_test_score
        : user?.placement_2skills_test_score ||
            user?.placement_test_score ||
            user?.placement_4skills_test_score,
    ) || 0
  const userTargetScore =
    Number(
      (is4Skills
        ? user?.target_toeic_4skills_score || user?.target_toeic_score
        : user?.target_toeic_2skills_score || user?.target_toeic_score) || user?.target_score,
    ) || 0
  const hasTested = Boolean(userPlacementScore > 0 || user?.placement_tested_at)
  const levelInfo = getLevelInfo(userPlacementScore, hasTested, isVi)

  const skillChips = [
    { label: 'Listening', value: user?.placement_listening_score },
    { label: 'Reading', value: user?.placement_reading_score },
    { label: 'Speaking', value: user?.placement_speaking_score },
    { label: 'Writing', value: user?.placement_writing_score },
  ].filter((item) => typeof item.value === 'number' && item.value > 0)

  const handleRefresh = async () => {
    setRefreshing(true)
    await refetch()
    setRefreshing(false)
  }

  const handleStartExam = (exam: BackendToeicExam) => {
    const totalQ = getQuestionCount(exam)
    const durationMins = exam.duration_minutes
    showConfirm({
      title: t('courseExam.startConfirmTitle'),
      message: t('courseExam.startConfirmWithMetaMsg', {
        title: exam.title,
        questions: totalQ,
        minutes: durationMins,
      }),
      confirmText: t('courseExam.startConfirmBtn'),
      cancelText: t('courseExam.startCancelBtn'),
      variant: 'primary',
      onConfirm: () => {
        router.push({
          pathname: '/toeic/[examId]',
          params: { examId: exam._id },
        })
      },
    })
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center justify-between px-4 py-3 bg-surface border-b border-border/70">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-full bg-surfaceSubtle items-center justify-center border border-border/70"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          activeOpacity={0.75}
        >
          <ChevronLeft size={20} color={theme.colors.textPrimary} strokeWidth={2.2} />
        </TouchableOpacity>

        <View className="flex-1 items-center mx-2">
          <Text className="text-[15px] font-black text-textPrimary tracking-tight">
            {isVi ? 'Đánh Giá Năng Lực Đầu Vào' : 'Placement Assessment'}
          </Text>
          <Text className="text-[11px] text-textSecondary font-medium mt-0.5">
            {isVi ? 'Định vị trình độ chuẩn ETS' : 'ETS-Standard Level Placement'}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => router.push('/exam-history')}
          className="w-9 h-9 rounded-full bg-primarySoft items-center justify-center border border-primary/20"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          activeOpacity={0.75}
        >
          <History size={17} color={theme.colors.primary} strokeWidth={2.1} />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="px-4 pt-4 pb-12"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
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
                {isVi ? 'Hồ sơ Năng lực Baseline' : 'Baseline Profile'}
              </Text>
            </View>

            <View
              className="px-2.5 py-1 rounded-full border"
              style={{ borderColor: levelInfo.border, backgroundColor: levelInfo.bg }}
            >
              <Text className="text-[10px] font-extrabold" style={{ color: levelInfo.color }}>
                {levelInfo.name}
              </Text>
            </View>
          </View>

          <View className="flex-row items-baseline justify-between gap-2">
            <Text className="text-2xl font-black text-white tracking-tight">
              {hasTested
                ? `${userPlacementScore} / 990 TOEIC`
                : isVi
                  ? 'Chưa có kết quả đầu vào'
                  : 'No placement score yet'}
            </Text>
          </View>

          {userTargetScore > 0 ? (
            <View className="flex-row items-center gap-1.5 mt-2">
              <Target size={13} color="#A5B4FC" />
              <Text className="text-xs font-bold text-indigo-200">
                {isVi
                  ? `Mục tiêu hiện tại: ${userTargetScore}+ TOEIC`
                  : `Current target: ${userTargetScore}+ TOEIC`}
              </Text>
            </View>
          ) : null}

          <Text className="text-xs text-slate-300 mt-1.5 leading-5">
            {hasTested
              ? isVi
                ? 'Điểm xuất phát đã được hệ thống lưu trữ làm căn cứ đo lường mức độ tiến bộ qua từng tuần học.'
                : 'Your baseline score is saved to measure weekly learning progress.'
              : isVi
                ? 'Hoàn thành bài kiểm tra 2 kỹ năng hoặc 4 kỹ năng bên dưới để định vị chính xác trình độ và mở khóa lộ trình học phù hợp.'
                : 'Complete a 2-skill or 4-skill test below to pinpoint your level and unlock a tailored study roadmap.'}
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
                {hasTested
                  ? isVi
                    ? 'Điều chỉnh điểm số'
                    : 'Adjust Score'
                  : isVi
                    ? 'Nhập điểm tự đánh giá'
                    : 'Enter Self-Assessment'}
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
              <Text className="text-xs font-extrabold text-indigo-100">
                {isVi ? 'Lịch sử' : 'History'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View className="flex-row items-center justify-between px-1 mb-3">
          <Text className="text-[11px] font-black text-textSecondary uppercase tracking-wider">
            {isVi ? 'Danh sách đề thi đánh giá' : 'Placement Tests'}
          </Text>
          <View className="px-2.5 py-1 rounded-full bg-primarySoft border border-primary/20">
            <Text className="text-[11px] font-extrabold text-primary">
              {isVi
                ? `${placementExams.length} đề thi`
                : `${placementExams.length} ${placementExams.length === 1 ? 'test' : 'tests'}`}
            </Text>
          </View>
        </View>

        {isLoading ? (
          <View className="py-12 items-center justify-center bg-surface rounded-3xl border border-border/80 mb-5">
            <ActivityIndicator size="small" color={theme.colors.primary} />
            <Text className="text-xs text-textSecondary mt-2.5 font-semibold">
              {isVi ? 'Đang tải đề thi đầu vào...' : 'Loading placement tests...'}
            </Text>
          </View>
        ) : placementExams.length === 0 ? (
          <View className="py-10 px-5 items-center justify-center bg-surface rounded-3xl border border-border/80 mb-5">
            <View className="w-12 h-12 rounded-2xl bg-surfaceSubtle items-center justify-center mb-2.5">
              <FileText size={24} color={theme.colors.textTertiary} />
            </View>
            <Text className="text-sm text-textPrimary font-extrabold text-center">
              {isVi ? 'Chưa có đề thi phân loại khả dụng' : 'No placement tests available yet'}
            </Text>
            <TouchableOpacity
              onPress={handleRefresh}
              className="mt-3.5 flex-row items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary"
              activeOpacity={0.85}
            >
              <RefreshCw size={14} color="#ffffff" />
              <Text className="text-xs font-extrabold text-white">
                {isVi ? 'Tải lại' : 'Reload'}
              </Text>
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
            {isVi ? 'Quy trình định vị năng lực' : 'How Placement Works'}
          </Text>

          <View className="gap-4">
            {ASSESSMENT_STEPS.map((item, idx) => {
              const Icon = item.icon
              const isLast = idx === ASSESSMENT_STEPS.length - 1
              return (
                <View key={item.step} className="flex-row items-start">
                  <View className="items-center mr-3.5">
                    <View
                      className="w-10 h-10 rounded-2xl items-center justify-center"
                      style={{ backgroundColor: item.bg }}
                    >
                      <Icon size={18} color={item.color} strokeWidth={2.1} />
                    </View>
                    {!isLast ? (
                      <View className="w-[1.5px] h-7 bg-slate-200 mt-1.5 rounded-full" />
                    ) : null}
                  </View>

                  <View className="flex-1 pt-0.5">
                    <Text className="text-[13px] font-extrabold text-textPrimary">
                      {item.step}. {isVi ? item.titleVi : item.titleEn}
                    </Text>
                    <Text className="text-xs text-textSecondary leading-5 mt-0.5">
                      {isVi ? item.descVi : item.descEn}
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
                <History size={17} color={theme.colors.primary} strokeWidth={2.1} />
              </View>
              <ChevronRight size={16} color={theme.colors.textTertiary} />
            </View>
            <Text className="text-xs font-extrabold text-textPrimary">
              {isVi ? 'Lịch sử bài thi' : 'Exam History'}
            </Text>
            <Text className="text-[11px] text-textSecondary mt-0.5 leading-4">
              {isVi ? 'Xem lại kết quả & giải thích chi tiết' : 'Review results & detailed explanations'}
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
                style={{ backgroundColor: '#F3E8FF', borderColor: '#DDD6FE' }}
              >
                <Compass size={17} color="#5B21B6" strokeWidth={2.1} />
              </View>
              <ChevronRight size={16} color={theme.colors.textTertiary} />
            </View>
            <Text className="text-xs font-extrabold text-textPrimary">
              {isVi ? 'Lộ trình mục tiêu' : 'Target Roadmap'}
            </Text>
            <Text className="text-[11px] text-textSecondary mt-0.5 leading-4">
              {isVi ? 'Kế hoạch học TOEIC theo trình độ' : 'TOEIC study plan for your level'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <UserScoreEditModal
        visible={showEditScoreModal}
        onClose={() => setShowEditScoreModal(false)}
      />
    </SafeAreaView>
  )
}
