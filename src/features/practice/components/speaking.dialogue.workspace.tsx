// Structured speaking dialogue with AI playback and recorded turn replay.
import { usePracticeReview } from '@/features/practice/hooks/use.practice.review'
import { PracticeReviewPanel } from '@/features/practice/components/practice.review.panel'
import { randomUUID } from 'expo-crypto'
import { showToast } from '@/components/ui/feedback/feedback.service'
import { useState, useEffect, useRef, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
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
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import {
  setDialogueAudioMode,
  useDialogueAudioPlayer,
} from '@/features/practice/hooks/use.dialogue.audio.player'
import { useSpeakingDialogueAudio } from '@/features/practice/hooks/use.speaking.dialogue.audio'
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
} from '@/features/practice/types/speaking'

const uriToBase64 = async (uri: string): Promise<string> => {
  try {
    const res = await fetch(uri)
    const blob = await res.blob()
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onloadend = () => {
        resolve(
          String(reader.result).replace(/^data:[^;]+;/, 'data:audio/mp4;'),
        )
      }
      reader.onerror = reject
      reader.readAsDataURL(blob)
    })
  } catch (err) {
    console.warn('Failed to convert uri to base64:', err)
    return ''
  }
}

interface SpeakingDialogueWorkspaceProps {
  exercise: BackendSpeakingExercise
  onBack: () => void
  onSuccess?: () => void
}

export function SpeakingDialogueWorkspace({
  exercise,
  onSuccess,
}: SpeakingDialogueWorkspaceProps) {
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const scenario: DialogueScenario | null =
    (exercise as any).dialogue_scenario || null
  const turns: DialogueTurn[] = useMemo(() => scenario?.turns || [], [scenario])
  const [selectedDifficulty, setSelectedDifficulty] =
    useState<DifficultyLevel>('MEDIUM')
  const [isStarted, setIsStarted] = useState(false)
  const [isCompleted, setIsCompleted] = useState(false)
  const [currentTurnIndex, setCurrentTurnIndex] = useState(0)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [turnRecordingDuration, setTurnRecordingDuration] = useState(0)
  const botFinishedTimestamp = useRef(0)
  const [isRecordingTurn, setIsRecordingTurn] = useState(false)
  const [currentTurnRecordedUri, setCurrentTurnRecordedUri] = useState<
    string | null
  >(null)
  const [isEvaluating, setIsEvaluating] = useState(false)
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
          speaking_duration_seconds: turnRecordingDuration,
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
  const handleProceedNextTurn = () => {
    userAudio.stop()
    botAudio.stop()

    if (currentTurnIndex + 1 < turns.length) {
      setCurrentTurnIndex((prev) => prev + 1)
      setCurrentTurnRecordedUri(null)
      setTurnRecordingDuration(0)
      botFinishedTimestamp.current = Date.now()
    } else {
      setIsCompleted(true)
    }
  }
  const handleToggleReplayTurnAudio = async (uri: string) => {
    if (isRecordingTurn || recordingAction.current) return
    botAudio.stop()
    if (userAudio.source === uri && userAudio.status.playing) userAudio.stop()
    else await userAudio.play(uri)
  }

  const handleEvaluateWholeDialogue = async () => {
    setIsEvaluating(true)
    try {
      const dialogueTurnsResults = await Promise.all(
        turns
          .filter((t) => t.speaker === 'USER')
          .map(async (t) => {
            const turnIdx = turns.indexOf(t)
            const uri = turnAudioUris[turnIdx]
            let audioBase64 = ''
            if (uri) {
              audioBase64 = await uriToBase64(uri)
            }
            const turnRes = turnResults[turnIdx] || {}
            return {
              turn_number: t.turn_number,
              speaker: 'USER',
              text: t.text_en,
              audio_data: audioBase64,
              speaking_duration_seconds: turnRes.speaking_duration_seconds || 5,
              response_latency_seconds: turnRes.response_latency_seconds || 1.5,
            }
          }),
      )

      const mainAudioBase64 =
        dialogueTurnsResults.find((t) => t.audio_data)?.audio_data || ''

      const res = await practiceService.submitSpeakingAttempt({
        request_id:
          gradingRequestId.current || (gradingRequestId.current = randomUUID()),
        exercise_id: exercise._id,
        audio_data: mainAudioBase64,
        recording_duration_seconds: elapsedSeconds,
        difficulty_chosen: selectedDifficulty,
        dialogue_turns_results: dialogueTurnsResults,
      })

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

      setAssessmentResult({
        submission_id: String(attempt._id || attempt.id),
        overall_score: attempt.overall_score ?? null,
        pronunciation_score: attempt.pronunciation_score ?? null,
        fluency_score: attempt.fluency_score ?? null,
        grammar_score: attempt.grammar_score ?? null,
        vocabulary_score: attempt.vocabulary_score ?? null,
        feedback_vi:
          analysis?.pedagogical_feedback?.actionable_tips?.[0] ||
          (isVi ? 'Xem nhận xét chi tiết từ AI.' : 'See detailed AI feedback.'),
        context_evaluation: analysis?.context_evaluation,
        grammar_target_evaluation: analysis?.grammar_target_evaluation || [],
        phoneme_errors: analysis?.pronunciation_analysis?.phoneme_errors || [],
      } as any)
      onSuccess?.()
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
            <View className="flex-row items-center gap-1.5 bg-purple-500/10 px-2.5 py-1 rounded-xl border border-purple-500/20">
              <Sparkles size={13} color={theme.colors.ai} />
              <Text className="text-xs font-black text-purple-700 uppercase tracking-wider">
                {isVi ? 'Hội Thoại Theo Vai (Role-Play)' : 'Role-Play Dialogue'}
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
            <View className="flex-1 bg-primary/10 p-3 rounded-2xl border border-primary/20">
              <View className="flex-row items-center gap-1.5 mb-1">
                <Users size={13} color={theme.colors.primary} />
                <Text className="text-[10px] font-black text-primary uppercase">
                  {isVi ? 'Vai của bạn' : 'Your Role'}
                </Text>
              </View>
              <Text className="text-xs font-bold text-textPrimary leading-5">
                {scenario?.user_role || (isVi ? 'Khách hàng / Học viên' : 'Customer / Learner')}
              </Text>
            </View>

            <View className="flex-1 bg-purple-500/10 p-3 rounded-2xl border border-purple-500/20">
              <View className="flex-row items-center gap-1.5 mb-1">
                <Sparkles size={13} color={theme.colors.ai} />
                <Text className="text-[10px] font-black text-purple-700 uppercase">
                  {isVi ? 'Đối tác AI' : 'AI Partner'}
                </Text>
              </View>
              <Text className="text-xs font-bold text-purple-900 leading-5">
                {scenario?.ai_role || (isVi ? 'Nhân viên lễ tân / Đồng nghiệp' : 'Receptionist / Colleague')}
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
                      <View className="w-4 h-4 rounded-full bg-emerald-500/20 items-center justify-center">
                        <Check size={10} color="#10b981" />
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
            onPress={() => setIsStarted(true)}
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
            <View className="w-16 h-16 rounded-3xl bg-emerald-500/10 items-center justify-center mb-3 border border-emerald-500/20">
              <Award size={32} color="#10b981" />
            </View>
            <Text className="text-lg font-black text-textPrimary mb-1">
              {isVi
                ? 'Tuyệt Vời! Đã Hoàn Thành Cuộc Hội Thoại'
                : 'Great Job! Conversation Completed'}
            </Text>
            <Text className="text-xs text-textSecondary text-center max-w-[280px] leading-5">
              {isVi
                ? `Bạn đã hoàn tất xuất sắc toàn bộ ${turns.length} lượt thoại của kịch bản role-play.`
                : `You completed all ${turns.length} turns of this role-play scenario.`}
            </Text>
          </View>
          <View className="flex-row justify-around py-3 bg-surfaceSubtle rounded-2xl border border-border/60 mb-4">
            <View className="items-center">
              <Text className="text-xl font-black text-primary">
                {formatSecs(elapsedSeconds)}
              </Text>
              <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                {isVi ? 'Tổng thời gian' : 'Total Time'}
              </Text>
            </View>
            <View className="w-[1px] bg-border" />
            <View className="items-center">
              <Text className="text-xl font-black text-emerald-600">
                {avgLatency}s
              </Text>
              <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                {isVi ? 'Độ trễ phản xạ' : 'Avg Latency'}
              </Text>
            </View>
            <View className="w-[1px] bg-border" />
            <View className="items-center">
              <Text className="text-xl font-black text-indigo-600">
                {turns.length}/{turns.length}
              </Text>
              <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                {isVi ? 'Lượt hoàn thành' : 'Turns Done'}
              </Text>
            </View>
          </View>
          {!assessmentResult && (
            <TouchableOpacity
              className={`flex-row items-center justify-center bg-primary py-3.5 rounded-2xl shadow-sm mb-4 ${
                isEvaluating ? 'opacity-60' : ''
              }`}
              onPress={handleEvaluateWholeDialogue}
              disabled={isEvaluating}
              activeOpacity={0.85}
            >
              {isEvaluating ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Sparkles size={16} color="#ffffff" className="mr-2" />
                  <Text className="text-xs font-black text-primaryForeground uppercase tracking-wider">
                    {isVi ? 'Nhận Nhận Xét & Chấm Điểm AI' : 'Get AI Feedback & Score'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          )}
          {assessmentResult && <PracticeReviewPanel state={reviewState} />}
          {assessmentResult && (
            <View className="bg-surfaceSubtle p-4 rounded-2xl border border-border/60 mb-4">
              <View className="flex-row justify-around mb-3 pb-3 border-b border-border/50">
                <View className="items-center">
                  <Text className="text-2xl font-black text-primary">
                    {reviewState.query.data?.overall_score ??
                      assessmentResult.overall_score ??
                      null}
                  </Text>
                  <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                    {isVi ? 'Điểm tổng' : 'Overall'}
                  </Text>
                </View>
                <View className="w-[1px] bg-border" />
                <View className="items-center">
                  <Text className="text-2xl font-black text-textPrimary">
                    {assessmentResult.pronunciation_score ?? null}
                  </Text>
                  <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                    {isVi ? 'Phát âm' : 'Pronunciation'}
                  </Text>
                </View>
                <View className="w-[1px] bg-border" />
                <View className="items-center">
                  <Text className="text-2xl font-black text-textPrimary">
                    {assessmentResult.fluency_score ?? null}
                  </Text>
                  <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                    {isVi ? 'Độ trôi chảy' : 'Fluency'}
                  </Text>
                </View>
              </View>

              {assessmentResult.feedback_vi && (
                <Text className="text-xs text-purple-900 leading-5">
                  <Text className="font-bold">AI Tutor: </Text>
                  {assessmentResult.feedback_vi}
                </Text>
              )}
            </View>
          )}
          <Text className="text-xs font-black text-textPrimary mb-2.5">
            {isVi ? 'Xem Lại Lịch Sử Đối Thoại:' : 'Dialogue Transcript:'}
          </Text>
          <View className="gap-2 mb-4">
            {turns.map((t, idx) => {
              const isUser = t.speaker === 'USER'
              const userUri = turnAudioUris[idx]
              return (
                <View
                  key={idx}
                  className={`p-3 rounded-2xl border ${
                    isUser
                      ? 'bg-primary/5 border-primary/20'
                      : 'bg-surfaceSubtle border-border/60'
                  }`}
                >
                  <View className="flex-row items-center justify-between mb-1">
                    <Text
                      className={`text-[10px] font-black uppercase ${
                        isUser ? 'text-primary' : 'text-purple-700'
                      }`}
                    >
                      {isUser ? (isVi ? 'Bạn' : 'You') : t.speaker_name || 'AI Assistant'}
                    </Text>
                    {isUser && userUri ? (
                      <TouchableOpacity
                        onPress={() => handleToggleReplayTurnAudio(userUri)}
                        className="flex-row items-center gap-1 bg-surface px-2 py-0.5 rounded-lg border border-border/60"
                      >
                        <Play size={10} color={theme.colors.primary} />
                        <Text className="text-[10px] font-bold text-primary">
                          {isVi ? 'Nghe lại' : 'Replay'}
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                  <Text className="text-xs font-semibold text-textPrimary leading-5">
                    {t.text_en}
                  </Text>
                </View>
              )
            })}
          </View>
          <TouchableOpacity
            className="flex-row items-center justify-center bg-surfaceSubtle py-3 rounded-2xl border border-border/80 gap-1.5"
            onPress={() => {
              setIsStarted(false)
              setIsCompleted(false)
              setCurrentTurnIndex(0)
              setTurnResults({})
              setTurnAudioUris({})
              setElapsedSeconds(0)
            }}
            activeOpacity={0.8}
          >
            <RotateCcw size={14} color={theme.colors.textSecondary} />
            <Text className="text-xs font-bold text-textSecondary">
              {isVi ? 'Luyện Lại Cuộc Hội Thoại' : 'Practice Dialogue Again'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    )
  }
  const isUserTurn = activeTurn?.speaker === 'USER'
  const userGuidance = activeTurn?.user_guidance

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-4 py-2.5 bg-surface border-b border-border/60">
        <View className="flex-row items-center gap-2">
          <View className="bg-primary/10 px-2.5 py-1 rounded-xl border border-primary/20">
            <Text className="text-xs font-black text-primary">
              {isVi
                ? `Lượt ${currentTurnIndex + 1}/${turns.length}`
                : `Turn ${currentTurnIndex + 1}/${turns.length}`}
            </Text>
          </View>
          <Text className="text-xs font-bold text-textSecondary">
            {isUserTurn
              ? isVi
                ? 'Lượt của bạn'
                : 'Your turn'
              : isVi
                ? 'Lượt của AI'
                : 'AI turn'}
          </Text>
        </View>

        <View className="flex-row items-center gap-1 bg-surfaceSubtle px-2.5 py-1 rounded-xl border border-border/60">
          <Clock size={12} color={theme.colors.textTertiary} />
          <Text className="text-xs font-bold text-textPrimary">
            {formatSecs(elapsedSeconds)}
          </Text>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="p-4 pb-28"
        showsVerticalScrollIndicator={false}
      >
        <View className="gap-3 mb-4">
          {turns.slice(0, currentTurnIndex).map((t, idx) => {
            const isUser = t.speaker === 'USER'
            const userAudio = turnAudioUris[idx]

            return (
              <View
                key={idx}
                className={`flex-row gap-2.5 ${
                  isUser ? 'justify-end' : 'justify-start'
                }`}
              >
                {!isUser && (
                  <View className="w-8 h-8 rounded-full bg-purple-500/20 items-center justify-center mt-0.5 border border-purple-500/30">
                    <Sparkles size={14} color={theme.colors.ai} />
                  </View>
                )}

                <View
                  className={`max-w-[80%] p-3.5 rounded-3xl ${
                    isUser
                      ? 'bg-primary rounded-tr-sm shadow-xs'
                      : 'bg-surface rounded-tl-sm border border-border/80 shadow-xs'
                  }`}
                >
                  <Text
                    className={`text-xs font-bold mb-1 ${
                      isUser ? 'text-primaryForeground/80' : 'text-purple-700'
                    }`}
                  >
                    {isUser ? (isVi ? 'Bạn' : 'You') : t.speaker_name || 'AI Assistant'}
                  </Text>
                  <Text
                    className={`text-xs font-medium leading-5 ${
                      isUser ? 'text-primaryForeground' : 'text-textPrimary'
                    }`}
                  >
                    {t.text_en}
                  </Text>
                  {isUser && userAudio ? (
                    <TouchableOpacity
                      onPress={() => handleToggleReplayTurnAudio(userAudio)}
                      className="mt-2 self-start flex-row items-center gap-1 bg-white/20 px-2 py-0.5 rounded-lg"
                    >
                      <Play size={10} color="#ffffff" />
                      <Text className="text-[10px] font-bold text-white">
                        {isVi ? 'Nghe lại' : 'Replay'}
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            )
          })}
        </View>
        {activeTurn && (
          <View className="bg-surface rounded-3xl p-5 border border-primary/30 shadow-sm mb-4">
            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-row items-center gap-1.5">
                <View
                  className={`w-2 h-2 rounded-full ${
                    isUserTurn ? 'bg-primary' : 'bg-purple-600'
                  } animate-pulse`}
                />
                <Text
                  className={`text-xs font-black uppercase tracking-wider ${
                    isUserTurn ? 'text-primary' : 'text-purple-700'
                  }`}
                >
                  {isUserTurn
                    ? isVi
                      ? 'Đến Lượt Bạn Phản Xạ'
                      : 'Your Turn to Respond'
                    : botAudio.status.playing
                    ? isVi
                      ? `${activeTurn.speaker_name || 'AI'} Đang Nói`
                      : `${activeTurn.speaker_name || 'AI'} Speaking`
                    : isVi
                      ? `Lượt của ${activeTurn.speaker_name || 'AI'}`
                      : `${activeTurn.speaker_name || 'AI'}'s Turn`}
                </Text>
              </View>
              {!isUserTurn ? (
                <TouchableOpacity
                  disabled={botAudio.loading}
                  onPress={() => {
                    userAudio.stop()
                    void botAudio.toggle()
                  }}
                  className="flex-row items-center gap-1 bg-purple-500/10 px-2.5 py-1 rounded-xl border border-purple-500/20"
                >
                  <Volume2 size={13} color={theme.colors.ai} />
                  <Text className="text-[11px] font-bold text-purple-700">
                    {botAudio.loading
                      ? isVi
                        ? 'Đang tải giọng...'
                        : 'Loading voice...'
                      : botAudio.error
                      ? isVi
                        ? 'Thử lại giọng AI'
                        : 'Retry AI voice'
                      : botAudio.status.playing
                      ? isVi
                        ? 'Tạm dừng'
                        : 'Pause'
                      : isVi
                        ? 'Nghe AI'
                        : 'Play AI'}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
            {!isUserTurn && botAudio.error && (
              <Text
                accessibilityRole="alert"
                className="mb-3 text-xs leading-5 text-rose-600"
              >
                {isVi
                  ? 'Chưa phát được giọng AI. Kiểm tra kết nối mạng rồi nhấn “Thử lại giọng AI”.'
                  : 'Could not play AI voice. Check your connection and tap “Retry AI voice”.'}
              </Text>
            )}
            {!isUserTurn ? (
              <View>
                <Text className="text-base font-black text-textPrimary leading-7 mb-2">
                  "{activeTurn.text_en}"
                </Text>
                {activeTurn.text_vi ? (
                  <Text className="text-xs text-textSecondary leading-5 mb-4">
                    {activeTurn.text_vi}
                  </Text>
                ) : null}

                <TouchableOpacity
                  className="flex-row items-center justify-center bg-primary py-3 rounded-2xl shadow-sm gap-1.5"
                  onPress={handleProceedNextTurn}
                  activeOpacity={0.85}
                >
                  <Text className="text-xs font-bold text-primaryForeground">
                    {isVi ? 'Tiếp tục sang lượt của bạn' : 'Continue to your turn'}
                  </Text>
                  <ArrowRight size={14} color="#ffffff" />
                </TouchableOpacity>
              </View>
            ) : (
              <View>
                <View className="bg-primary/5 p-3.5 rounded-2xl border border-primary/20 mb-3">
                  <Text className="text-[10px] font-black text-primary uppercase mb-1">
                    {isVi ? 'Mục tiêu lượt này:' : 'Turn goal:'}
                  </Text>
                  <Text className="text-xs font-bold text-textPrimary leading-5">
                    {userGuidance?.turn_goal_vi ||
                      userGuidance?.goal_vi ||
                      activeTurn.text_vi ||
                      (isVi ? 'Phản hồi lại câu hỏi của đối tác.' : 'Respond to your partner.')}
                  </Text>
                </View>
                {selectedDifficulty !== 'HARD' && (
                  <View className="mb-4">
                    {userGuidance?.expected_keywords &&
                      userGuidance.expected_keywords.length > 0 && (
                        <View className="mb-2">
                          <Text className="text-[10px] font-bold text-textTertiary uppercase mb-1">
                            {isVi ? 'Từ khóa nên dùng:' : 'Suggested keywords:'}
                          </Text>
                          <View className="flex-row flex-wrap gap-1.5">
                            {userGuidance.expected_keywords.map((kw, i) => (
                              <View
                                key={i}
                                className="bg-purple-500/10 px-2 py-0.5 rounded-lg border border-purple-500/20"
                              >
                                <Text className="text-[11px] font-bold text-purple-700">
                                  {kw}
                                </Text>
                              </View>
                            ))}
                          </View>
                        </View>
                      )}
                    {selectedDifficulty === 'EASY' && (
                      <View className="bg-surfaceSubtle p-3 rounded-xl border border-border/60">
                        <Text className="text-[10px] font-bold text-textTertiary uppercase mb-1">
                          {isVi ? 'Gợi ý mẫu câu:' : 'Suggested sentence:'}
                        </Text>
                        <Text className="text-xs text-textPrimary font-semibold leading-5">
                          {activeTurn.text_en}
                        </Text>
                      </View>
                    )}
                  </View>
                )}
                <View className="items-center py-2 bg-surfaceSubtle rounded-2xl border border-border/60 mb-3">
                  <Text className="text-2xl font-black text-textPrimary mb-3">
                    {formatSecs(turnRecordingDuration)}
                  </Text>

                  {isRecordingTurn ? (
                    <TouchableOpacity
                      className="w-14 h-14 rounded-full bg-rose-600 items-center justify-center shadow-md mb-2"
                      onPress={stopRecordingTurn}
                      activeOpacity={0.85}
                    >
                      <Square size={20} color="#ffffff" fill="#ffffff" />
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      className="w-14 h-14 rounded-full bg-primary items-center justify-center shadow-md mb-2"
                      onPress={startRecordingTurn}
                      activeOpacity={0.85}
                    >
                      <Mic size={24} color="#ffffff" />
                    </TouchableOpacity>
                  )}

                  <Text className="text-[11px] text-textSecondary font-medium">
                    {isRecordingTurn
                      ? isVi
                        ? 'Đang ghi âm câu trả lời của bạn...'
                        : 'Recording your response...'
                      : currentTurnRecordedUri
                      ? isVi
                        ? 'Đã ghi âm xong lượt này'
                        : 'Turn recorded'
                      : isVi
                        ? 'Nhấn mic để bắt đầu nói'
                        : 'Tap the mic to speak'}
                  </Text>
                </View>
                {currentTurnRecordedUri && (
                  <View className="flex-row items-center justify-between pt-2">
                    <TouchableOpacity
                      className="flex-row items-center gap-1.5 bg-surface px-3 py-2 rounded-xl border border-border/70 shadow-xs"
                      onPress={() =>
                        void handleToggleReplayTurnAudio(currentTurnRecordedUri)
                      }
                    >
                      {userPlaybackStatus.playing ? (
                        <Pause size={13} color={theme.colors.textPrimary} />
                      ) : (
                        <Play size={13} color={theme.colors.textPrimary} />
                      )}
                      <Text className="text-xs font-bold text-textPrimary">
                        {userPlaybackStatus.playing
                          ? isVi
                            ? 'Tạm dừng'
                            : 'Pause'
                          : isVi
                            ? 'Nghe lại giọng bạn'
                            : 'Replay your voice'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      className="flex-row items-center gap-1.5 bg-primary px-4 py-2.5 rounded-xl shadow-sm"
                      onPress={handleProceedNextTurn}
                      activeOpacity={0.85}
                    >
                      <Text className="text-xs font-bold text-primaryForeground">
                        {currentTurnIndex + 1 === turns.length
                          ? isVi
                            ? 'Xem tổng kết'
                            : 'View summary'
                          : isVi
                            ? 'Lượt tiếp theo'
                            : 'Next turn'}
                      </Text>
                      <ArrowRight size={13} color="#ffffff" />
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  )
}
