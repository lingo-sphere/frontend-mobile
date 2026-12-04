// Màn hình quản lý Sổ tay câu sai Mistake Vault và ôn tập ngắt quãng SRS trên Mobile
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  ScrollView,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import {
  ArrowLeft,
  AlertCircle,
  HelpCircle,
  RefreshCw,
  NotebookPen,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import {
  useMyMistakesQuery,
  useReviewMistakeMutation,
  useDeleteMistakeMutation,
  useSpeakingMistakesQuery,
} from '@/features/practice/hooks/use.mistake.query'
import { showConfirm } from '@/components/ui/feedback/feedback.service'
import {
  MistakeStatus,
  type UserMistakeItem,
} from '@/features/practice/types/mistake'
import { MobileSpeakingMistakesView } from '@/features/practice/components/mobile.speaking.mistakes.view'
import { WritingSrsView } from '@/features/practice/components/writing.srs.view'
import { MistakeReviewCard } from '@/features/practice/components/mistake.review.card'
import {
  MistakeVaultOverview,
  type MistakeVaultFilter,
} from '@/features/practice/components/mistake.vault.overview'
import {
  MistakeVaultTabs,
  type MistakeVaultSection,
} from '@/features/practice/components/mistake.vault.tabs'

export default function MistakesScreen() {
  const { t } = useTranslation()
  const { colors } = useTheme()
  const params = useLocalSearchParams<{ section?: string | string[] }>()
  const section =
    typeof params.section === 'string' ? params.section : undefined

  const requestedSection = section?.toUpperCase()
  const activeSection: MistakeVaultSection =
    requestedSection === 'SPEAKING' || requestedSection === 'WRITING'
      ? requestedSection
      : 'OBJECTIVE'

  const [selectedFilter, setSelectedFilter] =
    useState<MistakeVaultFilter>('ALL')
  const {
    data: mistakesData,
    isLoading,
    isError,
    refetch,
  } = useMyMistakesQuery(undefined, activeSection === 'OBJECTIVE')
  const { data: speakingData } = useSpeakingMistakesQuery()
  const reviewMutation = useReviewMistakeMutation()
  const deleteMutation = useDeleteMistakeMutation()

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
      return item.status === MistakeStatus.NEED_PRACTICE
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

  const handleReviewAnswer = (item: UserMistakeItem, option: string) => {
    const index = item.options.findIndex((value) => value === option)
    const expected = (item.correct_answer || '').trim().toLowerCase()
    const isCorrect =
      option.trim().toLowerCase() === expected ||
      (index >= 0 && expected === String.fromCharCode(65 + index).toLowerCase())
    reviewMutation.mutate({
      mistakeId: item._id,
      payload: {
        is_correct: isCorrect,
        user_answer: option,
      },
    })
  }

  const handlePractice = (item: UserMistakeItem) => {
    const snapshot = item.classification_snapshot
    if (!snapshot) return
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
      pathname:
        routes[(snapshot.domain || 'LISTENING').toUpperCase()] ||
        '/practice/listening',
      params: {
        ...(snapshot.context_id ? { context_id: snapshot.context_id } : {}),
        ...(snapshot.grammar_knowledge_id
          ? { grammar_knowledge_id: snapshot.grammar_knowledge_id }
          : {}),
        ...(snapshot.exercise_type
          ? { exercise_type: snapshot.exercise_type }
          : {}),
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
          <Text className="text-xs font-bold text-primaryForeground">
            {t('common.retry')}
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-4 py-2.5 bg-surface border-b border-border/70">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60"
          activeOpacity={0.7}
        >
          <ArrowLeft size={18} color={colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 items-center mx-2">
          <Text className="text-base font-black text-textPrimary">
            {t('practice.vaultTitle')}
          </Text>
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
        <View className="w-9 h-9 rounded-xl bg-primarySoft items-center justify-center">
          <NotebookPen size={18} color={colors.primary} />
        </View>
      </View>

      <MistakeVaultTabs
        active={activeSection}
        objectiveDue={summary.total_due_today}
        speakingDue={speakingData?.summary.total_due_today ?? 0}
        onChange={(next) => {
          router.setParams({ section: next })
        }}
      />

      {activeSection === 'OBJECTIVE' && (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => item._id}
          contentContainerClassName="p-4 pb-12"
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <MistakeVaultOverview
              summary={summary}
              filter={selectedFilter}
              onFilter={setSelectedFilter}
            />
          }
          renderItem={({ item }) => (
            <MistakeReviewCard
              item={item}
              busy={reviewMutation.isPending}
              deleting={deleteMutation.isPending}
              onDelete={handleDeleteMistake}
              onAnswer={handleReviewAnswer}
              onPractice={handlePractice}
              onReview={async (is_correct, user_answer) => {
                await reviewMutation.mutateAsync({
                  mistakeId: item._id,
                  payload: { is_correct, user_answer },
                })
              }}
            />
          )}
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
        >
          <MobileSpeakingMistakesView />
        </ScrollView>
      )}

      {activeSection === 'WRITING' && <WritingSrsView />}
    </SafeAreaView>
  )
}
