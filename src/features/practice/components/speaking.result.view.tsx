// Component hiển thị kết quả chi tiết bài luyện nói và phân tích AI trên Mobile
import { useState, useEffect, useMemo, useRef } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
} from 'react-native'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  useAudioPlayer,
  useAudioPlayerStatus,
} from 'expo-audio'
import {
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Volume2,
  CheckCircle2,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  TrendingUp,
  Compass,
  Mic,
  AlertTriangle,
  Layers,
  BookOpen,
  Clock,
  Bookmark,
  BookmarkCheck,
  Target,
  Quote,
  FileText,
  Users,
} from 'lucide-react-native'
import { router } from 'expo-router'
import { useTheme } from '@/contexts/theme.context'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { CircularScoreGauge } from '@/features/practice/components/circular.score.gauge'
import { resolveMediaUrl } from '@/lib/media.utils'
import { usePracticeReview } from '../hooks/use.practice.review'
import { PracticeReviewPanel } from '@/features/practice/components/practice.review.panel'
import { SpeakingVocabularySaveSheet } from '@/features/practice/components/speaking.vocabulary.save.sheet'
import { SpeakingGrammarActions } from '@/features/practice/components/speaking.grammar.actions'
import {
  speakingVocabularyService,
  validSpeakingWordTarget,
  type SpeakingWordTarget,
} from '@/features/practice/services/speaking.vocabulary.service'
import type {
  SpeakingAttempt,
  SpeakingExercise,
  SpeakingLearningIssue,
} from '@/features/practice/types/speaking'

interface SpeakingResultViewProps {
  attempt?: SpeakingAttempt | null
  assessmentData?: any | null
  exercise: SpeakingExercise | any
  onPracticeAgain?: () => void
  onPracticeIssue?: (issue: SpeakingLearningIssue) => void
  onNextExercise?: () => void
  onClose?: () => void
}

type TabType = 'recording' | 'corrections' | 'criteria'

interface SpeakingSavedWordStatus {
  saved_id?: string
  word: string
  lexical_item_id?: string
  meaning_index?: number
}

interface AzureAssessmentEntry {
  turn_number: number
  assessment: {
    transcript?: string
    accuracy: number
    fluency: number
    prosody?: number | null
    completeness?: number | null
    duration_seconds?: number
    words: Array<{
      word: string
      accuracy: number | null
      offset_seconds?: number
      duration_seconds?: number
      error_type?: string
      phonemes: Array<{ phoneme: string; accuracy: number | null }>
    }>
  }
}

/** Mọi phiên bản chấm có hậu tố số (speaking-v2…v4), Azure và chấm tay của giáo viên đều đã dùng thang 0–100. */
function isHundredScaleGrading(version?: string): boolean {
  if (!version) return false
  return (
    /^speaking-v\d+$/.test(version) ||
    version === 'azure-speaking-v1' ||
    version.startsWith('teacher:')
  )
}

function normalizeSpeakingWord(word: string): string {
  return word
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, ' ')
}

function speakingWordSourceKey(target: SpeakingWordTarget): string {
  return `${target.source_kind === 'WRITING' ? 'writing:' : ''}${target.attempt_id}:${target.turn_number}:${normalizeSpeakingWord(target.word)}`
}

async function fetchSpeakingVocabularyStatus(
  sourceKeys: string[],
): Promise<Record<string, SpeakingSavedWordStatus>> {
  const merged: Record<string, SpeakingSavedWordStatus> = {}
  const batches: string[][] = []
  for (let i = 0; i < sourceKeys.length; i += 100) {
    batches.push(sourceKeys.slice(i, i + 100))
  }
  const results = await Promise.all(
    batches.map((keys) => speakingVocabularyService.status(keys)),
  )
  for (const res of results) {
    if (res?.items && typeof res.items === 'object') {
      Object.assign(merged, res.items)
    }
  }
  return merged
}

export function SpeakingResultView({
  attempt,
  assessmentData,
  exercise,
  onPracticeAgain,
  onPracticeIssue,
  onNextExercise,
  onClose,
}: SpeakingResultViewProps) {
  const { t, i18n } = useTranslation()
  const vi = i18n.language.toLowerCase().startsWith('vi')
  const { colors } = useTheme()
  const userId = useAuthStore((s) => s.user?.user_id)
  const queryClient = useQueryClient()

  const [activeTab, setActiveTab] = useState<TabType>('recording')
  const [selectedIssueCategory, setSelectedIssueCategory] = useState<string>('ALL')
  const [wordTarget, setWordTarget] = useState<SpeakingWordTarget | null>(null)
  const [showAzurePhonemes, setShowAzurePhonemes] = useState(false)
  const [expandedCriteria, setExpandedCriteria] = useState<Record<string, boolean>>({})

  const speakingAttemptId = String(
    (attempt as any)?._id || attempt?.id || assessmentData?.submission_id || '',
  )

  const reviewState = usePracticeReview(
    'SPEAKING',
    speakingAttemptId || undefined,
    Number.isFinite(attempt?.overall_score ?? assessmentData?.overall_score),
  )

  const evaluation = (attempt?.ai_evaluation || assessmentData?.ai_evaluation) as any
  const taskAssessment =
    reviewState.query.data?.review?.teacher_grading?.task_assessment ||
    evaluation?.task_assessment
  const taskPolicy =
    reviewState.query.data?.review?.teacher_grading?.score_policy ||
    evaluation?.score_policy
  const exType = (exercise?.exercise_type || 'READ_ALOUD').toUpperCase()
  const isDialogue = exType === 'SHORT_DIALOGUE'
  const isControlled = [
    'READ_ALOUD',
    'REPEAT_AFTER_AUDIO',
    'SHADOW_SPEAKING',
    'SHADOWING',
  ].includes(exType)
  const isGuided = ['DESCRIBE_PICTURE', 'ANSWER_QUESTION'].includes(exType)

  const isToeic =
    evaluation?.grading_standard === 'TOEIC' ||
    reviewState.query.data?.grading_standard === 'TOEIC'
  const rawScore =
    reviewState.query.data?.raw_score ??
    evaluation?.raw_score ??
    attempt?.raw_score
  const maxScore =
    reviewState.query.data?.max_score ??
    evaluation?.max_score ??
    attempt?.max_score
  const hasToeicScore =
    isToeic &&
    typeof rawScore === 'number' &&
    Number.isFinite(rawScore) &&
    typeof maxScore === 'number' &&
    Number.isFinite(maxScore) &&
    maxScore > 0

  const toScore100 = (val: number | null | undefined): number | null => {
    if (val === null || val === undefined) return null
    if (!Number.isFinite(val)) return null
    const num = Math.round(val)
    if (
      isHundredScaleGrading(attempt?.grading_version) ||
      isHundredScaleGrading(evaluation?.grading_version)
    ) {
      return num
    }
    return num <= 10 && num > 0 ? num * 10 : num
  }

  const overallScore = toScore100(
    reviewState.query.data?.overall_score ??
      attempt?.overall_score ??
      assessmentData?.overall_score,
  )
  const gaugePercent = hasToeicScore
    ? Math.min(100, Math.max(0, (rawScore / maxScore) * 100))
    : (overallScore ?? 0)

  const pronScore = toScore100(
    evaluation?.criteria_scores?.pronunciation ??
      attempt?.pronunciation_score ??
      assessmentData?.pronunciation_score,
  )
  const fluencyScore = toScore100(
    evaluation?.criteria_scores?.fluency ??
      attempt?.fluency_score ??
      assessmentData?.fluency_score,
  )
  const grammarScore = toScore100(
    evaluation?.criteria_scores?.grammatical_accuracy ??
      attempt?.grammar_score ??
      assessmentData?.grammar_score,
  )
  const vocabScore = toScore100(
    evaluation?.criteria_scores?.lexical_resource ??
      attempt?.vocabulary_score ??
      assessmentData?.vocabulary_score,
  )
  const coherenceScore = toScore100(
    evaluation?.criteria_scores?.naturalness ??
      attempt?.coherence_score ??
      assessmentData?.coherence_score,
  )
  const contentScore = toScore100(
    evaluation?.criteria_scores?.task_achievement ??
      attempt?.content_score ??
      assessmentData?.content_score,
  )

  const getSubScoreTone = (score: number | null) => {
    if (score === null) return { color: 'text-textSecondary', barColor: 'bg-border' }
    if (score >= 80) return { color: 'text-success', barColor: 'bg-success' }
    if (score >= 60) return { color: 'text-primary', barColor: 'bg-primary' }
    return { color: 'text-warning', barColor: 'bg-warning' }
  }

  const criteriaItems = useMemo(
    () =>
      [
        {
          key: 'pronunciation',
          label: t('speaking.pronunciation'),
          score: pronScore,
          ...getSubScoreTone(pronScore),
          visible: true,
        },
        {
          key: 'fluency',
          label: t('speaking.fluency'),
          score: fluencyScore,
          ...getSubScoreTone(fluencyScore),
          visible: true,
        },
        {
          key: 'grammatical_accuracy',
          label: t('speaking.grammar'),
          score: grammarScore,
          ...getSubScoreTone(grammarScore),
          visible: !isControlled,
        },
        {
          key: 'lexical_resource',
          label: t('speaking.vocabulary'),
          score: vocabScore,
          ...getSubScoreTone(vocabScore),
          visible: !isControlled,
        },
        {
          key: 'task_achievement',
          label: t('speaking.content'),
          score: contentScore,
          ...getSubScoreTone(contentScore),
          visible: !isControlled,
        },
        {
          key: 'naturalness',
          label: t('speaking.coherence'),
          score: coherenceScore,
          ...getSubScoreTone(coherenceScore),
          visible: !isControlled && !isGuided,
        },
      ].filter((item) => item.visible),
    [
      t,
      pronScore,
      fluencyScore,
      grammarScore,
      vocabScore,
      contentScore,
      coherenceScore,
      isControlled,
      isGuided,
    ],
  )

  const subScores = attempt?.grading_version?.startsWith('teacher:')
    ? []
    : criteriaItems

  const transcribedText =
    attempt?.transcription ?? assessmentData?.transcribed_text ?? ''

  const feedbackVi =
    evaluation?.overall_feedback ??
    evaluation?.detailed_feedback ??
    assessmentData?.feedback_vi ??
    t('speaking.noAiFeedbackYet')

  const betterVersion =
    assessmentData?.better_version ??
    (attempt as any)?.better_alternative ??
    (exercise?.prompt_text_en || '')

  // Main recording player
  const rawMainAudio =
    attempt?.audio_url || attempt?.recording_media_id || assessmentData?.audio_url
  const audioSrc =
    typeof rawMainAudio === 'string' && !rawMainAudio.startsWith('blob:')
      ? resolveMediaUrl(rawMainAudio)
      : ''
  const player = useAudioPlayer(audioSrc || null, { updateInterval: 150 })
  const playerStatus = useAudioPlayerStatus(player)

  // Secondary player for dialogue per-turn audio replay & issue segment seeking
  const [activeTurnAudioUrl, setActiveTurnAudioUrl] = useState<string | null>(null)
  const [playingTurnKey, setPlayingTurnKey] = useState<string | null>(null)
  const pendingTurnPlayRef = useRef<{ url: string; offset?: number } | null>(null)
  const turnPlayer = useAudioPlayer(activeTurnAudioUrl, { updateInterval: 150 })
  const turnPlayerStatus = useAudioPlayerStatus(turnPlayer)

  useEffect(() => {
    const pending = pendingTurnPlayRef.current
    if (!pending || pending.url !== activeTurnAudioUrl) return
    pendingTurnPlayRef.current = null
    try {
      if (pending.offset != null) {
        void turnPlayer.seekTo(Math.max(0, pending.offset - 0.25))
      } else {
        void turnPlayer.seekTo(0)
      }
      turnPlayer.play()
    } catch {}
  }, [activeTurnAudioUrl, turnPlayer])

  useEffect(() => {
    if (turnPlayerStatus.didJustFinish) {
      setPlayingTurnKey(null)
    }
  }, [turnPlayerStatus.didJustFinish])

  useEffect(() => {
    return () => {
      try {
        player.pause()
      } catch {}
    }
  }, [player])

  useEffect(() => {
    return () => {
      try {
        turnPlayer.pause()
      } catch {}
    }
  }, [turnPlayer])

  const togglePlayback = () => {
    if (!audioSrc) return
    try {
      turnPlayer.pause()
      setPlayingTurnKey(null)
    } catch {}
    if (playerStatus.playing) {
      player.pause()
    } else {
      if (playerStatus.didJustFinish) {
        void player.seekTo(0)
      }
      player.play()
    }
  }

  const playTurnAudio = (turnKey: string, resolvedUrl: string, offsetSeconds?: number) => {
    if (!resolvedUrl) return
    try {
      player.pause()
    } catch {}

    if (
      playingTurnKey === turnKey &&
      turnPlayerStatus.playing &&
      offsetSeconds == null
    ) {
      try {
        turnPlayer.pause()
      } catch {}
      setPlayingTurnKey(null)
      return
    }

    setPlayingTurnKey(turnKey)
    if (activeTurnAudioUrl === resolvedUrl) {
      try {
        void turnPlayer.seekTo(
          offsetSeconds != null ? Math.max(0, offsetSeconds - 0.25) : 0,
        )
        turnPlayer.play()
      } catch {}
      return
    }
    pendingTurnPlayRef.current = { url: resolvedUrl, offset: offsetSeconds }
    setActiveTurnAudioUrl(resolvedUrl)
  }

  // Merge dialogue turns from attempt.turn_results / dialogue_turns_results / dialogue_turns + AI turn_evaluations + exercise scenario
  const dialogueTurns = useMemo(() => {
    const rawStored: any[] =
      (attempt as any)?.turn_results ||
      attempt?.dialogue_turns_results ||
      attempt?.dialogue_turns ||
      []
    const aiEvals: any[] =
      evaluation?.turn_evaluations || assessmentData?.turn_evaluations || []
    const scenarioTurns: any[] = exercise?.dialogue_scenario?.turns || []

    if (rawStored.length === 0 && aiEvals.length === 0) return []
    const baseList = rawStored.length > 0 ? rawStored : aiEvals

    return baseList.map((entry: any, idx: number) => {
      const turnNum = entry.turn_number ?? idx + 1
      const aiTurn = aiEvals.find((a: any) => a.turn_number === turnNum)
      const scenarioTurn = scenarioTurns.find((s: any) => s.turn_number === turnNum)
      const rawAudio =
        entry.user_audio_url || entry.audio_url || entry.recording_media_id
      const resolvedTurnAudio =
        typeof rawAudio === 'string' && !rawAudio.startsWith('blob:')
          ? resolveMediaUrl(rawAudio)
          : ''

      return {
        turn_number: turnNum,
        speaker_name: scenarioTurn?.speaker_name || entry.speaker_name,
        goal_vi:
          scenarioTurn?.user_guidance?.turn_goal_vi ||
          scenarioTurn?.user_guidance?.goal_vi ||
          entry.goal_vi,
        prompt_text_en: entry.prompt_text_en,
        goal_accomplished: aiTurn?.goal_accomplished ?? entry.goal_accomplished,
        user_transcript:
          aiTurn?.user_transcript ??
          entry.user_transcript ??
          entry.user_transcription,
        better_alternative:
          aiTurn?.better_alternative ?? entry.better_alternative,
        feedback: aiTurn?.feedback ?? entry.feedback ?? entry.turn_grammar_feedback,
        audio_url: resolvedTurnAudio,
      }
    })
  }, [attempt, evaluation, assessmentData, exercise])

  const resolveIssueAudioUrl = (issue: SpeakingLearningIssue): string => {
    if (isDialogue && issue.turn_number != null) {
      const matched = dialogueTurns.find((d) => d.turn_number === issue.turn_number)
      if (matched?.audio_url) return matched.audio_url
    }
    return audioSrc
  }

  const handleReplayIssueAtOffset = (issue: SpeakingLearningIssue, idx: number) => {
    if (issue.offset_seconds == null) return
    const targetUrl = resolveIssueAudioUrl(issue)
    if (!targetUrl) return
    if (targetUrl === audioSrc && !isDialogue) {
      try {
        turnPlayer.pause()
        setPlayingTurnKey(null)
        void player.seekTo(Math.max(0, issue.offset_seconds - 0.25))
        player.play()
      } catch {}
      return
    }
    playTurnAudio(`issue-${idx}`, targetUrl, issue.offset_seconds)
  }

  const wordCount = transcribedText
    ? transcribedText.split(/\s+/).filter(Boolean).length
    : 0
  const durationSecs =
    attempt?.recording_duration_seconds ??
    attempt?.speaking_time_seconds ??
    assessmentData?.duration ??
    0
  const estimatedWpm =
    durationSecs > 0 && transcribedText
      ? Math.round((wordCount / durationSecs) * 60)
      : null

  const getScoreBadge = (score: number) => {
    if (score >= 80)
      return {
        text: t('speaking.scoreExcellent'),
        color: 'text-success',
        bg: 'bg-successSoft',
        border: 'border-success/30',
      }
    if (score >= 65)
      return {
        text: t('speaking.scoreGood'),
        color: 'text-primary',
        bg: 'bg-primarySoft',
        border: 'border-primary/30',
      }
    if (score >= 50)
      return {
        text: t('speaking.scorePass'),
        color: 'text-warning',
        bg: 'bg-warningSoft',
        border: 'border-warning/30',
      }
    return {
      text: t('speaking.scoreNeedsPractice'),
      color: 'text-error',
      bg: 'bg-errorSoft',
      border: 'border-error/30',
    }
  }

  const scoreBadge =
    overallScore === null && !hasToeicScore
      ? {
          text: t('speaking.noScore'),
          color: 'text-textSecondary',
          bg: 'bg-surfaceSubtle',
          border: 'border-border',
        }
      : getScoreBadge(Math.round(gaugePercent))

  const learningIssues: SpeakingLearningIssue[] = useMemo(
    () => evaluation?.learning_issues || assessmentData?.learning_issues || [],
    [evaluation, assessmentData],
  )

  const azureAssessments: AzureAssessmentEntry[] = useMemo(
    () =>
      Array.isArray(evaluation?.azure_assessments)
        ? (evaluation.azure_assessments as AzureAssessmentEntry[])
        : [],
    [evaluation],
  )

  const hasLowPronConfidence = useMemo(
    () =>
      azureAssessments.some((entry) =>
        entry.assessment?.words?.some(
          (w) => w.accuracy != null && w.accuracy < 40,
        ),
      ),
    [azureAssessments],
  )

  // Query saved vocabulary status so already-saved words render "Đã lưu"
  const savedSourceKeys = useMemo(() => {
    const keys = new Set<string>()
    for (const issue of learningIssues) {
      if (issue.kind !== 'PRONUNCIATION' && issue.kind !== 'VOCABULARY') continue
      if (!issue.original?.trim()) continue
      const target: SpeakingWordTarget = {
        attempt_id: String(issue.attempt_id || speakingAttemptId),
        turn_number: issue.turn_number ?? 0,
        word: issue.original,
      }
      if (validSpeakingWordTarget(target)) {
        keys.add(speakingWordSourceKey(target))
      }
    }
    return Array.from(keys).sort()
  }, [learningIssues, speakingAttemptId])

  const savedVocabQuery = useQuery({
    queryKey: ['vocabulary', 'speaking-saved-status', userId, savedSourceKeys],
    queryFn: () => fetchSpeakingVocabularyStatus(savedSourceKeys),
    enabled: Boolean(userId && savedSourceKeys.length > 0),
    staleTime: 15_000,
  })

  const savedWordMap = useMemo(() => {
    const map = new Map<string, SpeakingSavedWordStatus>()
    const items = savedVocabQuery.data || {}
    for (const [sourceKey, entry] of Object.entries(items)) {
      if (entry && !map.has(sourceKey)) {
        map.set(sourceKey, entry)
      }
    }
    return map
  }, [savedVocabQuery.data])

  const issueCategories = [
    { id: 'ALL', label: t('speaking.filterAll'), count: learningIssues.length },
    {
      id: 'PRONUNCIATION',
      label: t('speaking.pronunciation'),
      count: learningIssues.filter((i) => i.kind === 'PRONUNCIATION').length,
    },
    {
      id: 'TRANSFER',
      label: t('speaking.filterL1Transfer'),
      count: learningIssues.filter((i) =>
        (i.category || '').toUpperCase().includes('TRANSFER'),
      ).length,
    },
    {
      id: 'GRAMMAR',
      label: t('speaking.grammar'),
      count: learningIssues.filter((i) => i.kind === 'GRAMMAR').length,
    },
    {
      id: 'VOCABULARY',
      label: t('speaking.vocabulary'),
      count: learningIssues.filter((i) => i.kind === 'VOCABULARY').length,
    },
  ].filter((c) => c.id === 'ALL' || c.count > 0)

  const filteredIssues = learningIssues.filter((item) => {
    if (selectedIssueCategory === 'ALL') return true
    if (selectedIssueCategory === 'TRANSFER')
      return (item.category || '').toUpperCase().includes('TRANSFER')
    return item.kind === selectedIssueCategory
  })

  const transcriptionWarnings: any[] =
    evaluation?.transcription_warnings ||
    (attempt as any)?.transcription_warnings ||
    assessmentData?.transcription_warnings ||
    []

  const criteriaFeedbackMap: Record<
    string,
    { comment?: string; evidence?: string[] }
  > = evaluation?.criteria_feedback || {}

  return (
    <ScrollView
      className="flex-1"
      contentContainerStyle={{ padding: 14, gap: 12, paddingBottom: 32 }}
      showsVerticalScrollIndicator={false}
    >
      <PracticeReviewPanel state={reviewState} />
      <SpeakingVocabularySaveSheet
        target={wordTarget}
        onClose={() => {
          setWordTarget(null)
          void queryClient.invalidateQueries({
            queryKey: ['vocabulary', 'speaking-saved-status'],
          })
        }}
      />

      {Array.isArray(transcriptionWarnings) && transcriptionWarnings.length > 0 ? (
        <View className="rounded-2xl border border-warning/25 bg-warningSoft p-3.5 gap-1">
          <Text className="text-xs font-extrabold text-warning">
            {vi ? 'Lưu ý nhận dạng giọng nói' : 'Audio / Transcription Notice'}
          </Text>
          {transcriptionWarnings.map((w: any, idx: number) => {
            const text =
              typeof w === 'string'
                ? w
                : w?.message ||
                  (w?.turn_number
                    ? `${vi ? 'Lượt' : 'Turn'} ${w.turn_number}: ${(w.uncertain_words || []).join(', ')}`
                    : '')
            if (!text) return null
            return (
              <Text key={`tw-${idx}`} className="text-xs text-textPrimary leading-4">
                • {text}
              </Text>
            )
          })}
        </View>
      ) : null}

      {taskAssessment ? (
        <View className="rounded-2xl border border-border bg-surface p-4 gap-2">
          <View className="flex-row items-center justify-between gap-2">
            <Text className="text-sm font-bold text-textPrimary flex-1">
              {t('speaking.speakingTaskFulfillment')}
            </Text>
            {taskAssessment.outcome ? (
              <View
                className="px-2.5 py-0.5 rounded-full"
                style={{
                  backgroundColor:
                    taskAssessment.outcome === 'ON_TASK'
                      ? colors.successSoft
                      : taskAssessment.outcome === 'PARTIAL'
                        ? colors.warningSoft
                        : colors.errorSoft,
                }}
              >
                <Text
                  className="text-[11px] font-bold"
                  style={{
                    color:
                      taskAssessment.outcome === 'ON_TASK'
                        ? colors.success
                        : taskAssessment.outcome === 'PARTIAL'
                          ? colors.warning
                          : colors.error,
                  }}
                >
                  {taskAssessment.outcome === 'ON_TASK'
                    ? vi ? 'Đúng trọng tâm' : 'On task'
                    : taskAssessment.outcome === 'PARTIAL'
                      ? vi ? 'Đạt một phần' : 'Partial'
                      : taskAssessment.outcome === 'OFF_TOPIC'
                        ? vi ? 'Lạc đề' : 'Off topic'
                        : vi ? 'Chưa đủ dữ liệu' : 'Ungradable'}
                </Text>
              </View>
            ) : null}
          </View>
          <Text className="text-sm text-textSecondary">{taskAssessment.reason}</Text>
          {taskPolicy ? (
            <View className="gap-1">
              <Text className="text-sm text-textSecondary">
                {t('speaking.scoreBeforeGate')}: {taskPolicy.pre_policy_score} ·{' '}
                {t('speaking.finalScore')}: {taskPolicy.final_score}
                {typeof taskPolicy.applied_cap === 'number'
                  ? ` (${vi ? 'Trần áp dụng' : 'Cap'}: ${taskPolicy.applied_cap})`
                  : ''}
              </Text>
              {Array.isArray(taskPolicy.cap_reasons) && taskPolicy.cap_reasons.length > 0 ? (
                <View className="rounded-xl bg-surfaceSubtle border border-border/60 p-2.5 gap-1 mt-1">
                  {taskPolicy.cap_reasons.map((cr: { code?: string; cap?: number; detail?: string }, idx: number) =>
                    cr?.detail ? (
                      <Text key={`${cr.code || 'cap'}-${idx}`} className="text-xs text-textPrimary leading-4">
                        • {cr.detail}
                      </Text>
                    ) : null,
                  )}
                </View>
              ) : null}
            </View>
          ) : null}
          <Text className="text-xs text-textTertiary">
            {t('speaking.taskPolicyDisclaimer')}
          </Text>
        </View>
      ) : null}

      {/* Hero Score Card */}
      <View
        className={`rounded-3xl border ${scoreBadge.border} bg-surface p-4 shadow-xs`}
      >
        <View className="flex-row items-center gap-4">
          <CircularScoreGauge
            score={hasToeicScore ? rawScore : (overallScore ?? '—')}
            sublabel={hasToeicScore ? `/ ${maxScore}` : '/ 100'}
            percent={gaugePercent}
            size={88}
            strokeWidth={7}
            strokeColor={
              gaugePercent >= 80
                ? colors.success
                : gaugePercent >= 60
                  ? colors.primary
                  : colors.warning
            }
          />

          <View className="flex-1 min-w-0">
            <View className="flex-row items-center gap-1.5 flex-wrap mb-1">
              <View className={`px-2.5 py-0.5 rounded-full ${scoreBadge.bg}`}>
                <Text className={`text-[11px] font-bold ${scoreBadge.color}`}>
                  {scoreBadge.text}
                </Text>
              </View>
              {isToeic ? (
                <View className="px-2 py-0.5 rounded-full bg-primarySoft border border-primary/25">
                  <Text className="text-[10px] font-extrabold text-primary">TOEIC</Text>
                </View>
              ) : null}
              <View className="px-2 py-0.5 rounded-full bg-surfaceSubtle border border-border">
                <Text className="text-[11px] font-bold text-textSecondary">
                  CEFR {exercise?.cefr_level || 'B1+'}
                </Text>
              </View>
            </View>

            <Text
              numberOfLines={2}
              className="text-sm font-black text-textPrimary leading-5"
            >
              {exercise?.title_vi || exercise?.title || 'Speaking Practice'}
            </Text>
            {exercise?.toeic_part ? (
              <Text className="text-xs text-textSecondary mt-0.5">
                TOEIC Speaking · Part {exercise.toeic_part}
              </Text>
            ) : null}
          </View>
        </View>

        {/* Clean 3-stat KPI row (no duplicate Pronunciation KPI) */}
        <View className="flex-row gap-2 mt-4 pt-3 border-t border-border/60">
          <View className="flex-1 bg-surfaceSubtle/70 p-2.5 rounded-xl border border-border/60">
            <View className="flex-row items-center justify-between">
              <Text className="text-[10px] font-bold text-textTertiary uppercase">
                {t('speaking.duration')}
              </Text>
              <Clock size={12} color={colors.primary} />
            </View>
            <Text
              style={{ fontVariant: ['tabular-nums'] }}
              className="text-sm font-black text-textPrimary mt-0.5"
            >
              {durationSecs > 0 ? `${Math.round(durationSecs)}s` : '—'}
            </Text>
          </View>

          <View className="flex-1 bg-surfaceSubtle/70 p-2.5 rounded-xl border border-border/60">
            <View className="flex-row items-center justify-between">
              <Text className="text-[10px] font-bold text-textTertiary uppercase">
                {isDialogue
                  ? vi
                    ? 'Lượt thoại'
                    : 'Turns'
                  : vi
                    ? 'Số từ'
                    : 'Words'}
              </Text>
              {isDialogue ? (
                <Users size={12} color={colors.primary} />
              ) : (
                <FileText size={12} color={colors.primary} />
              )}
            </View>
            <Text
              style={{ fontVariant: ['tabular-nums'] }}
              className="text-sm font-black text-textPrimary mt-0.5"
            >
              {isDialogue ? dialogueTurns.length : wordCount}
            </Text>
          </View>

          <View className="flex-1 bg-surfaceSubtle/70 p-2.5 rounded-xl border border-border/60">
            <View className="flex-row items-center justify-between">
              <Text className="text-[10px] font-bold text-textTertiary uppercase">
                {t('speaking.aiTips')}
              </Text>
              <Sparkles size={12} color={colors.primary} />
            </View>
            <Text
              style={{ fontVariant: ['tabular-nums'] }}
              className="text-sm font-black text-primary mt-0.5"
            >
              {learningIssues.length}
            </Text>
          </View>
        </View>

        {/* Clean 2-column wrapped sub-score grid (replaces cramped 6-col row) */}
        {subScores.length > 0 ? (
          <View className="mt-3.5 pt-3 border-t border-border/60">
            <View className="flex-row flex-wrap gap-2">
              {subScores.map((item) => (
                <View
                  key={item.key}
                  style={{ width: '48.5%' }}
                  className="rounded-xl border border-border/70 bg-surfaceSubtle px-3 py-2 gap-1"
                >
                  <View className="flex-row items-center justify-between gap-1">
                    <Text
                      numberOfLines={1}
                      className="text-[11px] font-semibold text-textSecondary flex-1"
                    >
                      {item.label}
                    </Text>
                    <Text
                      style={{ fontVariant: ['tabular-nums'] }}
                      className={`text-xs font-extrabold ${item.color}`}
                    >
                      {item.score ?? '—'}
                    </Text>
                  </View>
                  <View className="w-full h-1.5 bg-border/60 rounded-full overflow-hidden">
                    <View
                      style={{
                        width: `${Math.min(100, Math.max(0, item.score ?? 0))}%`,
                      }}
                      className={`h-full rounded-full ${item.barColor}`}
                    />
                  </View>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {feedbackVi ? (
          <View className="mt-3 pt-3 border-t border-border/60">
            <View className="flex-row items-center gap-1.5 mb-1">
              <Sparkles size={13} color={colors.primary} />
              <Text className="text-xs font-bold text-primary">
                {t('speaking.overallAiFeedback')}
              </Text>
            </View>
            <Text selectable className="text-xs leading-5 text-textPrimary">
              {feedbackVi}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Result Tabs */}
      <View className="flex-row rounded-2xl bg-surface border border-border p-1 gap-1">
        <TouchableOpacity
          onPress={() => setActiveTab('recording')}
          className={`flex-1 py-2.5 rounded-xl flex-row items-center justify-center gap-1.5 ${
            activeTab === 'recording' ? 'bg-primary' : 'bg-transparent'
          }`}
        >
          <Mic
            size={14}
            color={
              activeTab === 'recording'
                ? colors.primaryForeground
                : colors.textSecondary
            }
          />
          <Text
            className={`text-xs font-bold ${
              activeTab === 'recording'
                ? 'text-primaryForeground'
                : 'text-textSecondary'
            }`}
          >
            {isDialogue ? t('speaking.tabDialogue') : t('speaking.tabRecording')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('corrections')}
          className={`flex-1 py-2.5 rounded-xl flex-row items-center justify-center gap-1.5 ${
            activeTab === 'corrections' ? 'bg-primary' : 'bg-transparent'
          }`}
        >
          <Sparkles
            size={14}
            color={
              activeTab === 'corrections'
                ? colors.primaryForeground
                : colors.textSecondary
            }
          />
          <Text
            className={`text-xs font-bold ${
              activeTab === 'corrections'
                ? 'text-primaryForeground'
                : 'text-textSecondary'
            }`}
          >
            {t('speaking.tabMistakes', { count: learningIssues.length })}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('criteria')}
          className={`flex-1 py-2.5 rounded-xl flex-row items-center justify-center gap-1.5 ${
            activeTab === 'criteria' ? 'bg-primary' : 'bg-transparent'
          }`}
        >
          <Layers
            size={14}
            color={
              activeTab === 'criteria'
                ? colors.primaryForeground
                : colors.textSecondary
            }
          />
          <Text
            className={`text-xs font-bold ${
              activeTab === 'criteria'
                ? 'text-primaryForeground'
                : 'text-textSecondary'
            }`}
          >
            {t('speaking.tabPillars')}
          </Text>
        </TouchableOpacity>
      </View>

      {/* TAB 1: RECORDING / DIALOGUE */}
      {activeTab === 'recording' ? (
        <View className="gap-3">
          {audioSrc && !isDialogue ? (
            <View className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
              <TouchableOpacity
                onPress={togglePlayback}
                activeOpacity={0.8}
                className="flex-row items-center justify-between p-3 rounded-2xl bg-surfaceSubtle border border-border/80"
              >
                <View className="flex-row items-center gap-3 flex-1">
                  <View className="w-10 h-10 rounded-xl bg-primary items-center justify-center shadow-xs">
                    {playerStatus.playing ? (
                      <Pause size={18} color="#ffffff" />
                    ) : (
                      <Play size={18} color="#ffffff" />
                    )}
                  </View>
                  <View className="flex-1">
                    <Text className="text-xs font-bold text-textPrimary">
                      {playerStatus.playing
                        ? t('speaking.playingRecording')
                        : t('speaking.playbackRecording')}
                    </Text>
                    <Text className="text-[10px] text-textTertiary mt-0.5">
                      {t('speaking.durationAndWpm', {
                        duration: Math.round(durationSecs),
                        wpm: estimatedWpm ?? '—',
                      })}
                    </Text>
                  </View>
                </View>
                <Volume2 size={18} color={colors.primary} />
              </TouchableOpacity>
            </View>
          ) : null}

          {transcribedText && !isDialogue ? (
            <View className="rounded-2xl border border-border bg-surface p-4 gap-2 shadow-xs">
              <View className="flex-row items-center gap-1.5">
                <View className="h-2 w-2 rounded-full bg-primary" />
                <Text className="text-xs font-bold text-textPrimary">
                  {t('speaking.sttTranscript')}
                </Text>
              </View>
              <View className="rounded-xl border border-border/60 bg-surfaceSubtle p-3.5">
                <Text selectable className="text-xs leading-5 text-textPrimary italic">
                  "{transcribedText}"
                </Text>
              </View>
            </View>
          ) : null}

          {betterVersion && !isDialogue ? (
            <View className="rounded-2xl border border-success/25 bg-surface p-4 gap-2 shadow-xs">
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-1.5">
                  <Sparkles size={14} color={colors.primary} />
                  <Text className="text-xs font-bold text-primary">
                    {t('speaking.nativeExpression')}
                  </Text>
                </View>
                <View className="px-2 py-0.5 rounded-full bg-successSoft">
                  <Text className="text-[10px] font-bold text-success">
                    Native Flow
                  </Text>
                </View>
              </View>
              <View className="rounded-xl border border-success/25 bg-successSoft p-3.5">
                <Text
                  selectable
                  className="text-xs leading-5 text-textPrimary font-semibold"
                >
                  {betterVersion}
                </Text>
              </View>
            </View>
          ) : null}

          {/* Dialogue per-turn results with user audio replay + goal/feedback */}
          {isDialogue && dialogueTurns.length > 0 ? (
            <View className="rounded-2xl border border-border bg-surface p-4 gap-3 shadow-xs">
              <Text className="text-xs font-bold uppercase tracking-wider text-textSecondary">
                {t('speaking.dialogueTurnDetails', {
                  count: dialogueTurns.length,
                })}
              </Text>
              <View className="gap-2.5">
                {dialogueTurns.map((turn, idx) => {
                  const turnKey = `user-${turn.turn_number}`
                  const isTurnPlaying =
                    playingTurnKey === turnKey && turnPlayerStatus.playing
                  return (
                    <View
                      key={`${turn.turn_number}-${idx}`}
                      className="rounded-xl border border-border/70 bg-surfaceSubtle p-3.5 gap-2"
                    >
                      <View className="flex-row items-center justify-between gap-2">
                        <Text className="text-xs font-bold text-textPrimary flex-1">
                          {t('speaking.turnNumber', { number: turn.turn_number })}
                          {turn.speaker_name ? ` · ${turn.speaker_name}` : ''}
                        </Text>
                        {turn.goal_accomplished ? (
                          <View
                            className={`px-2 py-0.5 rounded-full ${
                              turn.goal_accomplished === 'YES'
                                ? 'bg-successSoft'
                                : turn.goal_accomplished === 'PARTIAL'
                                  ? 'bg-warningSoft'
                                  : 'bg-errorSoft'
                            }`}
                          >
                            <Text
                              className={`text-[10px] font-bold ${
                                turn.goal_accomplished === 'YES'
                                  ? 'text-success'
                                  : turn.goal_accomplished === 'PARTIAL'
                                    ? 'text-warning'
                                    : 'text-error'
                              }`}
                            >
                              {turn.goal_accomplished === 'YES'
                                ? t('speaking.goalAchieved')
                                : turn.goal_accomplished === 'PARTIAL'
                                  ? t('speaking.goalPartial')
                                  : t('speaking.goalFailed')}
                            </Text>
                          </View>
                        ) : null}
                      </View>

                      {turn.goal_vi ? (
                        <View className="flex-row items-start gap-1.5 bg-surface px-2.5 py-2 rounded-lg border border-border/60">
                          <Target size={12} color={colors.primary} style={{ marginTop: 2 }} />
                          <Text className="text-[11px] text-textSecondary flex-1 leading-4">
                            <Text className="font-bold text-textPrimary">
                              {vi ? 'Mục tiêu: ' : 'Goal: '}
                            </Text>
                            {turn.goal_vi}
                          </Text>
                        </View>
                      ) : null}

                      {turn.prompt_text_en ? (
                        <Text className="text-xs text-textSecondary leading-4">
                          AI: "{turn.prompt_text_en}"
                        </Text>
                      ) : null}

                      {turn.user_transcript ? (
                        <View className="rounded-lg bg-surface p-2.5 border border-border/60">
                          <Text selectable className="text-xs font-semibold text-textPrimary leading-5">
                            {t('speaking.userSaidLabel', {
                              text: turn.user_transcript,
                            })}
                          </Text>
                        </View>
                      ) : null}

                      {turn.better_alternative ? (
                        <View className="rounded-lg bg-primarySoft p-2.5 border border-primary/20">
                          <Text className="text-[11px] text-primary font-semibold leading-4">
                            {t('speaking.suggestionLabel', {
                              text: turn.better_alternative,
                            })}
                          </Text>
                        </View>
                      ) : null}

                      {turn.feedback ? (
                        <Text className="text-xs text-textSecondary leading-5">
                          {turn.feedback}
                        </Text>
                      ) : null}

                      {turn.audio_url ? (
                        <View className="pt-1 border-t border-border/50 flex-row items-center">
                          <TouchableOpacity
                            onPress={() => playTurnAudio(turnKey, turn.audio_url)}
                            activeOpacity={0.8}
                            className="flex-row items-center gap-1.5 bg-primarySoft px-3 py-1.5 rounded-xl border border-primary/25"
                          >
                            {isTurnPlaying ? (
                              <Pause size={12} color={colors.primary} />
                            ) : (
                              <Play size={12} color={colors.primary} />
                            )}
                            <Text className="text-[11px] font-bold text-primary">
                              {isTurnPlaying
                                ? vi
                                  ? 'Tạm dừng'
                                  : 'Pause'
                                : vi
                                  ? 'Nghe lại giọng bạn'
                                  : 'Replay my voice'}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      ) : null}
                    </View>
                  )
                })}
              </View>
            </View>
          ) : null}

          <View className="rounded-2xl border border-border bg-surface p-4 gap-3 shadow-xs">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-1.5">
                <TrendingUp size={15} color={colors.primary} />
                <Text className="text-xs font-bold text-textPrimary">
                  {t('speaking.fluencyAndPacing')}
                </Text>
              </View>
              <View className="bg-primarySoft px-2 py-0.5 rounded-lg border border-primary/20">
                <Text className="text-[10px] font-bold text-primary">WPM Meter</Text>
              </View>
            </View>

            <View className="flex-row justify-around py-2.5 bg-surfaceSubtle rounded-xl border border-border/60">
              <View className="items-center">
                <Text
                  style={{ fontVariant: ['tabular-nums'] }}
                  className="text-lg font-black text-primary"
                >
                  {estimatedWpm ?? '—'}
                </Text>
                <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                  WPM
                </Text>
              </View>
              <View className="w-[1px] bg-border" />
              <View className="items-center">
                <Text
                  style={{ fontVariant: ['tabular-nums'] }}
                  className="text-lg font-black text-success"
                >
                  110-150
                </Text>
                <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                  {t('speaking.nativeRhythm')}
                </Text>
              </View>
              <View className="w-[1px] bg-border" />
              <View className="items-center">
                <Text
                  style={{ fontVariant: ['tabular-nums'] }}
                  className="text-lg font-black text-textPrimary"
                >
                  {Math.round(durationSecs)}s
                </Text>
                <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                  {t('speaking.duration')}
                </Text>
              </View>
            </View>

            <Text className="text-[11px] text-textSecondary leading-4">
              {estimatedWpm === null
                ? t('speaking.fluencyInsufficientData')
                : estimatedWpm >= 110 && estimatedWpm <= 150
                  ? t('speaking.fluencyIdeal')
                  : estimatedWpm < 110
                    ? t('speaking.fluencySlow')
                    : t('speaking.fluencyFast')}
            </Text>
          </View>
        </View>
      ) : null}

      {/* TAB 2: CORRECTIONS & AZURE PHONEMES */}
      {activeTab === 'corrections' ? (
        <View className="gap-3">
          {hasLowPronConfidence ? (
            <View className="rounded-2xl border border-warning/40 bg-warningSoft p-3.5 flex-row items-start gap-2.5">
              <AlertTriangle size={16} color={colors.warning} style={{ marginTop: 2 }} />
              <Text className="flex-1 text-xs leading-5 text-textPrimary">
                {vi
                  ? 'Một số từ có tín hiệu phát âm rất yếu (< 40/100) nên bản nhận dạng có thể chưa chính xác. Hãy nghe lại bản thu để kiểm chứng.'
                  : 'Some words have very weak pronunciation confidence (< 40/100) and may be misrecognized. Replay your recording to verify.'}
              </Text>
            </View>
          ) : null}

          {issueCategories.length > 1 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="py-0.5">
              <View className="flex-row gap-1.5">
                {issueCategories.map((cat) => {
                  const isSelected = selectedIssueCategory === cat.id
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      onPress={() => setSelectedIssueCategory(cat.id)}
                      className={`px-3 py-1.5 rounded-full border ${
                        isSelected
                          ? 'bg-primary border-primary'
                          : 'bg-surface border-border'
                      }`}
                    >
                      <Text
                        className={`text-xs font-bold ${
                          isSelected ? 'text-white' : 'text-textSecondary'
                        }`}
                      >
                        {cat.label} ({cat.count})
                      </Text>
                    </TouchableOpacity>
                  )
                })}
              </View>
            </ScrollView>
          ) : null}

          {filteredIssues.length > 0 ? (
            filteredIssues.map((issue, idx) => {
              const isPron = issue.kind === 'PRONUNCIATION'
              const isTransfer = (issue.category || '')
                .toUpperCase()
                .includes('TRANSFER')
              const issueAudioUrl = resolveIssueAudioUrl(issue)
              const canReplayOffset =
                issue.offset_seconds != null && Boolean(issueAudioUrl)
              const issueWordTarget: SpeakingWordTarget = {
                attempt_id: String(issue.attempt_id || speakingAttemptId),
                turn_number: issue.turn_number ?? 0,
                word: issue.original || '',
              }
              const isWordSaveEligible =
                (issue.kind === 'PRONUNCIATION' || issue.kind === 'VOCABULARY') &&
                Boolean(issue.original?.trim())
              const savedMatch = isWordSaveEligible
                ? savedWordMap.get(speakingWordSourceKey(issueWordTarget))
                : undefined

              return (
                <View
                  key={idx}
                  className="rounded-2xl border border-border bg-surface p-4 gap-2.5 shadow-xs"
                >
                  <View className="flex-row items-center justify-between gap-2">
                    <View className="flex-row items-center gap-1.5 flex-1 flex-wrap">
                      <View
                        className={`h-2 w-2 rounded-full ${
                          isTransfer
                            ? 'bg-warning'
                            : isPron
                              ? 'bg-error'
                              : 'bg-primary'
                        }`}
                      />
                      <Text
                        className={`text-xs font-extrabold uppercase tracking-wide ${
                          isTransfer
                            ? 'text-warning'
                            : isPron
                              ? 'text-error'
                              : 'text-primary'
                        }`}
                      >
                        {isTransfer
                          ? t('speaking.vnTransferLabel')
                          : isPron
                            ? t('speaking.pronunciationPhonemeLabel')
                            : issue.category || issue.kind}
                      </Text>
                    </View>
                    <Text className="text-[11px] font-bold text-textTertiary">
                      #{idx + 1}
                    </Text>
                  </View>

                  {/* Issue metadata: turn_number, source, accuracy */}
                  <View className="flex-row flex-wrap items-center gap-1.5">
                    <View className="px-2 py-0.5 rounded-md bg-surfaceSubtle border border-border/60">
                      <Text className="text-[10px] font-semibold text-textSecondary">
                        {issue.turn_number
                          ? `${vi ? 'Lượt' : 'Turn'} ${issue.turn_number}`
                          : vi
                            ? 'Bản thu'
                            : 'Recording'}
                      </Text>
                    </View>
                    {issue.source ? (
                      <View className="px-2 py-0.5 rounded-md bg-surfaceSubtle border border-border/60">
                        <Text className="text-[10px] font-semibold text-textSecondary">
                          {issue.source === 'AZURE_SPEECH'
                            ? 'Azure Speech'
                            : 'AI Analysis'}
                        </Text>
                      </View>
                    ) : null}
                    {issue.accuracy != null ? (
                      <View className="px-2 py-0.5 rounded-md bg-primarySoft border border-primary/20">
                        <Text
                          style={{ fontVariant: ['tabular-nums'] }}
                          className="text-[10px] font-bold text-primary"
                        >
                          {vi ? 'Độ chính xác' : 'Accuracy'}: {Math.round(issue.accuracy)}/100
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <View className="rounded-xl border border-border/80 bg-surfaceSubtle p-3 gap-2">
                    <View className="flex-row items-start gap-2">
                      <View className="px-1.5 py-0.5 rounded bg-errorSoft">
                        <Text className="text-[10px] font-bold text-error">
                          {t('speaking.spokenLabel')}
                        </Text>
                      </View>
                      <Text selectable className="flex-1 text-xs text-error line-through">
                        {issue.original}
                      </Text>
                    </View>

                    {issue.corrected ? (
                      <View className="flex-row items-start gap-2 pt-1 border-t border-border/50">
                        <View className="px-1.5 py-0.5 rounded bg-successSoft">
                          <Text className="text-[10px] font-bold text-success">
                            {t('speaking.targetLabel')}
                          </Text>
                        </View>
                        <Text selectable className="flex-1 text-xs font-bold text-success">
                          {issue.corrected}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  {issue.explanation ? (
                    <Text selectable className="text-xs leading-5 text-textSecondary">
                      {issue.explanation}
                    </Text>
                  ) : null}

                  {issue.practice ? (
                    <View className="p-2.5 rounded-xl bg-primarySoft border border-primary/20">
                      <Text className="text-[10px] font-bold uppercase text-primary mb-0.5">
                        {t('speaking.suggestedPracticeSentence')}
                      </Text>
                      <Text
                        selectable
                        className="text-xs font-semibold text-textPrimary leading-4"
                      >
                        "{issue.practice}"
                      </Text>
                    </View>
                  ) : null}

                  {/* Per-issue replay at offset_seconds */}
                  {canReplayOffset ? (
                    <TouchableOpacity
                      accessibilityRole="button"
                      onPress={() => handleReplayIssueAtOffset(issue, idx)}
                      className="self-start flex-row items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-surfaceSubtle"
                    >
                      <Volume2 size={13} color={colors.primary} />
                      <Text
                        style={{ fontVariant: ['tabular-nums'] }}
                        className="text-xs font-bold text-primary"
                      >
                        {vi
                          ? `Nghe tại ${issue.offset_seconds!.toFixed(1)}s`
                          : `Replay at ${issue.offset_seconds!.toFixed(1)}s`}
                      </Text>
                    </TouchableOpacity>
                  ) : null}

                  {issue.kind === 'GRAMMAR' ? (
                    <SpeakingGrammarActions
                      attemptId={String(issue.attempt_id || speakingAttemptId)}
                      issue={issue}
                    />
                  ) : null}

                  {isWordSaveEligible ? (
                    <TouchableOpacity
                      accessibilityRole="button"
                      onPress={() => setWordTarget(issueWordTarget)}
                      className={`flex-row items-center justify-center gap-1.5 py-2 rounded-xl border ${
                        savedMatch
                          ? 'border-success/30 bg-successSoft'
                          : 'border-primary/30 bg-primarySoft'
                      }`}
                    >
                      {savedMatch ? (
                        <BookmarkCheck size={14} color={colors.success} />
                      ) : (
                        <Bookmark size={14} color={colors.primary} />
                      )}
                      <Text
                        className={`text-xs font-bold ${
                          savedMatch ? 'text-success' : 'text-primary'
                        }`}
                      >
                        {savedMatch
                          ? vi
                            ? `Đã lưu “${savedMatch.word}”`
                            : `Saved “${savedMatch.word}”`
                          : vi
                            ? t('speaking.saveWordForStudy', {
                                word: issue.original,
                              })
                            : `Save “${issue.original}” to study`}
                      </Text>
                    </TouchableOpacity>
                  ) : null}

                  {onPracticeIssue ? (
                    <TouchableOpacity
                      accessibilityRole="button"
                      onPress={() => onPracticeIssue(issue)}
                      className="flex-row items-center justify-center gap-1.5 py-2 rounded-xl bg-primary"
                    >
                      <Text className="text-xs font-bold text-primaryForeground">
                        {vi ? 'Luyện lại theo lỗi này' : 'Practice this issue'}
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              )
            })
          ) : (
            <View className="rounded-2xl border border-success/25 bg-successSoft p-6 items-center justify-center gap-2">
              <CheckCircle2 size={36} color={colors.success} />
              <Text className="text-sm font-bold text-success">
                {t('speaking.noMajorIssuesInCategory')}
              </Text>
              <Text className="text-xs text-textSecondary text-center">
                {t('speaking.smoothExpressionDesc')}
              </Text>
            </View>
          )}

          {/* Expandable Azure Phoneme Breakdown */}
          {azureAssessments.length > 0 ? (
            <View className="rounded-2xl border border-border bg-surface p-4 gap-3 shadow-xs">
              <TouchableOpacity
                onPress={() => setShowAzurePhonemes((v) => !v)}
                className="flex-row items-center justify-between gap-2"
                activeOpacity={0.75}
              >
                <View className="flex-1">
                  <Text className="text-xs font-extrabold text-textPrimary">
                    {vi
                      ? 'Chi tiết đo lường phát âm từng âm tiết (Azure Phonemes)'
                      : 'Detailed Azure Phoneme Breakdown'}
                  </Text>
                  <Text className="text-[11px] text-textTertiary mt-0.5">
                    {vi
                      ? 'Điểm âm thấp chỉ ra âm cần luyện phát âm lại.'
                      : 'Low phoneme scores highlight specific sounds to drill.'}
                  </Text>
                </View>
                {showAzurePhonemes ? (
                  <ChevronUp size={16} color={colors.primary} />
                ) : (
                  <ChevronDown size={16} color={colors.primary} />
                )}
              </TouchableOpacity>

              {showAzurePhonemes ? (
                <View className="gap-3 pt-2 border-t border-border/60">
                  {azureAssessments.map((entry, aIdx) => (
                    <View key={`${entry.turn_number}-${aIdx}`} className="gap-2">
                      <Text
                        style={{ fontVariant: ['tabular-nums'] }}
                        className="text-xs font-bold text-primary"
                      >
                        {entry.turn_number
                          ? `${vi ? 'Lượt' : 'Turn'} ${entry.turn_number}`
                          : vi
                            ? 'Bản thu'
                            : 'Recording'}{' '}
                        · Accuracy {Math.round(entry.assessment.accuracy)}/100 ·
                        Fluency {Math.round(entry.assessment.fluency)}/100
                      </Text>
                      <View className="gap-1.5">
                        {(entry.assessment.words || []).map((w, wIdx) => {
                          const lowWord = w.accuracy != null && w.accuracy < 60
                          return (
                            <View
                              key={`${w.word}-${wIdx}`}
                              className={`rounded-xl border px-3 py-2 gap-1 ${
                                lowWord
                                  ? 'border-warning/35 bg-warningSoft/60'
                                  : 'border-border/60 bg-surfaceSubtle'
                              }`}
                            >
                              <View className="flex-row items-center justify-between">
                                <Text className="text-xs font-bold text-textPrimary">
                                  {w.word}
                                </Text>
                                <Text
                                  style={{ fontVariant: ['tabular-nums'] }}
                                  className={`text-xs font-extrabold ${
                                    lowWord ? 'text-warning' : 'text-success'
                                  }`}
                                >
                                  {w.accuracy != null
                                    ? `${Math.round(w.accuracy)}/100`
                                    : '—'}
                                </Text>
                              </View>
                              {Array.isArray(w.phonemes) && w.phonemes.length > 0 ? (
                                <View className="flex-row flex-wrap gap-1">
                                  {w.phonemes.map((p, pIdx) => {
                                    const lowPh = p.accuracy != null && p.accuracy < 60
                                    return (
                                      <View
                                        key={`${p.phoneme}-${pIdx}`}
                                        className={`px-1.5 py-0.5 rounded-md border ${
                                          lowPh
                                            ? 'bg-errorSoft border-error/25'
                                            : 'bg-surface border-border/60'
                                        }`}
                                      >
                                        <Text
                                          style={{ fontVariant: ['tabular-nums'] }}
                                          className={`text-[10px] font-bold ${
                                            lowPh ? 'text-error' : 'text-textSecondary'
                                          }`}
                                        >
                                          /{p.phoneme}/ {p.accuracy != null ? Math.round(p.accuracy) : '—'}
                                        </Text>
                                      </View>
                                    )
                                  })}
                                </View>
                              ) : null}
                            </View>
                          )
                        })}
                      </View>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}

          <TouchableOpacity
            onPress={() => router.push('/practice/mistakes')}
            className="p-3.5 rounded-2xl border border-primary/20 bg-primarySoft flex-row items-center justify-between"
          >
            <View className="flex-row items-center gap-2.5 flex-1 pr-2">
              <BookOpen size={16} color={colors.primary} />
              <View className="flex-1">
                <Text className="text-xs font-bold text-textPrimary">
                  {t('speaking.openSpeakingMistakesHandbook')}
                </Text>
                <Text className="text-[10px] text-textSecondary">
                  {t('speaking.srsHandbookSubtitle')}
                </Text>
              </View>
            </View>
            <ChevronRight size={15} color={colors.primary} />
          </TouchableOpacity>
        </View>
      ) : null}

      {/* TAB 3: CRITERIA BREAKDOWN & INSIGHTS */}
      {activeTab === 'criteria' ? (
        <View className="gap-3">
          <View className="rounded-2xl border border-border bg-surface p-4 gap-3 shadow-xs">
            <Text className="text-xs font-bold uppercase tracking-wider text-textSecondary">
              {t('speaking.skillPillarsTitle')} (
              {t('speaking.skillsCount', { count: criteriaItems.length })})
            </Text>

            {isToeic ? (
              <View className="rounded-xl border border-primary/25 bg-primarySoft p-3">
                <Text className="text-[11px] text-textSecondary leading-4">
                  {vi
                    ? 'Các chỉ số này dùng để phân tích điểm mạnh - điểm yếu cho bài nói, không phải điểm thành phần TOEIC chính thức.'
                    : 'These diagnostics explain your speaking strengths and gaps. They are not official TOEIC subscores.'}
                </Text>
              </View>
            ) : null}

            {isControlled ? (
              <View className="rounded-xl border border-border bg-surfaceSubtle p-2.5">
                <Text className="text-[11px] text-textSecondary leading-4">
                  {t('speaking.controlledExDisclaimer')}
                </Text>
              </View>
            ) : null}

            <View className="gap-2 pt-1">
              {criteriaItems.map((item) => {
                const detail = criteriaFeedbackMap[item.key]
                const isOpen = Boolean(expandedCriteria[item.key])
                return (
                  <View
                    key={item.key}
                    className="rounded-2xl border border-border/80 bg-surfaceSubtle/60 overflow-hidden"
                  >
                    <TouchableOpacity
                      onPress={() =>
                        setExpandedCriteria((prev) => ({
                          ...prev,
                          [item.key]: !prev[item.key],
                        }))
                      }
                      activeOpacity={0.75}
                      className="p-3 gap-1.5"
                    >
                      <View className="flex-row items-center justify-between gap-2">
                        <Text className="text-xs font-bold text-textPrimary flex-1">
                          {item.label}
                        </Text>
                        <Text
                          style={{ fontVariant: ['tabular-nums'] }}
                          className={`text-xs font-black ${item.color}`}
                        >
                          {item.score ?? '—'}/100
                        </Text>
                        {isOpen ? (
                          <ChevronUp size={15} color={colors.textSecondary} />
                        ) : (
                          <ChevronDown size={15} color={colors.textSecondary} />
                        )}
                      </View>
                      <View className="h-1.5 rounded-full bg-border/60 overflow-hidden">
                        <View
                          className={`h-full rounded-full ${item.barColor}`}
                          style={{
                            width: `${Math.min(100, Math.max(0, item.score ?? 0))}%`,
                          }}
                        />
                      </View>
                    </TouchableOpacity>

                    {isOpen ? (
                      <View className="px-3 pb-3 pt-2 border-t border-border/60 bg-surface gap-2">
                        <Text className="text-xs text-textSecondary leading-5">
                          {detail?.comment ||
                            (vi
                              ? 'Chưa có nhận xét chi tiết cho tiêu chí này.'
                              : 'Detailed feedback is not available for this criterion.')}
                        </Text>

                        {Array.isArray(detail?.evidence) &&
                        detail.evidence.length > 0 ? (
                          <View className="gap-1.5 pt-1">
                            <View className="flex-row items-center gap-1.5">
                              <Quote size={12} color={colors.primary} />
                              <Text className="text-[11px] font-bold text-textSecondary">
                                {vi
                                  ? 'Trích dẫn từ bài nói'
                                  : 'Evidence from your speech'}
                              </Text>
                            </View>
                            {detail.evidence.map((quote, qIdx) => (
                              <View
                                key={qIdx}
                                style={{
                                  borderLeftWidth: 2,
                                  borderLeftColor: colors.primary,
                                }}
                                className="rounded-r-xl bg-surfaceSubtle px-3 py-2"
                              >
                                <Text
                                  selectable
                                  className="text-xs italic text-textPrimary leading-5"
                                >
                                  “{quote}”
                                </Text>
                              </View>
                            ))}
                          </View>
                        ) : null}
                      </View>
                    ) : null}
                  </View>
                )
              })}
            </View>
          </View>

          {assessmentData?.context_evaluation ||
          (attempt as any)?.analysis?.context_evaluation ? (
            <View className="rounded-2xl border border-border bg-surface p-4 gap-2 shadow-xs">
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-1.5">
                  <Compass size={15} color={colors.primary} />
                  <Text className="text-xs font-bold text-textPrimary">
                    {t('speaking.contextAssessment')}
                  </Text>
                </View>
                <View className="bg-primarySoft px-2 py-0.5 rounded-lg">
                  <Text className="text-[10px] font-bold text-primary">
                    {(assessmentData?.context_evaluation?.appropriateness_score ??
                      '—')}
                    /100
                  </Text>
                </View>
              </View>
              <Text className="text-xs text-textSecondary leading-5">
                {assessmentData?.context_evaluation?.feedback_vi ||
                  (attempt as any)?.analysis?.context_evaluation?.feedback_vi ||
                  t('speaking.contextDefaultFeedback')}
              </Text>
            </View>
          ) : null}

          {Array.isArray(assessmentData?.grammar_target_evaluation) &&
          assessmentData.grammar_target_evaluation.length > 0 ? (
            <View className="rounded-2xl border border-border bg-surface p-4 gap-2.5 shadow-xs">
              <Text className="text-xs font-bold uppercase tracking-wider text-textSecondary">
                {t('speaking.targetGrammarApplied')}
              </Text>
              <View className="gap-2">
                {assessmentData.grammar_target_evaluation.map(
                  (gt: any, idx: number) => (
                    <View
                      key={idx}
                      className="p-3 bg-surfaceSubtle rounded-xl border border-border/60"
                    >
                      <View className="flex-row items-center justify-between mb-1">
                        <Text className="text-xs font-bold text-textPrimary">
                          {gt.grammar_name ||
                            gt.grammar_id ||
                            t('speaking.targetGrammarDefault')}
                        </Text>
                        <View
                          className={`px-2 py-0.5 rounded-lg ${
                            gt.is_correct ? 'bg-successSoft' : 'bg-warningSoft'
                          }`}
                        >
                          <Text
                            className={`text-[10px] font-bold ${
                              gt.is_correct ? 'text-success' : 'text-warning'
                            }`}
                          >
                            {gt.is_correct
                              ? t('speaking.grammarAccurate')
                              : t('speaking.grammarNeedsFix')}
                          </Text>
                        </View>
                      </View>
                      {gt.evidence_sentence ? (
                        <Text className="text-[11px] text-textSecondary italic mb-0.5">
                          "{gt.evidence_sentence}"
                        </Text>
                      ) : null}
                      {gt.feedback_vi ? (
                        <Text className="text-[11px] text-textTertiary leading-4">
                          {gt.feedback_vi}
                        </Text>
                      ) : null}
                    </View>
                  ),
                )}
              </View>
            </View>
          ) : null}

          {[
            {
              label: t('speaking.strengths'),
              icon: <CheckCircle2 size={13} color={colors.success} />,
              bg: 'bg-successSoft',
              border: 'border-success/25',
              items:
                evaluation?.strengths ||
                evaluation?.pronunciation_analysis?.suggestions ||
                [],
            },
            {
              label: t('speaking.areasToImprove'),
              icon: <AlertTriangle size={13} color={colors.warning} />,
              bg: 'bg-warningSoft',
              border: 'border-warning/25',
              items:
                evaluation?.weaknesses ||
                evaluation?.fluency_analysis?.issues ||
                [],
            },
            {
              label: t('speaking.scoreBreakthroughTips'),
              icon: <TrendingUp size={13} color={colors.primary} />,
              bg: 'bg-primarySoft',
              border: 'border-primary/25',
              items:
                evaluation?.actionable_tips ||
                evaluation?.improvement_tips ||
                [],
            },
          ].map((box, bIdx) => (
            <View
              key={bIdx}
              className={`rounded-2xl border ${box.border} ${box.bg} p-4 gap-2`}
            >
              <View className="flex-row items-center gap-1.5">
                {box.icon}
                <Text className="text-xs font-bold text-textPrimary">
                  {box.label}
                </Text>
              </View>
              {box.items.length > 0 ? (
                box.items.map((text: string, i: number) => (
                  <Text
                    selectable
                    key={i}
                    className="text-xs leading-5 text-textSecondary"
                  >
                    • {text}
                  </Text>
                ))
              ) : (
                <Text className="text-xs text-textTertiary italic">
                  {t('speaking.noAdditionalRemarks')}
                </Text>
              )}
            </View>
          ))}

          <TouchableOpacity
            onPress={() => router.push('/vocabulary/ipa')}
            className="bg-primarySoft border border-primary/20 p-4 rounded-3xl flex-row items-center justify-between shadow-xs"
            activeOpacity={0.85}
          >
            <View className="flex-row items-center gap-3 flex-1 mr-2">
              <View className="w-10 h-10 rounded-2xl bg-primary items-center justify-center">
                <Volume2 size={20} color={colors.primaryForeground} />
              </View>
              <View className="flex-1">
                <Text className="text-xs font-black text-textPrimary">
                  {t('speaking.practiceIpaChart')}
                </Text>
                <Text className="text-[11px] text-textSecondary leading-4 mt-0.5">
                  {t('speaking.practiceIpaDesc')}
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color={colors.primary} />
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Bottom Action Bar */}
      <View className="flex-row gap-2.5 pt-2">
        {onPracticeAgain ? (
          <TouchableOpacity
            className="flex-1 flex-row items-center justify-center bg-surfaceSubtle py-3.5 rounded-2xl border border-border/80 gap-1.5"
            onPress={onPracticeAgain}
            activeOpacity={0.8}
          >
            <RotateCcw size={15} color={colors.textSecondary} />
            <Text className="text-xs font-bold text-textSecondary">
              {t('speaking.practiceAgain')}
            </Text>
          </TouchableOpacity>
        ) : null}

        {onNextExercise ? (
          <TouchableOpacity
            className="flex-1 flex-row items-center justify-center bg-primary py-3.5 rounded-2xl shadow-sm gap-1.5"
            onPress={onNextExercise}
            activeOpacity={0.85}
          >
            <Text className="text-xs font-bold text-primaryForeground">
              {vi ? 'Bài tiếp theo' : 'Next exercise'}
            </Text>
            <ChevronRight size={15} color={colors.primaryForeground} />
          </TouchableOpacity>
        ) : onClose ? (
          <TouchableOpacity
            className="flex-1 flex-row items-center justify-center bg-primary py-3.5 rounded-2xl shadow-sm gap-1.5"
            onPress={onClose}
            activeOpacity={0.85}
          >
            <CheckCircle2 size={15} color={colors.primaryForeground} />
            <Text className="text-xs font-bold text-primaryForeground">
              {t('speaking.finish')}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </ScrollView>
  )
}
