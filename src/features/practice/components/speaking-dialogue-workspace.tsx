import { usePracticeReview } from '../hooks/use.practice.review'
import { PracticeReviewPanel } from '@/features/practice/components/practice-review-panel'
import { randomUUID } from 'expo-crypto'
import { showToast } from '@/components/ui/feedback/feedback.service'
/**
 * @file speaking-dialogue-workspace.tsx
 * @description Không gian luyện nói hội thoại tương tác theo vai (Structured Role-play Dialogue)
 * hỗ trợ nhiều lượt thoại (Turns), đo độ trễ phản hồi (Response Latency), hướng dẫn từng lượt,
 * phát âm thanh của Bot và ghi âm đánh giá từng lượt thoại trên Mobile.
 */

import { useState, useEffect, useRef, useMemo } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native'
import {
  useAudioRecorder,
  useAudioPlayer,
  useAudioPlayerStatus,
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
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
import { resolveMediaUrl } from '@/lib/media.utils'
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
        resolve(String(reader.result).replace(/^data:[^;]+;/, 'data:audio/mp4;'))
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
  const scenario: DialogueScenario | null = (exercise as any).dialogue_scenario || null
  const turns: DialogueTurn[] = useMemo(() => scenario?.turns || [], [scenario])

  // Trạng thái chung
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyLevel>('MEDIUM')
  const [isStarted, setIsStarted] = useState(false)
  const [isCompleted, setIsCompleted] = useState(false)
  const [currentTurnIndex, setCurrentTurnIndex] = useState(0)

  // Thời gian
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [turnRecordingDuration, setTurnRecordingDuration] = useState(0)
  const [botFinishedTimestamp, setBotFinishedTimestamp] = useState<number>(Date.now())

  // Ghi âm của lượt hiện tại
  const [isRecordingTurn, setIsRecordingTurn] = useState(false)
  const [currentTurnRecordedUri, setCurrentTurnRecordedUri] = useState<string | null>(null)
  const [isEvaluating, setIsEvaluating] = useState(false)
  const [assessmentResult, setAssessmentResult] = useState<SpeechAssessmentResult | null>(null)
  const reviewState = usePracticeReview('SPEAKING', assessmentResult?.submission_id, Number.isFinite(assessmentResult?.overall_score))

  // Lưu trữ kết quả từng lượt: Record<turnIndex, DialogueTurnAttemptResult>
  const [turnResults, setTurnResults] = useState<Record<number, DialogueTurnAttemptResult>>({})
  const [turnAudioUris, setTurnAudioUris] = useState<Record<number, string>>({})

  // Audio Recorders & Players
  const gradingRequestId = useRef<string | null>(null)
  useEffect(() => { gradingRequestId.current = null }, [turnAudioUris, selectedDifficulty])
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY)
  const userPlaybackPlayer = useAudioPlayer(currentTurnRecordedUri)
  const userPlaybackStatus = useAudioPlayerStatus(userPlaybackPlayer)

  // Player phát lại lượt cũ đã hoàn thành
  const [replayUri, setReplayUri] = useState<string | null>(null)
  const replayPlayer = useAudioPlayer(replayUri)
  const replayStatus = useAudioPlayerStatus(replayPlayer)

  // Player phát audio của Bot
  const activeTurn: DialogueTurn | undefined = turns[currentTurnIndex]
  const botAudioUrl = useMemo(() => {
    if (activeTurn?.speaker === 'AI' && activeTurn.prompt_audio_id) {
      return resolveMediaUrl(activeTurn.prompt_audio_id)
    }
    return null
  }, [activeTurn])
  const botAudioPlayer = useAudioPlayer(botAudioUrl)
  const botAudioStatus = useAudioPlayerStatus(botAudioPlayer)

  // Đếm tổng thời gian làm bài (Elapsed Timer)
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

  // Đếm thời gian ghi âm của lượt User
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

  // Khi chuyển sang lượt của AI, đánh dấu thời điểm để tính latency
  useEffect(() => {
    if (activeTurn && activeTurn.speaker === 'AI') {
      // Đặt timestamp khi bot xuất hiện
      setBotFinishedTimestamp(Date.now())
    }
  }, [currentTurnIndex, activeTurn])

  // Dọn dẹp audio khi unmount
  useEffect(() => {
    return () => {
      try {
        if (userPlaybackStatus.playing) userPlaybackPlayer.pause()
        if (botAudioStatus.playing) botAudioPlayer.pause()
        if (replayStatus.playing) replayPlayer.pause()
      } catch {}
    }
  }, [userPlaybackPlayer, userPlaybackStatus, botAudioPlayer, botAudioStatus, replayPlayer, replayStatus])

  // Bắt đầu ghi âm lượt của User
  const startRecordingTurn = async () => {
    try {
      const permission = await requestRecordingPermissionsAsync()
      if (!permission.granted) return

      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      })

      await recorder.prepareToRecordAsync()
      recorder.record()

      setIsRecordingTurn(true)
      setTurnRecordingDuration(0)
      setCurrentTurnRecordedUri(null)
    } catch {}
  }

  // Dừng ghi âm lượt của User
  const stopRecordingTurn = async () => {
    try {
      setIsRecordingTurn(false)
      await recorder.stop()
      const uri = recorder.uri
      setCurrentTurnRecordedUri(uri)

      // Tính độ trễ phản hồi (Response Latency)
      const now = Date.now()
      const latencySeconds = Math.max(0, Math.round(((now - botFinishedTimestamp) / 1000) * 10) / 10)

      // Lưu kết quả tạm thời của lượt này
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
    } catch {}
  }

  // Chuyển sang lượt tiếp theo
  const handleProceedNextTurn = () => {
    if (userPlaybackStatus.playing) userPlaybackPlayer.pause()
    if (botAudioStatus.playing) botAudioPlayer.pause()

    if (currentTurnIndex + 1 < turns.length) {
      setCurrentTurnIndex((prev) => prev + 1)
      setCurrentTurnRecordedUri(null)
      setTurnRecordingDuration(0)
      setBotFinishedTimestamp(Date.now())
    } else {
      // Đã hoàn tất toàn bộ kịch bản!
      setIsCompleted(true)
    }
  }

  // Phát lại audio của lượt cũ trong danh sách
  const handleToggleReplayTurnAudio = (uri: string) => {
    if (replayUri === uri && replayStatus.playing) {
      replayPlayer.pause()
    } else {
      setReplayUri(uri)
      setTimeout(() => {
        replayPlayer.play()
      }, 100)
    }
  }

  // Gửi bài chấm điểm AI toàn bộ hội thoại (Gửi toàn bộ Audio các lượt đối thoại)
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
          })
      )

      const mainAudioBase64 = dialogueTurnsResults.find((t) => t.audio_data)?.audio_data || ''

      const res = await practiceService.submitSpeakingAttempt({
        request_id: gradingRequestId.current || (gradingRequestId.current = randomUUID()),
        exercise_id: exercise._id,
        audio_data: mainAudioBase64,
        recording_duration_seconds: elapsedSeconds,
        difficulty_chosen: selectedDifficulty,
        dialogue_turns_results: dialogueTurnsResults,
      })

      const attempt = (res as any)?.attempt || res
      const analysis = (res as any)?.analysis
      if (attempt.status !== 'COMPLETED' || typeof attempt.overall_score !== 'number') throw new Error('Chưa nhận được kết quả Speaking hợp lệ; chưa ghi nhận điểm.')

      setAssessmentResult({
        submission_id: String(attempt._id || attempt.id),
        overall_score: attempt.overall_score ?? null,
        pronunciation_score: attempt.pronunciation_score ?? null,
        fluency_score: attempt.fluency_score ?? null,
        grammar_score: attempt.grammar_score ?? null,
        vocabulary_score: attempt.vocabulary_score ?? null,
        feedback_vi: analysis?.pedagogical_feedback?.actionable_tips?.[0] || 'Xem nhận xét chi tiết từ AI.',
        context_evaluation: analysis?.context_evaluation,
        grammar_target_evaluation: analysis?.grammar_target_evaluation || [],
        phoneme_errors: analysis?.pronunciation_analysis?.phoneme_errors || [],
      } as any)
      onSuccess?.()
    } catch (err) {
      console.warn('Dialogue evaluation failed:', err)
      showToast({ type: 'error', message: err instanceof Error ? err.message : 'Chưa chấm được bài nói. Bản ghi âm vẫn được giữ để thử lại; chưa ghi nhận điểm.' })
    } finally {
      setIsEvaluating(false)
    }
  }

  const formatSecs = (secs: number) => {
    const mins = Math.floor(secs / 60)
    const s = secs % 60
    return `${mins}:${s < 10 ? '0' : ''}${s}`
  }

  // Tính trung bình Latency của tất cả các lượt User
  const avgLatency = useMemo(() => {
    const results = Object.values(turnResults)
    if (results.length === 0) return 0
    const totalLatency = results.reduce((sum, r) => sum + (r.response_latency_seconds || 0), 0)
    return Math.round((totalLatency / results.length) * 10) / 10
  }, [turnResults])

  // =========================================================================
  // VIEW 1: BRIEFING / GIỚI THIỆU KỊCH BẢN HỘI THOẠI
  // =========================================================================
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
                Hội Thoại Theo Vai (Role-Play)
              </Text>
            </View>
            <View className="bg-surfaceSubtle px-2 py-0.5 rounded-lg border border-border/60">
              <Text className="text-[10px] font-bold text-textTertiary">
                {turns.length} Lượt Thoại
              </Text>
            </View>
          </View>

          <Text className="text-lg font-black text-textPrimary leading-7 mb-2">
            {exercise.title_vi || exercise.title}
          </Text>

          {/* Bối cảnh tình huống */}
          <View className="bg-surfaceSubtle p-3.5 rounded-2xl border border-border/60 mb-3.5">
            <Text className="text-[10px] font-bold text-textTertiary uppercase mb-1">
              Bối cảnh tình huống (Setting):
            </Text>
            <Text className="text-xs text-textPrimary font-semibold leading-5">
              {scenario?.setting_vi || scenario?.setting || exercise.description_vi || exercise.description || 'Cuộc trò chuyện thực tế tại nơi làm việc.'}
            </Text>
          </View>

          {/* 2 Nhân vật tham gia */}
          <View className="flex-row gap-3 mb-4">
            <View className="flex-1 bg-primary/10 p-3 rounded-2xl border border-primary/20">
              <View className="flex-row items-center gap-1.5 mb-1">
                <Users size={13} color={theme.colors.primary} />
                <Text className="text-[10px] font-black text-primary uppercase">Vai của bạn</Text>
              </View>
              <Text className="text-xs font-bold text-textPrimary leading-5">
                {scenario?.user_role || 'Khách hàng / Học viên'}
              </Text>
            </View>

            <View className="flex-1 bg-purple-500/10 p-3 rounded-2xl border border-purple-500/20">
              <View className="flex-row items-center gap-1.5 mb-1">
                <Sparkles size={13} color={theme.colors.ai} />
                <Text className="text-[10px] font-black text-purple-700 uppercase">Đối tác AI</Text>
              </View>
              <Text className="text-xs font-bold text-purple-900 leading-5">
                {scenario?.ai_role || 'Nhân viên lễ tân / Đồng nghiệp'}
              </Text>
            </View>
          </View>

          {/* Mục tiêu cuộc đối thoại */}
          {scenario?.overall_goals_vi && scenario.overall_goals_vi.length > 0 && (
            <View className="mb-4">
              <Text className="text-xs font-black text-textPrimary mb-2">
                Mục Tiêu Bạn Cần Đạt Được:
              </Text>
              <View className="gap-1.5">
                {scenario.overall_goals_vi.map((goal, idx) => (
                  <View key={idx} className="flex-row items-center gap-2">
                    <View className="w-4 h-4 rounded-full bg-emerald-500/20 items-center justify-center">
                      <Check size={10} color="#10b981" />
                    </View>
                    <Text className="text-xs text-textSecondary flex-1 leading-5">{goal}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Chọn độ khó */}
          <View className="pt-3 border-t border-border/60 mb-4">
            <Text className="text-xs font-black text-textPrimary mb-2">
              Chế Độ Hỗ Trợ (Scaffolding):
            </Text>
            <View className="flex-row gap-2">
              {[
                { id: 'EASY', label: 'Dễ (Có gợi ý câu)' },
                { id: 'MEDIUM', label: 'Vừa (Từ khóa gợi ý)' },
                { id: 'HARD', label: 'Khó (Tự phản xạ)' },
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
                    onPress={() => setSelectedDifficulty(lvl.id as DifficultyLevel)}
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

          {/* Nút Bắt đầu */}
          <TouchableOpacity
            className="flex-row items-center justify-center bg-primary py-3.5 rounded-2xl shadow-sm gap-2"
            onPress={() => setIsStarted(true)}
            activeOpacity={0.85}
          >
            <Play size={16} color="#ffffff" fill="#ffffff" />
            <Text className="text-xs font-black text-primaryForeground uppercase tracking-wider">
              Bắt Đầu Cuộc Hội Thoại
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    )
  }

  // =========================================================================
  // VIEW 2: MÀN HÌNH TỔNG KẾT HOÀN THÀNH HỘI THOẠI
  // =========================================================================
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
              Tuyệt Vời! Đã Hoàn Thành Cuộc Hội Thoại
            </Text>
            <Text className="text-xs text-textSecondary text-center max-w-[280px] leading-5">
              Bạn đã hoàn tất xuất sắc toàn bộ {turns.length} lượt thoại của kịch bản role-play.
            </Text>
          </View>

          {/* Các chỉ số phản xạ */}
          <View className="flex-row justify-around py-3 bg-surfaceSubtle rounded-2xl border border-border/60 mb-4">
            <View className="items-center">
              <Text className="text-xl font-black text-primary">{formatSecs(elapsedSeconds)}</Text>
              <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                Tổng thời gian
              </Text>
            </View>
            <View className="w-[1px] bg-border" />
            <View className="items-center">
              <Text className="text-xl font-black text-emerald-600">{avgLatency}s</Text>
              <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                Độ trễ phản xạ
              </Text>
            </View>
            <View className="w-[1px] bg-border" />
            <View className="items-center">
              <Text className="text-xl font-black text-indigo-600">{turns.length}/{turns.length}</Text>
              <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                Lượt hoàn thành
              </Text>
            </View>
          </View>

          {/* Nút gửi đánh giá AI */}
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
                    Nhận Nhận Xét & Chấm Điểm AI
                  </Text>
                </>
              )}
            </TouchableOpacity>
          )}

          {/* Kết quả AI */}
          {assessmentResult && <PracticeReviewPanel state={reviewState} />}
      {assessmentResult && (
            <View className="bg-surfaceSubtle p-4 rounded-2xl border border-border/60 mb-4">
              <View className="flex-row justify-around mb-3 pb-3 border-b border-border/50">
                <View className="items-center">
                  <Text className="text-2xl font-black text-primary">
                    {reviewState.query.data?.overall_score ?? assessmentResult.overall_score ?? null}
                  </Text>
                  <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                    Điểm tổng
                  </Text>
                </View>
                <View className="w-[1px] bg-border" />
                <View className="items-center">
                  <Text className="text-2xl font-black text-textPrimary">
                    {assessmentResult.pronunciation_score ?? null}
                  </Text>
                  <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                    Phát âm
                  </Text>
                </View>
                <View className="w-[1px] bg-border" />
                <View className="items-center">
                  <Text className="text-2xl font-black text-textPrimary">
                    {assessmentResult.fluency_score ?? null}
                  </Text>
                  <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                    Độ trôi chảy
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

          {/* Danh sách nghe lại từng lượt */}
          <Text className="text-xs font-black text-textPrimary mb-2.5">
            Xem Lại Lịch Sử Đối Thoại:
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
                      {isUser ? 'Bạn' : t.speaker_name || 'AI Assistant'}
                    </Text>
                    {isUser && userUri ? (
                      <TouchableOpacity
                        onPress={() => handleToggleReplayTurnAudio(userUri)}
                        className="flex-row items-center gap-1 bg-surface px-2 py-0.5 rounded-lg border border-border/60"
                      >
                        <Play size={10} color={theme.colors.primary} />
                        <Text className="text-[10px] font-bold text-primary">Nghe lại</Text>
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

          {/* Nút Luyện lại */}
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
            <Text className="text-xs font-bold text-textSecondary">Luyện Lại Cuộc Hội Thoại</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    )
  }

  // =========================================================================
  // VIEW 3: GIAO DIỆN HỘI THOẠI ĐANG DIỄN RA (INTERACTIVE TURN CHAT)
  // =========================================================================
  const isUserTurn = activeTurn?.speaker === 'USER'
  const userGuidance = activeTurn?.user_guidance

  return (
    <View className="flex-1 bg-background">
      {/* Thanh Header Lượt & Bộ đếm giờ */}
      <View className="flex-row items-center justify-between px-4 py-2.5 bg-surface border-b border-border/60">
        <View className="flex-row items-center gap-2">
          <View className="bg-primary/10 px-2.5 py-1 rounded-xl border border-primary/20">
            <Text className="text-xs font-black text-primary">
              Lượt {currentTurnIndex + 1}/{turns.length}
            </Text>
          </View>
          <Text className="text-xs font-bold text-textSecondary">
            {isUserTurn ? 'Lượt của bạn' : 'Lượt của AI'}
          </Text>
        </View>

        <View className="flex-row items-center gap-1 bg-surfaceSubtle px-2.5 py-1 rounded-xl border border-border/60">
          <Clock size={12} color={theme.colors.textTertiary} />
          <Text className="text-xs font-bold text-textPrimary">{formatSecs(elapsedSeconds)}</Text>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="p-4 pb-28"
        showsVerticalScrollIndicator={false}
      >
        {/* Lịch sử các lượt trước đó (Chat Bubble Stream) */}
        <View className="gap-3 mb-4">
          {turns.slice(0, currentTurnIndex).map((t, idx) => {
            const isUser = t.speaker === 'USER'
            const userAudio = turnAudioUris[idx]

            return (
              <View
                key={idx}
                className={`flex-row gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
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
                    {isUser ? 'Bạn' : t.speaker_name || 'AI Assistant'}
                  </Text>
                  <Text
                    className={`text-xs font-medium leading-5 ${
                      isUser ? 'text-primaryForeground' : 'text-textPrimary'
                    }`}
                  >
                    {t.text_en}
                  </Text>

                  {/* Nút nghe lại nếu là user turn đã hoàn thành */}
                  {isUser && userAudio ? (
                    <TouchableOpacity
                      onPress={() => handleToggleReplayTurnAudio(userAudio)}
                      className="mt-2 self-start flex-row items-center gap-1 bg-white/20 px-2 py-0.5 rounded-lg"
                    >
                      <Play size={10} color="#ffffff" />
                      <Text className="text-[10px] font-bold text-white">Nghe lại</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            )
          })}
        </View>

        {/* LƯỢT HIỆN TẠI (ACTIVE TURN CARD) */}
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
                  {isUserTurn ? 'Đến Lượt Bạn Phản Xạ' : `${activeTurn.speaker_name || 'AI'} Đang Nói`}
                </Text>
              </View>

              {/* Loa phát giọng Bot nếu có audio */}
              {!isUserTurn && botAudioUrl ? (
                <TouchableOpacity
                  onPress={() => {
                    if (botAudioStatus.playing) botAudioPlayer.pause()
                    else botAudioPlayer.play()
                  }}
                  className="flex-row items-center gap-1 bg-purple-500/10 px-2.5 py-1 rounded-xl border border-purple-500/20"
                >
                  <Volume2 size={13} color={theme.colors.ai} />
                  <Text className="text-[11px] font-bold text-purple-700">
                    {botAudioStatus.playing ? 'Đang phát...' : 'Nghe Bot'}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Nội dung lượt */}
            {!isUserTurn ? (
              // AI NÓI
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
                    Tiếp tục sang lượt của bạn
                  </Text>
                  <ArrowRight size={14} color="#ffffff" />
                </TouchableOpacity>
              </View>
            ) : (
              // USER NÓI
              <View>
                {/* Mục tiêu lượt */}
                <View className="bg-primary/5 p-3.5 rounded-2xl border border-primary/20 mb-3">
                  <Text className="text-[10px] font-black text-primary uppercase mb-1">
                    Mục tiêu lượt này:
                  </Text>
                  <Text className="text-xs font-bold text-textPrimary leading-5">
                    {userGuidance?.turn_goal_vi || userGuidance?.goal_vi || activeTurn.text_vi || 'Phản hồi lại câu hỏi của đối tác.'}
                  </Text>
                </View>

                {/* Giàn giáo gợi ý câu theo độ khó */}
                {selectedDifficulty !== 'HARD' && (
                  <View className="mb-4">
                    {/* Từ khóa kỳ vọng */}
                    {userGuidance?.expected_keywords && userGuidance.expected_keywords.length > 0 && (
                      <View className="mb-2">
                        <Text className="text-[10px] font-bold text-textTertiary uppercase mb-1">
                          Từ khóa nên dùng:
                        </Text>
                        <View className="flex-row flex-wrap gap-1.5">
                          {userGuidance.expected_keywords.map((kw, i) => (
                            <View
                              key={i}
                              className="bg-purple-500/10 px-2 py-0.5 rounded-lg border border-purple-500/20"
                            >
                              <Text className="text-[11px] font-bold text-purple-700">{kw}</Text>
                            </View>
                          ))}
                        </View>
                      </View>
                    )}

                    {/* Mẫu câu gợi ý (Chế độ EASY) */}
                    {selectedDifficulty === 'EASY' && (
                      <View className="bg-surfaceSubtle p-3 rounded-xl border border-border/60">
                        <Text className="text-[10px] font-bold text-textTertiary uppercase mb-1">
                          Gợi ý mẫu câu:
                        </Text>
                        <Text className="text-xs text-textPrimary font-semibold leading-5">
                          {activeTurn.text_en}
                        </Text>
                      </View>
                    )}
                  </View>
                )}

                {/* Bộ điều khiển Ghi âm lượt User */}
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
                      ? 'Đang ghi âm câu trả lời của bạn...'
                      : currentTurnRecordedUri
                      ? 'Đã ghi âm xong lượt này'
                      : 'Nhấn mic để bắt đầu nói'}
                  </Text>
                </View>

                {/* Nghe lại audio vừa thu của lượt này */}
                {currentTurnRecordedUri && (
                  <View className="flex-row items-center justify-between pt-2">
                    <TouchableOpacity
                      className="flex-row items-center gap-1.5 bg-surface px-3 py-2 rounded-xl border border-border/70 shadow-xs"
                      onPress={() => {
                        if (userPlaybackStatus.playing) userPlaybackPlayer.pause()
                        else userPlaybackPlayer.play()
                      }}
                    >
                      {userPlaybackStatus.playing ? (
                        <Pause size={13} color={theme.colors.textPrimary} />
                      ) : (
                        <Play size={13} color={theme.colors.textPrimary} />
                      )}
                      <Text className="text-xs font-bold text-textPrimary">
                        {userPlaybackStatus.playing ? 'Tạm dừng' : 'Nghe lại giọng bạn'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      className="flex-row items-center gap-1.5 bg-primary px-4 py-2.5 rounded-xl shadow-sm"
                      onPress={handleProceedNextTurn}
                      activeOpacity={0.85}
                    >
                      <Text className="text-xs font-bold text-primaryForeground">
                        {currentTurnIndex + 1 === turns.length ? 'Xem tổng kết' : 'Lượt tiếp theo'}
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

