import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { refreshAfterActivity } from '@/features/progress/utils/refresh.after.activity'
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
  ChevronRight,
  CheckCircle2,
  Award,
  Layers,
  FastForward,
  Target,
  Lock,
  FileText,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { api } from '@/services/api.client'
import { resolveAudioUrl, resolveMediaUrl } from '@/lib/media.utils'
import {
  practiceService,
  type BackendSpeakingExercise,
  type SpeechAssessmentResult,
} from '@/features/practice/services/practice.service'
import type {
  DifficultyLevel,
  SpeakingAttempt,
} from '@/features/practice/types/speaking'
import { audioFromUri } from '@/features/practice/lib/speaking.audio'
import {
  getSavedSpeakingTimeModePreference,
  resolveSpeakingPolicy,
  saveSpeakingTimeModePreference,
} from '@/features/practice/lib/speaking.policy'
import {
  useSpeakingSession,
  type RecordingSubmission,
} from '@/features/practice/hooks/use.speaking.session'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

type Phase = 'idle' | 'preparing' | 'recording' | 'reviewing'

function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds || 0))
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`
}

interface SpeakingMonologueWorkspaceProps {
  exercise: BackendSpeakingExercise
  onBack: () => void
  onSuccess?: () => void
  onCompletedAttempt?: (attempt: SpeakingAttempt) => void
  /** Bài đã lưu nhưng đang chấm nền: chuyển người học sang Lịch sử. */
  onQueued?: () => void
  onDirtyChange?: (dirty: boolean) => void
}

export function SpeakingMonologueWorkspace({
  exercise,
  onSuccess,
  onCompletedAttempt,
  onQueued,
  onDirtyChange,
}: SpeakingMonologueWorkspaceProps) {
  useUiLanguage()
  const { colors } = useTheme()
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const vi = isVi
  const queryClient = useQueryClient()
  // Cấp độ thích ứng: EASY, MEDIUM, HARD
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyLevel>('MEDIUM')
  useEffect(() => {
    let active = true
    void getSavedSpeakingTimeModePreference().then((saved) => {
      if (active) setSelectedDifficulty(saved)
    })
    return () => {
      active = false
    }
  }, [])
  const [phase, setPhase] = useState<Phase>('idle')

  // Thời gian đếm ngược
  const [prepTimeLeft, setPrepTimeLeft] = useState(45)
  const [speakTimeLeft, setSpeakTimeLeft] = useState(45)
  const [totalSpeakingDuration, setTotalSpeakingDuration] = useState(0)

  // Ghi âm & Âm thanh
  const [recordedUri, setRecordedUri] = useState<string | null>(null)
  const [isEvaluating, setIsEvaluating] = useState(false)
  const [gradingStatusText, setGradingStatusText] = useState<string>('')
  const session = useSpeakingSession(exercise._id, selectedDifficulty)
  const takeRef = useRef<RecordingSubmission | null>(null)
  const submittedRef = useRef(false)
  const [assessmentResult, setAssessmentResult] = useState<SpeechAssessmentResult | null>(null)
  const [completedAttempt, setCompletedAttempt] = useState<SpeakingAttempt | null>(null)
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
  useEffect(() => () => { void recorder.stop().catch(() => {}) }, [recorder])
  const playbackPlayer = useAudioPlayer(recordedUri, { updateInterval: 150 })
  const playbackStatus = useAudioPlayerStatus(playbackPlayer)

  // Nội dung bài & Audio mẫu (R2 / Media ID + TTS Fallback)
  const sourceText = ((exercise as any).source_text as string | undefined)?.trim() || ''
  const sourceTextVi = ((exercise as any).source_text_vi as string | undefined)?.trim() || ''
  const targetPhoneticsLabels = useMemo<string[]>(
    () =>
      Array.isArray((exercise as any).target_phonetics_labels)
        ? ((exercise as any).target_phonetics_labels as string[]).filter(Boolean)
        : [],
    [exercise],
  )
  const rawRefMediaId = ((exercise as any).reference_media_id as string | undefined)?.trim() || ''
  const targetRefText =
    sourceText ||
    ((exercise as any).reference_transcript as string | undefined)?.trim() ||
    (exercise.prompt_text_en || '').trim()
  const directRefAudioUrl = useMemo(() => {
    if (!rawRefMediaId || /^[a-f\d]{24}$/i.test(rawRefMediaId)) return ''
    return resolveMediaUrl(rawRefMediaId)
  }, [rawRefMediaId])
  const [generatedRefAudioUrl, setGeneratedRefAudioUrl] = useState<string | null>(null)
  const [isLoadingRefAudio, setIsLoadingRefAudio] = useState(false)
  const pendingPlayRefAudio = useRef(false)
  const activeRefAudioUrl = directRefAudioUrl || generatedRefAudioUrl || null
  const canPlayRefAudio = Boolean(rawRefMediaId || targetRefText)
  const refAudioPlayer = useAudioPlayer(activeRefAudioUrl)
  const refAudioStatus = useAudioPlayerStatus(refAudioPlayer)

  useEffect(() => {
    setGeneratedRefAudioUrl(null)
    pendingPlayRefAudio.current = false
  }, [exercise._id])

  useEffect(() => {
    if (activeRefAudioUrl && pendingPlayRefAudio.current) {
      pendingPlayRefAudio.current = false
      try {
        refAudioPlayer.play()
      } catch {}
    }
  }, [activeRefAudioUrl, refAudioPlayer])

  // Hình ảnh Part 2
  const resolvedImageUrl = useMemo(() => {
    const raw = (exercise as any).prompt_media_id || (exercise as any).image_url
    return resolveMediaUrl(raw)
  }, [exercise])

  // Cấu hình thời gian theo độ khó: ưu tiên chính sách server cấp cho phiên, nếu chưa có thì dùng cùng công thức với backend
  const policy = useMemo(
    () => session.policy ?? resolveSpeakingPolicy(exercise as any, selectedDifficulty),
    [session.policy, exercise, selectedDifficulty],
  )
  const timeConfig = useMemo(
    () => ({
      prep: policy.preparation_time_seconds,
      speak: policy.response_time_seconds,
      allowHints: policy.show_hints,
      maxTakes: policy.max_record_attempts,
    }),
    [policy],
  )
  const attemptsCount = session.counts.turn_0 || 0
  const takesUsed = attemptsCount
  const takesExhausted = attemptsCount >= timeConfig.maxTakes
  const tierLocked =
    takesUsed > 0 || phase === 'preparing' || phase === 'recording' || isEvaluating

  // Reset thời gian khi đổi độ khó hoặc bài tập
  useEffect(() => {
    if (phase === 'idle') {
      setPrepTimeLeft(timeConfig.prep)
      setSpeakTimeLeft(timeConfig.speak)
    }
  }, [timeConfig, phase])

  // Thông báo trạng thái đang luyện / chưa nộp bài cho màn hình cha
  const isDirty =
    phase === 'preparing' ||
    phase === 'recording' ||
    (phase === 'reviewing' && !assessmentResult) ||
    isEvaluating
  useEffect(() => {
    onDirtyChange?.(isDirty)
  }, [isDirty, onDirtyChange])
  useEffect(() => {
    return () => {
      onDirtyChange?.(false)
    }
  }, [onDirtyChange])

  // Dừng mọi âm thanh khi thoát (không phụ thuộc playbackStatus/refAudioStatus để tránh tự pause khi đang phát)
  useEffect(() => {
    return () => {
      try {
        playbackPlayer.pause()
      } catch {}
    }
  }, [playbackPlayer])

  useEffect(() => {
    return () => {
      try {
        refAudioPlayer.pause()
      } catch {}
    }
  }, [refAudioPlayer])

  // Timer điều khiển 2 giai đoạn: Preparing -> Recording (chỉ cập nhật state thuần)
  useEffect(() => {
    if (phase === 'preparing') {
      const interval = setInterval(() => {
        setPrepTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1))
      }, 1000)
      return () => clearInterval(interval)
    }
    if (phase === 'recording') {
      const interval = setInterval(() => {
        setTotalSpeakingDuration((d) => d + 1)
        setSpeakTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1))
      }, 1000)
      return () => clearInterval(interval)
    }
    return undefined
  }, [phase])

  // Bắt đầu chuẩn bị: mở phiên thu âm trên server để nhận chính sách và số lượt thu
  const handleStartPractice = async () => {
    if (submittedRef.current) {
      session.reset()
      submittedRef.current = false
    }
    try {
      await session.ensure()
    } catch (error) {
      showToast({
        type: 'error',
        message: error instanceof Error ? error.message : tUi('Chưa mở được phiên luyện nói. Hãy thử lại.'),
      })
      return
    }
    const fresh = session.getPolicy() ?? policy
    if ((session.counts.turn_0 || 0) >= fresh.max_record_attempts) {
      showToast({ type: 'error', message: tUi('Bạn đã dùng hết số lần thu âm của phiên này.') })
      return
    }
    saveSpeakingTimeModePreference(selectedDifficulty)
    takeRef.current = null
    setRecordedUri(null)
    setAssessmentResult(null)
    setTotalSpeakingDuration(0)
    setPrepTimeLeft(fresh.preparation_time_seconds)
    setSpeakTimeLeft(fresh.response_time_seconds)
    if (fresh.preparation_time_seconds <= 0) {
      await triggerStartRecording(fresh.response_time_seconds)
    } else {
      setPhase('preparing')
    }
  }

  // Bỏ qua thời gian chuẩn bị -> Nói ngay
  const handleSkipPreparation = () => {
    void triggerStartRecording()
  }

  // Hàm kích hoạt ghi âm
  const triggerStartRecording = async (responseTimeOverride?: number) => {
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

      setSpeakTimeLeft(Math.max(1, responseTimeOverride ?? timeConfig.speak))
      setTotalSpeakingDuration(0)
      setRecordedUri(null)
      setAssessmentResult(null)
      setPhase('recording')
    } catch {
      setPhase('idle')
    }
  }

  // Hàm dừng ghi âm: xin server cấp phép lượt thu trước khi giữ bản ghi
  const triggerStopRecording = async () => {
    try {
      await recorder.stop()
      const uri = recorder.uri
      if (!uri) throw new Error('missing uri')
      try {
        takeRef.current = await session.reserve(0)
      } catch (error) {
        takeRef.current = null
        showToast({
          type: 'error',
          message:
            error instanceof Error
              ? error.message
              : tUi('Không xin được lượt thu âm. Bản ghi chưa được giữ.'),
        })
        setPhase('idle')
        return
      }
      setRecordedUri(uri)
      setPhase('reviewing')
    } catch {
      setPhase('idle')
    }
  }

  // Tự động chuyển phase khi đồng hồ đếm về 0 (tách side effect ra khỏi state updater)
  const startRecordingRef = useRef(triggerStartRecording)
  startRecordingRef.current = triggerStartRecording
  const stopRecordingRef = useRef(triggerStopRecording)
  stopRecordingRef.current = triggerStopRecording
  const autoTransitioningRef = useRef(false)

  useEffect(() => {
    autoTransitioningRef.current = false
  }, [phase])

  useEffect(() => {
    if (phase === 'preparing' && prepTimeLeft <= 0 && !autoTransitioningRef.current) {
      autoTransitioningRef.current = true
      void startRecordingRef.current()
    }
  }, [phase, prepTimeLeft])

  useEffect(() => {
    if (phase === 'recording' && speakTimeLeft <= 0 && !autoTransitioningRef.current) {
      autoTransitioningRef.current = true
      void stopRecordingRef.current()
    }
  }, [phase, speakTimeLeft])

  // Hủy bản thu hiện tại (không tính lượt thu trên server)
  const handleCancelRecording = async () => {
    try {
      await recorder.stop()
    } catch {}
    await setAudioModeAsync({
      allowsRecording: false,
      playsInSilentMode: true,
    }).catch(() => {})
    takeRef.current = null
    setRecordedUri(null)
    setTotalSpeakingDuration(0)
    setPrepTimeLeft(timeConfig.prep)
    setSpeakTimeLeft(timeConfig.speak)
    setPhase('idle')
  }

  // Thu âm lại: chỉ được phép khi còn lượt thu theo chính sách của server
  const handleRerecord = () => {
    if (takesExhausted) {
      showToast({
        type: 'error',
        message: vi
          ? 'Bạn đã dùng hết số lần thu âm của phiên này.'
          : 'You have used all recording takes for this session.',
      })
      return
    }
    try {
      playbackPlayer.pause()
    } catch {}
    takeRef.current = null
    setRecordedUri(null)
    setAssessmentResult(null)
    setCompletedAttempt(null)
    setTotalSpeakingDuration(0)
    setPrepTimeLeft(timeConfig.prep)
    setSpeakTimeLeft(timeConfig.speak)
    setPhase('idle')
  }

  // Luyện lại bài này sau khi đã có kết quả: bắt đầu phiên thu âm mới
  const handlePracticeAgain = () => {
    session.reset()
    submittedRef.current = false
    takeRef.current = null
    setRecordedUri(null)
    setAssessmentResult(null)
    setCompletedAttempt(null)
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
      if (playbackStatus.didJustFinish) {
        void playbackPlayer.seekTo(0)
      }
      playbackPlayer.play()
    }
  }

  // Phát audio mẫu (hỗ trợ media ID hoặc fallback tạo giọng đọc TTS/R2)
  const toggleReferenceAudio = async () => {
    if (!canPlayRefAudio || isLoadingRefAudio) return
    if (refAudioStatus.playing) {
      refAudioPlayer.pause()
      return
    }
    if (activeRefAudioUrl) {
      if (refAudioStatus.didJustFinish) {
        void refAudioPlayer.seekTo(0)
      }
      refAudioPlayer.play()
      return
    }

    setIsLoadingRefAudio(true)
    try {
      let resolved = ''
      if (rawRefMediaId && /^[a-f\d]{24}$/i.test(rawRefMediaId)) {
        try {
          const media = await api.get<{ storage_key?: string }>(`/media/files/${rawRefMediaId}`)
          if (media?.storage_key) {
            resolved = resolveAudioUrl(media.storage_key)
          }
        } catch {
          // Fallback to TTS below
        }
      }
      if (!resolved && targetRefText) {
        const res = await api.post<{ url?: string }>('/media/practice/audio/generate', {
          text: targetRefText,
          category: 'speaking',
        })
        if (res?.url) {
          resolved = resolveAudioUrl(res.url)
        }
      }
      if (!resolved) {
        throw new Error(vi ? 'Chưa tải được audio mẫu.' : 'Could not load reference audio.')
      }
      pendingPlayRefAudio.current = true
      setGeneratedRefAudioUrl(resolved)
    } catch (err) {
      showToast({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : vi
              ? 'Không thể phát âm thanh mẫu. Vui lòng thử lại.'
              : 'Could not play reference audio. Please retry.',
      })
    } finally {
      setIsLoadingRefAudio(false)
    }
  }

  // Gửi bài chấm điểm AI trực tiếp qua Gemini Multimodal & Đồng bộ Dashboard
  const handleEvaluate = async () => {
    if (!recordedUri) return
    const take = takeRef.current
    if (!take) {
      showToast({
        type: 'error',
        message: vi
          ? 'Bản thu chưa được cấp phép lượt thu âm. Hãy thu âm lại.'
          : 'Recording take was not reserved. Please record again.',
      })
      return
    }
    try {
      playbackPlayer.pause()
    } catch {}
    setIsEvaluating(true)
    setGradingStatusText(
      vi ? 'Đang gửi bản ghi âm lên hệ thống chấm điểm...' : 'Uploading your recording for grading...',
    )
    try {
      const audio = await audioFromUri(recordedUri)
      const duration = Math.min(
        totalSpeakingDuration || timeConfig.speak - speakTimeLeft,
        timeConfig.speak,
      )
      const res = await practiceService.submitSpeakingAttempt(
        {
          request_id: gradingRequestId.current || (gradingRequestId.current = randomUUID()),
          exercise_id: exercise._id,
          ...take,
          ...audio,
          recording_duration_seconds: duration,
          preparation_time_seconds: timeConfig.prep,
          difficulty_chosen: selectedDifficulty,
        },
        (progress) => {
          const status = String(progress?.status || '').toUpperCase()
          const completed = Number(progress?.completed_turns ?? progress?.completed ?? 0)
          const pending = Number(progress?.pending_turns ?? progress?.pending ?? 0)
          if (completed > 0 || pending > 0) {
            setGradingStatusText(
              vi
                ? `Đang phân tích phát âm & ngôn ngữ (${completed}/${completed + pending})...`
                : `Analyzing pronunciation & language (${completed}/${completed + pending})...`,
            )
          } else if (status === 'PROCESSING') {
            setGradingStatusText(
              vi
                ? 'Azure Speech & AI đang chấm phát âm, độ trôi chảy và ngữ pháp...'
                : 'Azure Speech & AI are evaluating pronunciation, fluency, and grammar...',
            )
          } else {
            setGradingStatusText(
              vi ? 'Đang chờ lượt chấm điểm AI...' : 'Queued for AI speaking evaluation...',
            )
          }
        },
      )

      // Bài đã được lưu nhưng server vẫn đang chấm hoặc chấm lỗi: không báo "mất điểm", chuyển sang lịch sử
      if (['PENDING', 'PROCESSING', 'FAILED'].includes(String((res as any)?.status)) && (res as any)?.request_id) {
        submittedRef.current = true
        showToast({
          type: (res as any).status === 'FAILED' ? 'error' : 'info',
          message:
            (res as any).status === 'FAILED'
              ? String((res as any).error || tUi('Bản thu đã lưu nhưng chưa chấm được. Xem lịch sử để thử lại.'))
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
      if (attempt.status !== 'COMPLETED' || typeof attempt.overall_score !== 'number') {
        throw new Error(
          vi
            ? 'Chưa nhận được kết quả Speaking hợp lệ; chưa ghi nhận điểm.'
            : 'No valid Speaking result received; score was not recorded.',
        )
      }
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
        coherence_score: attempt.coherence_score ?? null,
        transcribed_text: attempt.transcription || analysis?.transcript_clean || '',
        feedback_vi:
          attempt.ai_evaluation?.overall_feedback ||
          analysis?.pedagogical_feedback?.actionable_tips?.[0] ||
          (vi ? 'Xem nhận xét chi tiết từ AI.' : 'See detailed AI feedback.'),
        phoneme_errors: analysis?.pronunciation_analysis?.phoneme_errors || [],
        stress_errors: analysis?.pronunciation_analysis?.stress_errors || [],
        grammar_errors: analysis?.grammar_analysis?.error_breakdown || [],
        context_evaluation: analysis?.context_evaluation,
        grammar_target_evaluation: analysis?.grammar_target_evaluation || [],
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
      setGradingStatusText('')
    }
  }


  const isDescribePicture = exercise.exercise_type === 'DESCRIBE_PICTURE'
  const expectedKeywords = (exercise as any).expected_keywords || []
  const expectedStructure = (exercise as any).expected_structure || []
  const playbackCurrent = Math.max(0, playbackStatus.currentTime || 0)
  const playbackTotal = Math.max(
    playbackStatus.duration || 0,
    totalSpeakingDuration || 0,
    1,
  )
  const playbackProgressPct = Math.min(
    100,
    Math.max(0, (playbackCurrent / playbackTotal) * 100),
  )

  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="p-4 pb-20"
      showsVerticalScrollIndicator={false}
    >
      {/* 1. Chọn Cấp độ Thích ứng (Scaffolding Selector) */}
      <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-xs mb-4">
        <View className="flex-row items-center justify-between gap-2 mb-2.5">
          <View className="flex-row items-center gap-1.5">
            <Layers size={14} color={colors.primary} />
            <Text className="text-xs font-black text-textPrimary">
              {vi ? 'Cấp Độ Luyện Tập' : 'Practice Pace'}
            </Text>
            {takesUsed > 0 ? (
              <Lock size={11} color={colors.textTertiary} />
            ) : null}
          </View>
          <View className="flex-row items-center gap-1.5">
            <Text className="text-[10px] text-textTertiary font-semibold">
              {selectedDifficulty === 'EASY'
                ? vi
                  ? 'Nhiều gợi ý'
                  : 'More hints'
                : selectedDifficulty === 'MEDIUM'
                  ? vi
                    ? 'Chuẩn TOEIC'
                    : 'Standard'
                  : vi
                    ? 'Áp lực cao'
                    : 'Fast pace'}
            </Text>
            <View className="bg-primarySoft px-2 py-0.5 rounded-lg border border-primary/20">
              <Text
                style={{ fontVariant: ['tabular-nums'] }}
                className="text-[10px] font-extrabold text-primary"
              >
                {vi ? 'Lượt' : 'Takes'}: {takesUsed}/{timeConfig.maxTakes}
              </Text>
            </View>
          </View>
        </View>

        <View className="flex-row gap-2">
          {(['EASY', 'MEDIUM', 'HARD'] as DifficultyLevel[]).map((level) => {
            const isSelected = selectedDifficulty === level
            const labels = {
              EASY: vi ? 'Dễ (Easy)' : 'Easy',
              MEDIUM: vi ? 'Vừa (Medium)' : 'Medium',
              HARD: vi ? 'Khó (Hard)' : 'Hard',
            }

            return (
              <TouchableOpacity
                key={level}
                disabled={tierLocked}
                className={`flex-1 py-2 rounded-xl items-center border ${
                  isSelected
                    ? 'bg-primary border-primary'
                    : 'bg-surfaceSubtle border-border/60'
                } ${tierLocked ? 'opacity-50' : ''}`}
                onPress={() => {
                  if (!tierLocked) setSelectedDifficulty(level)
                }}
                activeOpacity={0.8}
              >
                <Text
                  className={`text-xs font-bold ${
                    isSelected ? 'text-primaryForeground' : 'text-textSecondary'
                  }`}
                >
                  {labels[level]}
                </Text>
              </TouchableOpacity>
            )
          })}
        </View>
        {takesUsed > 0 ? (
          <Text className="text-[10px] text-textTertiary mt-2">
            {vi
              ? 'Đã khóa nhịp độ cho phiên thu hiện tại.'
              : 'Difficulty tier is locked for this recording session.'}
          </Text>
        ) : null}
      </View>

      {/* 2. Đề bài & Hướng dẫn (Prompt Card) */}
      <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
        <View className="flex-row items-center justify-between gap-2 mb-3">
          <View className="flex-row items-center gap-2 flex-1 flex-wrap">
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

          {/* Nút nghe audio mẫu (hỗ trợ R2 media + TTS fallback) */}
          {canPlayRefAudio ? (
            <TouchableOpacity
              onPress={() => void toggleReferenceAudio()}
              disabled={isLoadingRefAudio}
              className={`flex-row items-center gap-1.5 px-2.5 py-1.5 rounded-xl border ${
                refAudioStatus.playing
                  ? 'bg-primary border-primary'
                  : 'bg-primarySoft border-primary/25'
              } ${isLoadingRefAudio ? 'opacity-70' : ''}`}
              activeOpacity={0.8}
            >
              {isLoadingRefAudio ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Volume2
                  size={13}
                  color={refAudioStatus.playing ? colors.primaryForeground : colors.primary}
                />
              )}
              <Text
                className={`text-[11px] font-bold ${
                  refAudioStatus.playing ? 'text-primaryForeground' : 'text-primary'
                }`}
              >
                {isLoadingRefAudio
                  ? vi
                    ? 'Đang tải...'
                    : 'Loading...'
                  : refAudioStatus.playing
                    ? vi
                      ? 'Tạm dừng'
                      : 'Pause'
                    : vi
                      ? 'Nghe mẫu'
                      : 'Play sample'}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Văn bản cần đọc / Nội dung đọc mẫu (source_text + source_text_vi) */}
        {sourceText ? (
          <View className="bg-surfaceSubtle p-3.5 rounded-2xl border border-border/70 mb-3 gap-1.5">
            <View className="flex-row items-center gap-1.5">
              <FileText size={13} color={colors.primary} />
              <Text className="text-[10px] font-extrabold uppercase tracking-wider text-primary">
                {exercise.exercise_type === 'READ_ALOUD'
                  ? vi
                    ? 'Văn bản cần đọc'
                    : 'Text to read'
                  : vi
                    ? 'Nội dung nghe mẫu'
                    : 'Reference text'}
              </Text>
            </View>
            <Text selectable className="text-[15px] font-bold text-textPrimary leading-6">
              {sourceText}
            </Text>
            {sourceTextVi ? (
              <Text className="text-xs italic text-textSecondary leading-5">
                {sourceTextVi}
              </Text>
            ) : null}
          </View>
        ) : null}

        {/* Nội dung đề tiếng Anh */}
        {(exercise.prompt_text_en || !sourceText) ? (
          <Text className="text-base font-black text-textPrimary leading-7 mb-2">
            {exercise.prompt_text_en || exercise.title || 'Practice speaking this sentence clearly.'}
          </Text>
        ) : null}

        {/* Dịch tiếng Việt song ngữ */}
        {exercise.prompt_text_vi ? (
          <View className="mt-1">
            <TouchableOpacity
              onPress={() => setShowViTranslation(!showViTranslation)}
              className="flex-row items-center gap-1 mb-1"
            >
              <Text className="text-[11px] font-bold text-primary">
                {showViTranslation
                  ? vi
                    ? 'Ẩn bản dịch tiếng Việt'
                    : 'Hide Vietnamese translation'
                  : vi
                    ? 'Xem bản dịch tiếng Việt'
                    : 'Show Vietnamese translation'}
              </Text>
              {showViTranslation ? (
                <ChevronUp size={12} color={colors.primary} />
              ) : (
                <ChevronDown size={12} color={colors.primary} />
              )}
            </TouchableOpacity>
            {showViTranslation ? (
              <View className="bg-surfaceSubtle p-3 rounded-2xl border border-border/60">
                <Text className="text-xs text-textSecondary leading-5">
                  {exercise.prompt_text_vi}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}

        {/* Âm mục tiêu (Target sounds / target_phonetics_labels) */}
        {timeConfig.allowHints && targetPhoneticsLabels.length > 0 ? (
          <View className="mt-3 pt-3 border-t border-border/60 gap-1.5">
            <View className="flex-row items-center gap-1.5">
              <Target size={13} color={colors.primary} />
              <Text className="text-[11px] font-bold text-textPrimary">
                {vi ? 'Âm mục tiêu:' : 'Target sounds:'}
              </Text>
            </View>
            <View className="flex-row flex-wrap gap-1.5">
              {targetPhoneticsLabels.map((sound, idx) => (
                <View
                  key={`${sound}-${idx}`}
                  className="bg-primarySoft px-2.5 py-1 rounded-lg border border-primary/25"
                >
                  <Text className="text-xs font-extrabold text-primary">{sound}</Text>
                </View>
              ))}
            </View>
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
                <Sparkles size={13} color={colors.ai} />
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
                {activeDescribeStep === 1 ? (
                  <Text className="text-[11px] text-textSecondary leading-4">
                    <Text className="font-bold text-textPrimary">
                      {isVi ? 'Bối cảnh tổng quan: ' : 'Overall setting: '}
                    </Text>
                    {isVi
                      ? 'Nêu địa điểm bức ảnh (trong nhà/ngoài trời). Mẫu: "This picture was taken in..."'
                      : 'State where the photo was taken (indoors/outdoors). Template: "This picture was taken in..."'}
                  </Text>
                ) : null}
                {activeDescribeStep === 2 ? (
                  <Text className="text-[11px] text-textSecondary leading-4">
                    <Text className="font-bold text-textPrimary">
                      {isVi ? 'Nhân vật trung tâm: ' : 'Main subjects: '}
                    </Text>
                    {isVi
                      ? 'Mô tả trang phục và hành động đang làm (Dùng thì Hiện tại tiếp diễn: is/are V-ing).'
                      : 'Describe clothing and current actions (use Present Continuous: is/are V-ing).'}
                  </Text>
                ) : null}
                {activeDescribeStep === 3 ? (
                  <Text className="text-[11px] text-textSecondary leading-4">
                    <Text className="font-bold text-textPrimary">
                      {isVi ? 'Hậu cảnh & Đồ vật: ' : 'Background & objects: '}
                    </Text>
                    {isVi
                      ? 'Mẫu: "In the background / On the right side, there are..."'
                      : 'Template: "In the background / On the right side, there are..."'}
                  </Text>
                ) : null}
                {activeDescribeStep === 4 ? (
                  <Text className="text-[11px] text-textSecondary leading-4">
                    <Text className="font-bold text-textPrimary">
                      {isVi ? 'Bầu không khí & Cảm xúc: ' : 'Atmosphere & mood: '}
                    </Text>
                    {isVi
                      ? 'Mẫu: "Overall, the atmosphere appears to be cozy and productive."'
                      : 'Template: "Overall, the atmosphere appears to be cozy and productive."'}
                  </Text>
                ) : null}
              </View>
            </View>
          </View>
        ) : null}

        {/* 4. Giàn giáo Từ khóa & Cấu trúc (Scaffolding Hints) */}
        {timeConfig.allowHints && (expectedKeywords.length > 0 || expectedStructure.length > 0) ? (
          <View className="mt-3 pt-3 border-t border-border/60">
            <TouchableOpacity
              onPress={() => setShowHints(!showHints)}
              className="flex-row items-center justify-between mb-2"
            >
              <View className="flex-row items-center gap-1.5">
                <Sparkles size={13} color={colors.primary} />
                <Text className="text-xs font-bold text-textPrimary">
                  {isVi ? 'Gợi Ý Từ Khóa & Cấu Trúc (Scaffolding)' : 'Keyword & Structure Hints (Scaffolding)'}
                </Text>
              </View>
              {showHints ? (
                <ChevronUp size={14} color={colors.textSecondary} />
              ) : (
                <ChevronDown size={14} color={colors.textSecondary} />
              )}
            </TouchableOpacity>

            {showHints ? (
              <View className="gap-2">
                {expectedKeywords.length > 0 ? (
                  <View>
                    <Text className="text-[10px] font-bold text-textTertiary uppercase mb-1">
                      {isVi ? 'Từ vựng nên dùng:' : 'Suggested vocabulary:'}
                    </Text>
                    <View className="flex-row flex-wrap gap-1.5">
                      {expectedKeywords.map((kw: string, i: number) => (
                        <View
                          key={i}
                          className="bg-aiSoft px-2 py-0.5 rounded-lg border border-ai/25"
                        >
                          <Text className="text-[11px] font-bold text-ai">{kw}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                ) : null}

                {expectedStructure.length > 0 ? (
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
                ) : null}
              </View>
            ) : null}
          </View>
        ) : null}
      </View>

      {/* 5. Bộ Đếm Thời Gian 2 Thì & Ghi Âm (Timed Monologue Controller) */}
      <View className="relative overflow-hidden bg-surface rounded-3xl p-5 border border-border/80 shadow-sm items-center mb-4">
        {/* Phase: IDLE */}
        {phase === 'idle' ? (
          <View className="w-full items-center py-3">
            <View className="flex-row items-center gap-4 mb-4">
              <View className="items-center">
                <Text className="text-2xl font-black text-textPrimary">{timeConfig.prep}s</Text>
                <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                  {vi ? 'Chuẩn bị' : 'Prep'}
                </Text>
              </View>
              <View className="w-[1px] h-8 bg-border" />
              <View className="items-center">
                <Text className="text-2xl font-black text-textPrimary">{timeConfig.speak}s</Text>
                <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                  {vi ? 'Thời gian nói' : 'Speak time'}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              disabled={takesExhausted}
              className={`w-full flex-row items-center justify-center bg-primary py-3.5 rounded-2xl shadow-sm gap-2 ${
                takesExhausted ? 'opacity-50' : ''
              }`}
              onPress={handleStartPractice}
              activeOpacity={0.85}
            >
              <Play size={16} color="#ffffff" fill="#ffffff" />
              <Text className="text-xs font-black text-primaryForeground uppercase tracking-wider">
                {vi ? 'Bắt đầu làm bài (Start)' : 'Start speaking'}
              </Text>
            </TouchableOpacity>

            <Text className="text-[11px] text-textTertiary text-center mt-2.5">
              {vi
                ? 'Hệ thống sẽ đếm ngược thời gian chuẩn bị trước khi tự động kích hoạt mic'
                : 'Countdown runs through preparation before recording starts automatically'}
            </Text>
          </View>
        ) : null}

        {/* Phase: PREPARING (Đang chuẩn bị) */}
        {phase === 'preparing' ? (
          <View className="w-full items-center py-2">
            <View className="flex-row items-center gap-1.5 bg-warningSoft px-3 py-1 rounded-full border border-warning/25 mb-3">
              <Clock size={13} color={colors.warning} />
              <Text className="text-xs font-black text-warning uppercase tracking-wider">
                {vi ? 'Thời Gian Chuẩn Bị (Preparation)' : 'Preparation Time'}
              </Text>
            </View>

            <Text
              style={{ fontVariant: ['tabular-nums'] }}
              className="text-5xl font-black text-warning mb-2 tracking-tight"
            >
              {prepTimeLeft}s
            </Text>

            {/* Thanh tiến trình chuẩn bị */}
            <View className="w-full h-2 rounded-full bg-surfaceSubtle overflow-hidden mb-4">
              <View
                className="h-full bg-warning rounded-full"
                style={{ width: `${Math.min(100, Math.max(0, (prepTimeLeft / Math.max(1, timeConfig.prep)) * 100))}%` }}
              />
            </View>

            <Text className="text-xs text-textSecondary text-center max-w-[280px] leading-5 mb-4">
              {vi
                ? 'Đọc kỹ đề bài, sắp xếp ý tưởng và chuẩn bị câu trả lời...'
                : 'Read the prompt carefully and organize your ideas...'}
            </Text>

            <View className="flex-row items-center gap-2.5">
              <TouchableOpacity
                className="flex-row items-center gap-1.5 bg-surfaceSubtle border border-border px-4 py-2.5 rounded-2xl"
                onPress={() => void handleCancelRecording()}
                activeOpacity={0.8}
              >
                <X size={14} color={colors.textSecondary} />
                <Text className="text-xs font-bold text-textSecondary">
                  {vi ? 'Hủy' : 'Cancel'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className="flex-row items-center gap-1.5 bg-primary px-5 py-2.5 rounded-2xl shadow-sm"
                onPress={handleSkipPreparation}
                activeOpacity={0.85}
              >
                <FastForward size={14} color={colors.primaryForeground} />
                <Text className="text-xs font-bold text-primaryForeground">
                  {vi ? 'Tôi đã sẵn sàng • Nói ngay' : 'Ready • Speak now'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        {/* Phase: RECORDING (Đang nói & Ghi âm) */}
        {phase === 'recording' ? (
          <View className="w-full items-center py-2">
            <View className="flex-row items-center gap-1.5 bg-errorSoft px-3 py-1 rounded-full border border-error/25 mb-3">
              <View className="w-2 h-2 rounded-full bg-error" />
              <Text className="text-xs font-black text-error uppercase tracking-wider">
                {vi ? 'Đang Ghi Âm Trực Tiếp (Live)' : 'Recording Live'}
              </Text>
            </View>

            <Text
              style={{ fontVariant: ['tabular-nums'] }}
              className="text-5xl font-black text-error mb-1 tracking-tight"
            >
              {speakTimeLeft}s
            </Text>
            <Text
              style={{ fontVariant: ['tabular-nums'] }}
              className="text-[11px] font-semibold text-textTertiary mb-3"
            >
              {vi ? 'Đã nói' : 'Elapsed'}: {formatClock(totalSpeakingDuration)}
            </Text>

            {/* Thanh tiến trình thời gian nói */}
            <View className="w-full h-2 rounded-full bg-surfaceSubtle overflow-hidden mb-5">
              <View
                className="h-full bg-error rounded-full"
                style={{ width: `${Math.min(100, Math.max(0, (speakTimeLeft / Math.max(1, timeConfig.speak)) * 100))}%` }}
              />
            </View>

            {/* Nút dừng ghi âm & nút hủy bản thu */}
            <View className="flex-row items-center gap-4 mb-3">
              <TouchableOpacity
                className="flex-row items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-surfaceSubtle border border-border"
                onPress={() => void handleCancelRecording()}
                activeOpacity={0.8}
              >
                <X size={15} color={colors.textSecondary} />
                <Text className="text-xs font-bold text-textSecondary">
                  {vi ? 'Hủy ghi âm' : 'Cancel'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                className="w-16 h-16 rounded-full bg-error items-center justify-center shadow-md"
                onPress={triggerStopRecording}
                activeOpacity={0.85}
              >
                <Square size={22} color="#ffffff" fill="#ffffff" />
              </TouchableOpacity>
            </View>

            <Text className="text-xs text-textSecondary text-center font-medium">
              {vi
                ? 'Nhấn nút đỏ để hoàn tất, hoặc Hủy để bỏ lượt thu này.'
                : 'Tap the red button to stop, or Cancel to discard this take.'}
            </Text>
          </View>
        ) : null}

        {/* Phase: REVIEWING (Đã ghi âm xong, sẵn sàng chấm điểm) */}
        {phase === 'reviewing' ? (
          <View className="w-full items-center py-2">
            <View className="flex-row items-center gap-1.5 bg-successSoft px-3 py-1 rounded-full border border-success/25 mb-3">
              <CheckCircle2 size={13} color={colors.success} />
              <Text className="text-xs font-black text-success uppercase tracking-wider">
                {vi
                  ? `Đã Hoàn Thành Lượt Nói (${totalSpeakingDuration}s)`
                  : `Recording Complete (${totalSpeakingDuration}s)`}
              </Text>
            </View>

            {/* Thanh phát lại âm thanh với thời lượng đã phát / tổng thời lượng */}
            {recordedUri ? (
              <View className="w-full gap-3 mb-4">
                <View className="w-full rounded-2xl bg-surfaceSubtle border border-border/80 p-3 gap-2.5">
                  <View className="flex-row items-center gap-3">
                    <TouchableOpacity
                      className="w-10 h-10 rounded-full bg-primary items-center justify-center shadow-xs"
                      onPress={togglePlayback}
                      activeOpacity={0.8}
                    >
                      {playbackStatus.playing ? (
                        <Pause size={16} color={colors.primaryForeground} />
                      ) : (
                        <Play size={16} color={colors.primaryForeground} />
                      )}
                    </TouchableOpacity>

                    <View className="flex-1 gap-1.5">
                      <View className="flex-row items-center justify-between">
                        <Text className="text-xs font-bold text-textPrimary">
                          {playbackStatus.playing
                            ? vi
                              ? 'Đang phát bản ghi...'
                              : 'Playing recording...'
                            : vi
                              ? 'Nghe lại bài nói của bạn'
                              : 'Replay your recording'}
                        </Text>
                        <Text
                          style={{ fontVariant: ['tabular-nums'] }}
                          className="text-[11px] font-bold text-textSecondary"
                        >
                          {formatClock(playbackCurrent)} / {formatClock(playbackTotal)}
                        </Text>
                      </View>
                      <View className="w-full h-1.5 rounded-full bg-border/70 overflow-hidden">
                        <View
                          className="h-full bg-primary rounded-full"
                          style={{ width: `${playbackProgressPct}%` }}
                        />
                      </View>
                    </View>
                  </View>
                </View>

                {/* Nút thu âm lại */}
                {!takesExhausted ? (
                  <TouchableOpacity
                    className="self-center flex-row items-center gap-1.5 px-4 py-2 rounded-xl bg-surfaceSubtle border border-border/70"
                    onPress={handleRerecord}
                    activeOpacity={0.8}
                  >
                    <RotateCcw size={13} color={colors.textSecondary} />
                    <Text className="text-xs font-semibold text-textSecondary">
                      {vi
                        ? `Thu âm lại (còn ${Math.max(0, timeConfig.maxTakes - takesUsed)} lượt)`
                        : `Retake (${Math.max(0, timeConfig.maxTakes - takesUsed)} left)`}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            ) : null}

            {/* Nút gửi đánh giá AI */}
            {recordedUri && !assessmentResult ? (
              <TouchableOpacity
                className={`w-full flex-row items-center justify-center bg-primary py-3.5 rounded-2xl shadow-sm gap-2 ${
                  isEvaluating ? 'opacity-60' : ''
                }`}
                onPress={handleEvaluate}
                disabled={isEvaluating}
                activeOpacity={0.85}
              >
                <Sparkles size={16} color={colors.primaryForeground} />
                <Text className="text-xs font-extrabold text-primaryForeground uppercase tracking-wider">
                  {vi
                    ? 'Chấm Điểm & Phân Tích Giọng Nói AI'
                    : 'Submit for AI Speaking Evaluation'}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}

        {/* Full-card grading status overlay while isEvaluating */}
        {isEvaluating ? (
          <View
            style={{
              position: 'absolute',
              top: 0,
              right: 0,
              bottom: 0,
              left: 0,
              backgroundColor: colors.surface,
            }}
            className="items-center justify-center p-6 gap-3"
          >
            <View className="w-12 h-12 rounded-2xl bg-primarySoft border border-primary/25 items-center justify-center">
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
            <Text className="text-sm font-black text-textPrimary text-center">
              {vi ? 'Đang chấm điểm bài nói của bạn' : 'Grading your speaking attempt'}
            </Text>
            <Text className="text-xs font-semibold text-primary text-center leading-5">
              {gradingStatusText ||
                (vi
                  ? 'Hệ thống đang phân tích phát âm, độ trôi chảy và ngữ pháp...'
                  : 'Analyzing pronunciation, fluency, and grammar...')}
            </Text>
            <Text className="text-[11px] text-textTertiary text-center max-w-[260px] leading-4">
              {vi
                ? 'Vui lòng giữ màn hình trong giây lát để xem báo cáo phân tích đầy đủ.'
                : 'Please wait a moment while we prepare your full report.'}
            </Text>
          </View>
        ) : null}
      </View>

      {/* 6. Kết Quả Đánh Giá AI (nếu người dùng đóng báo cáo đầy đủ hoặc không dùng onCompletedAttempt) */}
      {assessmentResult ? <PracticeReviewPanel state={reviewState} /> : null}
      {assessmentResult ? (
        <View className="bg-surface rounded-3xl p-5 border border-border/80 shadow-sm mb-4">
          <View className="flex-row items-center justify-between mb-3 pb-3 border-b border-border/60">
            <View className="flex-row items-center gap-2">
              <Award size={18} color={colors.primary} />
              <Text className="text-sm font-black text-textPrimary">
                {vi ? 'Báo Cáo Phân Tích AI' : 'AI Speaking Report'}
              </Text>
            </View>
            <View className="bg-successSoft px-2 py-0.5 rounded-full border border-success/25">
              <Text className="text-[10px] font-bold text-success">
                {vi ? 'Đã chấm điểm' : 'Graded'}
              </Text>
            </View>
          </View>

          {/* 3 Thẻ điểm số */}
          <View className="flex-row justify-around py-2 mb-4 bg-surfaceSubtle rounded-2xl border border-border/60">
            <View className="items-center">
              <Text className="text-2xl font-black text-primary">
                {reviewState.query.data?.overall_score ?? assessmentResult.overall_score ?? '—'}
              </Text>
              <Text className="text-[10px] font-bold text-textTertiary uppercase mt-0.5">
                {vi ? 'Tổng điểm' : 'Overall'}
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
              className="mb-3 flex-row items-center justify-center bg-primary py-3 rounded-2xl gap-1.5"
              onPress={() => onCompletedAttempt(completedAttempt)}
              activeOpacity={0.85}
            >
              <Text className="text-xs font-bold text-primaryForeground">
                {vi ? 'Xem báo cáo chi tiết đầy đủ' : 'Open full detailed report'}
              </Text>
              <ChevronRight size={14} color={colors.primaryForeground} />
            </TouchableOpacity>
          ) : null}

          <TouchableOpacity
            className="flex-row items-center justify-center bg-surfaceSubtle border border-border py-3 rounded-2xl gap-1.5"
            onPress={handlePracticeAgain}
            activeOpacity={0.85}
          >
            <RotateCcw size={14} color={colors.textSecondary} />
            <Text className="text-xs font-bold text-textSecondary">
              {vi ? 'Luyện tập lại bài này' : 'Practice this exercise again'}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Lightbox Modal phóng to ảnh Part 2 */}
      <Modal
        visible={isImageModalOpen}
        transparent statusBarTranslucent={true}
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
          {resolvedImageUrl ? (
            <Image
              source={{ uri: resolvedImageUrl }}
              style={{ width: '100%', height: '80%' }}
              contentFit="contain"
            />
          ) : null}
        </View>
      </Modal>
    </ScrollView>
  )
}

