import { PracticeDailyLimitNotice } from '@/features/practice/components/practice.daily.limit.notice'
import { showConfirm } from '@/components/ui/feedback/feedback.service'
// Màn hình luyện nói Speaking tích hợp Speaking Hub, Danh mục 5 Part TOEIC, Workspace độc thoại/đối thoại và Lịch sử phân tích AI
import React, { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  Platform,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams, usePreventRemove } from 'expo-router'
import {
  ArrowLeft,
  Mic,
  AlertCircle,
  HelpCircle,
  RefreshCw,
  LayoutDashboard,
  Layers,
  History,
  X,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import {
  useSpeakingExercisesQuery,
  useSpeakingProfileQuery,
  useSpeakingAttemptsQuery,
} from '@/features/practice/hooks/use.practice.query'
import type {
  BackendSpeakingExercise,
} from '@/features/practice/services/practice.service'
import type {
  SpeakingStats,
  SpeakingProgress,
  SpeakingAttempt,
} from '@/features/practice/types/speaking'
import { SpeakingHome } from '@/features/practice/components/speaking.home'
import { SpeakingExerciseList } from '@/features/practice/components/speaking.exercise.list'
import { SpeakingMonologueWorkspace } from '@/features/practice/components/speaking.monologue.workspace'
import { SpeakingDialogueWorkspace } from '@/features/practice/components/speaking.dialogue.workspace'
import { SpeakingHistoryView, type SpeakingHistorySort } from '@/features/practice/components/speaking.history.view'
import { SpeakingResultView } from '@/features/practice/components/speaking.result.view'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/services/api.client'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { practiceService } from '@/features/practice/services/practice.service'
import { longestSpeakingStreak } from '@/features/practice/lib/speaking.policy'

type SpeakingTab = 'home' | 'list' | 'workspace' | 'history'

export default function SpeakingPracticeScreen() {
  const { t, i18n } = useTranslation()
  const { colors } = useTheme()
  const [leaving, setLeaving] = useState(false)
  const [workspaceDirty, setWorkspaceDirty] = useState(false)
  const [activeTab, setActiveTab] = useState<SpeakingTab>('home')
  const { exercise_id, context_id, grammar_knowledge_id, exercise_type, focus, topic_name } = useLocalSearchParams<{
    exercise_id?: string
    context_id?: string
    grammar_knowledge_id?: string
    exercise_type?: string
    focus?: string
    topic_name?: string
  }>()
  const [dismissedFilterBanner, setDismissedFilterBanner] = useState(false)
  const [activeContextId, setActiveContextId] = useState<string | undefined>(
    context_id ? String(context_id) : undefined,
  )
  const [activeGrammarId, setActiveGrammarId] = useState<string | undefined>(
    grammar_knowledge_id ? String(grammar_knowledge_id) : undefined,
  )
  const [practiceFocus, setPracticeFocus] = useState<string>(focus ? String(focus) : '')
  const owner = useAuthStore((s) => s.user?.user_id)

  const speakingQueryParams =
    activeContextId || activeGrammarId
      ? {
          ...(activeContextId ? { context_id: activeContextId } : {}),
          ...(activeGrammarId ? { grammar_knowledge_id: activeGrammarId } : {}),
        }
      : undefined
  const { data: exercises, isLoading, isError, refetch } = useSpeakingExercisesQuery(
    speakingQueryParams,
  )
  const { data: userSpeakingProfile, refetch: refetchProfile } = useSpeakingProfileQuery()
  const { data: remoteAttempts = [], refetch: refetchAttempts } = useSpeakingAttemptsQuery(50)

  const [historyPage, setHistoryPage] = useState(1)
  const [historySort, setHistorySort] = useState<SpeakingHistorySort>('recent')
  const historyQuery = useQuery({
    queryKey: ['speaking', 'history', owner, historyPage, historySort],
    enabled: Boolean(owner) && activeTab === 'history',
    queryFn: () =>
      practiceService.getMySpeakingAttemptsPaginated({
        page: historyPage,
        limit: 10,
        sort_by: historySort,
      }),
  })
  const cefrQuery = useQuery({
    queryKey: ['speaking', 'cefr', owner],
    enabled: Boolean(owner) && activeTab === 'home',
    staleTime: 60_000,
    queryFn: () =>
      api.get<{ estimated_level: string; confidence: string }>(
        `/practice/analytics/${encodeURIComponent(String(owner))}/skill/speaking/cefr`,
        { period: '30d' },
      ),
  })
  React.useEffect(() => {
    const last = historyQuery.data?.total_pages
    if (last && historyPage > last) setHistoryPage(last)
  }, [historyQuery.data?.total_pages, historyPage])

  const [selectedExercise, setSelectedExercise] = useState<BackendSpeakingExercise | null>(null)

  const filteredListExercises = useMemo(() => exercises || [], [exercises])

  React.useEffect(() => {
    if (exercise_id && !context_id && !grammar_knowledge_id && exercises && exercises.length > 0) {
      const match = exercises.find((e) => e._id === exercise_id)
      if (match) {
        setSelectedExercise(match)
        setActiveTab('workspace')
      }
      return
    }
    if (context_id || grammar_knowledge_id) {
      setActiveTab('list')
    }
  }, [exercise_id, context_id, grammar_knowledge_id, exercises])
  const [selectedAttemptForDetail, setSelectedAttemptForDetail] = useState<{
    attempt: SpeakingAttempt
    exercise: BackendSpeakingExercise | any
  } | null>(null)

  const activeExercise = selectedExercise

  const stats: SpeakingStats = useMemo(() => {
    const total = Math.max(userSpeakingProfile?.total_attempts || 0, remoteAttempts.length)
    const avgScore =
      total > 0
        ? remoteAttempts.length > 0
          ? Math.round(
              (remoteAttempts.reduce((sum, a) => sum + (a.overall_score || 0), 0) /
                remoteAttempts.length) *
                10
            ) / 10
          : userSpeakingProfile?.overall_proficiency_score || 0
        : 0

    const totalDurationSeconds = Math.max(
      userSpeakingProfile?.total_speaking_duration_seconds || 0,
      remoteAttempts.reduce(
        (sum, a) => sum + (a.recording_duration_seconds || a.speaking_time_seconds || 0),
        0
      )
    )
    const practiceMinutes = Math.max(
      Math.round(totalDurationSeconds / 60),
      totalDurationSeconds > 0 ? 1 : 0
    )

    const radar = userSpeakingProfile?.radar_scores
    const avgPron =
      radar?.pronunciation ??
      (remoteAttempts.length > 0
        ? Math.round(
            (remoteAttempts.reduce((sum, a) => sum + (a.pronunciation_score || 0), 0) /
              remoteAttempts.length) *
              10
          ) / 10
        : 0)

    const avgFluency =
      radar?.fluency ??
      (remoteAttempts.length > 0
        ? Math.round(
            (remoteAttempts.reduce((sum, a) => sum + (a.fluency_score || 0), 0) /
              remoteAttempts.length) *
              10
          ) / 10
        : 0)

    const avgGrammar =
      radar?.grammar ??
      (remoteAttempts.length > 0
        ? Math.round(
            (remoteAttempts.reduce((sum, a) => sum + (a.grammar_score || 0), 0) /
              remoteAttempts.length) *
              10
          ) / 10
        : 0)

    const avgVocab =
      radar?.vocabulary ??
      (remoteAttempts.length > 0
        ? Math.round(
            (remoteAttempts.reduce((sum, a) => sum + (a.vocabulary_score || 0), 0) /
              remoteAttempts.length) *
              10
          ) / 10
        : 0)

    const averageOf = (pick: (a: SpeakingAttempt) => number | null | undefined) => {
      const values = remoteAttempts
        .map(pick)
        .filter((value): value is number => typeof value === 'number' && Number.isFinite(value))
      return values.length
        ? Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10
        : 0
    }

    return {
      total_attempts: total,
      average_score: avgScore,
      average_pronunciation: avgPron,
      average_fluency: avgFluency,
      average_grammar: avgGrammar,
      average_vocabulary: avgVocab,
      average_coherence: averageOf((a) => a.coherence_score),
      average_content: averageOf((a) => a.content_score),
      total_practice_minutes: practiceMinutes,
      best_streak: longestSpeakingStreak(remoteAttempts),
    }
  }, [userSpeakingProfile, remoteAttempts])

  const progress: SpeakingProgress = useMemo(() => {
    const pron = stats.average_pronunciation
    const flu = stats.average_fluency
    const gra = stats.average_grammar
    const voc = stats.average_vocabulary

    const scores = [
      { area: 'Pronunciation', score: pron },
      { area: 'Fluency', score: flu },
      { area: 'Grammar', score: gra },
      { area: 'Vocabulary', score: voc },
    ]
    scores.sort((a, b) => a.score - b.score)

    return {
      pronunciation: pron,
      fluency: flu,
      grammar: gra,
      vocabulary: voc,
      weakest_area: scores[0]?.area || 'Pronunciation',
    }
  }, [stats])

  const handleSelectFromList = (exercise: BackendSpeakingExercise) => {
    setWorkspaceDirty(false)
    setSelectedExercise(exercise)
    setActiveTab('workspace')
  }

  const handleSuccessfulPractice = () => {
    refetchProfile()
    refetchAttempts()
    void historyQuery.refetch()
  }

  const handleQueuedPractice = () => {
    setWorkspaceDirty(false)
    setHistoryPage(1)
    setHistorySort('recent')
    setActiveTab('history')
    void historyQuery.refetch()
  }

  const handleOpenAttemptDetail = (
    attempt: SpeakingAttempt,
    exercise: BackendSpeakingExercise | any
  ) => {
    setSelectedAttemptForDetail({ attempt, exercise: exercise || activeExercise })
  }

  const handleCompletedAttempt = (attempt: SpeakingAttempt) => {
    setWorkspaceDirty(false)
    setSelectedAttemptForDetail({ attempt, exercise: activeExercise })
  }

  const nextExerciseForDetail = useMemo(() => {
    if (!selectedAttemptForDetail || !exercises || exercises.length <= 1) return null
    const currentId = String(
      selectedAttemptForDetail.exercise?._id ||
        selectedAttemptForDetail.exercise?.id ||
        selectedAttemptForDetail.attempt?.exercise_id ||
        '',
    )
    const idx = exercises.findIndex((e) => e._id === currentId)
    if (idx < 0 || idx + 1 >= exercises.length) return null
    return exercises[idx + 1]
  }, [selectedAttemptForDetail, exercises])

  const confirmLeave = (leave: () => void) => showConfirm({
    title: i18n.language.startsWith('vi') ? 'Rời bài luyện nói?' : 'Leave speaking practice?',
    message: i18n.language.startsWith('vi') ? 'Bản thu chưa nộp sẽ không được gửi chấm. Bạn muốn rời bài?' : 'An unsubmitted recording will not be sent for grading. Leave practice?',
    confirmText: i18n.language.startsWith('vi') ? 'Rời bài' : 'Leave',
    cancelText: t('common.cancel'), onConfirm: leave,
  })
  const changeTab = (tab: SpeakingTab) => {
    if (activeTab === 'workspace' && activeExercise && workspaceDirty && tab !== activeTab) {
      confirmLeave(() => {
        setWorkspaceDirty(false)
        setActiveTab(tab)
      })
    } else {
      if (tab !== 'workspace') setWorkspaceDirty(false)
      setActiveTab(tab)
    }
  }
  const vi = i18n.language !== 'en'
  const isWorkspaceActive = activeTab === 'workspace' && Boolean(activeExercise)
  usePreventRemove(
    activeTab === 'workspace' && Boolean(activeExercise) && workspaceDirty && !leaving,
    ({ repeat }) => confirmLeave(() => { setLeaving(true); setWorkspaceDirty(false); repeat() }),
  )

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center p-6">
        <View className="w-14 h-14 rounded-2xl bg-surface items-center justify-center border border-border/80 shadow-sm mb-3">
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
        <Text className="text-xs text-textSecondary font-semibold">
          {t('practice.preparingSpeaking')}
        </Text>
      </SafeAreaView>
    )
  }

  if (isError) {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center p-6">
        <View className="w-16 h-16 rounded-3xl bg-errorSoft items-center justify-center mb-4 border border-error/20">
          <AlertCircle size={30} color={colors.error} />
        </View>
        <Text className="text-base font-bold text-textPrimary">
          {t('practice.cannotLoadSpeaking')}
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

  if (!exercises || exercises.length === 0) {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center p-6">
        <View className="w-16 h-16 rounded-3xl bg-surfaceSubtle items-center justify-center mb-4 border border-border">
          <HelpCircle size={30} color={colors.textTertiary} />
        </View>
        <Text className="text-base font-bold text-textPrimary">
          {t('practice.noSpeakingExercises')}
        </Text>
        <Text className="text-xs text-textSecondary text-center mt-1.5 mb-5 max-w-[280px] leading-5">
          {t('practice.speakingTopicsUpdating')}
        </Text>
        <TouchableOpacity
          className="bg-primary px-6 py-3 rounded-2xl shadow-sm"
          onPress={() => router.back()}
          activeOpacity={0.85}
        >
          <Text className="text-xs font-bold text-primaryForeground">{t('common.back')}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView
      className={Platform.OS === 'ios' ? 'flex-1 bg-surface' : 'flex-1 bg-background'}
      edges={Platform.OS === 'ios' && !isWorkspaceActive ? ['top', 'left', 'right'] : undefined}
    >
      
      {!isWorkspaceActive && <PracticeDailyLimitNotice skill="SPEAKING" />}
      <View className="bg-surface border-b border-border/70">
        {isWorkspaceActive && activeExercise ? (
          <View className="flex-row items-center justify-between px-4 py-2">
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t('common.back')}
              hitSlop={6}
              onPress={() => changeTab('list')}
              className="w-10 h-10 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60"
              activeOpacity={0.7}
            >
              <ArrowLeft size={18} color={colors.textPrimary} />
            </TouchableOpacity>
            <View className="flex-1 items-center mx-2.5">
              <Text className="text-sm font-black text-textPrimary" numberOfLines={1}>
                {(vi ? activeExercise.title_vi || activeExercise.title : activeExercise.title) ||
                  t('speaking.recordingStudio')}
              </Text>
              <Text className="text-[11px] text-textTertiary font-medium" numberOfLines={1}>
                {`Part ${activeExercise.toeic_part ?? 1}${
                  activeExercise.cefr_level ? ` · ${activeExercise.cefr_level}` : ''
                }`}
              </Text>
            </View>
            <View className="w-10" />
          </View>
        ) : (
          <>
            <View className="flex-row items-center justify-between px-4 py-2.5">
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t('common.back')}
                hitSlop={6}
                onPress={() => {
                  if (activeTab !== 'home') {
                    changeTab('home')
                  } else {
                    router.back()
                  }
                }}
                className="w-10 h-10 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60"
                activeOpacity={0.7}
              >
                <ArrowLeft size={18} color={colors.textPrimary} />
              </TouchableOpacity>
              <View className="flex-1 items-center mx-2">
                <Text className="text-base font-black text-textPrimary" numberOfLines={1}>
                  {activeTab === 'home'
                    ? t('speaking.aiSpeakingHeader')
                    : activeTab === 'list'
                    ? t('speaking.toeicPartsHeader')
                    : activeTab === 'history'
                    ? t('speaking.speakingHistoryHeader')
                    : t('speaking.recordingStudio')}
                </Text>
                <Text className="text-[11px] text-textTertiary font-medium">
                  {activeTab === 'history'
                    ? t('speaking.recordedAttemptsCount', { count: remoteAttempts.length })
                    : t('speaking.aiTutorSubtitle')}
                </Text>
              </View>
              <View className="w-10" />
            </View>

            <View className="flex-row px-4 pb-2.5 pt-1 gap-1.5">
              <TouchableOpacity
                className={`flex-1 flex-row items-center justify-center py-2 rounded-xl border ${
                  activeTab === 'home'
                    ? 'bg-primary border-primary shadow-xs'
                    : 'bg-surfaceSubtle border-border'
                }`}
                onPress={() => changeTab('home')}
                activeOpacity={0.8}
              >
                <LayoutDashboard
                  size={13}
                  color={activeTab === 'home' ? colors.primaryForeground : colors.textSecondary}
                />
                <Text
                  className={`text-[11px] font-bold ml-1 ${
                    activeTab === 'home' ? 'text-primaryForeground' : 'text-textSecondary'
                  }`}
                >
                  {t('speaking.tabOverview')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                className={`flex-1 flex-row items-center justify-center py-2 rounded-xl border ${
                  activeTab === 'list'
                    ? 'bg-primary border-primary shadow-xs'
                    : 'bg-surfaceSubtle border-border'
                }`}
                onPress={() => changeTab('list')}
                activeOpacity={0.8}
              >
                <Layers
                  size={13}
                  color={activeTab === 'list' ? colors.primaryForeground : colors.textSecondary}
                />
                <Text
                  className={`text-[11px] font-bold ml-1 ${
                    activeTab === 'list' ? 'text-primaryForeground' : 'text-textSecondary'
                  }`}
                >
                  {t('speaking.tabExercises')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                className={`flex-1 flex-row items-center justify-center py-2 rounded-xl border ${
                  activeTab === 'workspace'
                    ? 'bg-primary border-primary shadow-xs'
                    : 'bg-surfaceSubtle border-border'
                }`}
                onPress={() => changeTab(selectedExercise ? 'workspace' : 'list')}
                activeOpacity={0.8}
              >
                <Mic
                  size={13}
                  color={activeTab === 'workspace' ? colors.primaryForeground : colors.textSecondary}
                />
                <Text
                  className={`text-[11px] font-bold ml-1 ${
                    activeTab === 'workspace' ? 'text-primaryForeground' : 'text-textSecondary'
                  }`}
                >
                  {t('speaking.tabPractice')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                className={`flex-1 flex-row items-center justify-center py-2 rounded-xl border ${
                  activeTab === 'history'
                    ? 'bg-primary border-primary shadow-xs'
                    : 'bg-surfaceSubtle border-border'
                }`}
                onPress={() => changeTab('history')}
                activeOpacity={0.8}
              >
                <History
                  size={13}
                  color={activeTab === 'history' ? colors.primaryForeground : colors.textSecondary}
                />
                <Text
                  className={`text-[11px] font-bold ml-1 ${
                    activeTab === 'history' ? 'text-primaryForeground' : 'text-textSecondary'
                  }`}
                >
                  {t('speaking.tabHistory', { count: remoteAttempts.length })}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>

      <View className="flex-1 bg-background">
      {!dismissedFilterBanner && (practiceFocus || topic_name || activeContextId || activeGrammarId) ? (
        <View className="mx-4 mt-2.5 bg-primarySoft border border-primary/25 rounded-2xl px-3.5 py-2.5 flex-row items-center justify-between gap-2">
          <Text className="flex-1 text-xs font-bold text-primary">
            {i18n.language === 'en'
              ? `Focus: ${[practiceFocus, topic_name].filter(Boolean).join(' · ') || 'Filtered context & grammar'}`
              : `Trọng tâm luyện nói: ${[practiceFocus, topic_name].filter(Boolean).join(' · ') || 'Ngữ cảnh & chủ điểm ngữ pháp'}`}
          </Text>
          <TouchableOpacity
            onPress={() => {
              setDismissedFilterBanner(true)
              setPracticeFocus('')
              setActiveContextId(undefined)
              setActiveGrammarId(undefined)
            }}
            className="px-2.5 py-1 rounded-full bg-surface border border-border"
          >
            <Text className="text-[11px] font-bold text-textPrimary">
              {i18n.language === 'en' ? 'Clear' : 'Bỏ lọc'}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {activeTab === 'home' && (
        <SpeakingHome
          stats={stats}
          progress={progress}
          userSpeakingProfile={userSpeakingProfile}
          exercises={exercises}
          cefr={cefrQuery.data ?? null}
          onStartExercise={handleSelectFromList}
          onExploreExercises={() => setActiveTab('list')}
        />
      )}

      {activeTab === 'list' && (
        <SpeakingExerciseList
          exercises={filteredListExercises}
          initialContextId={activeContextId || ''}
          initialGrammarId={activeGrammarId || ''}
          initialTypeFilter={exercise_type ? String(exercise_type) : ''}
          onContextChange={(val) => setActiveContextId(val || undefined)}
          onGrammarChange={(val) => setActiveGrammarId(val || undefined)}
          onSelectExercise={handleSelectFromList}
        />
      )}

      {activeTab === 'history' && (
        <SpeakingHistoryView
          attempts={historyQuery.data?.items ?? []}
          kpiAttempts={remoteAttempts}
          total={historyQuery.data?.total}
          page={historyPage}
          totalPages={historyQuery.data?.total_pages ?? 1}
          sort={historySort}
          loading={historyQuery.isFetching}
          onPageChange={setHistoryPage}
          onSortChange={(sort) => {
            setHistorySort(sort)
            setHistoryPage(1)
          }}
          exercises={exercises}
          onSelectAttempt={handleOpenAttemptDetail}
          onStartPractice={() => setActiveTab('list')}
        />
      )}

      {activeTab === 'workspace' && !activeExercise && (
        <View className="flex-1 items-center justify-center p-6">
          <Text className="text-sm font-bold text-textPrimary mb-1">
            {t('speaking.tabExercises')}
          </Text>
          <TouchableOpacity
            className="bg-primary px-5 py-2.5 rounded-2xl mt-3"
            onPress={() => changeTab('list')}
            activeOpacity={0.85}
          >
            <Text className="text-xs font-bold text-primaryForeground">
              {t('speaking.toeicPartsHeader')}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {activeTab === 'workspace' && activeExercise ? (
        <View className="flex-1">
          {(activeExercise.exercise_type === 'SHORT_DIALOGUE' || Boolean((activeExercise as any).dialogue_scenario)) ? (
            <SpeakingDialogueWorkspace
              key={activeExercise._id}
              exercise={activeExercise}
              onBack={() => changeTab('list')}
              onSuccess={handleSuccessfulPractice}
              onCompletedAttempt={handleCompletedAttempt}
              onQueued={handleQueuedPractice}
              onDirtyChange={setWorkspaceDirty}
            />
          ) : (
            <SpeakingMonologueWorkspace
              key={activeExercise._id}
              exercise={activeExercise}
              onBack={() => changeTab('list')}
              onSuccess={handleSuccessfulPractice}
              onCompletedAttempt={handleCompletedAttempt}
              onQueued={handleQueuedPractice}
              onDirtyChange={setWorkspaceDirty}
            />
          )}
        </View>
      ) : null}
      </View>

      <Modal
        visible={Boolean(selectedAttemptForDetail)}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setSelectedAttemptForDetail(null)}
      >
        <SafeAreaView
          className={Platform.OS === 'ios' ? 'flex-1 bg-surface' : 'flex-1 bg-background'}
          edges={Platform.OS === 'ios' ? ['top', 'left', 'right'] : undefined}
        >
          <View className="flex-row items-center justify-between px-4 py-3 bg-surface border-b border-border/70">
            <Text className="text-base font-black text-textPrimary">{t('speaking.detailTitle')}</Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={vi ? 'Đóng' : 'Close'}
              hitSlop={6}
              onPress={() => setSelectedAttemptForDetail(null)}
              className="w-9 h-9 rounded-full bg-surfaceSubtle items-center justify-center border border-border/60"
            >
              <X size={16} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          <View className="flex-1 bg-background">
          {selectedAttemptForDetail && (
            <SpeakingResultView
              attempt={selectedAttemptForDetail.attempt}
              exercise={selectedAttemptForDetail.exercise}
              onPracticeAgain={() => {
                setSelectedExercise(selectedAttemptForDetail.exercise)
                setSelectedAttemptForDetail(null)
                setActiveTab('workspace')
              }}
              onPracticeIssue={(issue) => {
                setPracticeFocus(issue.original || issue.category || '')
                setDismissedFilterBanner(false)
                setSelectedExercise(selectedAttemptForDetail.exercise)
                setSelectedAttemptForDetail(null)
                setActiveTab('workspace')
              }}
              onNextExercise={
                nextExerciseForDetail
                  ? () => {
                      setSelectedAttemptForDetail(null)
                      setWorkspaceDirty(false)
                      setSelectedExercise(nextExerciseForDetail)
                      setActiveTab('workspace')
                    }
                  : undefined
              }
              onClose={() => setSelectedAttemptForDetail(null)}
            />
          )}
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  )
}
