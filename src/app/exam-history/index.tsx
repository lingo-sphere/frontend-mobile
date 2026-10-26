// Màn hình Lịch sử bài kiểm tra và thi thử tổng hợp cho học viên trên ứng dụng di động
import { useState, useRef, useMemo } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  TextInput,
  RefreshControl,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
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
  BookOpen,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { showConfirm } from '@/components/ui/feedback/feedback.service'
import {
  useExamHistory,
  type UnifiedTestAttempt,
  type ExamHistoryTab,
} from '@/features/toeic/hooks/use.exam.history'

export default function ExamHistoryScreen() {
  const { t } = useTranslation()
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
      { key: 'TOEIC', label: t('examHistory.toeic') },
      { key: 'CHAPTER_TEST', label: t('examHistory.chapterTest') },
      { key: 'FINAL_TEST', label: t('examHistory.finalTest') },
    ],
    [t],
  )

  const flatListRef = useRef<FlatList>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)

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
          scoreVal: String(item.scoreValue),
          correct: String(item.correctCount),
          total: String(item.totalQuestions),
          isPassed: String(item.isPassed),
          submittedAt: item.submittedAt,
          duration: String(item.durationSeconds || 0),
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
            router.push('/toeic')
          }
        } else if (item.courseId) {
          router.push({
            pathname: '/course/[courseId]/exam',
            params: {
              courseId: item.courseId,
              moduleId: item.moduleId || '',
              type: item.testType,
            },
          })
        }
      },
    })
  }

  const getBadgeStyle = (item: UnifiedTestAttempt) => {
    if (item.testType === 'final-test') {
      return {
        bg: 'bg-purple-50',
        border: 'border-purple-200',
        text: 'text-purple-700',
        label: t('examHistory.badgeExitTest'),
      }
    }
    if (item.testType === 'PLACEMENT') {
      return {
        bg: 'bg-indigo-50',
        border: 'border-indigo-200',
        text: 'text-indigo-700',
        label: t('examHistory.badgePlacement'),
      }
    }
    if (item.sourceType === 'COURSE') {
      return {
        bg: 'bg-emerald-50',
        border: 'border-emerald-200',
        text: 'text-emerald-700',
        label: t('examHistory.badgeChapter'),
      }
    }
    return {
      bg: 'bg-amber-50',
      border: 'border-amber-200',
      text: 'text-amber-700',
      label: t('examHistory.badgeToeic'),
    }
  }

  const renderItem = ({ item }: { item: UnifiedTestAttempt }) => {
    const badge = getBadgeStyle(item)
    const isPassed = item.isPassed

    return (
      <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-xs mb-3">
        <View className="flex-row items-start justify-between gap-3 mb-2.5">
          <View className="flex-1">
            <View className="flex-row items-center gap-1.5 flex-wrap mb-1.5">
              <View className={`px-2.5 py-0.5 rounded-full border ${badge.bg} ${badge.border}`}>
                <Text className={`text-[10px] font-black ${badge.text}`}>
                  {badge.label}
                </Text>
              </View>
              {item.isBestAttempt ? (
                <View className="px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20">
                  <Text className="text-[10px] font-bold text-amber-600">{t('examHistory.highestScore')}</Text>
                </View>
              ) : null}
            </View>

            <Text className="text-sm font-black text-textPrimary leading-tight">
              {item.title}
            </Text>
            {item.subtitle ? (
              <Text className="text-xs text-textTertiary font-medium mt-0.5" numberOfLines={1}>
                {item.subtitle}
              </Text>
            ) : null}
          </View>

          <View className="items-end bg-surfaceSubtle px-3 py-1.5 rounded-2xl border border-border/60">
            <Text className="text-[10px] text-textTertiary font-semibold">{t('practice.score')}</Text>
            <Text className={`text-base font-black ${isPassed ? 'text-primary' : 'text-textPrimary'}`}>
              {item.scoreDisplay}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center justify-between py-2 border-y border-surfaceSubtle my-1">
          <View className="flex-row items-center gap-1">
            <Calendar size={12} color={theme.colors.textTertiary} />
            <Text className="text-[11px] text-textTertiary font-medium">
              {formatDate(item.submittedAt)}
            </Text>
          </View>

          <View className="flex-row items-center gap-1">
            <Clock size={12} color={theme.colors.textTertiary} />
            <Text className="text-[11px] text-textTertiary font-medium">
              {formatDuration(item.durationSeconds)}
            </Text>
          </View>

          <View className="flex-row items-center gap-1">
            <FileQuestion size={12} color={theme.colors.textTertiary} />
            <Text className="text-[11px] text-textTertiary font-medium">
              {item.totalQuestions} {t('toeic.questionsUnit')}
            </Text>
          </View>

          <View className="flex-row items-center gap-1">
            <Text className="text-[11px] font-bold text-emerald-600">✓ {item.correctCount}</Text>
            <Text className="text-[11px] text-textTertiary">/</Text>
            <Text className="text-[11px] font-bold text-rose-500">✗ {item.incorrectCount}</Text>
          </View>
        </View>

        <View className="flex-row items-center gap-2 mt-2">
          <TouchableOpacity
            className="flex-1 flex-row items-center justify-center gap-1.5 py-2.5 rounded-xl bg-primary shadow-xs"
            onPress={() => handleNavigateDetail(item)}
            activeOpacity={0.85}
          >
            <Eye size={14} color="#ffffff" />
            <Text className="text-xs font-black text-white">{t('examHistory.viewDetails')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-row items-center justify-center gap-1 px-3.5 py-2.5 rounded-xl bg-surfaceSubtle border border-border/80"
            onPress={() => handleRetake(item)}
            activeOpacity={0.75}
          >
            <RotateCcw size={13} color={theme.colors.textPrimary} />
            <Text className="text-xs font-bold text-textPrimary">{t('examHistory.retake')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <View className="flex-row items-center justify-between px-4 py-3 bg-surface border-b border-border/70">
        <View className="flex-row items-center flex-1 mr-2">
          <TouchableOpacity
            onPress={() => router.back()}
            className="w-9 h-9 rounded-2xl bg-surfaceSubtle items-center justify-center border border-border/70 mr-3"
            activeOpacity={0.7}
          >
            <ArrowLeft size={18} color={theme.colors.textPrimary} />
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

        <TouchableOpacity
          onPress={handleRefresh}
          className="w-9 h-9 rounded-2xl bg-surfaceSubtle items-center justify-center border border-border/70"
          activeOpacity={0.7}
        >
          <RefreshCw size={15} color={theme.colors.textPrimary} />
        </TouchableOpacity>
      </View>

      <FlatList
        ref={flatListRef}
        data={paginatedList}
        keyExtractor={(item, index) => item.id || `exam-att-${index}`}
        renderItem={renderItem}
        contentContainerClassName="p-4 pb-12"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={[theme.colors.primary]}
          />
        }
        ListHeaderComponent={
          <>
            <View className="flex-row flex-wrap gap-2.5 mb-4">
              <View className="w-[48%] flex-grow bg-surface rounded-3xl p-3.5 border border-border/80 shadow-xs">
                <View className="flex-row items-center justify-between mb-2">
                  <Text className="text-[11px] font-bold text-textTertiary">{t('examHistory.totalAttempts')}</Text>
                  <View className="w-7 h-7 rounded-xl bg-primarySoft items-center justify-center">
                    <Award size={15} color={theme.colors.primary} />
                  </View>
                </View>
                <Text className="text-xl font-black text-textPrimary">{stats.total}</Text>
                <Text className="text-[10px] text-textTertiary font-medium mt-0.5">{t('examHistory.completedTests')}</Text>
              </View>

              <View className="w-[48%] flex-grow bg-surface rounded-3xl p-3.5 border border-border/80 shadow-xs">
                <View className="flex-row items-center justify-between mb-2">
                  <Text className="text-[11px] font-bold text-textTertiary">{t('examHistory.passRate')}</Text>
                  <View className="w-7 h-7 rounded-xl bg-teal-50 items-center justify-center">
                    <CheckCircle2 size={15} color="#0d9488" />
                  </View>
                </View>
                <Text className="text-xl font-black text-primary">{stats.passRate}%</Text>
                <Text className="text-[10px] text-textTertiary font-medium mt-0.5">
                  {t('examHistory.passedRatio', { passed: stats.passed, total: stats.total })}
                </Text>
              </View>

              <View className="w-[48%] flex-grow bg-surface rounded-3xl p-3.5 border border-border/80 shadow-xs">
                <View className="flex-row items-center justify-between mb-2">
                  <Text className="text-[11px] font-bold text-textTertiary">{t('examHistory.totalCorrect')}</Text>
                  <View className="w-7 h-7 rounded-xl bg-purple-50 items-center justify-center">
                    <Sparkles size={15} color={theme.colors.ai} />
                  </View>
                </View>
                <Text className="text-xl font-black text-textPrimary">{stats.totalCorrect}</Text>
                <Text className="text-[10px] text-textTertiary font-medium mt-0.5">{t('examHistory.correctAnswers')}</Text>
              </View>

              <View className="w-[48%] flex-grow bg-surface rounded-3xl p-3.5 border border-border/80 shadow-xs">
                <View className="flex-row items-center justify-between mb-2">
                  <Text className="text-[11px] font-bold text-textTertiary">{t('examHistory.avgScore')}</Text>
                  <View className="w-7 h-7 rounded-xl bg-warningSoft items-center justify-center">
                    <Trophy size={15} color={theme.colors.warning} />
                  </View>
                </View>
                <Text className="text-xl font-black text-warning">{stats.avgScore}</Text>
                <Text className="text-[10px] text-textTertiary font-medium mt-0.5">{t('examHistory.avgScoreUnit')}</Text>
              </View>
            </View>

            <View className="flex-row items-center justify-between mb-3">
              <TouchableOpacity
                className="flex-row items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-primarySoft border border-primary/25"
                onPress={() => router.push('/toeic')}
                activeOpacity={0.8}
              >
                <BookOpen size={13} color={theme.colors.primary} />
                <Text className="text-xs font-black text-primary">{t('examHistory.practiceNew')}</Text>
              </TouchableOpacity>
            </View>

            <View className="flex-row items-center bg-surface rounded-2xl px-3.5 py-2 border border-border/80 mb-3 shadow-xs">
              <Search size={16} color={theme.colors.textTertiary} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder={t('examHistory.searchPlaceholder')}
                placeholderTextColor={theme.colors.textTertiary}
                className="flex-1 ml-2 text-xs text-textPrimary py-0"
              />
              {searchQuery ? (
                <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <X size={15} color={theme.colors.textTertiary} />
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
                else if (tab.key === 'TOEIC') count = counts.toeic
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
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text className="text-xs text-textTertiary font-medium mt-3">{t('examHistory.loading')}</Text>
            </View>
          ) : (
            <View className="bg-surface rounded-3xl p-8 items-center justify-center border border-border/80 mt-2">
              <View className="w-14 h-14 rounded-full bg-surfaceSubtle items-center justify-center mb-3">
                <FileQuestion size={28} color={theme.colors.textTertiary} />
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
                  <ChevronLeft size={18} color={theme.colors.textPrimary} />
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
                  <ChevronRight size={18} color={theme.colors.textPrimary} />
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
    </SafeAreaView>
  )
}
