// Màn hình Lịch sử bài kiểm tra và thi thử tổng hợp cho học viên trên ứng dụng di động
import { useState, useRef, useMemo, useCallback } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useFocusEffect } from 'expo-router'
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Sparkles,
  Trophy,
  Search,
  X,
  RotateCcw,
  Eye,
  Clock,
  Calendar,
  FileQuestion,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { ExamHistoryGrowthChart } from '@/components/exam/exam.history.growth.chart'
import { showConfirm } from '@/components/ui/feedback/feedback.service'
import {
  useExamHistory,
  type UnifiedTestAttempt,
  type ExamHistoryTab,
} from '@/features/toeic/hooks/use.exam.history'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

export default function ExamHistoryScreen() {
  useUiLanguage()
  const { t, i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors } = useTheme()
  const {
    isLoading,
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    currentPage,
    setCurrentPage,
    pageSize,
    totalPages,
    totalItems,
    paginatedList,
    stats,
    counts,
    refetch,
    formatDuration,
    formatDate,
  } = useExamHistory()

  const tabConfig = useMemo<Array<{ key: ExamHistoryTab; label: string }>>(
    () => [
      { key: 'ALL', label: t('examHistory.all') },
      { key: 'PLACEMENT', label: t('examHistory.placement') },
      { key: 'CHAPTER_TEST', label: t('examHistory.chapterTest') },
      { key: 'FINAL_TEST', label: t('examHistory.finalTest') },
    ],
    [t],
  )

  const flatListRef = useRef<FlatList>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [viewMode, setViewMode] = useState<'LIST' | 'CHART'>('LIST')

  useFocusEffect(
    useCallback(() => {
      void refetch()
    }, [refetch]),
  )

  const handlePageChange = (page: number) => {
    if (page < 1 || page > totalPages || page === currentPage) return
    setCurrentPage(page)
  }

  const handleRefresh = async () => {
    setIsRefreshing(true)
    try {
      await refetch()
    } finally {
      setIsRefreshing(false)
    }
  }

  const handleNavigateDetail = (item: UnifiedTestAttempt) => {
    if (item.sourceType === 'TOEIC') {
      router.push({
        pathname: '/toeic/attempt/[attemptId]',
        params: { attemptId: item.id },
      })
    } else {
      router.push({
        pathname: '/exam-history/[attemptId]',
        params: {
          attemptId: item.id,
          sourceType: item.sourceType,
          testType: item.testType,
          courseId: item.courseId || '',
          moduleId: item.moduleId || '',
          title: item.title,
          score: item.scoreDisplay,
          scoreVal: item.scoreValue === null ? undefined : String(item.scoreValue),
          correct: item.correctCount === null ? undefined : String(item.correctCount),
          total: String(item.totalQuestions),
          isPassed: item.isPassed === null ? undefined : String(item.isPassed),
          submittedAt: item.submittedAt,
          duration: item.durationSeconds === undefined ? undefined : String(item.durationSeconds),
        },
      })
    }
  }

  const handleRetake = (item: UnifiedTestAttempt) => {
    showConfirm({
      title: t('examHistory.retakeConfirmTitle'),
      message: t('examHistory.retakeConfirmMessage', { title: item.title }),
      confirmText: t('examHistory.retakeConfirmButton'),
      cancelText: t('examHistory.retakeCancelButton'),
      onConfirm: () => {
        if (item.sourceType === 'TOEIC') {
          if (item.examId) {
            router.push({
              pathname: '/toeic/[examId]',
              params: { examId: item.examId },
            })
          } else {
            router.push('/placement-test')
          }
        } else if (item.courseId) {
          router.push({
            pathname: '/course/[courseId]/exam',
            params: {
              courseId: item.courseId,
              moduleId: item.moduleId || '',
              type: item.testType,
              retry: 'true',
            },
          })
        }
      },
    })
  }

  const getBadgeStyle = (item: UnifiedTestAttempt) => {
    if (item.testType === 'final-test') {
      return {
        bg: 'bg-aiSoft',
        border: 'border-ai/30',
        text: 'text-ai',
        label: t('examHistory.badgeExitTest'),
      }
    }
    if (item.testType === 'PLACEMENT') {
      return {
        bg: 'bg-primarySoft',
        border: 'border-primary/30',
        text: 'text-primary',
        label: t('examHistory.badgePlacement'),
      }
    }
    if (item.sourceType === 'COURSE') {
      return {
        bg: 'bg-successSoft',
        border: 'border-success/30',
        text: 'text-success',
        label: t('examHistory.badgeChapter'),
      }
    }
    return {
      bg: 'bg-warningSoft',
      border: 'border-warning/30',
      text: 'text-warning',
      label: t('examHistory.badgeToeic'),
    }
  }

  const renderItem = ({ item }: { item: UnifiedTestAttempt }) => {
    const badge = getBadgeStyle(item)
    const isPassed = item.isPassed
    const isPendingScore = item.scoreValue === null && isPassed === null
    const is4SkillsDisplay = item.sourceType === 'TOEIC' && (item.speakingScore != null || item.writingScore != null)
    const swTotal = is4SkillsDisplay ? Math.min(400, (item.speakingScore || 0) + (item.writingScore || 0)) : null
    const accentColor = isPendingScore
      ? colors.warning
      : isPassed === true
        ? colors.success
        : isPassed === false
          ? colors.error
          : colors.primary
    const statusPillClass = isPendingScore
      ? 'bg-warningSoft border-warning/30'
      : isPassed === true
        ? 'bg-successSoft border-success/30'
        : isPassed === false
          ? 'bg-errorSoft border-error/30'
          : 'bg-primarySoft border-primary/25'
    const statusTextClass = isPendingScore
      ? 'text-warning'
      : isPassed === true
        ? 'text-success'
        : isPassed === false
          ? 'text-error'
          : 'text-primary'
    const statusLabel = isPendingScore
      ? (isVi ? 'Đang chờ chấm' : 'Pending')
      : isPassed === true
        ? (isVi ? 'Đạt chuẩn' : 'Passed')
        : isPassed === false
          ? (isVi ? 'Chưa đạt' : 'Needs work')
          : null

    return (
      <View className="bg-surface rounded-[24px] border border-border/80 shadow-xs mb-3.5 overflow-hidden flex-row">
        <View style={{ width: 4, backgroundColor: accentColor }} />
        <View className="flex-1 p-4">
          <View className="flex-row items-start justify-between gap-3 mb-3">
            <View className="flex-1">
              <View className="flex-row items-center gap-1.5 flex-wrap mb-1.5">
                <View className={`px-2.5 py-0.5 rounded-full border ${badge.bg} ${badge.border}`}>
                  <Text className={`text-[10px] font-black ${badge.text}`}>
                    {badge.label}
                  </Text>
                </View>
                {statusLabel ? (
                  <View className={`px-2 py-0.5 rounded-full border ${statusPillClass}`}>
                    <Text className={`text-[10px] font-bold ${statusTextClass}`}>
                      {statusLabel}
                    </Text>
                  </View>
                ) : null}
                {item.isBestAttempt ? (
                  <View className="px-2 py-0.5 rounded-full bg-warningSoft border border-warning/30">
                    <Text className="text-[10px] font-bold text-warning">{t('examHistory.highestScore')}</Text>
                  </View>
                ) : null}
                {item.status === 'EXPIRED' ? (
                  <View className="px-2 py-0.5 rounded-full bg-warningSoft border border-warning/35">
                    <Text className="text-[10px] font-bold text-warning">
                      {isVi ? 'Hết giờ' : 'Time Up'}
                    </Text>
                  </View>
                ) : null}
              </View>

              <Text className="text-[15px] font-black text-textPrimary leading-snug" numberOfLines={2}>
                {item.title}
              </Text>
              {item.subtitle ? (
                <Text className="text-xs text-textTertiary font-medium mt-0.5" numberOfLines={1}>
                  {item.subtitle}
                </Text>
              ) : null}
            </View>

            <View className="items-end bg-surfaceSubtle px-3 py-2 rounded-2xl border border-border/70 shrink-0">
              <Text className="text-[9.5px] uppercase tracking-wider text-textTertiary font-bold">
                {t('practice.score')}
              </Text>
              {is4SkillsDisplay ? (
                <View className="items-end mt-0.5">
                  <Text className={`text-sm font-black ${isPassed ? 'text-primary' : 'text-textPrimary'}`}>
                    L&R {item.scoreValue}/990
                  </Text>
                  <Text className="text-[11px] font-extrabold text-ai">
                    S&W {swTotal ?? 0}/400
                  </Text>
                </View>
              ) : (
                <Text className={`text-base font-black mt-0.5 ${isPendingScore ? 'text-warning' : isPassed ? 'text-primary' : 'text-textPrimary'}`}>
                  {item.scoreDisplay}
                </Text>
              )}
            </View>
          </View>

          <View className="flex-row flex-wrap items-center justify-between gap-y-1.5 bg-surfaceSubtle/70 rounded-xl px-3 py-2 border border-border/50 mb-3">
            <View className="flex-row items-center gap-1">
              <Calendar size={12} color={colors.textTertiary} />
              <Text className="text-[11px] text-textSecondary font-semibold">
                {formatDate(item.submittedAt)}
              </Text>
            </View>

            <View className="flex-row items-center gap-1">
              <Clock size={12} color={colors.textTertiary} />
              <Text className="text-[11px] text-textSecondary font-semibold">
                {formatDuration(item.durationSeconds)}
              </Text>
            </View>

            <View className="flex-row items-center gap-1">
              <FileQuestion size={12} color={colors.textTertiary} />
              <Text className="text-[11px] text-textSecondary font-semibold">
                {item.totalQuestions} {t('toeic.questionsUnit')}
              </Text>
            </View>

            <View className="flex-row items-center gap-1">
              <Text className="text-[11px] font-extrabold text-success">✓ {item.correctCount ?? '—'}</Text>
              <Text className="text-[11px] text-textTertiary">/</Text>
              <Text className="text-[11px] font-extrabold text-error">✗ {item.incorrectCount ?? '—'}</Text>
            </View>
          </View>

          <View className="flex-row items-center gap-2">
            <TouchableOpacity
              className="flex-1 flex-row items-center justify-center gap-1.5 py-2.5 rounded-xl bg-primary shadow-xs"
              onPress={() => handleNavigateDetail(item)}
              activeOpacity={0.85}
            >
              <Eye size={14} color="#ffffff" />
              <Text className="text-xs font-black text-white">{t('examHistory.viewDetails')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              className="flex-row items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-surfaceSubtle border border-border/80"
              onPress={() => handleRetake(item)}
              activeOpacity={0.75}
            >
              <RotateCcw size={13} color={colors.textPrimary} />
              <Text className="text-xs font-bold text-textPrimary">{t('examHistory.retake')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    )
  }

  return (
    <SafeAreaView className={Platform.OS === 'ios' ? 'flex-1 bg-surface' : 'flex-1 bg-background'} edges={['top']}>
      <View className="flex-row items-center px-4 py-3 bg-surface border-b border-border/70">
        <View className="flex-row items-center flex-1">
          <TouchableOpacity
            onPress={() => router.back()}
            className="w-9 h-9 rounded-2xl bg-surfaceSubtle items-center justify-center border border-border/70 mr-3"
            activeOpacity={0.7}
          >
            <ArrowLeft size={18} color={colors.textPrimary} />
          </TouchableOpacity>
          <View className="flex-1">
            <Text className="text-[10px] font-black text-primary uppercase tracking-wider">
              {t('examHistory.evaluation')}
            </Text>
            <Text className="text-base font-black text-textPrimary" numberOfLines={1}>
              {t('examHistory.title')}
            </Text>
          </View>
        </View>
      </View>

      <View className="flex-1 bg-background">
      <FlatList
        ref={flatListRef}
        data={viewMode === 'CHART' ? [] : paginatedList}
        keyExtractor={(item, index) => item.id || `exam-att-${index}`}
        renderItem={renderItem}
        contentContainerClassName="p-4 pb-12"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListHeaderComponent={
          <>
            <View className="flex-row gap-2 mb-3">
              {(['LIST', 'CHART'] as const).map((m) => (
                <TouchableOpacity
                  key={m}
                  onPress={() => setViewMode(m)}
                  className={`flex-1 py-2 rounded-xl border items-center ${viewMode === m ? 'bg-primary border-primary' : 'bg-surface border-border'}`}
                >
                  <Text className={`text-xs font-extrabold ${viewMode === m ? 'text-white' : 'text-textSecondary'}`}>
                    {m === 'LIST' ? tUi('Danh sách') : tUi('Biểu đồ tiến bộ')}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            {viewMode === 'CHART' ? <ExamHistoryGrowthChart attempts={paginatedList} /> : null}
            <View className="flex-row flex-wrap gap-2.5 mb-4">
              <View className="w-[48%] flex-grow bg-surface rounded-[22px] p-3.5 border border-primary/20 shadow-xs overflow-hidden">
                <View className="flex-row items-center justify-between mb-2">
                  <Text className="text-[10.5px] font-extrabold uppercase tracking-wide text-textSecondary flex-1 pr-1" numberOfLines={1}>
                    {t('examHistory.totalAttempts')}
                  </Text>
                  <View className="w-8 h-8 rounded-xl bg-primarySoft border border-primary/20 items-center justify-center">
                    <Award size={16} color={colors.primary} />
                  </View>
                </View>
                <Text className="text-2xl font-black text-textPrimary">{stats.total}</Text>
                <Text className="text-[10.5px] text-textTertiary font-medium mt-0.5">{t('examHistory.completedTests')}</Text>
              </View>

              <View className="w-[48%] flex-grow bg-surface rounded-[22px] p-3.5 border border-success/25 shadow-xs overflow-hidden">
                <View className="flex-row items-center justify-between mb-2">
                  <Text className="text-[10.5px] font-extrabold uppercase tracking-wide text-textSecondary flex-1 pr-1" numberOfLines={1}>
                    {t('examHistory.passRate')}
                  </Text>
                  <View className="w-8 h-8 rounded-xl bg-successSoft border border-success/25 items-center justify-center">
                    <CheckCircle2 size={16} color={colors.success} />
                  </View>
                </View>
                <Text className="text-2xl font-black text-success">{stats.passRate}%</Text>
                <Text className="text-[10.5px] text-textTertiary font-medium mt-0.5">
                  {t('examHistory.passedRatio', { passed: stats.passed, total: stats.total })}
                </Text>
              </View>

              <View className="w-[48%] flex-grow bg-surface rounded-[22px] p-3.5 border border-ai/25 shadow-xs overflow-hidden">
                <View className="flex-row items-center justify-between mb-2">
                  <Text className="text-[10.5px] font-extrabold uppercase tracking-wide text-textSecondary flex-1 pr-1" numberOfLines={1}>
                    {t('examHistory.totalCorrect')}
                  </Text>
                  <View className="w-8 h-8 rounded-xl bg-aiSoft border border-ai/25 items-center justify-center">
                    <Sparkles size={16} color={colors.ai} />
                  </View>
                </View>
                <Text className="text-2xl font-black text-ai">{stats.totalCorrect}</Text>
                <Text className="text-[10.5px] text-textTertiary font-medium mt-0.5">{t('examHistory.correctAnswers')}</Text>
              </View>

              <View className="w-[48%] flex-grow bg-surface rounded-[22px] p-3.5 border border-warning/25 shadow-xs overflow-hidden">
                <View className="flex-row items-center justify-between mb-2">
                  <Text className="text-[10.5px] font-extrabold uppercase tracking-wide text-textSecondary flex-1 pr-1" numberOfLines={1}>
                    {isVi ? 'Điểm TB khóa học' : 'Avg course score'}
                  </Text>
                  <View className="w-8 h-8 rounded-xl bg-warningSoft border border-warning/25 items-center justify-center">
                    <Trophy size={16} color={colors.warning} />
                  </View>
                </View>
                <View className="flex-row items-baseline gap-1">
                  <Text className="text-2xl font-black text-warning">{stats.avgScore}</Text>
                  <Text className="text-xs font-bold text-textTertiary">/100</Text>
                </View>
                <Text className="text-[10.5px] text-textTertiary font-medium mt-0.5">
                  {isVi ? 'điểm trung bình' : 'average score'}
                </Text>
              </View>
            </View>

            <View className="flex-row items-center bg-surface rounded-2xl px-3.5 py-2 border border-border/80 mb-3 shadow-xs">
              <Search size={16} color={colors.textTertiary} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder={t('examHistory.searchPlaceholder')}
                placeholderTextColor={colors.textTertiary}
                className="flex-1 ml-2 text-xs text-textPrimary py-0"
              />
              {searchQuery ? (
                <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <X size={15} color={colors.textTertiary} />
                </TouchableOpacity>
              ) : null}
            </View>

            <FlatList
              horizontal
              data={tabConfig}
              keyExtractor={(tab) => tab.key}
              showsHorizontalScrollIndicator={false}
              contentContainerClassName="gap-2 mb-4"
              renderItem={({ item: tab }) => {
                const isActive = activeTab === tab.key
                let count = counts.all
                if (tab.key === 'PLACEMENT') count = counts.placement
                else if (tab.key === 'CHAPTER_TEST') count = counts.chapterTest
                else if (tab.key === 'FINAL_TEST') count = counts.finalTest

                return (
                  <TouchableOpacity
                    onPress={() => setActiveTab(tab.key)}
                    className={`px-3 py-1.5 rounded-full flex-row items-center gap-1.5 border ${
                      isActive
                        ? 'bg-primary border-primary shadow-xs'
                        : 'bg-surface border-border/80'
                    }`}
                    activeOpacity={0.8}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        isActive ? 'text-white font-black' : 'text-textSecondary'
                      }`}
                    >
                      {tab.label}
                    </Text>
                    <View
                      className={`px-1.5 py-0.2 rounded-full ${
                        isActive ? 'bg-white/20' : 'bg-surfaceSubtle'
                      }`}
                    >
                      <Text
                        className={`text-[10px] font-extrabold ${
                          isActive ? 'text-white' : 'text-textTertiary'
                        }`}
                      >
                        {count}
                      </Text>
                    </View>
                  </TouchableOpacity>
                )
              }}
            />
          </>
        }
        ListEmptyComponent={
          isLoading ? (
            <View className="py-16 items-center justify-center">
              <ActivityIndicator size="large" color={colors.primary} />
              <Text className="text-xs text-textTertiary font-medium mt-3">{t('examHistory.loading')}</Text>
            </View>
          ) : (
            <View className="bg-surface rounded-3xl p-8 items-center justify-center border border-border/80 mt-2">
              <View className="w-14 h-14 rounded-full bg-surfaceSubtle items-center justify-center mb-3">
                <FileQuestion size={28} color={colors.textTertiary} />
              </View>
              <Text className="text-sm font-black text-textPrimary text-center">
                {t('examHistory.emptyTitle')}
              </Text>
              <Text className="text-xs text-textTertiary text-center mt-1 max-w-[240px]">
                {searchQuery
                  ? t('examHistory.searchNoMatch')
                  : t('examHistory.emptyDesc')}
              </Text>
            </View>
          )
        }
        ListFooterComponent={
          totalPages > 1 ? (
            <View className="mt-4 pt-4 border-t border-border items-center gap-2.5">
              <View className="flex-row items-center gap-1.5">
                <TouchableOpacity
                  onPress={() => handlePageChange(currentPage - 1)}
                  disabled={currentPage <= 1}
                  className={`w-9 h-9 rounded-xl items-center justify-center border ${
                    currentPage <= 1
                      ? 'bg-surfaceSubtle border-border opacity-40'
                      : 'bg-surface border-border'
                  }`}
                  activeOpacity={0.7}
                >
                  <ChevronLeft size={18} color={colors.textPrimary} />
                </TouchableOpacity>

                {Array.from({ length: totalPages }, (_, index) => index + 1).map((pageNumber) => {
                  const isCurrent = pageNumber === currentPage
                  return (
                    <TouchableOpacity
                      key={pageNumber}
                      onPress={() => handlePageChange(pageNumber)}
                      className={`min-w-[36px] h-9 px-2 rounded-xl items-center justify-center border ${
                        isCurrent
                          ? 'bg-primary border-primary'
                          : 'bg-surface border-border'
                      }`}
                      activeOpacity={0.7}
                    >
                      <Text
                        className={`text-xs ${
                          isCurrent ? 'font-black text-white' : 'font-bold text-textPrimary'
                        }`}
                      >
                        {pageNumber}
                      </Text>
                    </TouchableOpacity>
                  )
                })}

                <TouchableOpacity
                  onPress={() => handlePageChange(currentPage + 1)}
                  disabled={currentPage >= totalPages}
                  className={`w-9 h-9 rounded-xl items-center justify-center border ${
                    currentPage >= totalPages
                      ? 'bg-surfaceSubtle border-border opacity-40'
                      : 'bg-surface border-border'
                  }`}
                  activeOpacity={0.7}
                >
                  <ChevronRight size={18} color={colors.textPrimary} />
                </TouchableOpacity>
              </View>

              <Text className="text-[11px] font-semibold text-textTertiary">
                {t('examHistory.showingRange', {
                  from: (currentPage - 1) * pageSize + 1,
                  to: Math.min(currentPage * pageSize, totalItems),
                  total: totalItems,
                })}
              </Text>
            </View>
          ) : undefined
        }
      />
      </View>
    </SafeAreaView>
  )
}
