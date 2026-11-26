// Màn hình quản lý Sổ tay câu sai Mistake Vault và ôn tập ngắt quãng SRS trên Mobile
import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  ScrollView,
  Image,
} from 'react-native'
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio'
import { useWritingImage } from '@/features/practice/hooks/useWritingImage'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Clock,
  Trash2,
  BookOpen,
  Sparkles,
  AlertCircle,
  HelpCircle,
  RefreshCw,
  Mic,
  PenTool,
  CheckSquare,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import {
  useMyMistakesQuery,
  useReviewMistakeMutation,
  useDeleteMistakeMutation,
  useSpeakingMistakesQuery,
} from '@/features/practice/hooks/use.mistake.query'
import { showToast, showConfirm } from '@/components/ui/feedback/feedback.service'
import {
  MistakeStatus,
  type UserMistakeItem,
} from '@/features/practice/types/mistake'
import { MobileSpeakingMistakesView } from '@/features/practice/components/mobile-speaking-mistakes-view'
import { WritingSrsView } from '@/features/practice/components/WritingSrsView'
import { ListeningMistakeReview } from '@/features/practice/components/ListeningMistakeReview'

type MainSection = 'OBJECTIVE' | 'SPEAKING' | 'WRITING'

function CourseReviewMedia({ imageUrl, audioUrl }: { imageUrl?: string; audioUrl?: string }) {
  const image = useWritingImage(imageUrl, Boolean(imageUrl))
  const audio = useWritingImage(audioUrl, Boolean(audioUrl))
  const player = useAudioPlayer(audio.data ? { uri: audio.data } : null, { updateInterval: 250 })
  const status = useAudioPlayerStatus(player)

  useEffect(() => () => { player.pause() }, [player])

  if (!imageUrl && !audioUrl) return null

  return (
    <View className="gap-2 mb-2.5">
      {image.data ? (
        <Image
          accessibilityLabel="Hình minh họa câu hỏi"
          source={{ uri: image.data }}
          resizeMode="contain"
          style={{ width: '100%', height: 170, borderRadius: 12 }}
        />
      ) : null}
      {audioUrl ? (
        <TouchableOpacity
          disabled={!status.isLoaded}
          onPress={() => (status.playing ? player.pause() : player.play())}
          className="bg-primarySoft border border-primary/25 rounded-xl py-2.5 px-3 items-center"
          activeOpacity={0.8}
        >
          <Text className="text-xs font-bold text-primary">
            {!status.isLoaded ? 'Đang tải audio...' : status.playing ? 'Tạm dừng đoạn nghe' : 'Nghe lại audio câu hỏi'}
          </Text>
        </TouchableOpacity>
      ) : null}
    </View>
  )
}

export default function MistakesScreen() {
  const { t, i18n } = useTranslation()
  const params = useLocalSearchParams<{ section?: string | string[] }>()
  const section = typeof params.section === 'string' ? params.section : undefined

  const [activeSection, setActiveSection] = useState<MainSection>(
    section?.toUpperCase() === 'SPEAKING' || section?.toUpperCase() === 'WRITING'
      ? (section.toUpperCase() as MainSection)
      : 'OBJECTIVE'
  )

  useEffect(() => {
    if (section) {
      const upper = section.toUpperCase()
      if (upper === 'SPEAKING' || upper === 'WRITING' || upper === 'OBJECTIVE') {
        setActiveSection(upper as MainSection)
      }
    }
  }, [section])

  const [selectedFilter, setSelectedFilter] = useState<'ALL' | 'DUE' | 'NEED_PRACTICE' | 'MASTERED'>('ALL')
  const { data: mistakesData, isLoading, isError, refetch } = useMyMistakesQuery(undefined, activeSection === 'OBJECTIVE')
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
        deleteMutation.mutate(id, {
          onSuccess: () => {
            showToast({
              type: 'info',
              title: t('common.deleted', { defaultValue: 'Deleted' }),
              message: t('practice.deleteSuccessMsg'),
            })
          },
        })
      },
    })
  }

  const handleReviewAnswer = (item: UserMistakeItem, option: string) => {
    const index = item.options.findIndex(value => value === option)
    const expected = (item.correct_answer || '').trim().toLowerCase()
    const isCorrect = option.trim().toLowerCase() === expected || (index >= 0 && expected === String.fromCharCode(65 + index).toLowerCase())
    reviewMutation.mutate({
      mistakeId: item._id,
      payload: {
        is_correct: isCorrect,
        user_answer: option,
      },
    })
  }

  if (isLoading && activeSection === 'OBJECTIVE') {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center p-6">
        <View className="w-14 h-14 rounded-2xl bg-surface items-center justify-center border border-border/80 shadow-sm mb-3">
          <ActivityIndicator size="large" color={theme.colors.warning} />
        </View>
        <Text className="text-xs text-textSecondary font-semibold">{t('practice.loadingMistakes')}</Text>
      </SafeAreaView>
    )
  }

  if (isError && activeSection === 'OBJECTIVE') {
    return (
      <SafeAreaView className="flex-1 bg-background justify-center items-center p-6">
        <View className="w-16 h-16 rounded-3xl bg-errorSoft items-center justify-center mb-4 border border-error/20">
          <AlertCircle size={30} color={theme.colors.error} />
        </View>
        <Text className="text-base font-bold text-textPrimary">{t('practice.cannotLoadMistakes')}</Text>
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
    <SafeAreaView className="flex-1 bg-background">
      
      <View className="flex-row items-center justify-between px-4 py-2.5 bg-surface border-b border-border/70">
        <TouchableOpacity
          onPress={() => router.back()}
          className="w-9 h-9 rounded-xl bg-surfaceSubtle items-center justify-center border border-border/60"
          activeOpacity={0.7}
        >
          <ArrowLeft size={18} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View className="flex-1 items-center mx-2">
          <Text className="text-base font-black text-textPrimary">{t('practice.vaultTitle')}</Text>
          <Text className="text-[11px] text-textTertiary font-medium">
            {activeSection === 'OBJECTIVE'
              ? t('practice.questionsToReview', { count: summary.total_all })
              : activeSection === 'SPEAKING'
              ? t('practice.speakingMistakesSubtitle', { count: speakingData?.summary?.total_due_today || 0 })
              : t('practice.writingNotebookSubtitle')}
          </Text>
        </View>
        <View className="w-9" />
      </View>

      <View className="flex-row items-center px-4 py-2 bg-surface border-b border-border/60 gap-1.5">
        <TouchableOpacity
          onPress={() => { setActiveSection('OBJECTIVE'); router.setParams({section:'OBJECTIVE'}) }}
          className={`flex-1 flex-row items-center justify-center gap-1.5 py-2 px-2 rounded-xl border ${
            activeSection === 'OBJECTIVE'
              ? 'bg-purple-600 border-purple-600 shadow-sm'
              : 'bg-surfaceSubtle border-border/60'
          }`}
          activeOpacity={0.8}
        >
          <CheckSquare size={13} color={activeSection === 'OBJECTIVE' ? '#ffffff' : theme.colors.textSecondary} />
          <Text className={`text-xs font-bold ${activeSection === 'OBJECTIVE' ? 'text-white' : 'text-textSecondary'}`}>
            {t('practice.sectionQuestions')}
          </Text>
          {summary.total_due_today > 0 && (
            <View className="bg-rose-500 rounded-full px-1.5 py-0.2">
              <Text className="text-[9px] font-black text-white">{summary.total_due_today}</Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => { setActiveSection('SPEAKING'); router.setParams({section:'SPEAKING'}) }}
          className={`flex-1 flex-row items-center justify-center gap-1.5 py-2 px-2 rounded-xl border ${
            activeSection === 'SPEAKING'
              ? 'bg-emerald-600 border-emerald-600 shadow-sm'
              : 'bg-surfaceSubtle border-border/60'
          }`}
          activeOpacity={0.8}
        >
          <Mic size={13} color={activeSection === 'SPEAKING' ? '#ffffff' : theme.colors.textSecondary} />
          <Text className={`text-xs font-bold ${activeSection === 'SPEAKING' ? 'text-white' : 'text-textSecondary'}`}>
            {t('practice.sectionSpeaking')}
          </Text>
          {(speakingData?.summary?.total_due_today ?? 0) > 0 && (
            <View className="bg-rose-500 rounded-full px-1.5 py-0.2">
              <Text className="text-[9px] font-black text-white">{speakingData?.summary?.total_due_today}</Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => { setActiveSection('WRITING'); router.setParams({section:'WRITING'}) }}
          className={`flex-1 flex-row items-center justify-center gap-1.5 py-2 px-2 rounded-xl border ${
            activeSection === 'WRITING'
              ? 'bg-amber-600 border-amber-600 shadow-sm'
              : 'bg-surfaceSubtle border-border/60'
          }`}
          activeOpacity={0.8}
        >
          <PenTool size={13} color={activeSection === 'WRITING' ? '#ffffff' : theme.colors.textSecondary} />
          <Text className={`text-xs font-bold ${activeSection === 'WRITING' ? 'text-white' : 'text-textSecondary'}`}>
            {t('practice.sectionWriting')}
          </Text>
        </TouchableOpacity>
      </View>

      {activeSection === 'OBJECTIVE' && (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => item._id}
          contentContainerClassName="p-4 pb-12"
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View>
              <View className="flex-row gap-2 mb-3.5">
                <View className="flex-1 bg-surface p-3.5 rounded-2xl items-center border border-border/80 shadow-sm">
                  <Text className="text-base font-black text-textPrimary">{summary.total_all}</Text>
                  <Text className="text-[10px] text-textTertiary font-medium mt-0.5">{t('practice.totalVault')}</Text>
                </View>
                <View className="flex-1 bg-surface p-3.5 rounded-2xl items-center border border-amber-500/30 shadow-sm">
                  <Text className="text-base font-black text-amber-700">
                    {summary.total_due_today}
                  </Text>
                  <Text className="text-[10px] text-amber-800 font-medium mt-0.5">{t('practice.dueToday')}</Text>
                </View>
                <View className="flex-1 bg-surface p-3.5 rounded-2xl items-center border border-emerald-500/30 shadow-sm">
                  <Text className="text-base font-black text-success">
                    {summary.total_mastered}
                  </Text>
                  <Text className="text-[10px] text-emerald-800 font-medium mt-0.5">{t('practice.mastered')}</Text>
                </View>
              </View>

              <View className="flex-row flex-wrap gap-1.5 mb-3.5">
                {[
                  { key: 'ALL', label: t('practice.tabAll') },
                  { key: 'DUE', label: `${t('practice.tabDueToday')} (${summary.total_due_today})` },
                  { key: 'NEED_PRACTICE', label: t('practice.tabNeedPractice') },
                  { key: 'MASTERED', label: t('practice.tabMastered') },
                ].map((tab) => (
                  <TouchableOpacity
                    key={tab.key}
                    className={`px-3.5 py-1.5 rounded-xl border ${
                      selectedFilter === tab.key
                        ? 'bg-purple-600 border-purple-600 shadow-sm'
                        : 'bg-surface border-border'
                    }`}
                    onPress={() => setSelectedFilter(tab.key as typeof selectedFilter)}
                    activeOpacity={0.8}
                  >
                    <Text className={`text-xs font-bold ${selectedFilter === tab.key ? 'text-white' : 'text-textSecondary'}`}>
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          }
          renderItem={({ item }) => (
            <View className="bg-surface rounded-2xl p-4 border border-border/80 shadow-sm mb-3">
              <View className="flex-row items-center justify-between mb-2">
                <View className="flex-row items-center gap-1 bg-primarySoft px-2 py-0.5 rounded-md border border-primary/20">
                  <BookOpen size={11} color={theme.colors.primary} />
                  <Text className="text-[10px] font-extrabold text-primary">{item.topic_name_vi || item.topic_tags?.[0] || 'TOEIC'}</Text>
                </View>
                <TouchableOpacity
                  onPress={() => handleDeleteMistake(item._id)}
                  className="w-7 h-7 rounded-lg bg-surfaceSubtle items-center justify-center border border-border/60"
                  activeOpacity={0.7}
                >
                  <Trash2 size={13} color={theme.colors.textTertiary} />
                </TouchableOpacity>
              </View>

              <Text className="text-sm font-bold text-textPrimary leading-5 mb-2.5">{item.question_text}</Text>

              <CourseReviewMedia
                imageUrl={item.question_data?.course_review?.image_url}
                audioUrl={item.question_data?.course_review?.audio_url}
              />

              {!item.question_data?.listening_review && <View className="bg-surfaceSubtle p-3 rounded-xl gap-1.5 mb-2.5 border border-border/60">
                <View className="flex-row items-center gap-1.5">
                  <XCircle size={15} color={theme.colors.error} />
                  <Text className="text-xs text-error font-bold">{t('practice.youSelected')} {item.user_answer}</Text>
                </View>
                <View className="flex-row items-center gap-1.5">
                  <CheckCircle2 size={15} color={theme.colors.success} />
                  <Text className="text-xs text-success font-bold">{t('practice.correctIs')} {item.correct_answer}</Text>
                </View>
              </View>}

              {!!item.question_data?.listening_review && <ListeningMistakeReview item={item} busy={reviewMutation.isPending} onReview={async (is_correct, user_answer) => { await reviewMutation.mutateAsync({ mistakeId: item._id, payload: { is_correct, user_answer } }) }} />}

              {item.explanation ? (
                <View className="flex-row gap-1.5 bg-primarySoft/60 p-3 rounded-xl mb-2.5 border border-primary/20">
                  <Sparkles size={13} color={theme.colors.primary} className="mt-0.5" />
                  <Text className="flex-1 text-xs text-primary leading-5">{item.explanation}</Text>
                </View>
              ) : null}

              {!item.question_data?.listening_review && item.options && item.options.length > 0 && (
                <View className="mb-2.5">
                  <Text className="text-[11px] font-bold text-textTertiary uppercase mb-1.5">{t('practice.quickReview')}</Text>
                  <View className="flex-row flex-wrap gap-2">
                    {item.options.map((opt) => (
                      <TouchableOpacity
                        key={opt}
                        className="flex-1 min-w-[45%] bg-surface border border-border/80 py-2.5 px-3 rounded-xl items-center shadow-sm"
                        onPress={() => handleReviewAnswer(item, opt)}
                        activeOpacity={0.75}
                      >
                        <Text className="text-xs font-bold text-textPrimary">{opt}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}

              <View className="flex-row items-center justify-between gap-2 mt-1 pt-2 border-t border-border/60">
                <View className="flex-row items-center gap-1 flex-1">
                  <Clock size={11} color={theme.colors.textTertiary} />
                  <Text className="text-[10px] text-textTertiary font-medium">
                    {t('practice.nextDue')}: {new Date(item.next_due_at).toLocaleDateString(i18n.language === 'en' ? 'en-US' : 'vi-VN')} • {t('practice.consecutiveCorrect')}
                    {item.consecutive_correct}
                  </Text>
                </View>
                {(item.classification_snapshot?.context_id ||
                  (item.classification_snapshot?.domain?.toUpperCase() === 'GRAMMAR' &&
                    item.classification_snapshot?.grammar_knowledge_id)) ? (
                  <TouchableOpacity
                    onPress={() => {
                      const snap = item.classification_snapshot!
                      const domain = (snap.domain || 'LISTENING').toUpperCase()
                      const routes: Record<string, string> = {
                        READING: '/practice/reading',
                        LISTENING: '/practice/listening',
                        GRAMMAR: '/practice/grammar',
                        SPEAKING: '/practice/speaking',
                        WRITING: '/practice/writing',
                        VOCABULARY: '/(tabs)/vocabulary',
                      }
                      const pathname = routes[domain] || '/practice/listening'
                      router.push({
                        pathname: pathname as any,
                        params: {
                          ...(snap.context_id ? { context_id: snap.context_id } : {}),
                          ...(snap.grammar_knowledge_id ? { grammar_knowledge_id: snap.grammar_knowledge_id } : {}),
                          ...(snap.exercise_type ? { exercise_type: snap.exercise_type } : {}),
                        },
                      })
                    }}
                    className="bg-primarySoft border border-primary/25 px-2.5 py-1 rounded-lg"
                    activeOpacity={0.8}
                  >
                    <Text className="text-[10px] font-bold text-primary">
                      {i18n.language === 'en' ? 'Practice skill' : 'Luyện kỹ năng'}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View className="p-8 items-center justify-center bg-surface rounded-3xl border border-border/80 shadow-sm mt-4">
              <HelpCircle size={40} color={theme.colors.textTertiary} />
              <Text className="text-sm font-bold text-textPrimary mt-3">{t('practice.noMistakesHere')}</Text>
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
