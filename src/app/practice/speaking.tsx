// Màn hình luyện nói Speaking tích hợp Speaking Hub, Danh mục 5 Part TOEIC, Workspace độc thoại/đối thoại và Lịch sử phân tích AI
import React, { useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Modal,
  ActivityIndicator,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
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
import { theme } from '@/styles/theme'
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
import { SpeakingHistoryView } from '@/features/practice/components/speaking.history.view'
import { SpeakingResultView } from '@/features/practice/components/speaking.result.view'

type SpeakingTab = 'home' | 'list' | 'workspace' | 'history'

export default function SpeakingPracticeScreen() {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<SpeakingTab>('home')
  const { exercise_id, context_id } = useLocalSearchParams<{
    exercise_id?: string
    context_id?: string
  }>()

  const { data: exercises, isLoading, isError, refetch } = useSpeakingExercisesQuery()
  const { data: userSpeakingProfile, refetch: refetchProfile } = useSpeakingProfileQuery()
  const { data: remoteAttempts = [], refetch: refetchAttempts } = useSpeakingAttemptsQuery(50)

  const [selectedExercise, setSelectedExercise] = useState<BackendSpeakingExercise | null>(null)

  const filteredListExercises = useMemo(() => {
    const all = exercises || []
    if (!context_id) return all
    const matched = all.filter((ex) => {
      const meta = ex as BackendSpeakingExercise & { context_id?: string; topic_id?: string }
      const ctxId = meta.context_id || meta.topic_id
      return Boolean(ctxId) && ctxId === context_id
    })
    return matched.length > 0 ? matched : all
  }, [exercises, context_id])

  React.useEffect(() => {
    if (exercise_id && exercises && exercises.length > 0) {
      const match = exercises.find((e) => e._id === exercise_id)
      if (match) {
        setSelectedExercise(match)
        setActiveTab('workspace')
      }
      return
    }
    if (context_id && exercises && exercises.length > 0) {
      setActiveTab('list')
    }
  }, [exercise_id, context_id, exercises])
  const [selectedAttemptForDetail, setSelectedAttemptForDetail] = useState<{
    attempt: SpeakingAttempt
    exercise: BackendSpeakingExercise | any
  } | null>(null)

  const activeExercise = selectedExercise || (exercises && exercises.length > 0 ? exercises[0] : null)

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

    return {
      total_attempts: total,
      average_score: avgScore,
      average_pronunciation: avgPron,
      average_fluency: avgFluency,
      average_grammar: avgGrammar,
      average_vocabulary: avgVocab,
      average_coherence: avgScore,
      average_content: avgScore,
      total_practice_minutes: practiceMinutes,
      best_streak: 0,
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
    setSelectedExercise(exercise)
    setActiveTab('workspace')
  }

  const handleSuccessfulPractice = () => {
    refetchProfile()
    refetchAttempts()
  }

  const handleOpenAttemptDetail = (
    attempt: SpeakingAttempt,
    exercise: BackendSpeakingExercise | any
  ) => {
    setSelectedAttemptForDetail({ attempt, exercise: exercise || activeExercise })
  }

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center p-6">
        <View className="w-14 h-14 rounded-2xl bg-surface items-center justify-center border border-border/80 shadow-sm mb-3">
          <ActivityIndicator size="large" color={theme.colors.ai} />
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
          <AlertCircle size={30} color={theme.colors.error} />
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
          <HelpCircle size={30} color={theme.colors.textTertiary} />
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
    <SafeAreaView className="flex-1 bg-background">
      
      <View className="bg-surface border-b border-border/70">
        <View className="flex-row items-center justify-between px-4 py-2.5">
          <TouchableOpacity
            onPress={() => {
              if (activeTab !== 'home') {
                setActiveTab('home')
              } else {
                router.back()
              }
            }}
            className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60"
            activeOpacity={0.7}
          >
            <ArrowLeft size={18} color={theme.colors.textPrimary} />
          </TouchableOpacity>
          <View className="flex-1 items-center mx-2">
            <Text className="text-base font-black text-textPrimary" numberOfLines={1}>
              {activeTab === 'home'
                ? t('speaking.aiSpeakingHeader')
                : activeTab === 'list'
                ? t('speaking.toeicPartsHeader')
                : activeTab === 'history'
                ? t('speaking.speakingHistoryHeader')
                : activeExercise?.title || t('speaking.recordingStudio')}
            </Text>
            <Text className="text-[11px] text-textTertiary font-medium">
              {activeTab === 'workspace' && activeExercise
                ? `Part ${activeExercise.toeic_part ?? 1} • ${activeExercise.exercise_type || 'READ_ALOUD'}`
                : activeTab === 'history'
                ? t('speaking.recordedAttemptsCount', { count: remoteAttempts.length })
                : t('speaking.aiTutorSubtitle')}
            </Text>
          </View>
          <View className="w-9" />
        </View>

        <View className="flex-row px-4 pb-2.5 pt-1 gap-1.5">
          
          <TouchableOpacity
            className={`flex-1 flex-row items-center justify-center py-2 rounded-xl border ${
              activeTab === 'home'
                ? 'bg-primary border-primary shadow-xs'
                : 'bg-surfaceSubtle border-border'
            }`}
            onPress={() => setActiveTab('home')}
            activeOpacity={0.8}
          >
            <LayoutDashboard
              size={13}
              color={activeTab === 'home' ? '#ffffff' : theme.colors.textSecondary}
            />
            <Text
              className={`text-[11px] font-bold ml-1 ${
                activeTab === 'home' ? 'text-primaryForeground' : 'text-textSecondary'
              }`}
            >{t('speaking.tabOverview')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className={`flex-1 flex-row items-center justify-center py-2 rounded-xl border ${
              activeTab === 'list'
                ? 'bg-primary border-primary shadow-xs'
                : 'bg-surfaceSubtle border-border'
            }`}
            onPress={() => setActiveTab('list')}
            activeOpacity={0.8}
          >
            <Layers
              size={13}
              color={activeTab === 'list' ? '#ffffff' : theme.colors.textSecondary}
            />
            <Text
              className={`text-[11px] font-bold ml-1 ${
                activeTab === 'list' ? 'text-primaryForeground' : 'text-textSecondary'
              }`}
            >{t('speaking.tabExercises')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className={`flex-1 flex-row items-center justify-center py-2 rounded-xl border ${
              activeTab === 'workspace'
                ? 'bg-primary border-primary shadow-xs'
                : 'bg-surfaceSubtle border-border'
            }`}
            onPress={() => setActiveTab('workspace')}
            activeOpacity={0.8}
          >
            <Mic
              size={13}
              color={activeTab === 'workspace' ? '#ffffff' : theme.colors.textSecondary}
            />
            <Text
              className={`text-[11px] font-bold ml-1 ${
                activeTab === 'workspace' ? 'text-primaryForeground' : 'text-textSecondary'
              }`}
            >{t('speaking.tabPractice')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className={`flex-1 flex-row items-center justify-center py-2 rounded-xl border ${
              activeTab === 'history'
                ? 'bg-primary border-primary shadow-xs'
                : 'bg-surfaceSubtle border-border'
            }`}
            onPress={() => setActiveTab('history')}
            activeOpacity={0.8}
          >
            <History
              size={13}
              color={activeTab === 'history' ? '#ffffff' : theme.colors.textSecondary}
            />
            <Text
              className={`text-[11px] font-bold ml-1 ${
                activeTab === 'history' ? 'text-primaryForeground' : 'text-textSecondary'
              }`}
            >{t('speaking.tabHistory', { count: remoteAttempts.length })}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {activeTab === 'home' && (
        <SpeakingHome
          stats={stats}
          progress={progress}
          userSpeakingProfile={userSpeakingProfile}
          exercises={exercises}
          onStartExercise={handleSelectFromList}
          onExploreExercises={() => setActiveTab('list')}
        />
      )}

      {activeTab === 'list' && (
        <SpeakingExerciseList
          exercises={filteredListExercises}
          onSelectExercise={handleSelectFromList}
        />
      )}

      {activeTab === 'history' && (
        <SpeakingHistoryView
          attempts={remoteAttempts}
          exercises={exercises}
          onSelectAttempt={handleOpenAttemptDetail}
          onStartPractice={() => setActiveTab('list')}
        />
      )}

      {activeTab === 'workspace' && activeExercise && (
        <View className="flex-1">
          
          <View className="py-2.5 px-4 bg-surface border-b border-border/60">
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
              {exercises.map((ex, index) => {
                const isSelected = activeExercise._id === ex._id
                return (
                  <TouchableOpacity
                    key={ex._id}
                    className={`px-3 py-1.5 rounded-xl border ${
                      isSelected
                        ? 'bg-primary border-primary shadow-xs'
                        : 'bg-surfaceSubtle border-border/70'
                    }`}
                    onPress={() => setSelectedExercise(ex)}
                    activeOpacity={0.8}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        isSelected ? 'text-primaryForeground' : 'text-textSecondary'
                      }`}
                    >
                      {t('practice.questionNumberPrefix', { num: index + 1 })}
                    </Text>
                  </TouchableOpacity>
                )
              })}
            </ScrollView>
          </View>

          {(activeExercise.exercise_type === 'SHORT_DIALOGUE' || Boolean((activeExercise as any).dialogue_scenario)) ? (
            <SpeakingDialogueWorkspace
              exercise={activeExercise}
              onBack={() => setActiveTab('list')}
              onSuccess={handleSuccessfulPractice}
            />
          ) : (
            <SpeakingMonologueWorkspace
              exercise={activeExercise}
              onBack={() => setActiveTab('list')}
              onSuccess={handleSuccessfulPractice}
            />
          )}
        </View>
      )}

      <Modal
        visible={Boolean(selectedAttemptForDetail)}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setSelectedAttemptForDetail(null)}
      >
        <SafeAreaView className="flex-1 bg-background">
          <View className="flex-row items-center justify-between px-4 py-3 bg-surface border-b border-border/70">
            <Text className="text-base font-black text-textPrimary">{t('speaking.detailTitle')}</Text>
            <TouchableOpacity
              onPress={() => setSelectedAttemptForDetail(null)}
              className="w-8 h-8 rounded-full bg-surfaceSubtle items-center justify-center border border-border/60"
            >
              <X size={16} color={theme.colors.textPrimary} />
            </TouchableOpacity>
          </View>

          {selectedAttemptForDetail && (
            <SpeakingResultView
              attempt={selectedAttemptForDetail.attempt}
              exercise={selectedAttemptForDetail.exercise}
              onPracticeAgain={() => {
                setSelectedExercise(selectedAttemptForDetail.exercise)
                setSelectedAttemptForDetail(null)
                setActiveTab('workspace')
              }}
              onClose={() => setSelectedAttemptForDetail(null)}
            />
          )}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  )
}
