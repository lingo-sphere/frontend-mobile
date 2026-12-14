// Component hiển thị Sổ tay lỗi sai & Luyện nói lặp lại ngắt quãng (SRS SM-2) trên Mobile
import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
} from 'react-native'
import { router, type Href } from 'expo-router'
import {
  Mic,
  Calendar,
  Volume2,
  AlertTriangle,
  CheckCircle2,
  Layers,
  Sparkles,
  ArrowRight,
  Search,
  RefreshCw,
  ExternalLink,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { useImperativeAudioPlayer } from '@/lib/audio.playback'
import { useSpeakingMistakesQuery } from '@/features/practice/hooks/use.mistake.query'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { grammarPracticeService } from '@/features/practice/services/grammar.practice.service'
import {
  buildLockedGrammarUnlockMessage,
  resolveTargetGrammarTopic,
} from '@/features/practice/lib/grammar.lock'
import { showConfirm } from '@/components/ui/feedback/feedback.service'
import { SpeakingGrammarActions } from '@/features/practice/components/speaking.grammar.actions'
import { SpeakingVocabularySaveSheet } from '@/features/practice/components/speaking.vocabulary.save.sheet'
import type { SpeakingWordTarget } from '@/features/practice/services/speaking.vocabulary.service'
import type {
  SpeakingLearningIssue,
  SpeakingSrsSourceMeta,
  SpeakingSrsSourceType,
} from '@/features/practice/types/mistake'

type SubTab = 'DUE' | 'WORDS' | 'PHONEMES' | 'GRAMMAR' | 'CONTEXT'

function mobileSpeakingSourceBadge(
  sourceType: SpeakingSrsSourceType | undefined,
  isVi: boolean,
) {
  if (sourceType === 'EXAM') {
    return {
      label: isVi ? 'Bài thi TOEIC' : 'TOEIC Exam',
      containerClass: 'bg-successSoft border-success/25',
      textClass: 'text-success',
    }
  }
  if (sourceType === 'COURSE') {
    return {
      label: isVi ? 'Kiểm tra khóa học' : 'Course Test',
      containerClass: 'bg-primarySoft border-primary/25',
      textClass: 'text-primary',
    }
  }
  return {
    label: isVi ? 'Luyện nói' : 'Speaking Practice',
    containerClass: 'bg-surfaceSubtle border-border/60',
    textClass: 'text-textTertiary',
  }
}

function mobileSpeakingSourceLink(
  sourceType: SpeakingSrsSourceType | undefined,
  meta: SpeakingSrsSourceMeta | null | undefined,
  isVi: boolean,
): { href: Href; label: string } | null {
  if (sourceType === 'EXAM' && meta?.attempt_id) {
    return {
      href: `/exam-history/${encodeURIComponent(meta.attempt_id)}` as Href,
      label: isVi ? 'Xem kết quả bài thi' : 'View exam result',
    }
  }
  if (sourceType === 'COURSE' && meta?.course_id) {
    return {
      href: `/course/${encodeURIComponent(meta.course_id)}` as Href,
      label: isVi ? 'Xem bài kiểm tra khóa học' : 'View course test',
    }
  }
  return null
}

function mobileSpeakingPracticeHref(
  exerciseId: string | undefined,
  sourceType: SpeakingSrsSourceType | undefined,
  recommendedExerciseId: string | null | undefined,
  filters?: {
    contextId?: string
    grammarKnowledgeId?: string
    exerciseType?: string
    topicName?: string
  },
): Href {
  const targetId =
    (sourceType || 'PRACTICE') === 'PRACTICE'
      ? exerciseId
      : recommendedExerciseId || undefined
  const query = new URLSearchParams()
  if (targetId) query.set('exercise_id', targetId)
  if (filters?.contextId) query.set('context_id', filters.contextId)
  if (filters?.grammarKnowledgeId) query.set('grammar_knowledge_id', filters.grammarKnowledgeId)
  if (filters?.exerciseType) query.set('exercise_type', filters.exerciseType)
  if (filters?.topicName) query.set('topic_name', filters.topicName)
  const qs = query.toString()
  return (qs ? `/practice/speaking?${qs}` : '/practice/speaking') as Href
}

export function MobileSpeakingMistakesView() {
  const { t, i18n } = useTranslation()
  const { colors, isDark } = useTheme()
  const isVi = i18n.language.toLowerCase().startsWith('vi')
  const { playPronunciation } = useImperativeAudioPlayer()
  const { data, isLoading, isError, refetch } = useSpeakingMistakesQuery()
  const owner = useAuthStore((s) => s.user?.user_id || s.user?.id)
  const grammarTopicsQuery = useQuery({
    queryKey: ['grammar-topics-all', owner, 'mistakes-lock-check'],
    queryFn: () => grammarPracticeService.getTopics(undefined, owner),
    enabled: Boolean(owner),
    staleTime: 60_000,
  })
  const grammarTopics = useMemo(() => grammarTopicsQuery.data || [], [grammarTopicsQuery.data])
  const [activeSubTab, setActiveSubTab] = useState<SubTab>('DUE')
  const [wordSearch, setWordSearch] = useState('')
  const [showAllScheduled, setShowAllScheduled] = useState(false)
  const [wordTarget, setWordTarget] = useState<SpeakingWordTarget | null>(null)

  const summary = data?.summary || {
    total_due_today: 0,
    total_scheduled: 0,
    total_mispronounced_words: 0,
    total_phoneme_errors: 0,
    total_grammar_errors: 0,
    overall_speaking_score: 0,
  }

  const dueExercises = data?.due_exercises || []
  const allScheduledExercises = data?.all_scheduled_exercises || []
  const mispronouncedWords = data?.mispronounced_words || []
  const phonemeErrors = data?.phoneme_errors || []
  const grammarErrors = data?.grammar_errors || []
  const contextImprovements = data?.context_improvements || []

  const filteredWords = useMemo(() => {
    if (!wordSearch.trim()) return mispronouncedWords
    return mispronouncedWords.filter((w) =>
      w.word.toLowerCase().includes(wordSearch.toLowerCase())
    )
  }, [mispronouncedWords, wordSearch])

  const displayedExercises = showAllScheduled ? allScheduledExercises : dueExercises

  if (isLoading) {
    return (
      <View className="py-16 items-center justify-center">
        <ActivityIndicator size="large" color={colors.primary} />
        <Text className="text-xs text-textSecondary font-semibold mt-3">
          {t('speakingMistakes.loading')}
        </Text>
      </View>
    )
  }

  if (isError) {
    return (
      <View className="p-6 bg-surface rounded-3xl border border-border/80 items-center my-4">
        <AlertTriangle size={36} color={colors.error} />
        <Text className="text-sm font-bold text-textPrimary mt-2">
          {t('speakingMistakes.errorTitle')}
        </Text>
        <TouchableOpacity
          onPress={() => refetch()}
          className="flex-row items-center gap-1.5 bg-primary px-4 py-2 rounded-xl mt-3"
          activeOpacity={0.8}
        >
          <RefreshCw size={14} color="#ffffff" />
          <Text className="text-xs font-bold text-primaryForeground">{t('speakingMistakes.retry')}</Text>
        </TouchableOpacity>
      </View>
    )
  }

  const learningIssues: SpeakingLearningIssue[] = data?.learning_issues || []

  return (
    <View className="gap-4">
      <SpeakingVocabularySaveSheet target={wordTarget} onClose={() => setWordTarget(null)} />
      {learningIssues.length > 0 ? (
        <View className="bg-surface p-4 rounded-2xl border border-primary/25 gap-2">
          <Text className="text-xs font-black text-primary uppercase">
            {isVi ? 'Điểm cần cải thiện gần đây' : 'Recent Learning Feedback'}
          </Text>
          {learningIssues.slice(0, 3).map((issue, idx) => {
            const isPracticeIssue =
              (issue.source_type || 'PRACTICE') === 'PRACTICE' &&
              Boolean(issue.attempt_id)
            const sourceBadge = mobileSpeakingSourceBadge(issue.source_type, isVi)
            const sourceLink = mobileSpeakingSourceLink(
              issue.source_type,
              issue.source_meta,
              isVi,
            )
            return (
              <View key={idx} className="bg-surfaceSubtle p-2.5 rounded-xl border border-border/60 gap-1">
                {(issue.source_type === 'EXAM' || issue.source_type === 'COURSE') ? (
                  <View className="flex-row items-center gap-1.5 mb-0.5">
                    <View className={`px-2 py-0.5 rounded-md border ${sourceBadge.containerClass}`}>
                      <Text className={`text-[9px] font-extrabold ${sourceBadge.textClass}`}>
                        {sourceBadge.label}
                      </Text>
                    </View>
                    {issue.exercise_title ? (
                      <Text className="text-[10px] text-textTertiary flex-1" numberOfLines={1}>
                        {issue.exercise_title}
                      </Text>
                    ) : null}
                  </View>
                ) : null}
                <Text className="text-xs font-bold text-textPrimary">
                  {issue.original || issue.category || 'Speaking'}
                  {issue.corrected ? ' → ' + issue.corrected : ''}
                </Text>
                {(issue.why || issue.explanation) ? (
                  <Text className="text-[11px] text-textSecondary">
                    {issue.why || issue.explanation}
                  </Text>
                ) : null}
                <View className="flex-row flex-wrap items-center gap-2 mt-1">
                  {isPracticeIssue && issue.kind === 'PRONUNCIATION' && issue.original ? (
                    <TouchableOpacity
                      onPress={() =>
                        setWordTarget({
                          attempt_id: String(issue.attempt_id || ''),
                          turn_number: issue.turn_number ?? 0,
                          word: issue.original || '',
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-primarySoft border border-primary/20"
                    >
                      <Text className="text-[10px] font-bold text-primary">
                        {isVi ? 'Lưu từ để học' : 'Save word'}
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                  <TouchableOpacity
                    onPress={() =>
                      router.push(
                        mobileSpeakingPracticeHref(
                          issue.exercise_id,
                          issue.source_type,
                          issue.recommended_exercise_id,
                          {
                            contextId: issue.context_id,
                            grammarKnowledgeId: issue.grammar_knowledge_id,
                            topicName: issue.exercise_title,
                          },
                        ),
                      )
                    }
                    activeOpacity={0.8}
                    className="flex-row items-center gap-1 px-2.5 py-1 rounded-lg bg-primary"
                  >
                    <Mic size={10} color="#ffffff" />
                    <Text className="text-[10px] font-bold text-white">
                      {isVi ? 'Luyện ngay' : 'Practice now'}
                    </Text>
                  </TouchableOpacity>
                  {sourceLink ? (
                    <TouchableOpacity
                      onPress={() => router.push(sourceLink.href)}
                      activeOpacity={0.8}
                      className="flex-row items-center gap-1 px-2.5 py-1 rounded-lg bg-surface border border-border/80"
                    >
                      <Text className="text-[10px] font-bold text-textSecondary">
                        {sourceLink.label}
                      </Text>
                      <ExternalLink size={9} color={colors.textSecondary} />
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            )
          })}
        </View>
      ) : null}

      <View
        className="p-4 rounded-3xl shadow-sm mb-3 overflow-hidden"
        style={{
          backgroundColor: isDark ? '#171C36' : '#14192E',
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.08)',
        }}
      >
        <View className="flex-row items-center gap-2 mb-1.5">
          <View
            className="w-7 h-7 rounded-lg items-center justify-center"
            style={{ backgroundColor: colors.primary }}
          >
            <Mic size={15} color="#ffffff" />
          </View>
          <Text
            className="text-[10px] font-extrabold uppercase tracking-wider"
            style={{ color: 'rgba(255,255,255,0.78)' }}
          >
            Speaking SRS & Remedial
          </Text>
        </View>

        <Text className="text-base font-black text-white">
          {t('speakingMistakes.title')}
        </Text>
        <Text
          className="text-xs leading-5 mt-1"
          style={{ color: 'rgba(255,255,255,0.74)' }}
        >
          {t('speakingMistakes.desc')}
        </Text>

        {summary.total_due_today > 0 && dueExercises.length > 0 && (
          <TouchableOpacity
            onPress={() =>
              router.push(
                mobileSpeakingPracticeHref(
                  dueExercises[0].exercise_id,
                  dueExercises[0].source_type,
                  dueExercises[0].recommended_exercise_id,
                ),
              )
            }
            className="flex-row items-center justify-center gap-2 bg-primary py-2.5 px-4 rounded-xl mt-3 shadow-sm"
            activeOpacity={0.85}
          >
            <Calendar size={14} color="#ffffff" />
            <Text className="text-xs font-black text-white">
              {t('speakingMistakes.startReview', { count: summary.total_due_today })}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="flex-row mb-3"
        contentContainerStyle={{ gap: 8 }}
      >
        <View className="bg-surface p-3 rounded-2xl border border-error/25 min-w-[95px] items-center">
          <Text className="text-base font-black text-error">{summary.total_due_today}</Text>
          <Text className="text-[10px] text-textTertiary font-medium mt-0.5">{t('speakingMistakes.dueToday')}</Text>
        </View>

        <View className="bg-surface p-3 rounded-2xl border border-warning/25 min-w-[95px] items-center">
          <Text className="text-base font-black text-warning">{summary.total_mispronounced_words}</Text>
          <Text className="text-[10px] text-textTertiary font-medium mt-0.5">{t('speakingMistakes.mispronouncedWords')}</Text>
        </View>

        <View className="bg-surface p-3 rounded-2xl border border-primary/25 min-w-[95px] items-center">
          <Text className="text-base font-black text-primary">{summary.total_phoneme_errors}</Text>
          <Text className="text-[10px] text-textTertiary font-medium mt-0.5">{t('speakingMistakes.weakPhonemes')}</Text>
        </View>

        <View className="bg-surface p-3 rounded-2xl border border-primary/25 min-w-[95px] items-center">
          <Text className="text-base font-black text-primary">{summary.total_grammar_errors}</Text>
          <Text className="text-[10px] text-textTertiary font-medium mt-0.5">{t('speakingMistakes.grammarErrors')}</Text>
        </View>

        <View className="bg-surface p-3 rounded-2xl border border-success/25 min-w-[95px] items-center">
          <Text className="text-base font-black text-success">
            {summary.overall_speaking_score > 0 ? `${summary.overall_speaking_score}/100` : '--'}
          </Text>
          <Text className="text-[10px] text-textTertiary font-medium mt-0.5">{t('speakingMistakes.avgSpeakingScore')}</Text>
        </View>
      </ScrollView>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="flex-row mb-3"
        contentContainerStyle={{ gap: 6 }}
      >
        <TouchableOpacity
          onPress={() => setActiveSubTab('DUE')}
          className={`flex-row items-center gap-1.5 px-3 py-2 rounded-xl border ${activeSubTab === 'DUE'
              ? 'bg-primary border-primary shadow-sm'
              : 'bg-surface border-border'
            }`}
          activeOpacity={0.8}
        >
          <Calendar size={13} color={activeSubTab === 'DUE' ? '#ffffff' : colors.textSecondary} />
          <Text className={`text-xs font-bold ${activeSubTab === 'DUE' ? 'text-white' : 'text-textSecondary'}`}>
            {t('speakingMistakes.tabDue', { count: dueExercises.length })}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveSubTab('WORDS')}
          className={`flex-row items-center gap-1.5 px-3 py-2 rounded-xl border ${activeSubTab === 'WORDS'
              ? 'bg-primary border-primary shadow-sm'
              : 'bg-surface border-border'
            }`}
          activeOpacity={0.8}
        >
          <Volume2 size={13} color={activeSubTab === 'WORDS' ? '#ffffff' : colors.textSecondary} />
          <Text className={`text-xs font-bold ${activeSubTab === 'WORDS' ? 'text-white' : 'text-textSecondary'}`}>
            {t('speakingMistakes.tabWords', { count: mispronouncedWords.length })}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveSubTab('PHONEMES')}
          className={`flex-row items-center gap-1.5 px-3 py-2 rounded-xl border ${activeSubTab === 'PHONEMES'
              ? 'bg-primary border-primary shadow-sm'
              : 'bg-surface border-border'
            }`}
          activeOpacity={0.8}
        >
          <Layers size={13} color={activeSubTab === 'PHONEMES' ? '#ffffff' : colors.textSecondary} />
          <Text className={`text-xs font-bold ${activeSubTab === 'PHONEMES' ? 'text-white' : 'text-textSecondary'}`}>
            {t('speakingMistakes.tabPhonemes', { count: phonemeErrors.length })}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveSubTab('GRAMMAR')}
          className={`flex-row items-center gap-1.5 px-3 py-2 rounded-xl border ${activeSubTab === 'GRAMMAR'
              ? 'bg-primary border-primary shadow-sm'
              : 'bg-surface border-border'
            }`}
          activeOpacity={0.8}
        >
          <AlertTriangle size={13} color={activeSubTab === 'GRAMMAR' ? '#ffffff' : colors.textSecondary} />
          <Text className={`text-xs font-bold ${activeSubTab === 'GRAMMAR' ? 'text-white' : 'text-textSecondary'}`}>
            {t('speakingMistakes.tabGrammar', { count: grammarErrors.length })}
          </Text>
        </TouchableOpacity>

        {contextImprovements.length > 0 && (
          <TouchableOpacity
            onPress={() => setActiveSubTab('CONTEXT')}
            className={`flex-row items-center gap-1.5 px-3 py-2 rounded-xl border ${activeSubTab === 'CONTEXT'
                ? 'bg-primary border-primary shadow-sm'
                : 'bg-surface border-border'
              }`}
            activeOpacity={0.8}
          >
            <Sparkles size={13} color={activeSubTab === 'CONTEXT' ? '#ffffff' : colors.textSecondary} />
            <Text className={`text-xs font-bold ${activeSubTab === 'CONTEXT' ? 'text-white' : 'text-textSecondary'}`}>
              {t('speakingMistakes.tabContext', { count: contextImprovements.length })}
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {activeSubTab === 'DUE' && (
        <View className="gap-3">
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-[11px] text-textTertiary font-medium">
              {t('speakingMistakes.spacedRepetitionHeader')}
            </Text>
            <TouchableOpacity
              onPress={() => setShowAllScheduled(!showAllScheduled)}
              activeOpacity={0.7}
            >
              <Text className="text-[11px] font-bold text-primary">
                {showAllScheduled ? t('speakingMistakes.onlyDue') : t('speakingMistakes.allScheduled', { count: allScheduledExercises.length })}
              </Text>
            </TouchableOpacity>
          </View>

          {displayedExercises.length === 0 ? (
            <View className="bg-surface p-6 rounded-3xl border border-border/80 items-center justify-center my-2">
              <CheckCircle2 size={36} color={colors.success} />
              <Text className="text-sm font-bold text-textPrimary mt-2 text-center">
                {showAllScheduled ? t('speakingMistakes.emptyAllScheduled') : t('speakingMistakes.emptyDueToday')}
              </Text>
              <Text className="text-xs text-textSecondary text-center mt-1 leading-5 max-w-[260px]">
                {t('speakingMistakes.emptySrsDesc')}
              </Text>
              <TouchableOpacity
                onPress={() => router.push('/practice/speaking')}
                className="flex-row items-center gap-1.5 bg-primary px-4 py-2.5 rounded-xl mt-3"
                activeOpacity={0.8}
              >
                <Mic size={14} color="#ffffff" />
                <Text className="text-xs font-bold text-white">{t('speakingMistakes.goToSpeakingRoom')}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            displayedExercises.map((ex) => {
              const sourceBadge = mobileSpeakingSourceBadge(ex.source_type, isVi)
              const sourceLink = mobileSpeakingSourceLink(
                ex.source_type,
                ex.source_meta,
                isVi,
              )
              const isExternal =
                ex.source_type === 'EXAM' || ex.source_type === 'COURSE'
              return (
                <View
                  key={ex.srs_id}
                  className="bg-surface p-4 rounded-2xl border border-border/80 shadow-sm gap-2 mb-3"
                >
                  <View className="flex-row items-center justify-between gap-2">
                    <View className="flex-row flex-wrap items-center gap-1.5 flex-1">
                      <View className={`px-2 py-0.5 rounded-md border ${sourceBadge.containerClass}`}>
                        <Text className={`text-[10px] font-extrabold ${sourceBadge.textClass}`}>
                          {sourceBadge.label}
                        </Text>
                      </View>
                      <View className="bg-primarySoft px-2 py-0.5 rounded-md border border-primary/20">
                        <Text className="text-[10px] font-extrabold text-primary">{ex.exercise_type}</Text>
                      </View>
                      <View className="bg-surfaceSubtle px-1.5 py-0.5 rounded-md border border-border/60">
                        <Text className="text-[10px] font-bold text-textTertiary">{ex.cefr_level}</Text>
                      </View>
                    </View>

                    {ex.is_due ? (
                      <View className="bg-errorSoft px-2 py-0.5 rounded-md border border-error/25">
                        <Text className="text-[10px] font-extrabold text-error">{t('speakingMistakes.badgeDue')}</Text>
                      </View>
                    ) : (
                      <Text className="text-[10px] text-textTertiary font-medium">
                        {t('speakingMistakes.intervalDays', { count: ex.interval_days })}
                      </Text>
                    )}
                  </View>

                  <Text className="text-sm font-bold text-textPrimary leading-5">
                    {ex.title}
                  </Text>

                  {ex.prompt_text_en ? (
                    <Text className="text-xs text-textSecondary italic leading-4" numberOfLines={2}>
                      &ldquo;{ex.prompt_text_en}&rdquo;
                    </Text>
                  ) : null}

                  <View className="flex-row items-center justify-between pt-1 border-t border-border/60 mt-1 gap-2">
                    <View className="flex-row items-center gap-2 flex-1">
                      {ex.last_score != null && (
                        <Text className="text-xs text-textSecondary font-semibold">
                          {t('speakingMistakes.lastAttempt')}
                          <Text className={(ex.last_score ?? 0) >= 75 ? 'text-success' : 'text-warning'}>
                            {ex.last_score}/100
                          </Text>
                        </Text>
                      )}
                      <Text className="text-[10px] text-textTertiary">
                        {t('speakingMistakes.repetitions', { count: ex.repetitions })}
                      </Text>
                    </View>

                    <TouchableOpacity
                      onPress={() =>
                        router.push(
                          mobileSpeakingPracticeHref(
                            ex.exercise_id,
                            ex.source_type,
                            ex.recommended_exercise_id,
                            {
                              contextId: ex.context_id,
                              grammarKnowledgeId: ex.grammar_knowledge_id,
                              exerciseType: ex.exercise_type,
                              topicName: ex.title,
                            },
                          ),
                        )
                      }
                      className="flex-row items-center gap-1 bg-primary px-3 py-1.5 rounded-xl"
                      activeOpacity={0.8}
                    >
                      <Mic size={12} color="#ffffff" />
                      <Text className="text-[11px] font-bold text-white">
                        {isExternal
                          ? isVi
                            ? 'Luyện bài tương tự'
                            : 'Practice similar'
                          : t('speakingMistakes.practiceAgain')}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {sourceLink ? (
                    <TouchableOpacity
                      onPress={() => router.push(sourceLink.href)}
                      className="flex-row items-center justify-center gap-1.5 bg-surfaceSubtle border border-border/80 py-1.5 rounded-xl"
                      activeOpacity={0.75}
                    >
                      <Text className="text-[11px] font-bold text-textSecondary">
                        {sourceLink.label}
                      </Text>
                      <ExternalLink size={11} color={colors.textSecondary} />
                    </TouchableOpacity>
                  ) : null}
                </View>
              )
            })
          )}
        </View>
      )}

      {activeSubTab === 'WORDS' && (
        <View className="gap-3">
          <View className="flex-row items-center bg-surface border border-border/80 px-3 py-2 rounded-xl mb-2">
            <Search size={14} color={colors.textTertiary} />
            <TextInput
              placeholder={t('speakingMistakes.searchPlaceholder')}
              value={wordSearch}
              onChangeText={setWordSearch}
              className="flex-1 ml-2 text-xs text-textPrimary py-0"
              placeholderTextColor={colors.textTertiary}
            />
          </View>

          {filteredWords.length === 0 ? (
            <View className="bg-surface p-6 rounded-3xl border border-border/80 items-center justify-center my-2">
              <CheckCircle2 size={36} color={colors.warning} />
              <Text className="text-sm font-bold text-textPrimary mt-2">
                {wordSearch ? t('speakingMistakes.notFoundWords') : t('speakingMistakes.noMispronouncedWords')}
              </Text>
              <Text className="text-xs text-textSecondary text-center mt-1 leading-5 max-w-[260px]">
                {t('speakingMistakes.mispronouncedDesc')}
              </Text>
            </View>
          ) : (
            filteredWords.map((item, idx) => {
              const isPracticeWord =
                (item.source_type || 'PRACTICE') === 'PRACTICE' &&
                Boolean(item.last_attempt_id)
              const sourceBadge = mobileSpeakingSourceBadge(item.source_type, isVi)
              const sourceLink = mobileSpeakingSourceLink(
                item.source_type,
                item.source_meta,
                isVi,
              )
              return (
                <View
                  key={`${item.word}-${idx}`}
                  className="bg-surface p-4 rounded-2xl border border-border/80 shadow-sm gap-2 mb-2.5"
                >
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center gap-2">
                      <Text className="text-base font-black text-textPrimary tracking-tight">
                        {item.word}
                      </Text>
                      <TouchableOpacity
                        onPress={() => void playPronunciation({ word: item.word, accent: 'us' })}
                        className="w-7 h-7 rounded-full bg-primarySoft items-center justify-center border border-primary/20"
                      >
                        <Volume2 size={13} color={colors.primary} />
                      </TouchableOpacity>
                      {isPracticeWord ? (
                        <TouchableOpacity
                          onPress={() =>
                            setWordTarget({
                              attempt_id: String(item.last_attempt_id || ''),
                              turn_number: item.last_turn_number ?? 0,
                              word: item.word,
                            })
                          }
                          className="px-2 py-0.5 rounded-md bg-primarySoft border border-primary/20"
                        >
                          <Text className="text-[10px] font-bold text-primary">
                            {isVi ? 'Lưu từ' : 'Save'}
                          </Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                    <View className="bg-warningSoft px-2 py-0.5 rounded-md border border-warning/25">
                      <Text className="text-[10px] font-extrabold text-warning">
                        {t('speakingMistakes.wrongCount', { count: item.count })}
                      </Text>
                    </View>
                  </View>

                  {(item.source_type === 'EXAM' || item.source_type === 'COURSE') ? (
                    <View className="flex-row items-center gap-1.5">
                      <View className={`px-2 py-0.5 rounded-md border ${sourceBadge.containerClass}`}>
                        <Text className={`text-[9px] font-extrabold ${sourceBadge.textClass}`}>
                          {sourceBadge.label}
                        </Text>
                      </View>
                    </View>
                  ) : null}

                  <View className="bg-surfaceSubtle p-2.5 rounded-xl border border-border/60 gap-1">
                    {item.phonetic_expected ? (
                      <View className="flex-row items-center gap-1.5">
                        <Text className="text-[11px] text-textTertiary font-medium">{t('speakingMistakes.standard')}</Text>
                        <Text className="text-xs font-mono font-bold text-success">
                          {item.phonetic_expected}
                        </Text>
                      </View>
                    ) : null}

                    {item.phonetic_actual ? (
                      <View className="flex-row items-center gap-1.5">
                        <Text className="text-[11px] text-textTertiary font-medium">{t('speakingMistakes.youRead')}</Text>
                        <Text className="text-xs font-mono font-bold text-error line-through">
                          {item.phonetic_actual}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <View className="flex-row items-center justify-between pt-1">
                    {item.last_exercise_title ? (
                      <Text className="text-[10px] text-textTertiary flex-1 mr-2" numberOfLines={1}>
                        {t('speakingMistakes.lessonLabel', { title: item.last_exercise_title })}
                      </Text>
                    ) : <View />}

                    <View className="flex-row items-center gap-3">
                      {sourceLink ? (
                        <TouchableOpacity
                          onPress={() => router.push(sourceLink.href)}
                          className="flex-row items-center gap-1"
                          activeOpacity={0.7}
                        >
                          <Text className="text-[11px] font-bold text-textSecondary">{sourceLink.label}</Text>
                          <ExternalLink size={10} color={colors.textSecondary} />
                        </TouchableOpacity>
                      ) : null}
                      <TouchableOpacity
                        onPress={() => router.push('/vocabulary/ipa')}
                        className="flex-row items-center gap-1"
                        activeOpacity={0.7}
                      >
                        <Text className="text-[11px] font-bold text-primary">{t('speakingMistakes.practiceInIpa')}</Text>
                        <ExternalLink size={10} color={colors.primary} />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              )
            })
          )}
        </View>
      )}

      {activeSubTab === 'PHONEMES' && (
        <View className="gap-3">
          <View className="flex-row items-center justify-between mb-1">
            <Text className="text-[11px] text-textTertiary font-medium">
              {t('speakingMistakes.phonemeSubtitle')}
            </Text>
            <TouchableOpacity
              onPress={() => router.push('/vocabulary/ipa')}
              activeOpacity={0.7}
            >
              <Text className="text-[11px] font-bold text-primary">{t('speakingMistakes.openIpaChart')}</Text>
            </TouchableOpacity>
          </View>

          {phonemeErrors.length === 0 ? (
            <View className="bg-surface p-6 rounded-3xl border border-border/80 items-center justify-center my-2">
              <CheckCircle2 size={36} color={colors.primary} />
              <Text className="text-sm font-bold text-textPrimary mt-2">
                {t('speakingMistakes.noChronicErrors')}
              </Text>
              <Text className="text-xs text-textSecondary text-center mt-1 leading-5 max-w-[260px]">
                {t('speakingMistakes.chronicErrorsGood')}
              </Text>
            </View>
          ) : (
            phonemeErrors.map((pe, idx) => (
              <View
                key={`${pe.phoneme}-${idx}`}
                className="bg-surface p-4 rounded-2xl border border-border/80 shadow-sm gap-2 mb-2.5"
              >
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-2">
                    <View className="w-10 h-10 rounded-xl bg-primarySoft items-center justify-center border border-primary/20">
                      <Text className="text-base font-mono font-black text-primary">{pe.phoneme}</Text>
                    </View>
                    <View>
                      <Text className="text-xs font-bold text-textPrimary">{t('speakingMistakes.phonemeTitle', { phoneme: pe.phoneme })}</Text>
                      <Text className="text-[10px] text-textTertiary font-medium">
                        {t('speakingMistakes.phonemeErrorCount', { count: pe.speaking_error_count })}
                      </Text>
                    </View>
                  </View>

                  <View className={`px-2 py-0.5 rounded-md border ${pe.status === 'CRITICAL'
                      ? 'bg-errorSoft border-error/25'
                      : 'bg-warningSoft border-warning/25'
                    }`}>
                    <Text className={`text-[10px] font-extrabold ${pe.status === 'CRITICAL' ? 'text-error' : 'text-warning'
                      }`}>
                      {pe.status === 'CRITICAL' ? t('speakingMistakes.badgeCritical') : t('speakingMistakes.badgeNeedWork')}
                    </Text>
                  </View>
                </View>

                {typeof (pe as any).mastery_score === 'number' ? (
                  <View className="gap-1">
                    <View className="flex-row justify-between items-center">
                      <Text className="text-[10px] font-semibold text-textTertiary">
                        {isVi ? 'Độ thành thạo' : 'Mastery'}
                      </Text>
                      <Text className="text-[10px] font-black text-primary">
                        {Math.round((pe as any).mastery_score)}%
                      </Text>
                    </View>
                    <View className="h-1.5 w-full bg-surfaceSubtle rounded-full overflow-hidden border border-border/50">
                      <View
                        className="h-full bg-primary rounded-full"
                        style={{ width: `${Math.min(100, Math.max(0, Math.round((pe as any).mastery_score)))}%` }}
                      />
                    </View>
                  </View>
                ) : null}

                {pe.top_substitution ? (
                  <View className="bg-surfaceSubtle p-2.5 rounded-xl border border-border/60 flex-row items-center gap-1.5">
                    <AlertTriangle size={12} color={colors.warning} />
                    <Text className="text-[11px] text-textSecondary font-medium">
                      {t('speakingMistakes.confusedWith')}<Text className="font-mono font-bold text-textPrimary">{pe.top_substitution}</Text>
                    </Text>
                  </View>
                ) : null}

                <TouchableOpacity
                  onPress={() => router.push('/vocabulary/ipa')}
                  className="flex-row items-center justify-center gap-1 bg-surfaceSubtle border border-border/80 py-2 rounded-xl mt-1"
                  activeOpacity={0.75}
                >
                  <Text className="text-xs font-bold text-primary">{t('speakingMistakes.practicePhonemeInIpa', { phoneme: pe.phoneme })}</Text>
                  <ArrowRight size={12} color={colors.primary} />
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>
      )}

      {activeSubTab === 'GRAMMAR' && (
        <View className="gap-3">
          <Text className="text-[11px] text-textTertiary font-medium mb-1">
            {t('speakingMistakes.grammarHeader')}
          </Text>

          {grammarErrors.length === 0 ? (
            <View className="bg-surface p-6 rounded-3xl border border-border/80 items-center justify-center my-2">
              <CheckCircle2 size={36} color={colors.primary} />
              <Text className="text-sm font-bold text-textPrimary mt-2">
                {t('speakingMistakes.noGrammarErrors')}
              </Text>
              <Text className="text-xs text-textSecondary text-center mt-1 leading-5 max-w-[260px]">
                {t('speakingMistakes.grammarGood')}
              </Text>
            </View>
          ) : (
            grammarErrors.map((ge, idx) => {
              const isPracticeGrammar =
                (ge.source_type || 'PRACTICE') === 'PRACTICE' &&
                Boolean(ge.attempt_id)
              const sourceBadge = mobileSpeakingSourceBadge(ge.source_type, isVi)
              const sourceLink = mobileSpeakingSourceLink(
                ge.source_type,
                ge.source_meta,
                isVi,
              )
              return (
                <View
                  key={`grammar-err-${idx}`}
                  className="bg-surface p-4 rounded-2xl border border-border/80 shadow-sm gap-2 mb-2.5"
                >
                  <View className="flex-row items-center justify-between gap-2">
                    <View className="flex-row flex-wrap items-center gap-1.5">
                      {(ge.source_type === 'EXAM' || ge.source_type === 'COURSE') ? (
                        <View className={`px-2 py-0.5 rounded-md border ${sourceBadge.containerClass}`}>
                          <Text className={`text-[9px] font-extrabold ${sourceBadge.textClass}`}>
                            {sourceBadge.label}
                          </Text>
                        </View>
                      ) : null}
                      <View className="bg-primarySoft px-2 py-0.5 rounded-md border border-primary/20">
                        <Text className="text-[10px] font-extrabold text-primary">{ge.error_category}</Text>
                      </View>
                    </View>
                    {ge.exercise_title ? (
                      <Text className="text-[10px] text-textTertiary flex-1 text-right ml-2" numberOfLines={1}>
                        {ge.exercise_title}
                      </Text>
                    ) : null}
                  </View>

                  <View className="bg-errorSoft p-2.5 rounded-xl border border-error/25">
                    <Text className="text-[9px] font-bold uppercase text-error">{t('speakingMistakes.youSaid')}</Text>
                    <Text className="text-xs font-semibold text-error mt-0.5 leading-4">
                      &ldquo;{ge.original_phrase}&rdquo;
                    </Text>
                  </View>

                  <View className="bg-successSoft p-2.5 rounded-xl border border-success/25">
                    <View className="flex-row items-center gap-1">
                      <Sparkles size={10} color={colors.success} />
                      <Text className="text-[9px] font-bold uppercase text-success">{t('speakingMistakes.modelSentence')}</Text>
                    </View>
                    <Text className="text-xs font-semibold text-success mt-0.5 leading-4">
                      &ldquo;{ge.corrected_phrase}&rdquo;
                    </Text>
                  </View>

                  {ge.rule_violated_vi ? (
                    <View className="bg-surfaceSubtle p-2 rounded-xl border border-border/60">
                      <Text className="text-[10px] text-textSecondary leading-4">
                        <Text className="font-bold text-textPrimary">{t('speakingMistakes.rule')}</Text>
                        {ge.rule_violated_vi}
                      </Text>
                    </View>
                  ) : null}
                  {isPracticeGrammar ? (
                    <SpeakingGrammarActions
                      attemptId={String(ge.attempt_id)}
                      issue={{
                        turn_number: ge.turn_number ?? 0,
                        category: ge.error_category || 'GRAMMAR',
                        original: ge.original_phrase,
                        corrected: ge.corrected_phrase,
                      }}
                    />
                  ) : (
                    <View className="gap-2">
                      {Boolean(ge.context_id || ge.grammar_knowledge_id || ge.error_category) ? (
                        <TouchableOpacity
                          onPress={() => {
                            const matchedGrammar = resolveTargetGrammarTopic(grammarTopics, {
                              grammarKnowledgeId: ge.grammar_knowledge_id,
                              topicName: ge.error_category,
                            })
                            if (matchedGrammar && matchedGrammar.is_unlocked === false) {
                              showConfirm({
                                title: isVi ? 'Ngữ pháp chưa mở khóa' : 'Grammar Locked',
                                message: buildLockedGrammarUnlockMessage(matchedGrammar, isVi),
                                confirmText: isVi ? 'Học để mở khóa' : 'Study to unlock',
                                cancelText: isVi ? 'Đóng' : 'Close',
                                onConfirm: () => {
                                  router.push('/practice/grammar')
                                },
                              })
                              return
                            }
                            const query = new URLSearchParams()
                            if (ge.context_id) query.set('context_id', ge.context_id)
                            if (ge.grammar_knowledge_id) query.set('grammar_knowledge_id', ge.grammar_knowledge_id)
                            if (ge.error_category) query.set('topic_name', ge.error_category)
                            const qs = query.toString()
                            router.push((qs ? `/practice/grammar?${qs}` : '/practice/grammar') as Href)
                          }}
                          className="flex-row items-center justify-center gap-1.5 bg-primary py-2 rounded-xl"
                          activeOpacity={0.8}
                        >
                          <Text className="text-[11px] font-bold text-white">
                            {isVi ? 'Luyện đề ngữ pháp' : 'Practice grammar'}
                          </Text>
                          <ArrowRight size={11} color="#ffffff" />
                        </TouchableOpacity>
                      ) : null}
                      {sourceLink ? (
                        <TouchableOpacity
                          onPress={() => router.push(sourceLink.href)}
                          className="flex-row items-center justify-center gap-1.5 bg-surfaceSubtle border border-border/80 py-1.5 rounded-xl"
                          activeOpacity={0.75}
                        >
                          <Text className="text-[11px] font-bold text-textSecondary">
                            {sourceLink.label}
                          </Text>
                          <ExternalLink size={11} color={colors.textSecondary} />
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  )}
                </View>
              )
            })
          )}
        </View>
      )}

      {activeSubTab === 'CONTEXT' && (
        <View className="gap-3">
          <Text className="text-[11px] text-textTertiary font-medium mb-1">
            {t('speakingMistakes.contextHeader')}
          </Text>

          {contextImprovements.map((ci) => (
            <View
              key={ci.context_id}
              className="bg-surface p-4 rounded-2xl border border-border/80 shadow-sm gap-2 mb-2.5"
            >
              <View className="flex-row items-center justify-between">
                <Text className="text-sm font-bold text-textPrimary">{ci.context_name}</Text>
                <View className="bg-warningSoft px-2 py-0.5 rounded-md border border-warning/25">
                  <Text className="text-[10px] font-extrabold text-warning">{ci.avg_score}/100</Text>
                </View>
              </View>

              <Text className="text-xs text-textSecondary leading-4">
                {t('speakingMistakes.contextPracticeNote', { count: ci.attempts })}
              </Text>

              <TouchableOpacity
                onPress={() => {
                  const query = new URLSearchParams()
                  if (ci.context_id) query.set('context_id', ci.context_id)
                  if (ci.context_name) query.set('topic_name', ci.context_name)
                  const qs = query.toString()
                  router.push((qs ? `/practice/speaking?${qs}` : '/practice/speaking') as Href)
                }}
                className="flex-row items-center justify-center gap-1 bg-primary py-2 rounded-xl mt-1"
                activeOpacity={0.8}
              >
                <Text className="text-xs font-bold text-white">{t('speakingMistakes.practiceThisTopic')}</Text>
                <ArrowRight size={12} color="#ffffff" />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}
    </View>
  )
}

