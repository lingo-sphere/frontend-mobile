// Màn hình danh sách bài thi đánh giá năng lực đầu vào TOEIC (2 kỹ năng và 4 kỹ năng) trên di động
import { useCallback, useMemo, useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft,
  HelpCircle,
  AlertCircle,
  RefreshCw,
  History,
  Sparkles,
  Target,
  CheckCircle2,
  ChevronRight,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import {
  useToeicExamsQuery,
  useActivePlacementExamsQuery,
} from '@/features/toeic/hooks/use.toeic.query'
import type { BackendToeicExam } from '@/features/toeic/schemas/exam.schema'
import { PlacementExamCard } from '@/features/toeic/components/placement.exam.card'
import { showConfirm, showToast } from '@/components/ui/feedback/feedback.service'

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

function isExamReady(exam: BackendToeicExam): boolean {
  if (exam.is_published === false) return false
  return getQuestionCount(exam) > 0
}

export default function ToeicExamListScreen() {
  const router = useRouter()
  const { t } = useTranslation()
  const { colors } = useTheme()
  const [refreshing, setRefreshing] = useState(false)

  const {
    data: exams,
    isLoading,
    isError,
    refetch: refetchExams,
  } = useToeicExamsQuery()
  const { data: placementExams, refetch: refetchPlacement } = useActivePlacementExamsQuery()

  const allExams = useMemo(() => {
    const map = new Map<string, BackendToeicExam>()
    ;(placementExams || []).forEach((exam) => map.set(exam._id, exam))
    ;(exams || []).forEach((exam) => map.set(exam._id, exam))
    const isFour = (exam: BackendToeicExam) =>
      exam.placement_type === '4SKILLS' ||
      exam.skills_enabled === 'ALL' ||
      exam.skills_enabled === '4SKILLS' ||
      exam.skills_enabled === 'LRSW'
    return Array.from(map.values()).sort((a, b) => {
      return (isFour(a) ? 1 : 0) - (isFour(b) ? 1 : 0)
    })
  }, [exams, placementExams])

  const handleRefresh = useCallback(async () => {
    setRefreshing(true)
    try {
      await Promise.all([refetchExams(), refetchPlacement()])
    } finally {
      setRefreshing(false)
    }
  }, [refetchExams, refetchPlacement])

  const handleStartExam = (exam: BackendToeicExam) => {
    if (!isExamReady(exam)) {
      showToast({
        title: t('toeic.examUpdatingTitle'),
        message: t('toeic.examUpdatingMsg'),
        type: 'info',
      })
      return
    }

    const questionCount = getQuestionCount(exam)
    showConfirm({
      title: t('courseExam.startConfirmTitle'),
      message: t('courseExam.startConfirmWithMetaMsg', {
        title: exam.title,
        questions: questionCount,
        minutes: exam.duration_minutes,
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

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-background items-center justify-center p-6">
        <ActivityIndicator size="large" color={colors.primary} />
        <Text className="mt-3 text-xs font-medium text-textSecondary">{t('toeic.loadingList')}</Text>
      </SafeAreaView>
    )
  }

  if (isError) {
    return (
      <SafeAreaView className="flex-1 bg-background items-center justify-center p-6">
        <AlertCircle size={44} color={colors.error} />
        <Text className="text-base font-bold text-textPrimary mt-3">{t('toeic.loadError')}</Text>
        <Text className="text-xs text-textTertiary text-center mt-1 mb-4">
          {t('toeic.checkNetwork')}
        </Text>
        <TouchableOpacity
          className="flex-row items-center gap-1.5 bg-primary px-5 py-2.5 rounded-xl shadow-xs"
          onPress={handleRefresh}
          activeOpacity={0.8}
        >
          <RefreshCw size={16} color="#ffffff" />
          <Text className="text-xs font-bold text-white">{t('common.retry')}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView className={Platform.OS === 'ios' ? 'flex-1 bg-surface' : 'flex-1 bg-background'} edges={['top']}>
      <View className="flex-row items-center justify-between px-5 py-3.5 bg-surface border-b border-border/70">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full bg-surfaceSubtle items-center justify-center border border-border/80"
          activeOpacity={0.7}
        >
          <ArrowLeft size={20} color={colors.textPrimary} />
        </TouchableOpacity>

        <View className="flex-1 items-center mx-2">
          <Text className="text-base font-black text-textPrimary tracking-tight">
            {t('toeic.roomTitle')}
          </Text>
          <Text className="text-[11px] font-medium text-textSecondary mt-0.5">
            {t('toeic.roomSubtitle')}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => router.push('/exam-history')}
          className="w-10 h-10 rounded-full bg-primarySoft items-center justify-center border border-primary/20"
          activeOpacity={0.7}
        >
          <History size={18} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <View className="flex-1 bg-background">
      <FlatList
        data={allExams}
        keyExtractor={(item) => item._id}
        contentContainerClassName="px-5 pt-5 pb-12"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListHeaderComponent={
          <View className="mb-4">
            <View
              className="rounded-3xl p-5 overflow-hidden border mb-5 shadow-md"
              style={{ backgroundColor: '#0D152E', borderColor: 'rgba(99, 102, 241, 0.35)' }}
            >
              <View
                className="absolute -top-10 -right-10 w-36 h-36 rounded-full"
                style={{ backgroundColor: 'rgba(43, 53, 206, 0.35)' }}
              />
              <View
                className="absolute -bottom-12 -left-8 w-32 h-32 rounded-full"
                style={{ backgroundColor: 'rgba(99, 102, 241, 0.18)' }}
              />

              <View className="self-start flex-row items-center gap-1.5 px-3 py-1 rounded-full mb-3 border"
                style={{
                  backgroundColor: 'rgba(99, 102, 241, 0.22)',
                  borderColor: 'rgba(129, 140, 248, 0.35)',
                }}
              >
                <Sparkles size={12} color="#A5B4FC" />
                <Text className="text-[10px] font-black text-indigo-200 tracking-wider">
                  {t('toeic.heroEyebrow')}
                </Text>
              </View>

              <Text className="text-lg font-black text-white leading-6 mb-1.5">
                {t('toeic.heroTitle')}
              </Text>
              <Text className="text-xs text-slate-300 leading-5 mb-4">
                {t('toeic.heroSubtitle')}
              </Text>

              <View className="flex-row items-center gap-2 flex-wrap">
                <View
                  className="flex-row items-center gap-1.5 px-2.5 py-1.5 rounded-xl border"
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.08)',
                    borderColor: 'rgba(255, 255, 255, 0.14)',
                  }}
                >
                  <Target size={12} color="#818CF8" />
                  <Text className="text-[11px] font-bold text-slate-100">
                    {t('toeic.heroBenefitScore')}
                  </Text>
                </View>

                <View
                  className="flex-row items-center gap-1.5 px-2.5 py-1.5 rounded-xl border"
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.08)',
                    borderColor: 'rgba(255, 255, 255, 0.14)',
                  }}
                >
                  <Sparkles size={12} color="#C4B5FD" />
                  <Text className="text-[11px] font-bold text-slate-100">
                    {t('toeic.heroBenefitRoadmap')}
                  </Text>
                </View>

                <View
                  className="flex-row items-center gap-1.5 px-2.5 py-1.5 rounded-xl border"
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.08)',
                    borderColor: 'rgba(255, 255, 255, 0.14)',
                  }}
                >
                  <CheckCircle2 size={12} color="#34D399" />
                  <Text className="text-[11px] font-bold text-slate-100">
                    {t('toeic.heroBenefitFree')}
                  </Text>
                </View>
              </View>
            </View>

            <View className="flex-row items-center justify-between px-1">
              <Text className="text-[11px] font-black text-textSecondary tracking-wider">
                {t('toeic.sectionChooseExam')}
              </Text>
              <View className="px-2.5 py-1 rounded-full bg-primarySoft border border-primary/20">
                <Text className="text-[11px] font-extrabold text-primary">
                  {t('toeic.examsCount', { count: allExams.length })}
                </Text>
              </View>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <PlacementExamCard
            exam={item}
            ready={isExamReady(item)}
            questionCount={getQuestionCount(item)}
            onPress={handleStartExam}
          />
        )}
        ListFooterComponent={
          <TouchableOpacity
            onPress={() => router.push('/exam-history')}
            activeOpacity={0.85}
            className="mt-1 bg-surface rounded-2xl p-4 border border-border/80 flex-row items-center justify-between shadow-2xs"
          >
            <View className="flex-row items-center gap-3 flex-1 mr-2">
              <View className="w-10 h-10 rounded-xl bg-primarySoft items-center justify-center border border-primary/20">
                <History size={18} color={colors.primary} />
              </View>
              <View className="flex-1">
                <Text className="text-xs font-extrabold text-textPrimary">
                  {t('toeic.historyCardTitle')}
                </Text>
                <Text className="text-[11px] text-textSecondary mt-0.5 leading-4">
                  {t('toeic.historyCardSubtitle')}
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color={colors.textTertiary} />
          </TouchableOpacity>
        }
        ListEmptyComponent={
          <View className="p-8 items-center justify-center bg-surface rounded-3xl border border-border/80 mt-2">
            <HelpCircle size={44} color={colors.border} />
            <Text className="text-sm font-bold text-textPrimary mt-3">{t('toeic.emptyTitle')}</Text>
            <Text className="text-xs text-textTertiary text-center mt-1 leading-5">
              {t('toeic.emptyDesc')}
            </Text>
          </View>
        }
      />
      </View>
    </SafeAreaView>
  )
}
