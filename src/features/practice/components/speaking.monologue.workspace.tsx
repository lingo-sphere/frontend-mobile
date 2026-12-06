import { usePracticeReview } from '../hooks/use.practice.review'
import { PracticeReviewPanel } from '@/features/practice/components/practice.review.panel'
import { randomUUID } from 'expo-crypto'
import { showToast } from '@/components/ui/feedback/feedback.service'
/**
 * @file speaking-monologue-workspace.tsx
 * @description Workspace luyện nói độc thoại chuẩn TOEIC với đồng hồ đếm ngược 2 thì,
 * 3 cấp độ Scaffolding (Easy/Medium/Hard), hỗ trợ ảnh miêu tả Part 2 và audio mẫu.
 */

import { useState, useEffect, useRef, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Modal,
  ActivityIndicator,
} from 'react-native'
import { Image } from 'expo-image'
import {
  useAudioRecorder,
  useAudioPlayer,
  useAudioPlayerStatus,
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
} from 'expo-audio'
import {
  Square,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Clock,
  Volume2,
  Maximize2,
  X,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Award,
  Layers,
  FastForward,
} from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { resolveMediaUrl } from '@/lib/media.utils'
import {
  practiceService,
  type BackendSpeakingExercise,
  type SpeechAssessmentResult,
} from '@/features/practice/services/practice.service'
import type { DifficultyLevel } from '@/features/practice/types/speaking'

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

type Phase = 'idle' | 'preparing' | 'recording' | 'reviewing'

interface SpeakingMonologueWorkspaceProps {
  exercise: BackendSpeakingExercise
  onBack: () => void
  onSuccess?: () => void
}

export function SpeakingMonologueWorkspace({
  exercise,
  onSuccess,
}: SpeakingMonologueWorkspaceProps) {
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  // Cấp độ thích ứng: EASY, MEDIUM, HARD
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyLevel>('MEDIUM')
  const [phase, setPhase] = useState<Phase>('idle')

  // Thời gian đếm ngược
  const [prepTimeLeft, setPrepTimeLeft] = useState(45)
  const [speakTimeLeft, setSpeakTimeLeft] = useState(45)
  const [totalSpeakingDuration, setTotalSpeakingDuration] = useState(0)

  // Ghi âm & Âm thanh
  const [recordedUri, setRecordedUri] = useState<string | null>(null)
  const [attemptsCount, setAttemptsCount] = useState(0)
  const [isEvaluating, setIsEvaluating] = useState(false)
  const [assessmentResult, setAssessmentResult] = useState<SpeechAssessmentResult | null>(null)
  const reviewState = usePracticeReview('SPEAKING', assessmentResult?.submission_id, Number.isFinite(assessmentResult?.overall_score))

  // Media & Giao diện
  const [showViTranslation, setShowViTranslation] = useState(false)
  const [isImageModalOpen, setIsImageModalOpen] = useState(false)
  const [activeDescribeStep, setActiveDescribeStep] = useState<number>(1)
  const [showHints, setShowHints] = useState(true)

  // Audio Recorders & Players
  const gradingRequestId = useRef<string | null>(null)
  useEffect(() => { gradingRequestId.current = null }, [recordedUri, selectedDifficulty])
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY)
  const playbackPlayer = useAudioPlayer(recordedUri)
  const playbackStatus = useAudioPlayerStatus(playbackPlayer)

  // Reference audio player
  const resolvedRefAudioUrl = useMemo(() => {
    return resolveMediaUrl((exercise as any).reference_media_id)
  }, [exercise])
  const refAudioPlayer = useAudioPlayer(resolvedRefAudioUrl || null)
  const refAudioStatus = useAudioPlayerStatus(refAudioPlayer)

  // Hình ảnh Part 2
  const resolvedImageUrl = useMemo(() => {
    const raw = (exercise as any).prompt_media_id || (exercise as any).image_url
    return resolveMediaUrl(raw)
  }, [exercise])

  // Cấu hình thời gian theo độ khó
  const timeConfig = useMemo(() => {
    const tiered = (exercise as any).tiered_time_limits
    if (selectedDifficulty === 'EASY') {
      return {
        prep: tiered?.easy?.preparation_time_seconds ?? 60,
        speak: tiered?.easy?.response_time_seconds ?? 60,
        allowHints: true,
        maxTakes: 999,
      }
    }
    if (selectedDifficulty === 'HARD') {
      return {
        prep: tiered?.hard?.preparation_time_seconds ?? 20,
        speak: tiered?.hard?.response_time_seconds ?? 30,
        allowHints: false,
        maxTakes: 1,
      }
    }
    return {
      prep: tiered?.medium?.preparation_time_seconds ?? (exercise.preparation_time_seconds || 45),
      speak: tiered?.medium?.response_time_seconds ?? (exercise.response_time_seconds || 45),
      allowHints: true,
      maxTakes: 3,
    }
  }, [exercise, selectedDifficulty])

  // Reset thời gian khi đổi độ khó hoặc bài tập
  useEffect(() => {
    if (phase === 'idle') {
      setPrepTimeLeft(timeConfig.prep)
      setSpeakTimeLeft(timeConfig.speak)
    }
  }, [timeConfig, phase])

  // Dừng mọi âm thanh khi thoát
  useEffect(() => {
    return () => {
      try {
        if (playbackStatus.playing) playbackPlayer.pause()
        if (refAudioStatus.playing) refAudioPlayer.pause()
      } catch {}
    }
  }, [playbackPlayer, playbackStatus, refAudioPlayer, refAudioStatus])

  // Timer điều khiển 2 giai đoạn: Preparing -> Recording
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>

    if (phase === 'preparing') {
      interval = setInterval(() => {
        setPrepTimeLeft((prev) => {
          if (prev <= 1) {
            // Hết giờ chuẩn bị -> Tự động bắt đầu ghi âm!
            clearInterval(interval)
            triggerStartRecording()
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } else if (phase === 'recording') {
      interval = setInterval(() => {
        setTotalSpeakingDuration((d) => d + 1)
        setSpeakTimeLeft((prev) => {
          if (prev <= 1) {
            // Hết giờ nói -> Tự động dừng ghi âm!
            clearInterval(interval)
            triggerStopRecording()
            return 0
          }
          return prev - 1
        })
      }, 1000)
    }

    return () => {
      if (interval) clearInterval(interval)
    }
  }, [phase])

  // Bắt đầu chuẩn bị
  const handleStartPractice = () => {
    setRecordedUri(null)
    setAssessmentResult(null)
    setTotalSpeakingDuration(0)
    setPrepTimeLeft(timeConfig.prep)
    setSpeakTimeLeft(timeConfig.speak)
    setPhase('preparing')
  }

  // Bỏ qua thời gian chuẩn bị -> Nói ngay
  const handleSkipPreparation = () => {
    triggerStartRecording()
  }

  // Hàm kích hoạt ghi âm
  const triggerStartRecording = async () => {
    try {
      const permission = await requestRecordingPermissionsAsync()
      if (!permission.granted) {
        setPhase('idle')
        return
      }

      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      })

      await recorder.prepareToRecordAsync()
      recorder.record()

      setPhase('recording')
      setSpeakTimeLeft(timeConfig.speak)
      setTotalSpeakingDuration(0)
      setRecordedUri(null)
      setAssessmentResult(null)
    } catch {
      setPhase('idle')
    }
  }

  // Hàm dừng ghi âm
  const triggerStopRecording = async () => {
    try {
      await recorder.stop()
      setRecordedUri(recorder.uri)
      setAttemptsCount((prev) => prev + 1)
      setPhase('reviewing')
    } catch {
      setPhase('idle')
    }
  }

  // Thu âm lại
  const handleRerecord = () => {
    if (selectedDifficulty === 'HARD' && attemptsCount >= timeConfig.maxTakes) {
      return
    }
    setRecordedUri(null)
    setAssessmentResult(null)
    setTotalSpeakingDuration(0)
    setPrepTimeLeft(timeConfig.prep)
    setSpeakTimeLeft(timeConfig.speak)
    setPhase('idle')
  }

  // Phát lại âm thanh thu âm của học viên
  const togglePlayback = () => {
    if (!recordedUri) return
    if (playbackStatus.playing) {
      playbackPlayer.pause()
    } else {
      playbackPlayer.play()
    }
  }

  // Phát audio mẫu
  const toggleReferenceAudio = () => {
    if (!resolvedRefAudioUrl) return
    if (refAudioStatus.playing) {
      refAudioPlayer.pause()
    } else {
      refAudioPlayer.play()
    }
  }

  // Gửi bài chấm điểm AI trực tiếp qua Gemini Multimodal & Đồng bộ Dashboard
  const handleEvaluate = async () => {
    if (!recordedUri) return
    setIsEvaluating(true)
    try {
      const audioBase64 = await uriToBase64(recordedUri)
      const res = await practiceService.submitSpeakingAttempt({
        request_id: gradingRequestId.current || (gradingRequestId.current = randomUUID()),
        exercise_id: exercise._id,
        audio_data: audioBase64,
        recording_duration_seconds: totalSpeakingDuration || timeConfig.speak - speakTimeLeft,
        preparation_time_seconds: timeConfig.prep - prepTimeLeft,
        difficulty_chosen: selectedDifficulty,
      })

      const attempt = (res as any)?.attempt || res
      const analysis = (res as any)?.analysis
      if (attempt.status !== 'COMPLETED' || typeof attempt.overall_score !== 'number') {
        throw new Error(
          isVi
            ? 'Chưa nhận được kết quả Speaking hợp lệ; chưa ghi nhận điểm.'
            : 'No valid Speaking result received; score was not recorded.',
        )
      }
      setAssessmentResult({
        submission_id: String(attempt._id || attempt.id),
        overall_score: attempt.overall_score ?? null,
        pronunciation_score: attempt.pronunciation_score ?? null,
        fluency_score: attempt.fluency_score ?? null,
        grammar_score: attempt.grammar_score ?? null,
        vocabulary_score: attempt.vocabulary_score ?? null,
        coherence_score: attempt.coherence_score ?? null,
        transcribed_text: attempt.transcription || analysis?.transcript_clean || '',
        feedback_vi:
          analysis?.pedagogical_feedback?.actionable_tips?.[0] ||
          (isVi ? 'Xem nhận xét chi tiết từ AI.' : 'See detailed AI feedback.'),
        phoneme_errors: analysis?.pronunciation_analysis?.phoneme_errors || [],
        stress_errors: analysis?.pronunciation_analysis?.stress_errors || [],
        grammar_errors: analysis?.grammar_analysis?.error_breakdown || [],
        context_evaluation: analysis?.context_evaluation,
        grammar_target_evaluation: analysis?.grammar_target_evaluation || [],
      } as any)
      onSuccess?.()
    } catch (err) {
      console.warn('Evaluation failed:', err)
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


  const isDescribePicture = exercise.exercise_type === 'DESCRIBE_PICTURE'
  const expectedKeywords = (exercise as any).expected_keywords || []
  const expectedStructure = (exercise as any).expected_structure || []

  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="p-4 pb-20"
      showsVerticalScrollIndicator={false}
    >
      {/* 1. Chọn Cấp độ Thích ứng (Scaffolding Selector) */}
      <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-xs mb-4">
        <View className="flex-row items-center justify-between mb-2.5">
          <View className="flex-row items-center gap-1.5">
            <Layers size={14} color={theme.colors.primary} />
            <Text className="text-xs font-black text-textPrimary">
              {isVi ? 'Cấp Độ Luyện Tập' : 'Practice Difficulty'}
            </Text>
          </View>
          <Text className="text-[10px] text-textTertiary font-semibold">
            {selectedDifficulty === 'EASY'
              ? isVi
                ? 'Nhiều gợi ý • Thư thả'
                : 'More hints • Relaxed pace'
              : selectedDifficulty === 'MEDIUM'
              ? isVi
                ? 'Chuẩn phòng thi TOEIC'
                : 'TOEIC exam standard'
              : isVi
                ? 'Áp lực cao • 1 Lượt duy nhất'
                : 'High pressure • 1 Take only'}
          </Text>
        </View>

        <View className="flex-row gap-2">
          {(['EASY', 'MEDIUM', 'HARD'] as DifficultyLevel[]).map((level) => {
            const isSelected = selectedDifficulty === level
            const labels = {
              EASY: isVi ? 'Dễ (Easy)' : 'Easy',
              MEDIUM: isVi ? 'Vừa (Medium)' : 'Medium',
              HARD: isVi ? 'Khó (Hard)' : 'Hard',
            }
            const colors = {
              EASY: isSelected ? 'bg-emerald-600 border-emerald-600' : 'bg-surfaceSubtle border-border/60',
              MEDIUM: isSelected ? 'bg-primary border-primary' : 'bg-surfaceSubtle border-border/60',
              HARD: isSelected ? 'bg-rose-600 border-rose-600' : 'bg-surfaceSubtle border-border/60',
            }

            return (
              <TouchableOpacity
                key={level}
                disabled={phase === 'preparing' || phase === 'recording'}
                className={`flex-1 py-2 rounded-xl items-center border ${colors[level]} ${
                  phase === 'preparing' || phase === 'recording' ? 'opacity-50' : ''
                }`}
                onPress={() => setSelectedDifficulty(level)}
                activeOpacity={0.8}
              >
                <Text
                  className={`text-xs font-bold ${
                    isSelected ? 'text-white' : 'text-textSecondary'
                  }`}
                >
                  {labels[level]}
                </Text>
              </TouchableOpacity>
            )
          })}
        </View>
      </View>

      {/* 2. Đề bài & Hướng dẫn (Prompt Card) */}
      <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-row items-center gap-2">
            <View className="bg-primary/10 px-2.5 py-1 rounded-xl border border-primary/20">
              <Text className="text-[11px] font-black text-primary">
                Part {exercise.toeic_part ?? 1} • {exercise.exercise_type || 'READ_ALOUD'}
              </Text>
            </View>
            <View className="bg-surfaceSubtle px-2 py-0.5 rounded-lg border border-border/60">
              <Text className="text-[10px] font-bold text-textTertiary">
                {exercise.cefr_level || 'B1'}
              </Text>
            </View>
          </View>

          {/* Nút nghe audio mẫu nếu có */}
          {resolvedRefAudioUrl ? (
            <TouchableOpacity
              onPress={toggleReferenceAudio}
              className={`flex-row items-center gap-1 px-2.5 py-1 rounded-xl border ${
                refAudioStatus.playing
                  ? 'bg-primary border-primary'
                  : 'bg-primary/10 border-primary/25'
              }`}
              activeOpacity={0.8}
            >
              <Volume2
                size={13}
                color={refAudioStatus.playing ? '#ffffff' : theme.colors.primary}
              />
              <Text
                className={`text-[11px] font-bold ${
                  refAudioStatus.playing ? 'text-white' : 'text-primary'
                }`}
              >
                {refAudioStatus.playing
                  ? isVi
                    ? 'Đang phát...'
                    : 'Playing...'
                  : isVi
                    ? 'Nghe mẫu'
                    : 'Sample audio'}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Nội dung đề tiếng Anh */}
        <Text className="text-base font-black text-textPrimary leading-7 mb-2">
          {exercise.prompt_text_en || exercise.title || 'Practice speaking this sentence clearly.'}
        </Text>

        {/* Dịch tiếng Việt song ngữ */}
        {exercise.prompt_text_vi ? (
          <View className="mt-1">
            <TouchableOpacity
              onPress={() => setShowViTranslation(!showViTranslation)}
              className="flex-row items-center gap-1 mb-1"
            >
              <Text className="text-[11px] font-bold text-primary">
                {showViTranslation
                  ? isVi
                    ? 'Ẩn bản dịch tiếng Việt'
                    : 'Hide Vietnamese translation'
                  : isVi
                    ? 'Xem bản dịch tiếng Việt'
                    : 'Show Vietnamese translation'}
              </Text>
              {showViTranslation ? (
                <ChevronUp size={12} color={theme.colors.primary} />
              ) : (
                <ChevronDown size={12} color={theme.colors.primary} />
              )}
            </TouchableOpacity>
            {showViTranslation && (
              <View className="bg-surfaceSubtle p-3 rounded-2xl border border-border/60">
                <Text className="text-xs text-textSecondary leading-5">
                  {exercise.prompt_text_vi}
                </Text>
              </View>
            )}
          </View>
        ) : null}

        {/* 3. Hiển thị Hình ảnh miêu tả cho Part 2 (Describe Picture) */}
        {isDescribePicture && resolvedImageUrl ? (
          <View className="mt-3">
            <View className="relative rounded-2xl overflow-hidden border border-border/80 bg-surfaceSubtle shadow-xs">
              <Image
                source={{ uri: resolvedImageUrl }}
                style={{ width: '100%', height: 220 }}
                contentFit="contain"
                transition={200}
              />
              <TouchableOpacity
                onPress={() => setIsImageModalOpen(true)}
                className="absolute right-2.5 top-2.5 bg-black/70 px-2.5 py-1.5 rounded-xl flex-row items-center gap-1"
                activeOpacity={0.8}
              >
                <Maximize2 size={12} color="#ffffff" />
                <Text className="text-[10px] font-bold text-white">
                  {isVi ? 'Xem chi tiết' : 'Zoom in'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Hướng dẫn 4 bước phân tích tranh TOEIC */}
            <View className="mt-3 bg-surfaceSubtle p-3.5 rounded-2xl border border-border/60">
              <View className="flex-row items-center gap-1.5 mb-2">
                <Sparkles size={13} color={theme.colors.ai} />
                <Text className="text-xs font-bold text-textPrimary">
                  {isVi ? 'Gợi ý 4 Bước Miêu Tả Tranh TOEIC:' : '4-Step TOEIC Picture Description Guide:'}
                </Text>
              </View>

              <View className="flex-row gap-1.5 mb-2.5">
                {[
                  { step: 1, label: isVi ? '1. Bối cảnh' : '1. Setting' },
                  { step: 2, label: isVi ? '2. Nhân vật' : '2. People' },
                  { step: 3, label: isVi ? '3. Hậu cảnh' : '3. Background' },
                  { step: 4, label: isVi ? '4. Cảm xúc' : '4. Mood' },
                ].map((s) => (
                  <TouchableOpacity
                    key={s.step}
                    onPress={() => setActiveDescribeStep(s.step)}
                    className={`flex-1 py-1 rounded-lg items-center border ${
                      activeDescribeStep === s.step
                        ? 'bg-primary border-primary'
                        : 'bg-surface border-border/60'
                    }`}
                  >
                    <Text
                      className={`text-[10px] font-bold ${
                        activeDescribeStep === s.step ? 'text-white' : 'text-textTertiary'
                      }`}
                    >
                      {s.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View className="bg-surface p-2.5 rounded-xl border border-border/50">
                {activeDescribeStep === 1 && (
                  <Text className="text-[11px] text-textSecondary leading-4">
                    <Text className="font-bold text-textPrimary">
                      {isVi ? 'Bối cảnh tổng quan: ' : 'Overall setting: '}
                    </Text>
                    {isVi
                      ? 'Nêu địa điểm bức ảnh (trong nhà/ngoài trời). Mẫu: "This picture was taken in..."'
                      : 'State where the photo was taken (indoors/outdoors). Template: "This picture was taken in..."'}
                  </Text>
                )}
                {activeDescribeStep === 2 && (
                  <Text className="text-[11px] text-textSecondary leading-4">
                    <Text className="font-bold text-textPrimary">
                      {isVi ? 'Nhân vật trung tâm: ' : 'Main subjects: '}
                    </Text>
                    {isVi
                      ? 'Mô tả trang phục và hành động đang làm (Dùng thì Hiện tại tiếp diễn: is/are V-ing).'
                      : 'Describe clothing and current actions (use Present Continuous: is/are V-ing).'}
                  </Text>
                )}
                {activeDescribeStep === 3 && (
                  <Text className="text-[11px] text-textSecondary leading-4">
                    <Text className="font-bold text-textPrimary">
                      {isVi ? 'Hậu cảnh & Đồ vật: ' : 'Background & objects: '}
                    </Text>
                    {isVi
                      ? 'Mẫu: "In the background / On the right side, there are..."'
                      : 'Template: "In the background / On the right side, there are..."'}
                  </Text>
                )}
                {activeDescribeStep === 4 && (
                  <Text className="text-[11px] text-textSecondary leading-4">
                    <Text className="font-bold text-textPrimary">
                      {isVi ? 'Bầu không khí & Cảm xúc: ' : 'Atmosphere & mood: '}
                    </Text>
                    {isVi
                      ? 'Mẫu: "Overall, the atmosphere appears to be cozy and productive."'
                      : 'Template: "Overall, the atmosphere appears to be cozy and productive."'}
                  </Text>
                )}
              </View>
            </View>
          </View>
        ) : null}

        {/* 4. Giàn giáo Từ khóa & Cấu trúc (Scaffolding Hints) */}
        {timeConfig.allowHints && (expectedKeywords.length > 0 || expectedStructure.length > 0) && (
          <View className="mt-3 pt-3 border-t border-border/60">
            <TouchableOpacity
              onPress={() => setShowHints(!showHints)}
              className="flex-row items-center justify-between mb-2"
            >
              <View className="flex-row items-center gap-1.5">
                <Sparkles size={13} color="#f59e0b" />
                <Text className="text-xs font-bold text-textPrimary">
                  {isVi ? 'Gợi Ý Từ Khóa & Cấu Trúc (Scaffolding)' : 'Keyword & Structure Hints (Scaffolding)'}
                </Text>
              </View>
              {showHints ? (
                <ChevronUp size={14} color={theme.colors.textSecondary} />
              ) : (
                <ChevronDown size={14} color={theme.colors.textSecondary} />
              )}
            </TouchableOpacity>

            {showHints && (
              <View className="gap-2">
                {expectedKeywords.length > 0 && (
                  <View>
                    <Text className="text-[10px] font-bold text-textTertiary uppercase mb-1">
                      {isVi ? 'Từ vựng nên dùng:' : 'Suggested vocabulary:'}
                    </Text>
                    <View className="flex-row flex-wrap gap-1.5">
                      {expectedKeywords.map((kw: string, i: number) => (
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

                {expectedStructure.length > 0 && (
                  <View className="mt-1">
                    <Text className="text-[10px] font-bold text-textTertiary uppercase mb-1">
                      {isVi ? 'Cấu trúc câu mẫu:' : 'Sample sentence structures:'}
                    </Text>
                    <View className="gap-1">
                      {expectedStructure.map((st: string, i: number) => (
                        <View key={i} className="bg-surfaceSubtle p-2 rounded-xl border border-border/60">
                          <Text className="text-[11px] font-medium text-textPrimary leading-4">
                            • {st}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}
              </View>
            )}
          </View>
        )}
      </View>

      {/* 5. Bộ Đếm Thời Gian 2 Thì & Ghi Âm (Timed Monologue Controller) */}
      <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm items-center mb-4">
        {/* Phase: IDLE */}
        {phase === 'idle' && (
          <View className="w-full items-center py-3">
            <View className="flex-row items-center gap-4 mb-4">
              <View className="items-center">
                <Text className="text-2xl font-black text-textPrimary">{timeConfig.prep}s</Text>
                <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                  {isVi ? 'Chuẩn bị' : 'Prep time'}
                </Text>
              </View>
              <View className="w-[1px] h-8 bg-border" />
              <View className="items-center">
                <Text className="text-2xl font-black text-textPrimary">{timeConfig.speak}s</Text>
                <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                  {isVi ? 'Thời gian nói' : 'Speak time'}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              className="w-full flex-row items-center justify-center bg-primary py-3.5 rounded-2xl shadow-sm gap-2"
              onPress={handleStartPractice}
              activeOpacity={0.85}
            >
              <Play size={16} color="#ffffff" fill="#ffffff" />
              <Text className="text-xs font-black text-primaryForeground uppercase tracking-wider">
                {isVi ? 'Bắt đầu làm bài (Start)' : 'Start Practice'}
              </Text>
            </TouchableOpacity>

            <Text className="text-[11px] text-textTertiary text-center mt-2.5">
              {isVi
                ? 'Hệ thống sẽ đếm ngược thời gian chuẩn bị trước khi tự động kích hoạt mic'
                : 'The timer will count down preparation time before activating the microphone automatically'}
            </Text>
          </View>
        )}

        {/* Phase: PREPARING (Đang chuẩn bị) */}
        {phase === 'preparing' && (
          <View className="w-full items-center py-2">
            <View className="flex-row items-center gap-1.5 bg-amber-500/10 px-3 py-1 rounded-full border border-amber-500/20 mb-3">
              <Clock size={13} color="#f59e0b" />
              <Text className="text-xs font-black text-amber-600 uppercase tracking-wider">
                {isVi ? 'Thời Gian Chuẩn Bị (Preparation)' : 'Preparation Time'}
              </Text>
            </View>

            <Text className="text-5xl font-black text-amber-500 mb-2 tracking-tight">
              {prepTimeLeft}s
            </Text>

            {/* Thanh tiến trình chuẩn bị */}
            <View className="w-full h-2 rounded-full bg-surfaceSubtle overflow-hidden mb-4">
              <View
                className="h-full bg-amber-500 rounded-full"
                style={{ width: `${(prepTimeLeft / timeConfig.prep) * 100}%` }}
              />
            </View>

            <Text className="text-xs text-textSecondary text-center max-w-[280px] leading-5 mb-4">
              {isVi
                ? 'Đọc kỹ đề bài, sắp xếp ý tưởng và chuẩn bị câu trả lời...'
                : 'Read the prompt carefully, organize your ideas, and prepare your response...'}
            </Text>

            {/* Nút Skip Prep -> Nói ngay */}
            <TouchableOpacity
              className="flex-row items-center gap-1.5 bg-primary px-5 py-2.5 rounded-2xl shadow-sm"
              onPress={handleSkipPreparation}
              activeOpacity={0.85}
            >
              <FastForward size={14} color="#ffffff" />
              <Text className="text-xs font-bold text-primaryForeground">
                {isVi ? 'Tôi đã sẵn sàng • Nói ngay' : "I'm ready • Speak now"}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Phase: RECORDING (Đang nói & Ghi âm) */}
        {phase === 'recording' && (
          <View className="w-full items-center py-2">
            <View className="flex-row items-center gap-1.5 bg-rose-500/10 px-3 py-1 rounded-full border border-rose-500/20 mb-3">
              <View className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              <Text className="text-xs font-black text-rose-600 uppercase tracking-wider">
                {isVi ? 'Đang Ghi Âm Trực Tiếp (Live)' : 'Recording Live'}
              </Text>
            </View>

            <Text className="text-5xl font-black text-rose-600 mb-2 tracking-tight">
              {speakTimeLeft}s
            </Text>

            {/* Thanh tiến trình thời gian nói */}
            <View className="w-full h-2 rounded-full bg-surfaceSubtle overflow-hidden mb-5">
              <View
                className="h-full bg-rose-500 rounded-full"
                style={{ width: `${(speakTimeLeft / timeConfig.speak) * 100}%` }}
              />
            </View>

            {/* Nút bấm dừng thu âm thủ công */}
            <TouchableOpacity
              className="w-16 h-16 rounded-full bg-rose-600 items-center justify-center shadow-md mb-3"
              onPress={triggerStopRecording}
              activeOpacity={0.85}
            >
              <Square size={22} color="#ffffff" fill="#ffffff" />
            </TouchableOpacity>

            <Text className="text-xs text-textSecondary text-center font-medium">
              {isVi
                ? 'Nói to, rõ ràng và phát âm tròn vành rõ chữ. Nhấn nút đỏ để kết thúc sớm.'
                : 'Speak loudly and clearly. Tap the red button to finish early.'}
            </Text>
          </View>
        )}

        {/* Phase: REVIEWING (Đã ghi âm xong, sẵn sàng chấm điểm) */}
        {phase === 'reviewing' && (
          <View className="w-full items-center py-2">
            <View className="flex-row items-center gap-1.5 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20 mb-3">
              <CheckCircle2 size={13} color="#10b981" />
              <Text className="text-xs font-black text-emerald-600 uppercase tracking-wider">
                {isVi
                  ? `Đã Hoàn Thành Lượt Nói (${totalSpeakingDuration}s)`
                  : `Recording Completed (${totalSpeakingDuration}s)`}
              </Text>
            </View>

            {/* Điều khiển nghe lại bài nói của mình */}
            {recordedUri && (
              <View className="flex-row items-center gap-3 mb-4">
                <TouchableOpacity
                  className="flex-row items-center gap-2 px-5 py-2.5 rounded-2xl bg-surfaceSubtle border border-border/80 shadow-xs"
                  onPress={togglePlayback}
                  activeOpacity={0.8}
                >
                  {playbackStatus.playing ? (
                    <Pause size={16} color={theme.colors.textPrimary} />
                  ) : (
                    <Play size={16} color={theme.colors.textPrimary} className="ml-0.5" />
                  )}
                  <Text className="text-xs font-bold text-textPrimary">
                    {playbackStatus.playing
                      ? isVi
                        ? 'Tạm dừng'
                        : 'Pause'
                      : isVi
                        ? 'Nghe lại bài nói của bạn'
                        : 'Replay your recording'}
                  </Text>
                </TouchableOpacity>

                {/* Nút thu âm lại */}
                {selectedDifficulty !== 'HARD' || attemptsCount < timeConfig.maxTakes ? (
                  <TouchableOpacity
                    className="flex-row items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-surfaceSubtle border border-border/60"
                    onPress={handleRerecord}
                    activeOpacity={0.8}
                  >
                    <RotateCcw size={14} color={theme.colors.textSecondary} />
                    <Text className="text-xs font-semibold text-textSecondary">
                      {isVi ? 'Thử lại' : 'Retry'}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            )}

            {/* Nút gửi đánh giá AI */}
            {recordedUri && !assessmentResult && (
              <TouchableOpacity
                className={`w-full flex-row items-center justify-center bg-primary py-3.5 rounded-2xl shadow-sm ${
                  isEvaluating ? 'opacity-60' : ''
                }`}
                onPress={handleEvaluate}
                disabled={isEvaluating}
                activeOpacity={0.85}
              >
                {isEvaluating ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <>
                    <Sparkles size={16} color="#ffffff" className="mr-2" />
                    <Text className="text-xs font-extrabold text-primaryForeground uppercase tracking-wider">
                      {isVi ? 'Chấm Điểm & Phân Tích Giọng Nói AI' : 'Grade & Analyze Speech with AI'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>

      {/* 6. Kết Quả Đánh Giá AI */}
      {assessmentResult && <PracticeReviewPanel state={reviewState} />}
      {assessmentResult && (
        <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
          <View className="flex-row items-center justify-between mb-3 pb-3 border-b border-border/60">
            <View className="flex-row items-center gap-2">
              <Award size={18} color={theme.colors.primary} />
              <Text className="text-sm font-black text-textPrimary">
                {isVi ? 'Báo Cáo Phân Tích AI' : 'AI Speech Report'}
              </Text>
            </View>
            <View className="bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
              <Text className="text-[10px] font-bold text-emerald-600">
                {isVi ? 'Đã chấm điểm' : 'Graded'}
              </Text>
            </View>
          </View>

          {/* 3 Thẻ điểm số */}
          <View className="flex-row justify-around py-2 mb-4 bg-surfaceSubtle rounded-2xl border border-border/60">
            <View className="items-center">
              <Text className="text-2xl font-black text-primary">
                {reviewState.query.data?.overall_score ?? assessmentResult.overall_score ?? null}
              </Text>
              <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                {isVi ? 'Tổng điểm' : 'Overall'}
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

          {/* Nhận diện giọng nói STT */}
          {assessmentResult.transcribed_text ? (
            <View className="mb-3 bg-surfaceSubtle p-3.5 rounded-2xl border border-border/60">
              <Text className="text-[10px] font-extrabold text-textTertiary uppercase mb-1">
                {isVi ? 'Văn bản AI nhận diện được từ giọng bạn:' : 'AI speech-to-text transcript:'}
              </Text>
              <Text className="text-xs text-textPrimary italic leading-5">
                "{assessmentResult.transcribed_text}"
              </Text>
            </View>
          ) : null}

          {/* Phản hồi sư phạm tiếng Việt */}
          {assessmentResult.feedback_vi ? (
            <View className="bg-purple-500/10 p-3.5 rounded-2xl mb-3 border border-purple-500/20">
              <Text className="text-xs font-bold text-purple-900 mb-1">
                {isVi ? 'Nhận xét của AI Tutor:' : 'AI Tutor feedback:'}
              </Text>
              <Text className="text-xs text-purple-800 leading-5">
                {assessmentResult.feedback_vi}
              </Text>
            </View>
          ) : null}

          {/* Cách diễn đạt hay hơn */}
          {assessmentResult.better_version ? (
            <View className="bg-emerald-500/10 p-3.5 rounded-2xl border border-emerald-500/25">
              <Text className="text-xs font-bold text-emerald-800 mb-1">
                {isVi ? 'Cách nói tự nhiên hơn (Bản xứ):' : 'More natural phrasing (Native):'}
              </Text>
              <Text className="text-xs text-emerald-900 leading-5">
                {assessmentResult.better_version}
              </Text>
            </View>
          ) : null}

          {/* Nút luyện lại hoặc sang câu tiếp */}
          <TouchableOpacity
            className="mt-4 flex-row items-center justify-center bg-primary py-3 rounded-2xl"
            onPress={handleRerecord}
            activeOpacity={0.85}
          >
            <RotateCcw size={14} color="#ffffff" className="mr-1.5" />
            <Text className="text-xs font-bold text-primaryForeground">
              {isVi ? 'Luyện tập lại bài này' : 'Practice this exercise again'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Lightbox Modal phóng to ảnh Part 2 */}
      <Modal
        visible={isImageModalOpen}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsImageModalOpen(false)}
      >
        <View className="flex-1 bg-black/90 justify-center items-center p-4">
          <TouchableOpacity
            className="absolute top-12 right-6 z-10 w-10 h-10 rounded-full bg-white/20 items-center justify-center"
            onPress={() => setIsImageModalOpen(false)}
          >
            <X size={20} color="#ffffff" />
          </TouchableOpacity>
          {resolvedImageUrl && (
            <Image
              source={{ uri: resolvedImageUrl }}
              style={{ width: '100%', height: '80%' }}
              contentFit="contain"
            />
          )}
        </View>
      </Modal>
    </ScrollView>
  )
}

