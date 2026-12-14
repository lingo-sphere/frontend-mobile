import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { refreshAfterActivity } from '@/features/progress/utils/refresh.after.activity'
// Structured speaking dialogue with AI playback and recorded turn replay.
import { usePracticeReview } from '@/features/practice/hooks/use.practice.review'
import { PracticeReviewPanel } from '@/features/practice/components/practice.review.panel'
import { randomUUID } from 'expo-crypto'
import { showToast } from '@/components/ui/feedback/feedback.service'
import { useState, useEffect, useRef, useMemo, type ComponentRef } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native'
import {
  useAudioRecorder,
  RecordingPresets,
  requestRecordingPermissionsAsync,
} from 'expo-audio'
import {
  Mic,
  Square,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Volume2,
  Clock,
  ArrowRight,
  Users,
  Award,
  Check,
  ChevronRight,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import {
  setDialogueAudioMode,
  useDialogueAudioPlayer,
} from '@/features/practice/hooks/use.dialogue.audio.player'
import { useSpeakingDialogueAudio } from '@/features/practice/hooks/use.speaking.dialogue.audio'
import { resolveDialogueAudio } from '@/features/practice/services/speaking.audio.service'
import {
  practiceService,
  type BackendSpeakingExercise,
  type SpeechAssessmentResult,
} from '@/features/practice/services/practice.service'
import type {
  DialogueScenario,
  DialogueTurn,
  DialogueTurnAttemptResult,
  DifficultyLevel,
  SpeakingAttempt,
} from '@/features/practice/types/speaking'
import { audioFromUri } from '@/features/practice/lib/speaking.audio'
import {
  getSavedSpeakingTimeModePreference,
  resolveSpeakingPolicy,
  saveSpeakingTimeModePreference,
} from '@/features/practice/lib/speaking.policy'
import { useSpeakingSession } from '@/features/practice/hooks/use.speaking.session'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

interface SpeakingDialogueWorkspaceProps {
  exercise: BackendSpeakingExercise
  onBack: () => void
  onSuccess?: () => void
  onCompletedAttempt?: (attempt: SpeakingAttempt) => void
  /** Bài đã lưu nhưng đang chấm nền: chuyển người học sang Lịch sử. */
  onQueued?: () => void
  onDirtyChange?: (dirty: boolean) => void
}

export function SpeakingDialogueWorkspace({
  exercise,
  onSuccess,
  onCompletedAttempt,
  onQueued,
  onDirtyChange,
}: SpeakingDialogueWorkspaceProps) {
  useUiLanguage()
  const { colors } = useTheme()
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const vi = isVi
  const insets = useSafeAreaInsets()
  const queryClient = useQueryClient()
  const chatScrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null)
  const scenario: DialogueScenario | null =
    (exercise as any).dialogue_scenario || null
  const turns: DialogueTurn[] = useMemo(() => scenario?.turns || [], [scenario])
  const [selectedDifficulty, setSelectedDifficulty] =
    useState<DifficultyLevel>('MEDIUM')
  useEffect(() => {
    let active = true
    void getSavedSpeakingTimeModePreference().then((saved) => {
      if (active) setSelectedDifficulty(saved)
    })
    return () => {
      active = false
    }
  }, [])
  const session = useSpeakingSession(exercise._id, selectedDifficulty)
  const policy = session.policy ?? resolveSpeakingPolicy(exercise as any, selectedDifficulty)
  const maxResponseSeconds = policy.response_time_seconds
  const takeIds = useRef<Record<number, string>>({})
  const turnStartedAt = useRef(0)
  const submittedRef = useRef(false)
  const [isStarted, setIsStarted] = useState(false)
  const [isCompleted, setIsCompleted] = useState(false)
  const [returningToSummary, setReturningToSummary] = useState(false)
  const [currentTurnIndex, setCurrentTurnIndex] = useState(0)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [turnRecordingDuration, setTurnRecordingDuration] = useState(0)
  const botFinishedTimestamp = useRef(0)
  const [isRecordingTurn, setIsRecordingTurn] = useState(false)
  const [currentTurnRecordedUri, setCurrentTurnRecordedUri] = useState<
    string | null
  >(null)
  const [isEvaluating, setIsEvaluating] = useState(false)
  const [gradingStatusText, setGradingStatusText] = useState('')
  const [completedAttempt, setCompletedAttempt] = useState<SpeakingAttempt | null>(null)
  const [loadingBotReplayTurn, setLoadingBotReplayTurn] = useState<number | null>(null)
  const botAudioCacheRef = useRef<Record<number, string>>({})
  const isDirty = (isStarted && !isCompleted) || isEvaluating
  useEffect(() => {
    onDirtyChange?.(isDirty)
  }, [isDirty, onDirtyChange])
  useEffect(() => {
    return () => {
      onDirtyChange?.(false)
    }
  }, [onDirtyChange])
  const [assessmentResult, setAssessmentResult] =
    useState<SpeechAssessmentResult | null>(null)
  const reviewState = usePracticeReview(
    'SPEAKING',
    assessmentResult?.submission_id,
    Number.isFinite(assessmentResult?.overall_score),
  )
  const [turnResults, setTurnResults] = useState<
    Record<number, DialogueTurnAttemptResult>
  >({})
  const [turnAudioUris, setTurnAudioUris] = useState<Record<number, string>>({})
  const gradingRequestId = useRef<string | null>(null)
  useEffect(() => {
    gradingRequestId.current = null
  }, [turnAudioUris, selectedDifficulty])
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY)
  useEffect(() => () => { void recorder.stop().catch(() => {}) }, [recorder])
  const userAudio = useDialogueAudioPlayer()
  const userPlaybackStatus = {
    ...userAudio.status,
    playing:
      userAudio.status.playing && userAudio.source === currentTurnRecordedUri,
  }
  const activeTurn: DialogueTurn | undefined = turns[currentTurnIndex]
  const botAudio = useSpeakingDialogueAudio(
    activeTurn,
    isStarted && !isCompleted && activeTurn?.speaker === 'AI',
    () => {
      botFinishedTimestamp.current = Date.now()
    },
  )
  const recordingAction = useRef(false)
  const stopUserAudio = userAudio.stop
  useEffect(() => {
    stopUserAudio()
  }, [currentTurnIndex, isStarted, stopUserAudio])
  useEffect(() => {
    if (userAudio.status.error)
      showToast({
        type: 'error',
        message: isVi
          ? 'Không thể nghe lại bản ghi âm. Vui lòng thu âm lại.'
          : 'Could not replay your recording. Please record again.',
      })
  }, [userAudio.status.error, isVi])
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>
    if (isStarted && !isCompleted) {
      interval = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1)
      }, 1000)
    }
    return () => {
      if (interval) clearInterval(interval)
    }
  }, [isStarted, isCompleted])
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>
    if (isRecordingTurn) {
      interval = setInterval(() => {
        setTurnRecordingDuration((prev) => prev + 1)
      }, 1000)
    }
    return () => {
      if (interval) clearInterval(interval)
    }
  }, [isRecordingTurn])
  useEffect(() => {
    if (activeTurn && activeTurn.speaker === 'AI') {
      botFinishedTimestamp.current = Date.now()
    }
  }, [currentTurnIndex, activeTurn])
  const startRecordingTurn = async () => {
    if (recordingAction.current || isRecordingTurn) return
    recordingAction.current = true
    try {
      userAudio.stop()
      botAudio.stop()
      const turnNumber = activeTurn?.turn_number ?? 0
      try {
        await session.ensure()
      } catch (error) {
        showToast({
          type: 'error',
          message:
            error instanceof Error ? error.message : tUi('Chưa mở được phiên luyện nói. Hãy thử lại.'),
        })
        return
      }
      const limits = session.getPolicy() ?? policy
      if ((session.counts[`turn_${turnNumber}`] || 0) >= limits.max_record_attempts) {
        showToast({
          type: 'error',
          message: tUi('Bạn đã dùng hết số lần thu âm cho lượt này.'),
        })
        return
      }
      const permission = await requestRecordingPermissionsAsync()
      if (!permission.granted) {
        showToast({
          type: 'error',
          message: isVi
            ? 'Vui lòng cấp quyền micro để ghi âm giọng nói của bạn.'
            : 'Please grant microphone permission to record your voice.',
        })
        return
      }
      await setDialogueAudioMode(true)
      await recorder.prepareToRecordAsync()
      recorder.record()
      turnStartedAt.current = Date.now()

      setIsRecordingTurn(true)
      setTurnRecordingDuration(0)
      setCurrentTurnRecordedUri(null)
    } catch {
      await setDialogueAudioMode(false).catch(() => undefined)
      showToast({
        type: 'error',
        message: isVi
          ? 'Không thể bắt đầu ghi âm. Vui lòng thử lại.'
          : 'Could not start recording. Please try again.',
      })
    } finally {
      recordingAction.current = false
    }
  }
  const stopRecordingTurn = async () => {
    if (recordingAction.current) return
    recordingAction.current = true
    try {
      setIsRecordingTurn(false)
      await recorder.stop()
      const uri = recorder.uri
      await setDialogueAudioMode(false)
      if (!uri) throw new Error('Recording URI is missing')
      const limits = session.getPolicy() ?? policy
      const measuredSeconds = Math.min(
        Math.max(0, Math.round((Date.now() - turnStartedAt.current) / 1000)),
        limits.response_time_seconds,
      )
      if (activeTurn) {
        try {
          const take = await session.reserve(activeTurn.turn_number)
          takeIds.current[activeTurn.turn_number] = take.recording_take_id
        } catch (error) {
          showToast({
            type: 'error',
            message:
              error instanceof Error
                ? error.message
                : tUi('Không xin được lượt thu âm. Bản ghi chưa được giữ.'),
          })
          return
        }
      }
      setCurrentTurnRecordedUri(uri)
      const now = Date.now()
      const latencySeconds = Math.max(
        0,
        Math.round(((now - botFinishedTimestamp.current) / 1000) * 10) / 10,
      )
      if (activeTurn) {
        const turnResult: DialogueTurnAttemptResult = {
          turn_number: activeTurn.turn_number,
          audio_url: uri || undefined,
          response_latency_seconds: latencySeconds,
          speaking_duration_seconds: measuredSeconds,
          goal_accomplished: 'YES',
        }
        setTurnResults((prev) => ({ ...prev, [currentTurnIndex]: turnResult }))
        if (uri) {
          setTurnAudioUris((prev) => ({ ...prev, [currentTurnIndex]: uri }))
        }
      }
    } catch {
      showToast({
        type: 'error',
        message: isVi
          ? 'Không thể lưu bản ghi âm. Vui lòng thu âm lại.'
          : 'Could not save the recording. Please record again.',
      })
    } finally {
      setIsRecordingTurn(false)
      recordingAction.current = false
      await setDialogueAudioMode(false).catch(() => undefined)
    }
  }
  // Tự dừng khi hết thời gian trả lời của lượt (server từ chối bản thu dài hơn giới hạn)
  const autoStopRef = useRef(stopRecordingTurn)
  autoStopRef.current = stopRecordingTurn
  useEffect(() => {
    if (isRecordingTurn && turnRecordingDuration >= policy.response_time_seconds) {
      void autoStopRef.current()
    }
  }, [isRecordingTurn, turnRecordingDuration, policy.response_time_seconds])
  // Auto-scroll chat stream to bottom whenever turn changes or recording finishes
  useEffect(() => {
    if (!isStarted || isCompleted) return
    const timer = setTimeout(() => {
      chatScrollRef.current?.scrollToEnd({ animated: true })
    }, 80)
    return () => clearTimeout(timer)
  }, [isStarted, isCompleted, currentTurnIndex, currentTurnRecordedUri])

  const handleStartConversation = async () => {
    if (submittedRef.current) {
      session.reset()
      submittedRef.current = false
      takeIds.current = {}
    }
    try {
      await session.ensure()
    } catch (error) {
      showToast({
        type: 'error',
        message:
          error instanceof Error ? error.message : tUi('Chưa mở được phiên luyện nói. Hãy thử lại.'),
      })
      return
    }
    saveSpeakingTimeModePreference(selectedDifficulty)
    setReturningToSummary(false)
    setIsStarted(true)
  }
  const handleProceedNextTurn = () => {
    userAudio.stop()
    botAudio.stop()

    if (returningToSummary) {
      setReturningToSummary(false)
      setIsCompleted(true)
      return
    }

    if (currentTurnIndex + 1 < turns.length) {
      setCurrentTurnIndex((prev) => prev + 1)
      setCurrentTurnRecordedUri(null)
      setTurnRecordingDuration(0)
      botFinishedTimestamp.current = Date.now()
    } else {
      setIsCompleted(true)
    }
  }
  const handleRetakeSingleTurn = (turnIdx: number) => {
    const turn = turns[turnIdx]
    if (!turn || turn.speaker !== 'USER' || assessmentResult) return
    const used = session.counts[`turn_${turn.turn_number}`] || 0
    if (used >= policy.max_record_attempts) {
      showToast({
        type: 'error',
        message: vi
          ? 'Bạn đã dùng hết số lần thu âm cho lượt này.'
          : 'You have used all recording takes for this turn.',
      })
      return
    }
    userAudio.stop()
    botAudio.stop()
    setReturningToSummary(true)
    setIsCompleted(false)
    setCurrentTurnIndex(turnIdx)
    setCurrentTurnRecordedUri(turnAudioUris[turnIdx] || null)
    setTurnRecordingDuration(0)
    botFinishedTimestamp.current = Date.now()
  }
  const handleToggleReplayTurnAudio = async (uri: string) => {
    if (isRecordingTurn || recordingAction.current) return
    botAudio.stop()
    if (userAudio.source === uri && userAudio.status.playing) userAudio.stop()
    else await userAudio.play(uri)
  }
  const handleReplayBotTurn = async (turn: DialogueTurn) => {
    if (isRecordingTurn || recordingAction.current || loadingBotReplayTurn === turn.turn_number) return
    botAudio.stop()
    const cached = botAudioCacheRef.current[turn.turn_number]
    if (cached) {
      if (userAudio.source === cached && userAudio.status.playing) {
        userAudio.stop()
      } else {
        await userAudio.play(cached)
      }
      return
    }
    setLoadingBotReplayTurn(turn.turn_number)
    try {
      const uri = await resolveDialogueAudio(turn)
      botAudioCacheRef.current[turn.turn_number] = uri
      await userAudio.play(uri)
    } catch {
      showToast({
        type: 'error',
        message: vi ? 'Không thể phát lại giọng AI.' : 'Could not replay AI audio.',
      })
    } finally {
      setLoadingBotReplayTurn(null)
    }
  }

  const handleEvaluateWholeDialogue = async () => {
    const userTurns = turns.filter((t) => t.speaker === 'USER')
    const missingTake = userTurns.find(
      (t) => !takeIds.current[t.turn_number] || !turnAudioUris[turns.indexOf(t)],
    )
    if (missingTake) {
      showToast({
        type: 'error',
        message: tUi('Còn lượt thoại chưa có bản thu hợp lệ. Hãy thu âm lại lượt đó.'),
      })
      return
    }
    userAudio.stop()
    botAudio.stop()
    setIsEvaluating(true)
    setGradingStatusText(
      vi
        ? 'Đang tải các lượt ghi âm hội thoại lên hệ thống...'
        : 'Uploading dialogue turns for evaluation...',
    )
    try {
      const dialogueTurnsResults = await Promise.all(
        userTurns.map(async (t) => {
          const turnIdx = turns.indexOf(t)
          const audio = await audioFromUri(turnAudioUris[turnIdx])
          const turnRes = turnResults[turnIdx] || {}
          return {
            turn_number: t.turn_number,
            speaker: 'USER',
            text: t.text_en,
            ...audio,
            recording_take_id: takeIds.current[t.turn_number],
            speaking_duration_seconds: turnRes.speaking_duration_seconds ?? 0,
            response_latency_seconds: turnRes.response_latency_seconds ?? 0,
          }
        }),
      )

      const first = dialogueTurnsResults[0]
      const zeroTurn = dialogueTurnsResults.find((t) => t.turn_number === 0)
      const sessionId = await session.ensure()

      const res = await practiceService.submitSpeakingAttempt(
        {
          request_id:
            gradingRequestId.current || (gradingRequestId.current = randomUUID()),
          exercise_id: exercise._id,
          recording_session_id: sessionId,
          ...(zeroTurn ? { recording_take_id: zeroTurn.recording_take_id } : {}),
          audio_data: first?.audio_data || '',
          mime_type: first?.mime_type,
          recording_duration_seconds: dialogueTurnsResults.reduce(
            (sum, t) => sum + (t.speaking_duration_seconds || 0),
            0,
          ),
          difficulty_chosen: selectedDifficulty,
          dialogue_turns_results: dialogueTurnsResults,
        },
        (progress) => {
          const completed = Number(progress?.completed_turns ?? progress?.completed ?? 0)
          const pending = Number(progress?.pending_turns ?? progress?.pending ?? 0)
          if (completed > 0 || pending > 0) {
            setGradingStatusText(
              vi
                ? `Đang chấm từng lượt hội thoại (${completed}/${completed + pending})...`
                : `Grading dialogue turns (${completed}/${completed + pending})...`,
            )
          } else {
            setGradingStatusText(
              vi
                ? 'AI & Azure Speech đang đánh giá toàn bộ cuộc hội thoại...'
                : 'AI & Azure Speech are evaluating your dialogue...',
            )
          }
        },
      )

      if (
        ['PENDING', 'PROCESSING', 'FAILED'].includes(String((res as any)?.status)) &&
        (res as any)?.request_id
      ) {
        submittedRef.current = true
        showToast({
          type: (res as any).status === 'FAILED' ? 'error' : 'info',
          message:
            (res as any).status === 'FAILED'
              ? String(
                  (res as any).error ||
                    tUi('Bản thu đã lưu nhưng chưa chấm được. Xem lịch sử để thử lại.'),
                )
              : tUi('Đã lưu bài nói. Bạn có thể học tiếp; kết quả sẽ có trong Lịch sử khi chấm xong.'),
        })
        refreshAfterActivity(queryClient)
        void queryClient.invalidateQueries({ queryKey: ['practice-grading-jobs'] })
        void queryClient.invalidateQueries({ queryKey: ['speaking', 'cefr'] })
        void queryClient.invalidateQueries({ queryKey: ['practice', 'speaking'] })
        void queryClient.invalidateQueries({ queryKey: ['speaking', 'history'] })
        void queryClient.invalidateQueries({ queryKey: ['practice-dashboard'] })
        void queryClient.invalidateQueries({ queryKey: ['practice-calendar'] })
        void queryClient.invalidateQueries({ queryKey: ['practice-analytics'] })
        onSuccess?.()
        onQueued?.()
        return
      }

      const attempt = (res as any)?.attempt || res
      const analysis = (res as any)?.analysis
      if (
        attempt.status !== 'COMPLETED' ||
        typeof attempt.overall_score !== 'number'
      )
        throw new Error(
          isVi
            ? 'Chưa nhận được kết quả Speaking hợp lệ; chưa ghi nhận điểm.'
            : 'No valid Speaking result received; score was not recorded.',
        )
      submittedRef.current = true
      const normalizedAttempt: SpeakingAttempt = {
        ...attempt,
        id: String(attempt.id || attempt._id || ''),
      }
      setCompletedAttempt(normalizedAttempt)

      setAssessmentResult({
        submission_id: normalizedAttempt.id,
        overall_score: attempt.overall_score ?? null,
        pronunciation_score: attempt.pronunciation_score ?? null,
        fluency_score: attempt.fluency_score ?? null,
        grammar_score: attempt.grammar_score ?? null,
        vocabulary_score: attempt.vocabulary_score ?? null,
        feedback_vi:
          attempt.ai_evaluation?.overall_feedback ||
          analysis?.pedagogical_feedback?.actionable_tips?.[0] ||
          (isVi ? 'Xem nhận xét chi tiết từ AI.' : 'See detailed AI feedback.'),
        context_evaluation: analysis?.context_evaluation,
        grammar_target_evaluation: analysis?.grammar_target_evaluation || [],
        phoneme_errors: analysis?.pronunciation_analysis?.phoneme_errors || [],
      } as any)
      refreshAfterActivity(queryClient)
      void queryClient.invalidateQueries({ queryKey: ['practice-grading-jobs'] })
      void queryClient.invalidateQueries({ queryKey: ['speaking', 'cefr'] })
      void queryClient.invalidateQueries({ queryKey: ['practice', 'speaking'] })
      void queryClient.invalidateQueries({ queryKey: ['speaking', 'history'] })
      void queryClient.invalidateQueries({ queryKey: ['practice-dashboard'] })
      void queryClient.invalidateQueries({ queryKey: ['practice-calendar'] })
      void queryClient.invalidateQueries({ queryKey: ['practice-analytics'] })
      onSuccess?.()
      onCompletedAttempt?.(normalizedAttempt)
    } catch (err) {
      console.warn('Dialogue evaluation failed:', err)
      showToast({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : isVi
              ? 'Chưa chấm được bài nói. Bản ghi âm vẫn được giữ để thử lại; chưa ghi nhận điểm.'
              : 'Could not grade your speaking attempt. Your recording is kept for retry; no score was recorded.',
      })
    } finally {
      setIsEvaluating(false)
      setGradingStatusText('')
    }
  }

  const formatSecs = (secs: number) => {
    const mins = Math.floor(secs / 60)
    const s = secs % 60
    return `${mins}:${s < 10 ? '0' : ''}${s}`
  }
  const avgLatency = useMemo(() => {
    const results = Object.values(turnResults)
    if (results.length === 0) return 0
    const totalLatency = results.reduce(
      (sum, r) => sum + (r.response_latency_seconds || 0),
      0,
    )
    return Math.round((totalLatency / results.length) * 10) / 10
  }, [turnResults])
  if (!isStarted) {
    return (
      <ScrollView
        className="flex-1"
        contentContainerClassName="p-4 pb-20"
        showsVerticalScrollIndicator={false}
      >
        <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center gap-1.5 bg-aiSoft px-2.5 py-1 rounded-xl border border-ai/25">
              <Sparkles size={13} color={colors.ai} />
              <Text className="text-xs font-black text-ai uppercase tracking-wider">
                {vi ? 'Hội Thoại Theo Vai (Role-Play)' : 'Role-Play Dialogue'}
              </Text>
            </View>
            <View className="bg-surfaceSubtle px-2 py-0.5 rounded-lg border border-border/60">
              <Text className="text-[10px] font-bold text-textTertiary">
                {isVi ? `${turns.length} Lượt Thoại` : `${turns.length} Turns`}
              </Text>
            </View>
          </View>

          <Text className="text-lg font-black text-textPrimary leading-7 mb-2">
            {isVi ? exercise.title_vi || exercise.title : exercise.title || exercise.title_vi}
          </Text>
          <View className="bg-surfaceSubtle p-3.5 rounded-2xl border border-border/60 mb-3.5">
            <Text className="text-[10px] font-bold text-textTertiary uppercase mb-1">
              {isVi ? 'Bối cảnh tình huống (Setting):' : 'Scenario Setting:'}
            </Text>
            <Text className="text-xs text-textPrimary font-semibold leading-5">
              {isVi
                ? scenario?.setting_vi ||
                  scenario?.setting ||
                  exercise.description_vi ||
                  exercise.description ||
                  'Cuộc trò chuyện thực tế tại nơi làm việc.'
                : scenario?.setting ||
                  exercise.description ||
                  scenario?.setting_vi ||
                  exercise.description_vi ||
                  'A real-life workplace conversation.'}
            </Text>
          </View>
          <View className="flex-row gap-3 mb-4">
            <View className="flex-1 bg-primarySoft p-3 rounded-2xl border border-primary/20">
              <View className="flex-row items-center gap-1.5 mb-1">
                <Users size={13} color={colors.primary} />
                <Text className="text-[10px] font-black text-primary uppercase">
                  {isVi ? 'Vai của bạn' : 'Your Role'}
                </Text>
              </View>
              <Text className="text-xs font-bold text-textPrimary leading-5">
                {scenario?.user_role || (isVi ? 'Khách hàng / Học viên' : 'Customer / Learner')}
              </Text>
            </View>

            <View className="flex-1 bg-aiSoft p-3 rounded-2xl border border-ai/25">
              <View className="flex-row items-center gap-1.5 mb-1">
                <Sparkles size={13} color={colors.ai} />
                <Text className="text-[10px] font-black text-ai uppercase">
                  {vi ? 'Đối tác AI' : 'AI Partner'}
                </Text>
              </View>
              <Text className="text-xs font-bold text-textPrimary leading-5">
                {scenario?.ai_role || (vi ? 'Nhân viên lễ tân / Đồng nghiệp' : 'Receptionist / Colleague')}
              </Text>
            </View>
          </View>
          {scenario?.overall_goals_vi &&
            scenario.overall_goals_vi.length > 0 && (
              <View className="mb-4">
                <Text className="text-xs font-black text-textPrimary mb-2">
                  {isVi ? 'Mục Tiêu Bạn Cần Đạt Được:' : 'Your Goals:'}
                </Text>
                <View className="gap-1.5">
                  {scenario.overall_goals_vi.map((goal, idx) => (
                    <View key={idx} className="flex-row items-center gap-2">
                      <View className="w-4 h-4 rounded-full bg-successSoft items-center justify-center">
                        <Check size={10} color={colors.success} />
                      </View>
                      <Text className="text-xs text-textSecondary flex-1 leading-5">
                        {goal}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            )}
          <View className="pt-3 border-t border-border/60 mb-4">
            <Text className="text-xs font-black text-textPrimary mb-2">
              {isVi ? 'Chế Độ Hỗ Trợ (Scaffolding):' : 'Scaffolding Mode:'}
            </Text>
            <View className="flex-row gap-2">
              {[
                { id: 'EASY', label: isVi ? 'Dễ (Có gợi ý câu)' : 'Easy (Sentence hints)' },
                { id: 'MEDIUM', label: isVi ? 'Vừa (Từ khóa gợi ý)' : 'Medium (Keywords)' },
                { id: 'HARD', label: isVi ? 'Khó (Tự phản xạ)' : 'Hard (No hints)' },
              ].map((lvl) => {
                const isSelected = selectedDifficulty === lvl.id
                return (
                  <TouchableOpacity
                    key={lvl.id}
                    className={`flex-1 py-2 rounded-xl items-center border ${
                      isSelected
                        ? 'bg-primary border-primary'
                        : 'bg-surfaceSubtle border-border/60'
                    }`}
                    onPress={() =>
                      setSelectedDifficulty(lvl.id as DifficultyLevel)
                    }
                    activeOpacity={0.8}
                  >
                    <Text
                      className={`text-[11px] font-bold ${
                        isSelected ? 'text-white' : 'text-textSecondary'
                      }`}
                    >
                      {lvl.label}
                    </Text>
                  </TouchableOpacity>
                )
              })}
            </View>
          </View>
          <TouchableOpacity
            className="flex-row items-center justify-center bg-primary py-3.5 rounded-2xl shadow-sm gap-2"
            onPress={() => void handleStartConversation()}
            activeOpacity={0.85}
          >
            <Play size={16} color="#ffffff" fill="#ffffff" />
            <Text className="text-xs font-black text-primaryForeground uppercase tracking-wider">
              {isVi ? 'Bắt Đầu Cuộc Hội Thoại' : 'Start Conversation'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    )
  }
  if (isCompleted) {
    return (
      <ScrollView
        className="flex-1"
        contentContainerClassName="p-4 pb-20"
        showsVerticalScrollIndicator={false}
      >
        <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
          <View className="items-center py-2 mb-4">
            <View className="w-16 h-16 rounded-3xl bg-successSoft items-center justify-center mb-3 border border-success/25">
              <Award size={32} color={colors.success} />
            </View>
            <Text className="text-lg font-black text-textPrimary mb-1 text-center">
              {vi
                ? 'Tuyệt Vời! Đã Hoàn Thành Cuộc Hội Thoại'
                : 'Great Job! Dialogue Completed'}
            </Text>
            <Text className="text-xs text-textSecondary text-center max-w-[280px] leading-5">
              {vi
                ? `Bạn đã hoàn tất toàn bộ ${turns.length} lượt thoại. Bạn có thể nghe lại, thu lại từng lượt hoặc gửi AI chấm điểm.`
                : `You completed all ${turns.length} turns. Review, retake any turn, or submit for AI grading.`}
            </Text>
          </View>
          <View className="flex-row justify-around py-3 bg-surfaceSubtle rounded-2xl border border-border/60 mb-4">
            <View className="items-center">
              <Text
                style={{ fontVariant: ['tabular-nums'] }}
                className="text-xl font-black text-primary"
              >
                {formatSecs(elapsedSeconds)}
              </Text>
              <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                {vi ? 'Tổng thời gian' : 'Total time'}
              </Text>
            </View>
            <View className="w-[1px] bg-border" />
            <View className="items-center">
              <Text
                style={{ fontVariant: ['tabular-nums'] }}
                className="text-xl font-black text-success"
              >
                {avgLatency}s
              </Text>
              <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                {vi ? 'Độ trễ phản xạ' : 'Avg latency'}
              </Text>
            </View>
            <View className="w-[1px] bg-border" />
            <View className="items-center">
              <Text
                style={{ fontVariant: ['tabular-nums'] }}
                className="text-xl font-black text-primary"
              >
                {turns.length}/{turns.length}
              </Text>
              <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                {vi ? 'Lượt hoàn thành' : 'Turns done'}
              </Text>
            </View>
          </View>

          {isEvaluating ? (
            <View className="rounded-2xl border border-primary/25 bg-primarySoft p-4 items-center gap-2 mb-4">
              <ActivityIndicator size="small" color={colors.primary} />
              <Text className="text-xs font-extrabold text-primary text-center">
                {gradingStatusText ||
                  (vi
                    ? 'Đang chấm điểm cuộc hội thoại...'
                    : 'Grading your dialogue...')}
              </Text>
            </View>
          ) : null}

          {!assessmentResult && !isEvaluating ? (
            <TouchableOpacity
              className="flex-row items-center justify-center bg-primary py-3.5 rounded-2xl shadow-sm mb-4 gap-2"
              onPress={handleEvaluateWholeDialogue}
              disabled={isEvaluating}
              activeOpacity={0.85}
            >
              <Sparkles size={16} color={colors.primaryForeground} />
              <Text className="text-xs font-black text-primaryForeground uppercase tracking-wider">
                {vi
                  ? 'Nhận Nhận Xét & Chấm Điểm AI'
                  : 'Submit for AI Evaluation'}
              </Text>
            </TouchableOpacity>
          ) : null}

          {assessmentResult ? <PracticeReviewPanel state={reviewState} /> : null}
          {assessmentResult ? (
            <View className="bg-surfaceSubtle p-4 rounded-2xl border border-border/60 mb-4 gap-3">
              <View className="flex-row justify-around pb-3 border-b border-border/50">
                <View className="items-center">
                  <Text className="text-2xl font-black text-primary">
                    {reviewState.query.data?.overall_score ??
                      assessmentResult.overall_score ??
                      '—'}
                  </Text>
                  <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                    {vi ? 'Điểm tổng' : 'Overall'}
                  </Text>
                </View>
                <View className="w-[1px] bg-border" />
                <View className="items-center">
                  <Text className="text-2xl font-black text-textPrimary">
                    {assessmentResult.pronunciation_score ?? '—'}
                  </Text>
                  <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                    {vi ? 'Phát âm' : 'Pronunciation'}
                  </Text>
                </View>
                <View className="w-[1px] bg-border" />
                <View className="items-center">
                  <Text className="text-2xl font-black text-textPrimary">
                    {assessmentResult.fluency_score ?? '—'}
                  </Text>
                  <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                    {vi ? 'Độ trôi chảy' : 'Fluency'}
                  </Text>
                </View>
              </View>

              {completedAttempt && onCompletedAttempt ? (
                <TouchableOpacity
                  className="flex-row items-center justify-center bg-primary py-3 rounded-xl gap-1.5"
                  onPress={() => onCompletedAttempt(completedAttempt)}
                  activeOpacity={0.85}
                >
                  <Text className="text-xs font-bold text-primaryForeground">
                    {vi ? 'Xem báo cáo chi tiết đầy đủ' : 'Open full detailed report'}
                  </Text>
                  <ChevronRight size={14} color={colors.primaryForeground} />
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}

          <Text className="text-xs font-black text-textPrimary mb-2.5">
            {vi ? 'Xem Lại Lịch Sử Đối Thoại:' : 'Review Dialogue Turns:'}
          </Text>
          <View className="gap-2 mb-4">
            {turns.map((t, idx) => {
              const isUser = t.speaker === 'USER'
              const userUri = turnAudioUris[idx]
              const turnRes = turnResults[idx]
              const userTranscript = turnRes?.user_transcription?.trim()
              const turnDur = turnRes?.speaking_duration_seconds
              const usedTakes = session.counts[`turn_${t.turn_number}`] || 0
              const canRetakeTurn =
                isUser &&
                !assessmentResult &&
                !isEvaluating &&
                usedTakes < policy.max_record_attempts
              const isUserPlaying = Boolean(
                userUri && userAudio.source === userUri && userAudio.status.playing,
              )
              const cachedBotUri = botAudioCacheRef.current[t.turn_number]
              const isBotPlaying = Boolean(
                cachedBotUri &&
                  userAudio.source === cachedBotUri &&
                  userAudio.status.playing,
              )

              return (
                <View
                  key={idx}
                  className={`p-3 rounded-2xl border gap-2 ${
                    isUser
                      ? 'bg-primarySoft border-primary/20'
                      : 'bg-surfaceSubtle border-border/60'
                  }`}
                >
                  <View className="flex-row items-center justify-between gap-2">
                    <Text
                      className={`text-[10px] font-black uppercase ${
                        isUser ? 'text-primary' : 'text-ai'
                      }`}
                    >
                      {isUser
                        ? vi
                          ? `Bạn · Lượt ${t.turn_number}`
                          : `You · Turn ${t.turn_number}`
                        : `${t.speaker_name || 'AI Assistant'} · ${vi ? 'Lượt' : 'Turn'} ${t.turn_number}`}
                    </Text>
                    <View className="flex-row items-center gap-1.5">
                      {isUser && userUri ? (
                        <TouchableOpacity
                          onPress={() => void handleToggleReplayTurnAudio(userUri)}
                          className="flex-row items-center gap-1 bg-surface px-2.5 py-1 rounded-lg border border-border/70"
                        >
                          {isUserPlaying ? (
                            <Pause size={10} color={colors.primary} />
                          ) : (
                            <Play size={10} color={colors.primary} />
                          )}
                          <Text className="text-[10px] font-bold text-primary">
                            {isUserPlaying
                              ? vi
                                ? 'Dừng'
                                : 'Stop'
                              : vi
                                ? 'Nghe lại'
                                : 'Replay'}
                          </Text>
                        </TouchableOpacity>
                      ) : null}
                      {canRetakeTurn ? (
                        <TouchableOpacity
                          onPress={() => handleRetakeSingleTurn(idx)}
                          className="flex-row items-center gap-1 bg-surface px-2.5 py-1 rounded-lg border border-primary/30"
                        >
                          <RotateCcw size={10} color={colors.primary} />
                          <Text className="text-[10px] font-bold text-primary">
                            {vi ? 'Thu lại' : 'Retake'}
                          </Text>
                        </TouchableOpacity>
                      ) : null}
                      {!isUser ? (
                        <TouchableOpacity
                          disabled={loadingBotReplayTurn === t.turn_number}
                          onPress={() => void handleReplayBotTurn(t)}
                          className="flex-row items-center gap-1 bg-surface px-2.5 py-1 rounded-lg border border-border/70"
                        >
                          {loadingBotReplayTurn === t.turn_number ? (
                            <ActivityIndicator size="small" color={colors.ai} />
                          ) : isBotPlaying ? (
                            <Pause size={10} color={colors.ai} />
                          ) : (
                            <Volume2 size={10} color={colors.ai} />
                          )}
                          <Text className="text-[10px] font-bold text-ai">
                            {isBotPlaying
                              ? vi
                                ? 'Dừng'
                                : 'Stop'
                              : vi
                                ? 'Nghe AI'
                                : 'Play AI'}
                          </Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  </View>

                  {isUser ? (
                    userTranscript ? (
                      <Text className="text-xs font-semibold text-textPrimary leading-5">
                        "{userTranscript}"
                      </Text>
                    ) : (
                      <View className="flex-row items-center gap-1.5 self-start bg-surface px-2.5 py-1 rounded-xl border border-primary/20">
                        <Mic size={11} color={colors.primary} />
                        <Text className="text-xs font-bold text-primary">
                          {vi
                            ? `Đã ghi âm lượt ${t.turn_number}`
                            : `Recorded turn ${t.turn_number}`}
                          {typeof turnDur === 'number' && turnDur > 0
                            ? ` · ${turnDur}s`
                            : ''}
                        </Text>
                      </View>
                    )
                  ) : (
                    <View className="gap-1">
                      <Text className="text-xs font-semibold text-textPrimary leading-5">
                        {t.text_en}
                      </Text>
                      {t.text_vi ? (
                        <Text className="text-[11px] text-textSecondary leading-4">
                          {t.text_vi}
                        </Text>
                      ) : null}
                    </View>
                  )}
                </View>
              )
            })}
          </View>
          <TouchableOpacity
            className="flex-row items-center justify-center bg-surfaceSubtle py-3 rounded-2xl border border-border/80 gap-1.5"
            onPress={() => {
              session.reset()
              submittedRef.current = false
              takeIds.current = {}
              setIsStarted(false)
              setIsCompleted(false)
              setReturningToSummary(false)
              setAssessmentResult(null)
              setCompletedAttempt(null)
              setCurrentTurnIndex(0)
              setTurnResults({})
              setTurnAudioUris({})
              setElapsedSeconds(0)
            }}
            activeOpacity={0.8}
          >
            <RotateCcw size={14} color={colors.textSecondary} />
            <Text className="text-xs font-bold text-textSecondary">
              {vi ? 'Luyện Lại Cuộc Hội Thoại' : 'Restart Dialogue'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    )
  }
  const isUserTurn = activeTurn?.speaker === 'USER'
  const userGuidance = activeTurn?.user_guidance
  const remainingSeconds = Math.max(0, maxResponseSeconds - turnRecordingDuration)
  const activeTurnTakesUsed = activeTurn
    ? session.counts[`turn_${activeTurn.turn_number}`] || 0
    : 0
  const activeTurnTakesExhausted =
    activeTurnTakesUsed >= policy.max_record_attempts

  return (
    <View className="flex-1 bg-background">
      {/* Header tiến trình lượt thoại */}
      <View className="flex-row items-center justify-between px-4 py-2.5 bg-surface border-b border-border/60">
        <View className="flex-row items-center gap-2">
          <View className="bg-primary/10 px-2.5 py-1 rounded-xl border border-primary/20">
            <Text className="text-xs font-black text-primary">
              {vi ? 'Lượt' : 'Turn'} {currentTurnIndex + 1}/{turns.length}
            </Text>
          </View>
          <Text className="text-xs font-bold text-textSecondary">
            {returningToSummary
              ? vi
                ? 'Thu lại lượt này'
                : 'Retaking turn'
              : isUserTurn
                ? vi
                  ? 'Lượt của bạn'
                  : 'Your turn'
                : vi
                  ? 'Lượt của AI'
                  : 'AI turn'}
          </Text>
        </View>

        <View className="flex-row items-center gap-1 bg-surfaceSubtle px-2.5 py-1 rounded-xl border border-border/60">
          <Clock size={12} color={colors.textTertiary} />
          <Text
            style={{ fontVariant: ['tabular-nums'] }}
            className="text-xs font-bold text-textPrimary"
          >
            {formatSecs(elapsedSeconds)}
          </Text>
        </View>
      </View>

      {/* Luồng hội thoại có thể cuộn (auto-scroll xuống cuối khi chuyển lượt) */}
      <ScrollView
        ref={chatScrollRef}
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: 24, gap: 12 }}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => {
          chatScrollRef.current?.scrollToEnd({ animated: true })
        }}
      >
        {turns.slice(0, currentTurnIndex).map((t, idx) => {
          const isUser = t.speaker === 'USER'
          const userAudioUri = turnAudioUris[idx]
          const turnRes = turnResults[idx]
          const userTranscript = turnRes?.user_transcription?.trim()
          const turnDur = turnRes?.speaking_duration_seconds
          const isUserPlaying = Boolean(
            userAudioUri &&
              userAudio.source === userAudioUri &&
              userAudio.status.playing,
          )
          const cachedBotUri = botAudioCacheRef.current[t.turn_number]
          const isBotPlaying = Boolean(
            cachedBotUri &&
              userAudio.source === cachedBotUri &&
              userAudio.status.playing,
          )

          return (
            <View
              key={idx}
              className={`flex-row gap-2.5 ${
                isUser ? 'justify-end' : 'justify-start'
              }`}
            >
              {!isUser ? (
                <View className="w-8 h-8 rounded-full bg-aiSoft items-center justify-center mt-0.5 border border-ai/30">
                  <Sparkles size={14} color={colors.ai} />
                </View>
              ) : null}

              <View
                className={`max-w-[82%] p-3.5 rounded-3xl ${
                  isUser
                    ? 'bg-primary rounded-tr-sm shadow-xs'
                    : 'bg-surface rounded-tl-sm border border-border/80 shadow-xs'
                }`}
              >
                <Text
                  className={`text-xs font-bold mb-1 ${
                    isUser ? 'text-primaryForeground/80' : 'text-ai'
                  }`}
                >
                  {isUser
                    ? vi
                      ? 'Bạn'
                      : 'You'
                    : t.speaker_name || 'AI Assistant'}
                </Text>

                {isUser ? (
                  userTranscript ? (
                    <Text className="text-xs font-medium leading-5 text-primaryForeground">
                      "{userTranscript}"
                    </Text>
                  ) : (
                    <View className="flex-row items-center gap-1.5">
                      <Mic size={12} color={colors.primaryForeground} />
                      <Text className="text-xs font-bold text-primaryForeground">
                        {vi
                          ? `Đã ghi âm lượt ${t.turn_number}`
                          : `Recorded turn ${t.turn_number}`}
                        {typeof turnDur === 'number' && turnDur > 0
                          ? ` · ${turnDur}s`
                          : ''}
                      </Text>
                    </View>
                  )
                ) : (
                  <Text className="text-xs font-medium leading-5 text-textPrimary">
                    {t.text_en}
                  </Text>
                )}

                {isUser && userAudioUri ? (
                  <TouchableOpacity
                    onPress={() => void handleToggleReplayTurnAudio(userAudioUri)}
                    className="mt-2 self-start flex-row items-center gap-1 bg-white/20 px-2.5 py-1 rounded-lg"
                  >
                    {isUserPlaying ? (
                      <Pause size={10} color="#ffffff" />
                    ) : (
                      <Play size={10} color="#ffffff" />
                    )}
                    <Text className="text-[10px] font-bold text-white">
                      {isUserPlaying
                        ? vi
                          ? 'Dừng'
                          : 'Stop'
                        : vi
                          ? 'Nghe lại'
                          : 'Replay'}
                    </Text>
                  </TouchableOpacity>
                ) : null}

                {!isUser ? (
                  <TouchableOpacity
                    disabled={loadingBotReplayTurn === t.turn_number}
                    onPress={() => void handleReplayBotTurn(t)}
                    className="mt-2 self-start flex-row items-center gap-1 bg-aiSoft px-2.5 py-1 rounded-lg border border-ai/25"
                  >
                    {loadingBotReplayTurn === t.turn_number ? (
                      <ActivityIndicator size="small" color={colors.ai} />
                    ) : isBotPlaying ? (
                      <Pause size={10} color={colors.ai} />
                    ) : (
                      <Volume2 size={10} color={colors.ai} />
                    )}
                    <Text className="text-[10px] font-bold text-ai">
                      {isBotPlaying
                        ? vi
                          ? 'Dừng'
                          : 'Stop'
                        : vi
                          ? 'Nghe lại AI'
                          : 'Replay AI'}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          )
        })}

        {/* Thẻ lượt hiện tại (AI Prompt hoặc Mục tiêu + Gợi ý cho lượt của bạn) */}
        {activeTurn ? (
          <View className="bg-surface rounded-3xl p-4 border border-primary/30 shadow-sm">
            <View className="flex-row items-center justify-between mb-2.5 gap-2">
              <View className="flex-row items-center gap-1.5 flex-1">
                <View
                  className={`w-2 h-2 rounded-full ${
                    isUserTurn ? 'bg-primary' : 'bg-ai'
                  }`}
                />
                <Text
                  className={`text-xs font-black uppercase tracking-wider ${
                    isUserTurn ? 'text-primary' : 'text-ai'
                  }`}
                >
                  {isUserTurn
                    ? vi
                      ? 'Đến Lượt Bạn Phản Xạ'
                      : 'Your Turn to Respond'
                    : botAudio.status.playing
                      ? `${activeTurn.speaker_name || 'AI'} ${vi ? 'Đang Nói' : 'Speaking'}`
                      : `${vi ? 'Lượt của' : 'Turn:'} ${activeTurn.speaker_name || 'AI'}`}
                </Text>
              </View>
              {!isUserTurn ? (
                <TouchableOpacity
                  disabled={botAudio.loading}
                  onPress={() => {
                    userAudio.stop()
                    void botAudio.toggle()
                  }}
                  className="flex-row items-center gap-1 bg-aiSoft px-2.5 py-1 rounded-xl border border-ai/25"
                >
                  <Volume2 size={13} color={colors.ai} />
                  <Text className="text-[11px] font-bold text-ai">
                    {botAudio.loading
                      ? vi
                        ? 'Đang tải...'
                        : 'Loading...'
                      : botAudio.error
                        ? vi
                          ? 'Thử lại'
                          : 'Retry'
                        : botAudio.status.playing
                          ? vi
                            ? 'Tạm dừng'
                            : 'Pause'
                          : vi
                            ? 'Nghe AI'
                            : 'Play AI'}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {!isUserTurn && botAudio.error ? (
              <Text
                accessibilityRole="alert"
                className="mb-2.5 text-xs leading-5 text-error"
              >
                {vi
                  ? 'Chưa phát được giọng AI. Kiểm tra kết nối mạng rồi nhấn “Thử lại”.'
                  : 'Could not play AI voice. Check your connection and tap Retry.'}
              </Text>
            ) : null}

            {!isUserTurn ? (
              <View className="gap-1.5">
                <Text className="text-base font-black text-textPrimary leading-7">
                  "{activeTurn.text_en}"
                </Text>
                {activeTurn.text_vi ? (
                  <Text className="text-xs text-textSecondary leading-5">
                    {activeTurn.text_vi}
                  </Text>
                ) : null}
              </View>
            ) : (
              <View className="gap-3">
                <View className="bg-primarySoft p-3.5 rounded-2xl border border-primary/20">
                  <Text className="text-[10px] font-black text-primary uppercase mb-1">
                    {vi ? 'Mục tiêu lượt này:' : 'Goal for this turn:'}
                  </Text>
                  <Text className="text-xs font-bold text-textPrimary leading-5">
                    {userGuidance?.turn_goal_vi ||
                      userGuidance?.goal_vi ||
                      activeTurn.text_vi ||
                      (vi
                        ? 'Phản hồi lại câu hỏi của đối tác.'
                        : 'Respond naturally to your partner.')}
                  </Text>
                </View>

                {policy.show_hints ? (
                  <View className="gap-2">
                    {userGuidance?.expected_keywords &&
                    userGuidance.expected_keywords.length > 0 ? (
                      <View>
                        <Text className="text-[10px] font-bold text-textTertiary uppercase mb-1">
                          {vi ? 'Từ khóa nên dùng:' : 'Suggested keywords:'}
                        </Text>
                        <View className="flex-row flex-wrap gap-1.5">
                          {userGuidance.expected_keywords.map((kw, i) => (
                            <View
                              key={i}
                              className="bg-aiSoft px-2 py-0.5 rounded-lg border border-ai/25"
                            >
                              <Text className="text-[11px] font-bold text-ai">
                                {kw}
                              </Text>
                            </View>
                          ))}
                        </View>
                      </View>
                    ) : null}

                    {selectedDifficulty === 'EASY' ? (
                      <View className="bg-surfaceSubtle p-3 rounded-xl border border-border/60">
                        <Text className="text-[10px] font-bold text-textTertiary uppercase mb-1">
                          {vi ? 'Gợi ý mẫu câu:' : 'Sample phrasing:'}
                        </Text>
                        <Text className="text-xs text-textPrimary font-semibold leading-5">
                          {activeTurn.text_en}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                ) : null}
              </View>
            )}
          </View>
        ) : null}
      </ScrollView>

      {/* Thanh điều khiển ghim cố định ở đáy màn hình (luôn chạm được Mic mà không cần cuộn) */}
      {activeTurn ? (
        <View
          style={{
            paddingBottom: Math.max(insets.bottom, 12),
          }}
          className="bg-surface border-t border-border/80 px-4 pt-3 shadow-sm"
        >
          {!isUserTurn ? (
            <TouchableOpacity
              className="flex-row items-center justify-center bg-primary py-3.5 rounded-2xl shadow-sm gap-1.5"
              onPress={handleProceedNextTurn}
              activeOpacity={0.85}
            >
              <Text className="text-xs font-extrabold text-primaryForeground">
                {vi ? 'Tiếp tục sang lượt của bạn' : 'Continue to your turn'}
              </Text>
              <ArrowRight size={14} color={colors.primaryForeground} />
            </TouchableOpacity>
          ) : (
            <View className="gap-2.5">
              {/* Đồng hồ đếm ngược thời gian còn lại + thanh tiến trình khi đang thu */}
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-2">
                  {isRecordingTurn ? (
                    <View className="w-2 h-2 rounded-full bg-error" />
                  ) : null}
                  <Text
                    style={{ fontVariant: ['tabular-nums'] }}
                    className={`text-xs font-extrabold ${
                      isRecordingTurn
                        ? remainingSeconds <= 5
                          ? 'text-error'
                          : 'text-primary'
                        : 'text-textSecondary'
                    }`}
                  >
                    {isRecordingTurn
                      ? `${formatSecs(turnRecordingDuration)} / ${formatSecs(maxResponseSeconds)}`
                      : currentTurnRecordedUri
                        ? vi
                          ? 'Đã ghi âm xong lượt này'
                          : 'Turn recorded'
                        : vi
                          ? `Tối đa ${formatSecs(maxResponseSeconds)}`
                          : `Max ${formatSecs(maxResponseSeconds)}`}
                  </Text>
                </View>

                <Text
                  style={{ fontVariant: ['tabular-nums'] }}
                  className="text-[11px] font-bold text-textTertiary"
                >
                  {vi ? 'Lượt thu' : 'Takes'}: {activeTurnTakesUsed}/{policy.max_record_attempts}
                </Text>
              </View>

              {isRecordingTurn ? (
                <View className="w-full h-1.5 rounded-full bg-surfaceSubtle overflow-hidden">
                  <View
                    className="h-full bg-primary rounded-full"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(
                          0,
                          (turnRecordingDuration / Math.max(1, maxResponseSeconds)) * 100,
                        ),
                      )}%`,
                    }}
                  />
                </View>
              ) : null}

              <View className="flex-row items-center justify-between gap-2.5">
                {currentTurnRecordedUri && !isRecordingTurn ? (
                  <TouchableOpacity
                    className="flex-row items-center gap-1.5 bg-surfaceSubtle px-3 py-2.5 rounded-xl border border-border/80"
                    onPress={() =>
                      void handleToggleReplayTurnAudio(currentTurnRecordedUri)
                    }
                    activeOpacity={0.8}
                  >
                    {userPlaybackStatus.playing ? (
                      <Pause size={14} color={colors.textPrimary} />
                    ) : (
                      <Play size={14} color={colors.textPrimary} />
                    )}
                    <Text className="text-xs font-bold text-textPrimary">
                      {userPlaybackStatus.playing
                        ? vi
                          ? 'Dừng'
                          : 'Pause'
                        : vi
                          ? 'Nghe lại'
                          : 'Replay'}
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <View className="flex-1">
                    <Text className="text-[11px] font-medium text-textSecondary">
                      {isRecordingTurn
                        ? vi
                          ? 'Đang ghi âm câu trả lời...'
                          : 'Recording your response...'
                        : vi
                          ? 'Nhấn mic để bắt đầu nói'
                          : 'Tap the mic to speak'}
                    </Text>
                  </View>
                )}

                {isRecordingTurn ? (
                  <TouchableOpacity
                    className="w-14 h-14 rounded-full bg-error items-center justify-center shadow-md"
                    onPress={stopRecordingTurn}
                    activeOpacity={0.85}
                  >
                    <Square size={20} color="#ffffff" fill="#ffffff" />
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    disabled={activeTurnTakesExhausted}
                    className={`w-14 h-14 rounded-full bg-primary items-center justify-center shadow-md ${
                      activeTurnTakesExhausted ? 'opacity-40' : ''
                    }`}
                    onPress={startRecordingTurn}
                    activeOpacity={0.85}
                  >
                    <Mic size={22} color={colors.primaryForeground} />
                  </TouchableOpacity>
                )}

                {currentTurnRecordedUri && !isRecordingTurn ? (
                  <TouchableOpacity
                    className="flex-row items-center gap-1.5 bg-primary px-3.5 py-2.5 rounded-xl shadow-sm"
                    onPress={handleProceedNextTurn}
                    activeOpacity={0.85}
                  >
                    <Text className="text-xs font-bold text-primaryForeground">
                      {returningToSummary
                        ? vi
                          ? 'Về tổng kết'
                          : 'Back to summary'
                        : currentTurnIndex + 1 === turns.length
                          ? vi
                            ? 'Xem tổng kết'
                            : 'Summary'
                          : vi
                            ? 'Tiếp theo'
                            : 'Next'}
                    </Text>
                    <ArrowRight size={13} color={colors.primaryForeground} />
                  </TouchableOpacity>
                ) : (
                  <View className="flex-1" />
                )}
              </View>
            </View>
          )}
        </View>
      ) : null}
    </View>
  )
}
