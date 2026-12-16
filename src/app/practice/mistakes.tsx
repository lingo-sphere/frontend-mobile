// Màn hình quản lý Sổ tay câu sai Mistake Vault và ôn tập ngắt quãng SRS trên Mobile
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { View, Text, TouchableOpacity, FlatList, ActivityIndicator, ScrollView, Modal, RefreshControl, Platform } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import { ArrowLeft, AlertCircle, HelpCircle, RefreshCw, X } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import {
  useMyMistakesQuery,
  useDueMistakesQuery,
  useReviewMistakeMutation,
  useDeleteMistakeMutation,
  useSpeakingMistakesQuery,
} from '@/features/practice/hooks/use.mistake.query'
import { TopicDrillModal } from '@/features/practice/components/topic.drill.modal'
import { playLearningSoundEffect } from '@/lib/learning.sound.effects'
import { showConfirm, showToast } from '@/components/ui/feedback/feedback.service'
import { useWritingSrsQuery } from '@/features/practice/hooks/use.writing.srs'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { grammarPracticeService } from '@/features/practice/services/grammar.practice.service'
import {
  buildLockedGrammarUnlockMessage,
  resolveTargetGrammarTopic,
} from '@/features/practice/lib/grammar.lock'
import { MistakeStatus, type UserMistakeItem } from '@/features/practice/types/mistake'
import { MobileSpeakingMistakesView } from '@/features/practice/components/mobile.speaking.mistakes.view'
import { WritingSrsView } from '@/features/practice/components/writing.srs.view'
import { AnimatedSelectionChip } from '@/components/ui/motion/animated.selection.chip'
import { Action } from '@/features/practice/components/practice.ui'
import { MistakeReviewCard } from '@/features/practice/components/mistake.review.card'
import type { MistakeReviewFeedback } from '@/features/practice/components/mistake.review.input'
import {
  gradeMistakeAnswer,
  resolveMistakeQuestionType,
} from '@/features/practice/lib/mistake.review'
import {
  MistakeVaultOverview,
  type MistakeVaultFilter,
} from '@/features/practice/components/mistake.vault.overview'
import {
  MistakeVaultTabs,
  type MistakeVaultSection,
} from '@/features/practice/components/mistake.vault.tabs'

export default function MistakesScreen() {
  const { t, i18n } = useTranslation()
  const vi = i18n.language.toLowerCase().startsWith('vi')
  const params = useLocalSearchParams<{
    section?: string | string[]
    topic?: string | string[]
    domain?: string | string[]
  }>()
  const paramTopic = typeof params.topic === 'string' ? params.topic.trim() : ''
  const rawParamDomain =
    typeof params.domain === 'string' ? params.domain.trim().toUpperCase() : ''
  const validParamDomain = ['ALL', 'LISTENING', 'READING', 'GRAMMAR'].includes(rawParamDomain)
    ? rawParamDomain
    : ''
  const [domain, setDomain] = useState(validParamDomain || 'ALL')
  const [topic, setTopic] = useState(paramTopic)
  const [drillTopic, setDrillTopic] = useState('')
  const [drillOpen, setDrillOpen] = useState(false)
  const [page, setPage] = useState(1)
  const { colors } = useTheme()
  const section = typeof params.section === 'string' ? params.section : undefined

  useEffect(() => {
    if (validParamDomain) {
      setDomain(validParamDomain)
      setPage(1)
    }
  }, [validParamDomain])

  useEffect(() => {
    if (paramTopic) {
      setTopic(paramTopic)
      setPage(1)
    }
  }, [paramTopic])

  const requestedSection = section?.toUpperCase()
  const activeSection: MistakeVaultSection =
    requestedSection === 'SPEAKING' || requestedSection === 'WRITING'
      ? requestedSection
      : 'OBJECTIVE'

  const [selectedFilter, setSelectedFilter] = useState<MistakeVaultFilter>('ALL')
  const [dueModalOpen, setDueModalOpen] = useState(false)
  const [dueQueue, setDueQueue] = useState<UserMistakeItem[]>([])
  const [dueIndex, setDueIndex] = useState(0)
  const {
    data: mistakesData,
    isLoading,
    isError,
    refetch,
  } = useMyMistakesQuery(
    {
      domain: domain === 'ALL' ? undefined : domain,
      topic: topic || undefined,
      page,
      limit: 20,
      due_only: selectedFilter === 'DUE' || undefined,
      status:
        selectedFilter === 'MASTERED'
          ? MistakeStatus.MASTERED
          : undefined,
    },
    activeSection === 'OBJECTIVE',
  )
  const dueQuery = useDueMistakesQuery(activeSection === 'OBJECTIVE')
  const dueItems = dueQuery.data?.items || []
  const { refetch: refetchDue } = dueQuery
  const { data: speakingData, refetch: refetchSpeaking } = useSpeakingMistakesQuery()
  const reviewMutation = useReviewMistakeMutation()
  const writingSrsQuery = useWritingSrsQuery({
    status: 'DUE',
    kind: '',
    context_id: '',
    search: '',
    page: 1,
  })
  const { refetch: refetchWriting } = writingSrsQuery
  const writingDue =
    writingSrsQuery.data?.summary?.due ?? 0
  const deleteMutation = useDeleteMistakeMutation()
  const owner = useAuthStore((s) => s.user?.user_id || s.user?.id)
  const grammarTopicsQuery = useQuery({
    queryKey: ['grammar-topics-all', owner, 'mistakes-lock-check'],
    queryFn: () => grammarPracticeService.getTopics(undefined, owner),
    enabled: Boolean(owner),
    staleTime: 60_000,
  })
  const grammarTopics = useMemo(() => grammarTopicsQuery.data || [], [grammarTopicsQuery.data])

  const resolveLockedGrammarTopicForMistake = useCallback(
    (item: UserMistakeItem) => {
      const snapshot = item.classification_snapshot
      const grammarKnowledgeId = snapshot?.grammar_knowledge_id || ''
      const rawDomain = (snapshot?.domain || '').toUpperCase()
      const resolvedDomain =
        rawDomain && rawDomain !== 'GENERAL'
          ? rawDomain
          : item.question_data?.listening_review
            ? 'LISTENING'
            : grammarKnowledgeId
              ? 'GRAMMAR'
              : 'LISTENING'
      const data = item.question_data as { part_number?: number; course_review?: { part_number?: number } } | undefined
      const part = Number(data?.course_review?.part_number ?? data?.part_number ?? snapshot?.exercise_type?.match(/PART_([1-7])/)?.[1])
      const practiceDomain = resolvedDomain === 'READING' && part === 5 && grammarKnowledgeId ? 'GRAMMAR' : resolvedDomain
      if (practiceDomain !== 'GRAMMAR' || grammarTopics.length === 0) return undefined
      const rawTopic = item.topic_name_vi || item.topic_tags?.[0] || ''
      const topicName =
        rawTopic && !rawTopic.startsWith('Chương') && !rawTopic.startsWith('Chapter')
          ? rawTopic
          : ''
      const matched = resolveTargetGrammarTopic(grammarTopics, {
        grammarKnowledgeId,
        topicName,
      })
      return matched && matched.is_unlocked === false ? matched : undefined
    },
    [grammarTopics],
  )
  const [refreshing, setRefreshing] = useState(false)

  const handleRefresh = useCallback(async () => {
    try {
      setRefreshing(true)
      await Promise.all([
        activeSection === 'OBJECTIVE' ? refetch() : Promise.resolve(),
        activeSection === 'OBJECTIVE' ? refetchDue() : Promise.resolve(),
        refetchSpeaking(),
        refetchWriting(),
      ])
    } finally {
      setRefreshing(false)
    }
  }, [activeSection, refetch, refetchDue, refetchSpeaking, refetchWriting])

  const summary = mistakesData?.summary || {
    total_all: 0,
    total_due_today: 0,
    total_need_practice: 0,
    total_practicing: 0,
    total_mastered: 0,
  }

  const allItems = mistakesData?.items || []
  const filteredItems = allItems.filter((item) => {
    if (selectedFilter === 'DUE') {
      const now = new Date()
      return item.next_due_at ? new Date(item.next_due_at) <= now : false
    }
    if (selectedFilter === 'NEED_PRACTICE') {
      // Nhóm "Cần luyện" gồm cả câu đang luyện (PRACTICING) để không ẩn trạng thái nào.
      return (
        item.status === MistakeStatus.NEED_PRACTICE ||
        item.status === MistakeStatus.PRACTICING
      )
    }
    if (selectedFilter === 'MASTERED') {
      return item.status === MistakeStatus.MASTERED
    }
    return true
  })

  const handleDeleteMistake = (id: string) => {
    showConfirm({
      title: t('practiceSub.deleteMistakeTitle'),
      message: t('practice.deleteConfirmMsg'),
      confirmText: t('common.delete'),
      cancelText: t('common.cancel'),
      variant: 'destructive',
      onConfirm: () => {
        deleteMutation.mutate(id)
      },
    })
  }

  const [feedbacks, setFeedbacks] = useState<Record<string, MistakeReviewFeedback>>({})
  const handleReviewAnswer = async (item: UserMistakeItem, answer: string) => {
    const isCorrect = gradeMistakeAnswer(item, resolveMistakeQuestionType(item), answer)
    try {
      const res = await reviewMutation.mutateAsync({
        mistakeId: item._id,
        payload: { is_correct: isCorrect, user_answer: answer },
      })
      const resolvedCorrect =
        typeof res?.is_correct === 'boolean' ? res.is_correct : isCorrect
      playLearningSoundEffect(resolvedCorrect ? 'correct' : 'incorrect')
      setFeedbacks((prev) => ({
        ...prev,
        [item._id]: {
          isCorrect: resolvedCorrect,
          answer,
          nextDueAt: res?.next_due_at,
        },
      }))
    } catch (error) {
      setFeedbacks((prev) => ({
        ...prev,
        [item._id]: {
          isCorrect: false,
          answer,
          error:
            error instanceof Error && error.message
              ? error.message
              : vi
                ? 'Chưa lưu được kết quả ôn. Hãy thử lại.'
                : 'Could not save the review result. Please retry.',
        },
      }))
    }
  }
  const handlePractice = (item: UserMistakeItem) => {
    const lockedGrammar = resolveLockedGrammarTopicForMistake(item)
    if (lockedGrammar) {
      showConfirm({
        title: vi ? 'Ngữ pháp chưa mở khóa' : 'Grammar Locked',
        message: buildLockedGrammarUnlockMessage(lockedGrammar, vi),
        confirmText: vi ? 'Học để mở khóa' : 'Study to unlock',
        cancelText: vi ? 'Đóng' : 'Close',
        onConfirm: () => {
          router.push('/practice/grammar')
        },
      })
      return
    }
    const snapshot = item.classification_snapshot
    const contextId = snapshot?.context_id || ''
    const grammarKnowledgeId = snapshot?.grammar_knowledge_id || ''
    const qData = (item.question_data || {}) as {
      part_number?: number
      course_review?: { part_number?: number }
      listening_review?: { part?: number }
    }
    const rawPartNumber = Number(
      qData?.course_review?.part_number ??
      qData?.part_number ??
      qData?.listening_review?.part,
    )
    const partExerciseType =
      Number.isInteger(rawPartNumber) && rawPartNumber >= 1 && rawPartNumber <= 7
        ? `PART_${rawPartNumber}`
        : ''
    let exerciseType = partExerciseType || snapshot?.exercise_type || ''
    const rawDomain = (snapshot?.domain || '').toUpperCase()
    const classifiedDomain =
      rawDomain && rawDomain !== 'GENERAL'
        ? rawDomain
        : item.question_data?.listening_review || (rawPartNumber >= 1 && rawPartNumber <= 4)
          ? 'LISTENING'
          : rawPartNumber >= 5 && rawPartNumber <= 7
            ? 'READING'
            : grammarKnowledgeId
              ? 'GRAMMAR'
              : ''
    const domain = classifiedDomain === 'READING' && (rawPartNumber === 5 || exerciseType === 'PART_5') && grammarKnowledgeId ? 'GRAMMAR' : classifiedDomain
    if (domain === 'LISTENING' && !/^(?:(?:TOEIC_|LISTENING_)?PART_[1-4]|PICTURE_DESCRIPTION|QUESTION_RESPONSE|SHORT_CONVERSATION|CONVERSATION|SHORT_TALK|DICTATION)$/.test(exerciseType)) exerciseType = 'PART_2'
    const rawTopic = item.topic_name_vi || item.topic_tags?.[0] || ''
    const topicName =
      rawTopic &&
      !rawTopic.startsWith('Chương') &&
      !rawTopic.startsWith('Chapter')
        ? rawTopic
        : ''

    const hasSpecificFilter = Boolean(
      contextId || grammarKnowledgeId || (domain === 'GRAMMAR' && topicName),
    )
    const supportedDomains = ['LISTENING', 'READING', 'SPEAKING', 'WRITING', 'GRAMMAR', 'VOCABULARY']

    if (!hasSpecificFilter && !supportedDomains.includes(domain)) {
      showToast({
        type: 'warning',
        message: vi
          ? 'Câu hỏi này chưa được gắn ngữ cảnh hoặc chủ điểm ngữ pháp cụ thể.'
          : 'This question is not linked to a specific practice context or grammar point.',
      })
      return
    }

    if (!hasSpecificFilter) {
      showToast({
        type: 'info',
        message: vi
          ? 'Câu hỏi chưa gắn ngữ cảnh cụ thể, chuyển sang luyện tập theo kỹ năng tương ứng.'
          : 'No specific context linked — opening practice for the matching skill.',
      })
    }

    const routes: Record<
      string,
      | '/practice/reading'
      | '/practice/listening'
      | '/practice/grammar'
      | '/practice/speaking'
      | '/practice/writing'
      | '/(tabs)/vocabulary'
    > = {
      READING: '/practice/reading',
      LISTENING: '/practice/listening',
      GRAMMAR: '/practice/grammar',
      SPEAKING: '/practice/speaking',
      WRITING: '/practice/writing',
      VOCABULARY: '/(tabs)/vocabulary',
    }

    router.push({
      pathname: routes[domain] || '/practice/listening',
      params: {
        ...(contextId ? { context_id: contextId } : {}),
        ...(grammarKnowledgeId ? { grammar_knowledge_id: grammarKnowledgeId } : {}),
        ...(exerciseType ? { exercise_type: exerciseType } : {}),
        ...(topicName ? { topic_name: topicName } : {}),
      },
    })
  }

  if (isLoading && activeSection === 'OBJECTIVE') {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center p-6">
        <View className="w-14 h-14 rounded-2xl bg-surface items-center justify-center border border-border/80 shadow-sm mb-3">
          <ActivityIndicator size="large" color={colors.warning} />
        </View>
        <Text className="text-xs text-textSecondary font-semibold">
          {t('practice.loadingMistakes')}
        </Text>
      </SafeAreaView>
    )
  }

  if (isError && activeSection === 'OBJECTIVE') {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center p-6">
        <View className="w-16 h-16 rounded-3xl bg-errorSoft items-center justify-center mb-4 border border-error/20">
          <AlertCircle size={30} color={colors.error} />
        </View>
        <Text className="text-base font-bold text-textPrimary">
          {t('practice.cannotLoadMistakes')}
        </Text>
        <Text className="text-xs text-textSecondary text-center mt-1.5 mb-5 max-w-[280px] leading-5">
          {t('practice.checkNetworkRetry')}
        </Text>
        <TouchableOpacity
          className="flex-row items-center bg-primary px-6 py-3 rounded-2xl shadow-sm gap-2"
          onPress={() => refetch()}
          activeOpacity={0.85}
        >
          <RefreshCw size={16} color="#ffffff" />
          <Text className="text-xs font-bold text-primaryForeground">{t('common.retry')}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView
      className={Platform.OS === 'ios' ? 'flex-1 bg-surface' : 'flex-1 bg-background'}
      edges={Platform.OS === 'ios' ? ['top', 'left', 'right'] : undefined}
    >
      <View className="flex-row items-center justify-between px-4 py-2.5 bg-surface border-b border-border/70">
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={vi ? 'Quay lại' : 'Back'}
          className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60"
          activeOpacity={0.7}
        >
          <ArrowLeft size={18} color={colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 items-center mx-2">
          <Text className="text-base font-black text-textPrimary">{t('practice.vaultTitle')}</Text>
          <Text className="text-[11px] text-textTertiary font-medium">
            {activeSection === 'OBJECTIVE'
              ? t('practice.questionsToReview', { count: summary.total_all })
              : activeSection === 'SPEAKING'
                ? t('practice.speakingMistakesSubtitle', {
                    count: speakingData?.summary?.total_due_today || 0,
                  })
                : t('practice.writingNotebookSubtitle')}
          </Text>
        </View>
        <View className="w-9" />
      </View>

      <MistakeVaultTabs
        active={activeSection}
        objectiveDue={summary.total_due_today}
        speakingDue={speakingData?.summary.total_due_today ?? 0}
          writingDue={writingDue}
        onChange={(next) => {
          router.setParams({ section: next })
        }}
      />

      <View className="flex-1 bg-background">
      {activeSection === 'OBJECTIVE' && (
        <FlatList
          extraData={feedbacks}
          data={filteredItems}
          keyExtractor={(item) => item._id}
          contentContainerClassName="p-4 pb-12"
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
            <View style={{ gap: 12 }}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                {['ALL', 'LISTENING', 'READING', 'GRAMMAR'].map((value) => (
                  <AnimatedSelectionChip
                    key={value}
                    label={
                      value === 'ALL'
                        ? vi
                          ? 'Tất cả kỹ năng'
                          : 'All skills'
                        : value === 'LISTENING'
                          ? vi
                            ? 'Luyện nghe'
                            : 'Listening'
                          : value === 'READING'
                            ? vi
                              ? 'Luyện đọc'
                              : 'Reading'
                            : vi
                              ? 'Ngữ pháp'
                              : 'Grammar'
                    }
                    selected={domain === value}
                    onPress={() => {
                      setDomain(value)
                      setTopic('')
                      setPage(1)
                    }}
                  />
                ))}
              </ScrollView>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
              >
                <AnimatedSelectionChip
                  label={vi ? 'Tất cả chủ điểm' : 'All topics'}
                  selected={!topic}
                  onPress={() => {
                    setTopic('')
                    setPage(1)
                  }}
                />
                {(mistakesData?.topic_groups || []).map((item) => (
                  <AnimatedSelectionChip
                    key={item.topic}
                    label={`${item.topic} (${item.count})`}
                    selected={topic === item.topic}
                    onPress={() => {
                      setTopic(item.topic)
                      setPage(1)
                    }}
                  />
                ))}
              </ScrollView>
              {summary.total_due_today > 0 && dueItems.length > 0 ? (
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => {
                    setFeedbacks((prev) => {
                      const next = { ...prev }
                      for (const dueItem of dueItems) delete next[dueItem._id]
                      return next
                    })
                    setDueQueue(dueItems)
                    setDueIndex(0)
                    setDueModalOpen(true)
                  }}
                  activeOpacity={0.85}
                  className="bg-primary px-4 py-3 rounded-2xl flex-row items-center justify-between"
                >
                  <Text className="text-xs font-black text-white">
                    {vi
                      ? `Ôn tất cả mục đến hạn (${dueItems.length})`
                      : `Review all due items (${dueItems.length})`}
                  </Text>
                  <Text className="text-xs font-extrabold text-white/90">→</Text>
                </TouchableOpacity>
              ) : null}
              {topic ? (
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => {
                    setDrillTopic(topic)
                    setDrillOpen(true)
                  }}
                  activeOpacity={0.85}
                  className="self-start bg-primary/10 border border-primary/25 px-4 py-2.5 rounded-xl"
                >
                  <Text className="text-xs font-extrabold text-primary">
                    {vi ? 'Luyện 10 câu theo chủ điểm này' : 'Drill 10 questions on this topic'}
                  </Text>
                </TouchableOpacity>
              ) : null}
              <MistakeVaultOverview
                summary={summary}
                filter={selectedFilter}
                onFilter={(value) => {
                  setSelectedFilter(value)
                  setPage(1)
                }}
              />
            </View>
          }
          renderItem={({ item }) => {
            const lockedTopic = resolveLockedGrammarTopicForMistake(item)
            return (
            <MistakeReviewCard
              item={item}
              lockedGrammarInfo={
                lockedTopic
                  ? {
                      cefrLevel: lockedTopic.cefr_level,
                      topicName: vi
                        ? lockedTopic.name_vi || lockedTopic.name_en
                        : lockedTopic.name_en || lockedTopic.name_vi,
                    }
                  : null
              }
              busy={reviewMutation.isPending}
              deleting={deleteMutation.isPending}
              onDelete={handleDeleteMistake}
              onAnswer={handleReviewAnswer}
              feedback={feedbacks[item._id]}
              onPractice={handlePractice}
              onDrillTopic={(tag) => {
                setDrillTopic(tag)
                setDrillOpen(true)
              }}
              onReview={async (is_correct, user_answer) => {
                await reviewMutation.mutateAsync({
                  mistakeId: item._id,
                  payload: { is_correct, user_answer },
                })
              }}
            />
            )
          }}
          ListFooterComponent={
            mistakesData && mistakesData.pagination.total_pages > 1 ? (
              <View className="pt-4">
                <View className="flex-row items-center justify-between gap-3">
                  <View className="flex-1">
                    <Action
                      secondary
                      label={vi ? 'Trang trước' : 'Previous'}
                      disabled={page <= 1}
                      onPress={() => setPage((value) => value - 1)}
                    />
                  </View>
                  <Text
                    className="text-xs font-bold text-textSecondary px-1"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {page} / {mistakesData.pagination.total_pages}
                  </Text>
                  <View className="flex-1">
                    <Action
                      secondary
                      label={vi ? 'Trang tiếp' : 'Next'}
                      disabled={page >= mistakesData.pagination.total_pages}
                      onPress={() => setPage((value) => value + 1)}
                    />
                  </View>
                </View>
              </View>
            ) : undefined
          }
          ListEmptyComponent={
            <View className="p-8 items-center justify-center bg-surface rounded-3xl border border-border/80 shadow-sm mt-4">
              <HelpCircle size={40} color={colors.textTertiary} />
              <Text className="text-sm font-bold text-textPrimary mt-3">
                {t('practice.noMistakesHere')}
              </Text>
              <Text className="text-xs text-textSecondary text-center mt-1 leading-5 max-w-[260px]">
                {t('practice.greatNoMistakes')}
              </Text>
            </View>
          }
        />
      )}

      {activeSection === 'SPEAKING' && (
        <ScrollView
          className="flex-1 p-4"
          contentContainerStyle={{ paddingBottom: 48 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
        >
          <MobileSpeakingMistakesView />
        </ScrollView>
      )}

      {activeSection === 'WRITING' && <WritingSrsView />}
      </View>

      <TopicDrillModal
        visible={drillOpen && Boolean(drillTopic || topic)}
        topicTag={drillTopic || topic}
        onClose={() => {
          setDrillOpen(false)
          setDrillTopic('')
        }}
      />

      <Modal
        visible={dueModalOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => {
          setDueModalOpen(false)
          void refetch()
          void dueQuery.refetch()
        }}
      >
        <SafeAreaView className={Platform.OS === 'ios' ? 'flex-1 bg-surface' : 'flex-1 bg-background'}>
          <View className="flex-row items-center justify-between px-4 py-3 bg-surface border-b border-border/70">
            <View>
              <Text className="text-base font-black text-textPrimary">
                {vi ? 'Ôn tập các mục đến hạn' : 'Review Due Items'}
              </Text>
              <Text className="text-xs text-textSecondary">
                {dueQueue.length > 0
                  ? `${Math.min(dueIndex + 1, dueQueue.length)} / ${dueQueue.length}`
                  : '0 / 0'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                setDueModalOpen(false)
                void refetch()
                void dueQuery.refetch()
              }}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={vi ? 'Đóng' : 'Close'}
              className="w-10 h-10 rounded-full bg-surfaceSubtle items-center justify-center border border-border/60"
            >
              <X size={18} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>
          <View className="flex-1 bg-background">
          <ScrollView className="flex-1 p-4" contentContainerStyle={{ paddingBottom: 32 }}>
            {dueQueue[dueIndex] ? (
              <MistakeReviewCard
                item={dueQueue[dueIndex]}
                lockedGrammarInfo={(() => {
                  const locked = resolveLockedGrammarTopicForMistake(dueQueue[dueIndex])
                  return locked
                    ? {
                        cefrLevel: locked.cefr_level,
                        topicName: vi
                          ? locked.name_vi || locked.name_en
                          : locked.name_en || locked.name_vi,
                      }
                    : null
                })()}
                busy={reviewMutation.isPending}
                deleting={deleteMutation.isPending}
                hideAnswerToggle
                onDelete={handleDeleteMistake}
                onAnswer={handleReviewAnswer}
                feedback={feedbacks[dueQueue[dueIndex]._id]}
                onPractice={(item) => {
                  setDueModalOpen(false)
                  handlePractice(item)
                }}
                onDrillTopic={(tag) => {
                  setDueModalOpen(false)
                  setDrillTopic(tag)
                  setDrillOpen(true)
                }}
                onReview={async (is_correct, user_answer) => {
                  const target = dueQueue[dueIndex]
                  if (!target) return
                  await reviewMutation.mutateAsync({
                    mistakeId: target._id,
                    payload: { is_correct, user_answer },
                  })
                  void refetch()
                  void dueQuery.refetch()
                  if (dueIndex + 1 < dueQueue.length) {
                    setDueIndex((idx) => idx + 1)
                  } else {
                    setDueModalOpen(false)
                    showToast({
                      type: 'success',
                      message: vi
                        ? 'Đã hoàn thành tất cả các mục đến hạn hôm nay!'
                        : 'Completed all due review items for today!',
                    })
                  }
                }}
              />
            ) : (
              <View className="p-8 items-center">
                <Text className="text-sm font-bold text-textPrimary">
                  {vi ? 'Không còn mục nào đến hạn.' : 'No due items left.'}
                </Text>
              </View>
            )}
          </ScrollView>
          </View>
          {dueQueue[dueIndex] &&
          feedbacks[dueQueue[dueIndex]._id] &&
          !feedbacks[dueQueue[dueIndex]._id].error ? (
            <View className="px-4 py-3 bg-surface border-t border-border/70">
              <TouchableOpacity
                accessibilityRole="button"
                activeOpacity={0.85}
                onPress={() => {
                  void refetch()
                  void dueQuery.refetch()
                  if (dueIndex + 1 < dueQueue.length) {
                    setDueIndex((idx) => idx + 1)
                  } else {
                    setDueModalOpen(false)
                    showToast({
                      type: 'success',
                      message: vi
                        ? 'Đã hoàn thành tất cả các mục đến hạn hôm nay!'
                        : 'Completed all due review items for today!',
                    })
                  }
                }}
                className="bg-primary py-3.5 rounded-2xl items-center justify-center"
              >
                <Text className="text-sm font-black text-primaryForeground">
                  {dueIndex + 1 < dueQueue.length
                    ? vi
                      ? 'Câu tiếp theo'
                      : 'Next question'
                    : vi
                      ? 'Hoàn tất'
                      : 'Finish'}
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  )
}
