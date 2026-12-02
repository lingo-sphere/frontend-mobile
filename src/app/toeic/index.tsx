// Màn hình danh sách đề thi TOEIC phân loại Full Test và luyện từng Part
import { useState, useMemo } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  ScrollView,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft,
  Search,
  Clock,
  HelpCircle,
  Award,
  ChevronRight,
  AlertCircle,
  RefreshCw,
  FileText,
  History,
  Sparkles,
  ArrowRight,
  X,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useToeicExamsQuery, useActivePlacementExamsQuery } from '@/features/toeic/hooks/use.toeic.query'
import type { BackendToeicExam } from '@/features/toeic/schemas/exam.schema'
import { showAlert, showConfirm } from '@/components/ui/feedback/feedback.service'

export default function ToeicExamListScreen() {
  const router = useRouter()
  const { t } = useTranslation()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedType, setSelectedType] = useState<string>('ALL')
  const { data: exams, isLoading, isError, refetch } = useToeicExamsQuery()
  const { data: placementExams } = useActivePlacementExamsQuery()

  const allExams = useMemo(() => {
    const map = new Map<string, BackendToeicExam>()
    ;(exams || []).forEach((e) => map.set(e._id, e))
    ;(placementExams || []).forEach((e) => map.set(e._id, e))
    return Array.from(map.values())
  }, [exams, placementExams])

  const filteredExams = allExams.filter((exam) => {
    const matchesSearch =
      exam.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (exam.code && exam.code.toLowerCase().includes(searchQuery.toLowerCase()))
    const matchesType =
      selectedType === 'ALL' ||
      (selectedType === 'FULL_TEST' && exam.exam_type === 'FULL_TEST' && !exam.is_system_placement) ||
      (selectedType === 'MINI_TEST' && exam.exam_type !== 'FULL_TEST' && !exam.is_system_placement) ||
      (selectedType === 'PLACEMENT' && exam.is_system_placement)
    return matchesSearch && matchesType
  })

  const primaryPlacement = placementExams && placementExams.length > 0 ? placementExams[0] : null

  const isExamReady = (exam: BackendToeicExam): boolean => {
    if (exam.is_published === false) return false
    if (Array.isArray(exam.parts) && exam.parts.length > 0) {
      return exam.parts.some((p) => Array.isArray(p.questions) && p.questions.length > 0)
    }
    if (Array.isArray(exam.questions)) {
      return exam.questions.length > 0
    }
    return typeof exam.total_questions === 'number' && exam.total_questions > 0
  }

  const handleStartExam = (exam: BackendToeicExam) => {
    if (!isExamReady(exam)) {
      showAlert({
        title: t('toeic.examUpdatingTitle'),
        message: t('toeic.examUpdatingMsg'),
        type: 'info',
      })
      return
    }
    showConfirm({
      title: t('courseExam.startConfirmTitle'),
      message: t('courseExam.startConfirmWithMetaMsg', {
        title: exam.title,
        questions: exam.total_questions,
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
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text className="mt-3 text-xs font-medium text-textSecondary">{t('toeic.loadingList')}</Text>
      </SafeAreaView>
    )
  }

  if (isError) {
    return (
      <SafeAreaView className="flex-1 bg-background items-center justify-center p-6">
        <AlertCircle size={44} color={theme.colors.error} />
        <Text className="text-base font-bold text-textPrimary mt-3">{t('toeic.loadError')}</Text>
        <Text className="text-xs text-textTertiary text-center mt-1 mb-4">{t('toeic.checkNetwork')}</Text>
        <TouchableOpacity className="flex-row items-center bg-primary px-5 py-2.5 rounded-xl shadow-xs" onPress={() => refetch()} activeOpacity={0.8}>
          <RefreshCw size={16} color="#ffffff" className="mr-1.5" />
          <Text className="text-xs font-bold text-white">{t('common.retry')}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-5 py-3 bg-surface border-b border-slate-100 shadow-xs">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-10 h-10 rounded-full bg-surfaceSubtle items-center justify-center border border-slate-200/80 shadow-xs"
          activeOpacity={0.7}
        >
          <ArrowLeft size={20} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 items-center mx-2">
          <Text className="text-base font-extrabold text-textPrimary">{t('toeic.roomTitle')}</Text>
          <Text className="text-[11px] text-textTertiary mt-0.5">{t('toeic.roomSubtitle')}</Text>
        </View>
        <TouchableOpacity
          onPress={() => router.push('/exam-history')}
          className="w-10 h-10 rounded-full bg-surfaceSubtle items-center justify-center border border-slate-200/80 shadow-xs"
          activeOpacity={0.7}
        >
          <History size={18} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredExams}
        keyExtractor={(item) => item._id}
        contentContainerClassName="p-5 pb-12"
        showsVerticalScrollIndicator={false}
        refreshing={isLoading}
        onRefresh={refetch}
        ListHeaderComponent={
          <View>
            <View className="flex-row items-center bg-surface rounded-2xl px-3.5 h-11 border border-slate-200/80 mb-4 shadow-xs">
              <Search size={18} color={theme.colors.textTertiary} />
              <TextInput
                className="flex-1 text-xs text-textPrimary font-medium ml-2"
                placeholder={t('toeic.searchPlaceholder')}
                placeholderTextColor={theme.colors.textDisabled}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery ? (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <X size={16} color={theme.colors.textTertiary} />
                </TouchableOpacity>
              ) : null}
            </View>

            {primaryPlacement && (
              <TouchableOpacity
                className="bg-slate-900 p-5 rounded-3xl mb-5 shadow-sm border border-indigo-500/30"
                onPress={() => handleStartExam(primaryPlacement)}
                activeOpacity={0.9}
              >
                <View className="flex-row items-center justify-between mb-2">
                  <View className="flex-row items-center gap-1.5 bg-indigo-500/20 px-2.5 py-1 rounded-full border border-indigo-500/30">
                    <Sparkles size={12} color="#818cf8" />
                    <Text className="text-[10px] font-extrabold text-indigo-300 tracking-wider">
                      {t('toeic.placementRecommendation')}
                    </Text>
                  </View>
                  <View className="flex-row items-center gap-1">
                    <Clock size={12} color="#94a3b8" />
                    <Text className="text-xs font-semibold text-slate-300">
                      {primaryPlacement.duration_minutes || 60} {t('toeic.minutesUnit')}
                    </Text>
                  </View>
                </View>
                <Text className="text-base font-bold text-white mb-1.5">
                  {primaryPlacement.title || t('toeic.placementTitle')}
                </Text>
                <Text className="text-xs text-slate-300 leading-4 mb-4">
                  {t('toeic.placementDesc')}
                </Text>
                <View className="flex-row items-center justify-between pt-3 border-t border-slate-800">
                  <Text className="text-xs font-bold text-indigo-400">
                    {t('toeic.placementFeatures')}
                  </Text>
                  <View className="flex-row items-center gap-1 bg-primary px-3.5 py-2 rounded-xl shadow-xs">
                    <Text className="text-xs font-bold text-white">
                      {isExamReady(primaryPlacement) ? t('toeic.enterTestNow') : t('toeic.updating')}
                    </Text>
                    {isExamReady(primaryPlacement) ? <ArrowRight size={13} color="#ffffff" /> : null}
                  </View>
                </View>
              </TouchableOpacity>
            )}

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="flex-row gap-2 mb-4">
              <TouchableOpacity
                className={`px-4 py-2 rounded-full border ${selectedType === 'ALL' ? 'bg-primary border-primary shadow-xs' : 'bg-surface border-slate-200/80'}`}
                onPress={() => setSelectedType('ALL')}
                activeOpacity={0.8}
              >
                <Text className={`text-xs font-bold ${selectedType === 'ALL' ? 'text-white' : 'text-textSecondary'}`}>
                  {t('common.all')} ({allExams.length})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className={`px-4 py-2 rounded-full border ${selectedType === 'PLACEMENT' ? 'bg-primary border-primary shadow-xs' : 'bg-surface border-slate-200/80'}`}
                onPress={() => setSelectedType('PLACEMENT')}
                activeOpacity={0.8}
              >
                <Text className={`text-xs font-bold ${selectedType === 'PLACEMENT' ? 'text-white' : 'text-textSecondary'}`}>
                  {t('toeic.placementTests')} ({placementExams?.length || 0})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className={`px-4 py-2 rounded-full border ${selectedType === 'FULL_TEST' ? 'bg-primary border-primary shadow-xs' : 'bg-surface border-slate-200/80'}`}
                onPress={() => setSelectedType('FULL_TEST')}
                activeOpacity={0.8}
              >
                <Text className={`text-xs font-bold ${selectedType === 'FULL_TEST' ? 'text-white' : 'text-textSecondary'}`}>
                  {t('toeic.fullTest')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className={`px-4 py-2 rounded-full border ${selectedType === 'MINI_TEST' ? 'bg-primary border-primary shadow-xs' : 'bg-surface border-slate-200/80'}`}
                onPress={() => setSelectedType('MINI_TEST')}
                activeOpacity={0.8}
              >
                <Text className={`text-xs font-bold ${selectedType === 'MINI_TEST' ? 'text-white' : 'text-textSecondary'}`}>
                  {t('toeic.miniTest')}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        }
        renderItem={({ item }) => {
          const ready = isExamReady(item)
          const questionCount =
            Array.isArray(item.parts) && item.parts.length > 0
              ? item.parts.reduce((sum, p) => sum + (Array.isArray(p.questions) ? p.questions.length : 0), 0)
              : Array.isArray(item.questions)
                ? item.questions.length
                : (item.total_questions ?? 0)

          return (
            <TouchableOpacity
              className="bg-surface rounded-3xl p-5 border border-slate-100 mb-4 shadow-sm"
              onPress={() => handleStartExam(item)}
              activeOpacity={0.88}
            >
              <View className="flex-row items-center justify-between mb-2">
                <View className="flex-row items-center gap-1.5 bg-primarySoft px-2.5 py-1 rounded-lg">
                  <FileText size={12} color={theme.colors.primary} />
                  <Text className="text-[11px] font-extrabold text-primary">{item.code || 'TOEIC ETS'}</Text>
                </View>
                <View
                  className={`px-2.5 py-1 rounded-lg border ${
                    ready ? 'bg-warningSoft border-amber-200' : 'bg-surfaceSubtle border-slate-200/80'
                  }`}
                >
                  <Text className={`text-[10px] font-black ${ready ? 'text-warning' : 'text-textTertiary'}`}>
                    {ready
                      ? item.exam_type === 'FULL_TEST'
                        ? `${questionCount || 200} ${t('toeic.questionsUnit')}`
                        : `${questionCount} ${t('toeic.questionsUnit')}`
                      : t('toeic.updating')}
                  </Text>
                </View>
              </View>

              <Text className="text-base font-extrabold text-textPrimary leading-6 mb-1">{item.title}</Text>
              {item.description ? (
                <Text className="text-xs text-textSecondary leading-5 mb-3" numberOfLines={2}>
                  {item.description}
                </Text>
              ) : null}

              <View className="flex-row items-center justify-between pt-3 border-t border-surfaceSubtle">
                <View className="flex-row items-center gap-2">
                  <View className="flex-row items-center gap-1">
                    <Clock size={13} color={theme.colors.textTertiary} />
                    <Text className="text-xs text-textSecondary font-medium">{item.duration_minutes} {t('toeic.minutesUnit')}</Text>
                  </View>
                  <Text className="text-xs text-slate-300">•</Text>
                  <View className="flex-row items-center gap-1">
                    <Award size={13} color={theme.colors.streak} />
                    <Text className="text-xs text-textSecondary font-medium">{item.attempts_count ?? 0} {t('toeic.attemptsUnit')}</Text>
                  </View>
                </View>

                <View
                  className={`flex-row items-center gap-1 px-3.5 py-2 rounded-xl shadow-xs ${
                    ready ? 'bg-primary' : 'bg-surfaceSubtle border border-slate-200/80'
                  }`}
                >
                  <Text className={`text-xs font-bold ${ready ? 'text-white' : 'text-textTertiary'}`}>
                    {ready ? t('toeic.enterTest') : t('toeic.notAvailable')}
                  </Text>
                  {ready ? <ChevronRight size={13} color="#ffffff" /> : null}
                </View>
              </View>
            </TouchableOpacity>
          )
        }}
        ListEmptyComponent={
          <View className="p-8 items-center justify-center bg-surface rounded-3xl border border-slate-100 mt-4">
            <HelpCircle size={44} color={theme.colors.border} />
            <Text className="text-sm font-bold text-textPrimary mt-3">{t('toeic.emptyTitle')}</Text>
            <Text className="text-xs text-textTertiary text-center mt-1 leading-5">
              {t('toeic.emptyDesc')}
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  )
}
