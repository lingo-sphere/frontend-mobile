// Component làm bài đánh giá kỹ năng Nói và Viết trong khóa học kèm ghi âm native, kiểm tra định mức từ và chấm AI bất đồng bộ
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Animated,
  AppState,
  Image,
  Linking,
  Platform,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { useTranslation } from 'react-i18next'
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
  useAudioRecorder,
} from 'expo-audio'
import AsyncStorage from '@react-native-async-storage/async-storage'
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Keyboard as KeyboardIcon,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Send,
  Square,
  Tag,
  Timer,
  Volume2,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { RichTextContent } from '@/components/ui/rich.text.content'
import { resolveMediaUrl } from '@/lib/media.utils'
import { audioFromUri } from '@/features/practice/lib/speaking.audio'
import {
  MAX_SKILL_AUDIO_LENGTH,
  countAssessmentWords,
  skillLabel,
  skillStatusLabel,
  wordLimitStatus,
} from '@/features/courses/lib/assessment.lifecycle'
import {
  courseService,
  type CourseSkillProfile,
  type CourseSkillSubmission,
} from '@/features/courses/services/course.service'
import { showConfirm, showToast } from '@/components/ui/feedback/feedback.service'
import { CourseSkillFeedback } from '@/features/courses/components/course.skill.feedback'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

type CourseSkillProfileWithTimers = CourseSkillProfile & {
  prep_time_seconds?: number
  response_time_seconds?: number
}

type SpeakingPhase = 'IDLE' | 'PREP' | 'READY' | 'RECORDING' | 'RECORDED'

export interface CourseSkillSubmitHandle {
  hasDraft: () => boolean
  isOverHardWordLimit?: () => boolean
  getLastError?: () => string | null
  submit: (options?: { silent?: boolean }) => Promise<CourseSkillSubmission | null>
}

interface Props {
  courseId: string
  sessionId: string
  skill: 'SPEAKING' | 'WRITING'
  taskIndex?: number
  prompt: string
  profile?: CourseSkillProfileWithTimers
  initial?: CourseSkillSubmission
  locked: boolean
  isActive?: boolean
  keyboardVisible?: boolean
  deferredSubmit?: boolean
  submitHandleRef?: { current: CourseSkillSubmitHandle | null }
  onDraftReadyChange?: (ready: boolean) => void
  onWritingFocus?: () => void
  onWritingContentSizeChange?: () => void
  onDismissKeyboard?: () => void
  onResult: (result: CourseSkillSubmission) => void
}

const PENDING_STATUSES = [
  'PENDING',
  'PROCESSING',
  'REVIEW_REQUIRED',
  'WAITING_TEACHER',
  'TEACHER_GRADING',
  'GRADING_FAILED',
]
const TEACHER_WAIT_STATUSES = [
  'TEACHER_GRADING',
]
const FAILED_STATUSES = ['GRADING_FAILED', 'FAILED']
const TERMINAL_STATUSES = ['AI_GRADED', 'TEACHER_REVIEWED', 'FAILED']
const IMAGE_URL_REGEX = /\.(png|jpe?g|webp|gif)(\?.*)?$/i

function formatDuration(seconds: number): string {
  const safe = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0
  const m = Math.floor(safe / 60)
  const s = safe % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function resolvePlaybackUri(raw?: string | null): string {
  if (!raw) return ''
  const trimmed = raw.trim()
  if (!trimmed) return ''
  if (/^(file|content|blob|data):/i.test(trimmed)) return trimmed
  return resolveMediaUrl(trimmed)
}

export function CourseSkillAssessment({
  courseId,
  sessionId,
  skill,
  taskIndex = 0,
  prompt,
  profile,
  initial,
  locked,
  isActive = true,
  keyboardVisible = false,
  deferredSubmit = false,
  submitHandleRef,
  onDraftReadyChange,
  onWritingFocus,
  onWritingContentSizeChange,
  onDismissKeyboard,
  onResult,
}: Props) {
  useUiLanguage()
  const { t, i18n } = useTranslation()
  const { colors } = useTheme()
  const isVi = i18n.language.toLowerCase().startsWith('vi')

  const prepTotalSeconds =
    typeof profile?.prep_time_seconds === 'number' && profile.prep_time_seconds > 0
      ? Math.floor(profile.prep_time_seconds)
      : 30
  const responseTotalSeconds =
    typeof profile?.response_time_seconds === 'number' && profile.response_time_seconds > 0
      ? Math.floor(profile.response_time_seconds)
      : 60

  const [text, setText] = useState(initial?.essay_text || '')
  const [localUri, setLocalUri] = useState<string | null>(null)
  const [webAudioDataUrl, setWebAudioDataUrl] = useState<string | null>(null)
  const [webAudioMimeType, setWebAudioMimeType] = useState<string | undefined>(undefined)
  const [recording, setRecording] = useState(false)
  const [recordingSeconds, setRecordingSeconds] = useState(0)
  const [speakingPhase, setSpeakingPhase] = useState<SpeakingPhase>('IDLE')
  const [prepRemaining, setPrepRemaining] = useState(prepTotalSeconds)
  const [prepExpiredFallback, setPrepExpiredFallback] = useState(false)
  const [responseRemaining, setResponseRemaining] = useState(responseTotalSeconds)
  const [sent, setSent] = useState(Boolean(initial))
  const [busy, setBusy] = useState(false)
  const [ready, setReady] = useState(false)
  const [result, setResult] = useState<CourseSkillSubmission | undefined>(initial)

  const speechRecordingPreset = {
    ...RecordingPresets.HIGH_QUALITY,
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 48000,
  }
  const recorder = useAudioRecorder(speechRecordingPreset)
  const player = useAudioPlayer(null, { updateInterval: 200 })
  const playerStatus = useAudioPlayerStatus(player)
  const loadedSrcRef = useRef<string | null>(null)
  const pulseAnim = useRef(new Animated.Value(1)).current
  const mountedRef = useRef(true)
  const recordingRef = useRef(false)
  const recordingActionBusyRef = useRef(false)
  const prepStartedForSessionRef = useRef(false)
  const prepDeadlineRef = useRef<number | null>(null)
  const prepAutoTriggeredRef = useRef(false)
  const responseDeadlineRef = useRef<number | null>(null)
  const responseAutoStoppedRef = useRef(false)

  const serverLoadedRef = useRef(Boolean(initial))
  const generationRef = useRef(0)
  const lockedRef = useRef(locked)
  const resultRef = useRef(onResult)
  useLayoutEffect(() => {
    resultRef.current = onResult
  })
  useLayoutEffect(() => {
    recordingRef.current = recording
  })
  useLayoutEffect(() => {
    lockedRef.current = locked
  })

  const key = `course-skill:${sessionId}:${skill}${taskIndex ? `:t${taskIndex}` : ''}`
  const graded =
    result?.status === 'AI_GRADED' || result?.status === 'TEACHER_REVIEWED'
  const isPending = Boolean(result && PENDING_STATUSES.includes(result.status))
  const isTeacherWaiting = Boolean(
    result && (TEACHER_WAIT_STATUSES.includes(result.status) ||
      (result.grading_error_code === 'COURSE_INPUT_CONFLICT' && ['REVIEW_REQUIRED', 'WAITING_TEACHER'].includes(result.status))),
  )
  const isFailed = Boolean(result && FAILED_STATUSES.includes(result.status))
  const inputLocked = locked || sent || Boolean(result) || busy || !ready

  const resolvedPromptFileUrl = profile?.prompt_file_url
    ? resolveMediaUrl(profile.prompt_file_url)
    : ''
  const isPromptFileImage = Boolean(
    resolvedPromptFileUrl && IMAGE_URL_REGEX.test(resolvedPromptFileUrl),
  )

  const playbackUri =
    localUri ||
    webAudioDataUrl ||
    (result?.audio_url ? resolvePlaybackUri(result.audio_url) : '')

  // Sync incoming initial server submission without letting stale drafts overwrite it.
  useEffect(() => {
    if (!initial) return
    serverLoadedRef.current = true
    prepStartedForSessionRef.current = true
    prepDeadlineRef.current = null
    setResult((prev) =>
      initial.status === 'TEACHER_REVIEWED' || !prev ? initial : prev,
    )
    setSent(true)
    if (initial.essay_text) {
      setText(initial.essay_text)
    }
  }, [initial])

  // Fetch latest server-owned submission on mount (parity with Web useCourseSkillGrading).
  useEffect(() => {
    if (!sessionId) return
    let active = true
    const startedAt = generationRef.current
    void courseService
      .getSkillSubmission(courseId, sessionId, skill, taskIndex)
      .then((serverSubmission) => {
        if (!active || !serverSubmission || generationRef.current !== startedAt) return
        serverLoadedRef.current = true
        prepStartedForSessionRef.current = true
        prepDeadlineRef.current = null
        setResult(serverSubmission)
        setSent(true)
        if (serverSubmission.essay_text) {
          setText(serverSubmission.essay_text)
        }
        resultRef.current(serverSubmission)
        if (
          serverSubmission.status === 'AI_GRADED' ||
          serverSubmission.status === 'TEACHER_REVIEWED'
        ) {
          void AsyncStorage.removeItem(key).catch(() => {})
        }
      })
      .catch(() => {
        // Fresh attempt without server submission yet; local draft stays editable.
      })
    return () => {
      active = false
    }
  }, [courseId, sessionId, skill, taskIndex, key])

  // Hydrate lightweight draft (text or local file URI only — never multi-MB base64) without overwriting server state.
  useEffect(() => {
    let active = true
    AsyncStorage.getItem(key)
      .then((raw) => {
        if (!active || !raw || serverLoadedRef.current) return
        const draft = JSON.parse(raw) as {
          text?: string
          localUri?: string | null
          recordingDuration?: number
        }
        if (typeof draft.text === 'string' && draft.text.length > 0) {
          setText((prev) => prev || draft.text || '')
        }
        if (typeof draft.localUri === 'string' && draft.localUri.length > 0) {
          prepStartedForSessionRef.current = true
          setLocalUri((prev) => prev || draft.localUri || null)
          setSpeakingPhase('RECORDED')
        }
        if (typeof draft.recordingDuration === 'number' && draft.recordingDuration > 0) {
          setRecordingSeconds((prev) => prev || draft.recordingDuration || 0)
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setReady(true)
      })
    return () => {
      active = false
    }
  }, [key])

  const saveDraft = (
    nextText: string,
    nextLocalUri: string | null,
    durationSec: number,
  ) =>
    AsyncStorage.setItem(
      key,
      JSON.stringify({
        text: nextText,
        localUri: nextLocalUri,
        recordingDuration: durationSec,
      }),
    ).catch(() => {})

  const startRecording = async (options?: { fromPrepAuto?: boolean; clearedPrevious?: boolean }) => {
    if (recordingActionBusyRef.current || recordingRef.current) return
    if (lockedRef.current || locked || sent || Boolean(result)) return
    recordingActionBusyRef.current = true
    // Cancel prep timer immediately so auto-start cannot overlap with manual start.
    prepStartedForSessionRef.current = true
    prepAutoTriggeredRef.current = true
    prepDeadlineRef.current = null
    try {
      try {
        if (playerStatus.playing) player.pause()
      } catch {
        // Ignore if player is idle.
      }
      const permission = await requestRecordingPermissionsAsync()
      if (!mountedRef.current || lockedRef.current) return
      if (!permission.granted) {
        if (options?.fromPrepAuto) {
          setPrepExpiredFallback(true)
          setSpeakingPhase('READY')
          showToast({
            type: 'warning',
            message: isVi
              ? 'Hết giờ chuẩn bị. Hãy cấp quyền micro và bấm nút ghi âm để bắt đầu ngay.'
              : 'Prep time ended. Grant mic permission and tap to start recording.',
          })
        } else {
          setSpeakingPhase('READY')
          showToast({
            type: 'error',
            message: t('assessment.micPermissionNeeded'),
          })
        }
        return
      }
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      })
      await recorder.prepareToRecordAsync()
      if (!mountedRef.current || lockedRef.current) return
      setRecordingSeconds(0)
      setResponseRemaining(responseTotalSeconds)
      responseDeadlineRef.current = Date.now() + responseTotalSeconds * 1000
      responseAutoStoppedRef.current = false
      setPrepExpiredFallback(false)
      recorder.record()
      recordingRef.current = true
      setRecording(true)
      setSpeakingPhase('RECORDING')
    } catch (error) {
      recordingRef.current = false
      setRecording(false)
      responseDeadlineRef.current = null
      if (options?.fromPrepAuto) {
        setPrepExpiredFallback(true)
        setSpeakingPhase('READY')
      } else {
        setSpeakingPhase(!options?.clearedPrevious && (localUri || webAudioDataUrl) ? 'RECORDED' : 'READY')
      }
      showToast({
        type: 'error',
        message:
          error instanceof Error ? error.message : t('assessment.recordError'),
      })
    } finally {
      recordingActionBusyRef.current = false
    }
  }

  const stopRecording = async (options?: { autoStopped?: boolean; silent?: boolean }) => {
    if (recordingActionBusyRef.current || !recordingRef.current) return
    recordingActionBusyRef.current = true
    const deadlineMs = responseDeadlineRef.current
    responseDeadlineRef.current = null
    try {
      await recorder.stop()
      recordingRef.current = false
      if (!mountedRef.current) return
      setRecording(false)
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
        shouldRouteThroughEarpiece: false,
      }).catch(() => {})
      const recordedUri = recorder.uri
      const computedElapsed = deadlineMs
        ? Math.min(
            responseTotalSeconds,
            Math.max(1, responseTotalSeconds - Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000))),
          )
        : recordingSeconds
      if (recordedUri) {
        setRecordingSeconds(computedElapsed)
        setLocalUri(recordedUri)
        setWebAudioDataUrl(null)
        setWebAudioMimeType(undefined)
        loadedSrcRef.current = null
        setSpeakingPhase('RECORDED')
        await saveDraft(text, recordedUri, computedElapsed)
        if (options?.autoStopped && !options?.silent) {
          showToast({
            type: 'info',
            message: isVi
              ? 'Hết thời gian trả lời — Hệ thống đã tự động dừng và lưu bản thu của bạn.'
              : 'Response time finished — Recording was automatically stopped and saved.',
          })
        }
      } else {
        setSpeakingPhase('READY')
      }
    } catch (error) {
      recordingRef.current = false
      setRecording(false)
      setSpeakingPhase(localUri || webAudioDataUrl ? 'RECORDED' : 'READY')
      if (!options?.silent) {
        showToast({
          type: 'error',
          message:
            error instanceof Error ? error.message : t('assessment.recordError'),
        })
      }
    } finally {
      recordingActionBusyRef.current = false
    }
  }

  const startRecordingRef = useRef(startRecording)
  useLayoutEffect(() => {
    startRecordingRef.current = startRecording
  })
  const stopRecordingRef = useRef(stopRecording)
  useLayoutEffect(() => {
    stopRecordingRef.current = stopRecording
  })

  // Launch ETS Speaking Prep countdown ONLY once the Speaking stage is genuinely active and empty.
  useEffect(() => {
    if (skill !== 'SPEAKING') return
    if (sent || Boolean(result) || locked) {
      prepDeadlineRef.current = null
      return
    }
    if (localUri || webAudioDataUrl) {
      prepStartedForSessionRef.current = true
      prepDeadlineRef.current = null
      setSpeakingPhase('RECORDED')
      return
    }
    if (!ready || !isActive) return
    if (speakingPhase === 'IDLE' && !prepStartedForSessionRef.current) {
      prepStartedForSessionRef.current = true
      prepAutoTriggeredRef.current = false
      prepDeadlineRef.current = Date.now() + prepTotalSeconds * 1000
      setPrepRemaining(prepTotalSeconds)
      setPrepExpiredFallback(false)
      setSpeakingPhase('PREP')
    }
  }, [
    skill,
    isActive,
    ready,
    locked,
    sent,
    result,
    localUri,
    webAudioDataUrl,
    speakingPhase,
    prepTotalSeconds,
  ])

  // Wall-clock anchored 250ms tick for Speaking Prep countdown.
  useEffect(() => {
    if (skill !== 'SPEAKING' || speakingPhase !== 'PREP') return
    if (!isActive || locked || sent || Boolean(result) || localUri || webAudioDataUrl) {
      prepDeadlineRef.current = null
      return
    }
    if (!prepDeadlineRef.current) {
      prepDeadlineRef.current = Date.now() + prepTotalSeconds * 1000
    }
    let timer: ReturnType<typeof setInterval> | null = null
    const tick = () => {
      const deadlineMs = prepDeadlineRef.current
      if (!deadlineMs) return
      const rem = Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000))
      setPrepRemaining((prev) => (prev === rem ? prev : rem))
      if (rem === 0 && !prepAutoTriggeredRef.current) {
        prepAutoTriggeredRef.current = true
        prepDeadlineRef.current = null
        if (timer) clearInterval(timer)
        void startRecordingRef.current({ fromPrepAuto: true })
      }
    }
    tick()
    if (!prepAutoTriggeredRef.current) {
      timer = setInterval(tick, 250)
    }
    const appSub = AppState.addEventListener('change', (status) => {
      if (status === 'active') tick()
    })
    return () => {
      if (timer) clearInterval(timer)
      appSub.remove()
    }
  }, [skill, speakingPhase, isActive, locked, sent, result, localUri, webAudioDataUrl, prepTotalSeconds])

  // Wall-clock anchored 250ms tick for Speaking Response countdown + auto-stop at 00:00.
  useEffect(() => {
    if (skill !== 'SPEAKING' || !recording) return
    if (!responseDeadlineRef.current) {
      responseDeadlineRef.current = Date.now() + responseTotalSeconds * 1000
    }
    let timer: ReturnType<typeof setInterval> | null = null
    const tick = () => {
      const deadlineMs = responseDeadlineRef.current
      if (!deadlineMs) return
      const rem = Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000))
      const elapsed = Math.min(responseTotalSeconds, Math.max(0, responseTotalSeconds - rem))
      setResponseRemaining((prev) => (prev === rem ? prev : rem))
      setRecordingSeconds((prev) => (prev === elapsed ? prev : elapsed))
      if (rem === 0 && !responseAutoStoppedRef.current) {
        responseAutoStoppedRef.current = true
        if (timer) clearInterval(timer)
        void stopRecordingRef.current({ autoStopped: true })
      }
    }
    tick()
    if (!responseAutoStoppedRef.current) {
      timer = setInterval(tick, 250)
    }
    const appSub = AppState.addEventListener('change', (status) => {
      if (status === 'active') tick()
    })
    return () => {
      if (timer) clearInterval(timer)
      appSub.remove()
    }
  }, [skill, recording, responseTotalSeconds])

  // Pulsing indicator for active recording OR prep-expired mic-fallback READY CTA.
  const shouldPulse =
    recording ||
    (skill === 'SPEAKING' &&
      speakingPhase === 'READY' &&
      prepExpiredFallback &&
      !inputLocked)
  useEffect(() => {
    if (!shouldPulse) {
      pulseAnim.setValue(1)
      return
    }
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.25,
          duration: 550,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 550,
          useNativeDriver: true,
        }),
      ]),
    )
    pulse.start()
    return () => {
      pulse.stop()
    }
  }, [shouldPulse, pulseAnim])

  const handleCancelRecording = async () => {
    responseDeadlineRef.current = null
    try {
      if (recordingRef.current) {
        await recorder.stop().catch(() => {})
        recordingRef.current = false
        setRecording(false)
        setRecordingSeconds(0)
        setResponseRemaining(responseTotalSeconds)
        setPrepExpiredFallback(false)
        setSpeakingPhase('READY')
        await setAudioModeAsync({
          allowsRecording: false,
          playsInSilentMode: true,
          shouldRouteThroughEarpiece: false,
        }).catch(() => {})
      }
    } catch {
      recordingRef.current = false
      setRecording(false)
      setRecordingSeconds(0)
      setResponseRemaining(responseTotalSeconds)
      setSpeakingPhase('READY')
    }
  }

  const handleReRecord = () => {
    if (inputLocked) return
    try {
      if (playerStatus.playing) player.pause()
    } catch {
      // Ignore if player is idle.
    }
    prepStartedForSessionRef.current = true
    prepDeadlineRef.current = null
    loadedSrcRef.current = null
    setLocalUri(null)
    setWebAudioDataUrl(null)
    setWebAudioMimeType(undefined)
    setRecordingSeconds(0)
    setResponseRemaining(responseTotalSeconds)
    setPrepExpiredFallback(false)
    setSpeakingPhase('READY')
    void saveDraft(text, null, 0)
    void startRecording({ fromPrepAuto: false, clearedPrevious: true })
  }

  const handleToggleReplay = async () => {
    if (!playbackUri) return
    try {
      if (playerStatus.playing) {
        player.pause()
        return
      }
      await setAudioModeAsync({
        playsInSilentMode: true,
        allowsRecording: false,
        shouldRouteThroughEarpiece: false,
      })
      if (loadedSrcRef.current !== playbackUri) {
        player.replace({ uri: playbackUri })
        loadedSrcRef.current = playbackUri
      } else if (
        playerStatus.didJustFinish ||
        (playerStatus.duration > 0 &&
          playerStatus.currentTime >= playerStatus.duration - 0.1)
      ) {
        await player.seekTo(0).catch(() => {})
      }
      player.play()
    } catch {
      showToast({
        type: 'error',
        message: isVi ? 'Không thể phát lại bản ghi âm.' : 'Unable to replay audio.',
      })
    }
  }

  // Stop any active prep or recording silently if exam becomes locked (e.g. overall exam timeout).
  useEffect(() => {
    if (!locked) return
    prepDeadlineRef.current = null
    if (speakingPhase === 'PREP') {
      setSpeakingPhase('READY')
    }
    if (recording) {
      void stopRecordingRef.current({ autoStopped: false, silent: true })
    }
  }, [locked, recording, speakingPhase])

  // Clean up all timers, active recording, and audio playback on unmount.
  useEffect(
    () => () => {
      mountedRef.current = false
      prepDeadlineRef.current = null
      responseDeadlineRef.current = null
      if (recordingRef.current) {
        void recorder.stop().catch(() => {})
      }
      try {
        player.pause()
      } catch {
        // Ignore cleanup errors.
      }
    },
    [recorder, player],
  )

  // Poll server while submission is pending AI or teacher review; stop on terminal statuses including GRADING_FAILED.
  useEffect(() => {
    if (!result || !PENDING_STATUSES.includes(result.status)) return
    let active = true
    let timer: ReturnType<typeof setTimeout>
    const poll = async () => {
      let nextStatus = result.status
      try {
        const next = await courseService.getSkillSubmission(
          courseId,
          sessionId,
          skill,
          taskIndex,
        )
        if (!active) return
        nextStatus = next.status
        serverLoadedRef.current = true
        generationRef.current += 1
        setResult(next)
        setSent(true)
        resultRef.current(next)
        if (
          next.status === 'AI_GRADED' ||
          next.status === 'TEACHER_REVIEWED'
        ) {
          await AsyncStorage.removeItem(key).catch(() => {})
        }
        if (
          TERMINAL_STATUSES.includes(next.status) ||
          !PENDING_STATUSES.includes(next.status)
        ) {
          return
        }
      } catch {
        // Preserve server-owned submission during temporary network failures.
      }
      if (active) {
        timer = setTimeout(
          poll,
          TEACHER_WAIT_STATUSES.includes(nextStatus) ? 15000 : 3000,
        )
      }
    }
    timer = setTimeout(poll, 1000)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [courseId, sessionId, skill, taskIndex, result?.status, key])

  const lastErrorRef = useRef<string | null>(null)

  const submit = async (options?: { silent?: boolean }): Promise<CourseSkillSubmission | null> => {
    if (busy) return null
    lastErrorRef.current = null
    if (skill === 'WRITING') {
      const essayPayload = text.trim() || result?.essay_text?.trim() || ''
      const GLOBAL_MAX_WRITING_WORDS = 1000
      const words = countAssessmentWords(essayPayload)
      if (!essayPayload) {
        const msg = isVi
          ? 'Vui lòng nhập nội dung bài viết trước khi nộp.'
          : 'Please enter your essay before submitting.'
        lastErrorRef.current = msg
        if (!options?.silent) showToast({ type: 'error', message: msg })
        return null
      }
      if (words > GLOBAL_MAX_WRITING_WORDS) {
        const msg = t('assessment.wordsAboveMax', {
          max: GLOBAL_MAX_WRITING_WORDS,
          defaultValue: `Vượt quá giới hạn tối đa ${GLOBAL_MAX_WRITING_WORDS} từ.`,
        })
        lastErrorRef.current = msg
        if (!options?.silent) showToast({ type: 'error', message: msg })
        return null
      }
    }

    setBusy(true)
    try {
      let response: CourseSkillSubmission

      if (skill === 'SPEAKING') {
        let audioPayload = ''
        let audioMimeType: string | undefined

        if (localUri) {
          const encoded = await audioFromUri(localUri)
          audioPayload = encoded.audio_data
          audioMimeType = encoded.mime_type
        } else if (webAudioDataUrl) {
          audioPayload = webAudioDataUrl
          audioMimeType = webAudioMimeType
        } else if (result?.audio_url) {
          audioPayload = result.audio_url
        } else {
          throw new Error(
            isVi
              ? 'Vui lòng ghi âm bài nói trước khi nộp.'
              : 'Please record your speaking answer before submitting.',
          )
        }

        if (audioPayload.length > MAX_SKILL_AUDIO_LENGTH) {
          const msg = t('assessment.audioTooLarge')
          lastErrorRef.current = msg
          if (!options?.silent) showToast({ type: 'error', message: msg })
          return null
        }

        response = await courseService.submitCourseSpeaking(courseId, {
          session_id: sessionId,
          audio_url: audioPayload,
          audio_mime_type: audioMimeType,
          task_index: taskIndex,
        })
      } else {
        const essayToSubmit = text.trim() || result?.essay_text || ''
        response = await courseService.submitCourseWriting(courseId, {
          session_id: sessionId,
          essay_text: essayToSubmit,
          task_index: taskIndex,
        })
      }

      // Only lock `sent = true` AFTER the POST succeeds on the server.
      serverLoadedRef.current = true
      generationRef.current += 1
      setSent(true)
      setResult(response)
      resultRef.current(response)

      if (
        response.status === 'AI_GRADED' ||
        response.status === 'TEACHER_REVIEWED'
      ) {
        await AsyncStorage.removeItem(key).catch(() => {})
        if (!options?.silent) {
          showToast({
            type: 'success',
            message: isVi
              ? `Đã chấm bài ${skillLabel(skill, true)} thành công.`
              : `${skillLabel(skill, false)} graded successfully.`,
          })
        }
      } else if (PENDING_STATUSES.includes(response.status)) {
        if (!options?.silent) {
          showToast({
            type: 'info',
            message: isVi
              ? 'Đã nhận bài nộp. Hệ thống đang chấm; bạn có thể tiếp tục phần thi khác.'
              : 'Submission received. Grading is in progress; you may continue other sections.',
          })
        }
      } else {
        if (!options?.silent) {
          showToast({
            type: 'info',
            message: response.grading_error || t('assessment.gradeErrorRetained'),
          })
        }
      }
      return response
    } catch (error) {
      // Do NOT permanently lock input if POST failed and no server submission exists yet.
      if (!result && !serverLoadedRef.current) {
        setSent(false)
      }
      const msg =
        error instanceof Error && error.message
          ? error.message
          : t('assessment.gradeErrorRetry')
      lastErrorRef.current = msg
      if (!options?.silent) {
        showToast({
          type: 'error',
          message: msg,
        })
      }
      return null
    } finally {
      setBusy(false)
    }
  }

  const writingWords = countAssessmentWords(text)
  const isOverGlobalMaxWords = skill === 'WRITING' && writingWords > 1000
  const writingWordStatus = wordLimitStatus(
    writingWords,
    profile?.min_words,
    profile?.max_words,
  )
  const isDraftReady =
    !recording &&
    (skill === 'WRITING'
      ? Boolean(text.trim()) && writingWords <= 1000
      : Boolean(localUri || webAudioDataUrl || result?.audio_url))

  const draftReadyCbRef = useRef(onDraftReadyChange)
  useLayoutEffect(() => {
    draftReadyCbRef.current = onDraftReadyChange
  })
  useEffect(() => {
    draftReadyCbRef.current?.(isDraftReady)
  }, [isDraftReady])

  useLayoutEffect(() => {
    if (!submitHandleRef) return
    submitHandleRef.current = {
      hasDraft: () =>
        !sent &&
        !result &&
        !recording &&
        (skill === 'WRITING'
          ? Boolean(text.trim()) && writingWords <= 1000
          : Boolean(localUri || webAudioDataUrl)),
      isOverHardWordLimit: () => isOverGlobalMaxWords,
      getLastError: () => lastErrorRef.current,
      submit,
    }
  })

  useEffect(() => {
    if (!submitHandleRef) return
    return () => {
      submitHandleRef.current = null
    }
  }, [submitHandleRef])

  const hasSubmissionContent =
    skill === 'WRITING'
      ? Boolean(text.trim() || result?.essay_text?.trim())
      : Boolean(localUri || webAudioDataUrl || result?.audio_url)

  const submitDisabled =
    busy ||
    isPending ||
    (Boolean(result) &&
      !result?.grading_error &&
      !FAILED_STATUSES.includes(result?.status || '')) ||
    !ready ||
    recording ||
    !hasSubmissionContent ||
    (skill === 'WRITING' && writingWords > 1000) ||
    (locked && !sent && !result)

  const submitButtonLabel = isTeacherWaiting
    ? isVi
      ? 'Đang chờ giảng viên chấm bài…'
      : 'Waiting for teacher grading…'
    : isPending
      ? isVi
        ? 'AI đang chấm bài…'
        : 'AI is grading…'
      : sent || isFailed
        ? t('assessment.regradeSubmitted')
        : t('assessment.submitForAiGrading')

  return (
    <View className="my-2 gap-3.5 rounded-2xl border border-border bg-surface p-4">
      {/* Prompt Header & Context */}
      <View className="gap-2">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-2">
            <View className="h-8 w-8 rounded-xl bg-primarySoft border border-primary/20 items-center justify-center">
              {skill === 'SPEAKING' ? (
                <Mic size={15} color={colors.primary} />
              ) : (
                <FileText size={15} color={colors.primary} />
              )}
            </View>
            <Text className="text-sm font-extrabold text-textPrimary">
              {skillLabel(skill, isVi)}
            </Text>
          </View>

          {profile?.min_words || profile?.max_words ? (
            <View className="rounded-full bg-surfaceSubtle border border-border px-2.5 py-1">
              <Text className="text-[11px] font-bold text-textSecondary">
                {profile.min_words || 0}–{profile.max_words || '∞'}{' '}
                {t('assessment.words', { defaultValue: isVi ? 'từ' : 'words' })}
              </Text>
            </View>
          ) : null}
        </View>

        <RichTextContent html={prompt} baseFontSize={14} />

        {profile?.instruction ? (
          <Text className="text-xs leading-5 text-textSecondary">
            {profile.instruction}
          </Text>
        ) : null}

        {profile?.reference_text || profile?.source_text ? (
          <View className="rounded-xl border border-border bg-surfaceSubtle p-3 gap-1">
            <Text className="text-[11px] font-bold uppercase text-textMuted">
              {isVi ? 'Tài liệu / Ngữ liệu tham khảo' : 'Reference text'}
            </Text>
            <Text className="text-xs leading-5 text-textPrimary">
              {profile.reference_text || profile.source_text}
            </Text>
          </View>
        ) : null}

        {profile?.task_requirements && profile.task_requirements.length > 0 ? (
          <View className="rounded-xl border border-border bg-surfaceSubtle p-3 gap-1">
            <Text className="text-[11px] font-bold uppercase text-textMuted">
              {isVi ? 'Yêu cầu bài làm' : 'Task requirements'}
            </Text>
            {profile.task_requirements.map((item, index) => (
              <Text key={index} className="text-xs leading-5 text-textSecondary">
                • {item}
              </Text>
            ))}
          </View>
        ) : null}

        {profile?.keywords && profile.keywords.length > 0 ? (
          <View className="gap-1.5">
            <View className="flex-row items-center gap-1.5">
              <Tag size={12} color={colors.primary} />
              <Text className="text-xs font-bold text-textSecondary">
                {isVi ? 'Từ khóa:' : 'Keywords:'}
              </Text>
            </View>
            <View className="flex-row flex-wrap gap-1.5">
              {profile.keywords.map((kw, index) => (
                <View
                  key={`${kw}-${index}`}
                  className="rounded-full border border-primary/25 bg-primarySoft px-2.5 py-1"
                >
                  <Text className="text-[11px] font-bold text-primary">{kw}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {resolvedPromptFileUrl ? (
          <View className="gap-2 mt-1">
            {isPromptFileImage ? (
              <View className="overflow-hidden rounded-xl border border-border bg-surfaceSubtle p-1.5">
                <Image
                  source={{ uri: resolvedPromptFileUrl }}
                  style={{
                    width: '100%',
                    height: 210,
                    borderRadius: 10,
                    backgroundColor: colors.surfaceSubtle,
                  }}
                  resizeMode="contain"
                />
              </View>
            ) : null}
            <TouchableOpacity
              accessibilityRole="link"
              onPress={() => {
                void Linking.openURL(resolvedPromptFileUrl).catch(() => {
                  showToast({
                    type: 'error',
                    message: isVi
                      ? 'Không thể mở tệp đính kèm.'
                      : 'Unable to open attachment.',
                  })
                })
              }}
              activeOpacity={0.75}
              className="flex-row items-center gap-1.5 self-start rounded-xl border border-primary/25 bg-primarySoft px-3 py-2"
            >
              <ExternalLink size={13} color={colors.primary} />
              <Text className="text-xs font-bold text-primary">
                {t('assessment.openPromptFile', {
                  defaultValue: isVi ? 'Mở tệp đính kèm của đề' : 'Open task attachment',
                })}
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      {/* Interactive Submission Area (hidden once AI_GRADED / TEACHER_REVIEWED) */}
      {!graded ? (
        <View className="gap-3">
          {skill === 'WRITING' ? (
            <>
              <TextInput
                multiline
                scrollEnabled={false}
                textAlignVertical="top"
                editable={!inputLocked}
                value={text}
                maxLength={20000}
                onFocus={onWritingFocus}
                onContentSizeChange={onWritingContentSizeChange}
                onChangeText={(value) => {
                  setText(value)
                  void saveDraft(value, localUri, recordingSeconds)
                }}
                placeholderTextColor={colors.textMuted}
                className={`rounded-xl border border-border bg-surfaceSubtle p-3.5 text-sm leading-5 text-textPrimary ${
                  keyboardVisible ? 'min-h-32' : 'min-h-40'
                } ${inputLocked ? 'opacity-65' : ''}`}
                placeholder={t('assessment.writingPlaceholder')}
              />

              <View className="flex-row items-center justify-between gap-2">
                <Text
                  className={
                    isOverGlobalMaxWords
                      ? 'flex-1 text-xs font-bold text-error'
                      : writingWordStatus === 'ok'
                        ? 'flex-1 text-xs font-semibold text-textSecondary'
                        : 'flex-1 text-xs font-semibold text-warning'
                  }
                >
                  {t('assessment.wordCount', { count: writingWords })}
                  {isOverGlobalMaxWords
                    ? ` · ${t('assessment.wordsAboveMax', { max: 1000 })}`
                    : writingWordStatus === 'below'
                      ? ` · ${t('assessment.wordsBelowMin', { min: profile?.min_words })}`
                      : writingWordStatus === 'above'
                        ? isVi
                          ? ` · Dài hơn gợi ý (${profile?.max_words} từ), vẫn có thể nộp`
                          : ` · Above suggested ${profile?.max_words} words (still submittable)`
                        : ''}
                </Text>

                {keyboardVisible && onDismissKeyboard ? (
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={isVi ? 'Ẩn bàn phím' : 'Hide keyboard'}
                    onPress={onDismissKeyboard}
                    activeOpacity={0.75}
                    className="flex-row items-center gap-1 rounded-lg border border-border bg-surfaceSubtle px-2.5 py-1.5"
                  >
                    <KeyboardIcon size={13} color={colors.textPrimary} />
                    <Text className="text-[11px] font-bold text-textPrimary">
                      {isVi ? 'Ẩn bàn phím' : 'Hide'}
                    </Text>
                  </TouchableOpacity>
                ) : null}

                {Platform.OS === 'web' && typeof document !== 'undefined' ? (
                  <TouchableOpacity
                    disabled={inputLocked}
                    onPress={() => {
                      const input = document.createElement('input')
                      input.type = 'file'
                      input.accept = '.txt,.md,text/plain,text/markdown'
                      input.onchange = () => {
                        const file = input.files?.[0]
                        if (!file) return
                        if (file.size > 100 * 1024) {
                          showToast({
                            type: 'error',
                            message: tUi('File .txt/.md tối đa 100KB.'),
                          })
                          return
                        }
                        void file.text().then((raw) => {
                          const nextText = raw.slice(0, 20000)
                          setText(nextText)
                          void saveDraft(nextText, localUri, recordingSeconds)
                        })
                      }
                      input.click()
                    }}
                    className={`px-2.5 py-1 rounded-lg bg-surfaceSubtle border border-border ${
                      inputLocked ? 'opacity-50' : ''
                    }`}
                  >
                    <Text className="text-[11px] font-bold text-primary">
                      {tUi('Nhập .txt / .md')}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </>
          ) : (
            <View className="gap-3">
              {recording ? (
                <View
                  className={`rounded-2xl border p-4 gap-3.5 ${
                    responseRemaining <= 10
                      ? 'border-error/45 bg-errorSoft'
                      : responseRemaining <= 15
                        ? 'border-warning/45 bg-warningSoft'
                        : 'border-error/30 bg-surfaceSubtle'
                  }`}
                >
                  <View className="flex-row items-center justify-between gap-2">
                    <View className="flex-row items-center gap-2 rounded-full border border-error/35 bg-errorSoft px-3 py-1">
                      <Animated.View
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: 4,
                          backgroundColor: colors.error,
                          opacity: pulseAnim,
                        }}
                      />
                      <Text className="text-[11px] font-extrabold text-error uppercase">
                        {isVi ? 'Đang ghi âm' : 'Recording'}
                      </Text>
                    </View>
                    <View className="flex-row items-center gap-1.5">
                      <Clock
                        size={13}
                        color={
                          responseRemaining <= 10
                            ? colors.error
                            : responseRemaining <= 15
                              ? colors.warning
                              : colors.textSecondary
                        }
                      />
                      <Text
                        className={`text-xs font-extrabold ${
                          responseRemaining <= 10
                            ? 'text-error'
                            : responseRemaining <= 15
                              ? 'text-warning'
                              : 'text-textPrimary'
                        }`}
                        style={{ fontVariant: ['tabular-nums'] }}
                      >
                        {isVi
                          ? `Thời gian trả lời còn lại: ${formatDuration(responseRemaining)}`
                          : `Remaining response time: ${formatDuration(responseRemaining)}`}
                      </Text>
                    </View>
                  </View>

                  <View className="h-2 w-full overflow-hidden rounded-full bg-surface border border-border">
                    <View
                      style={{
                        height: '100%',
                        width: `${Math.max(
                          0,
                          Math.min(100, (responseRemaining / responseTotalSeconds) * 100),
                        )}%`,
                        backgroundColor:
                          responseRemaining <= 10
                            ? colors.error
                            : responseRemaining <= 15
                              ? colors.warning
                              : colors.primary,
                      }}
                    />
                  </View>

                  <View className="flex-row gap-2.5">
                    <TouchableOpacity
                      accessibilityRole="button"
                      onPress={() => void stopRecording()}
                      activeOpacity={0.85}
                      className="flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-error px-4 py-3"
                    >
                      <Square
                        size={14}
                        color={colors.destructiveForeground}
                        fill={colors.destructiveForeground}
                      />
                      <Text className="text-xs font-extrabold text-destructiveForeground">
                        {t('assessment.stopRecording')}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      accessibilityRole="button"
                      onPress={() => void handleCancelRecording()}
                      activeOpacity={0.8}
                      className="flex-row items-center justify-center gap-1.5 rounded-xl border border-border bg-surface px-4 py-3"
                    >
                      <RotateCcw size={14} color={colors.textSecondary} />
                      <Text className="text-xs font-bold text-textSecondary">
                        {isVi ? 'Hủy' : 'Cancel'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : !sent && !result && !localUri && !webAudioDataUrl ? (
                speakingPhase === 'PREP' ? (
                  <View
                    className={`rounded-2xl border p-4 gap-3 ${
                      prepRemaining <= 5
                        ? 'border-warning/45 bg-warningSoft'
                        : 'border-info/35 bg-infoSoft'
                    }`}
                  >
                    <View className="flex-row items-center justify-between gap-2">
                      <View className="flex-row items-center gap-2">
                        <Timer
                          size={15}
                          color={prepRemaining <= 5 ? colors.warning : colors.info}
                        />
                        <Text
                          className={`text-xs font-extrabold uppercase ${
                            prepRemaining <= 5 ? 'text-warning' : 'text-info'
                          }`}
                        >
                          {isVi ? 'Thời gian chuẩn bị' : 'Preparation Time'}
                        </Text>
                      </View>
                      <Text
                        className={`text-lg font-black ${
                          prepRemaining <= 5 ? 'text-warning' : 'text-info'
                        }`}
                        style={{ fontVariant: ['tabular-nums'] }}
                      >
                        {formatDuration(prepRemaining)}
                      </Text>
                    </View>

                    <View className="h-2 w-full overflow-hidden rounded-full bg-surface border border-border">
                      <View
                        style={{
                          height: '100%',
                          width: `${Math.max(
                            0,
                            Math.min(100, (prepRemaining / prepTotalSeconds) * 100),
                          )}%`,
                          backgroundColor:
                            prepRemaining <= 5 ? colors.warning : colors.info,
                        }}
                      />
                    </View>

                    <Text className="text-[11px] leading-4 text-textSecondary">
                      {isVi
                        ? `Đọc kỹ đề và chuẩn bị ý nói. Hệ thống sẽ tự động bắt đầu ghi âm (${responseTotalSeconds}s) khi hết giờ chuẩn bị.`
                        : `Review the prompt and plan your response. Recording (${responseTotalSeconds}s) starts automatically when prep ends.`}
                    </Text>

                    <View className="flex-row gap-2">
                      <TouchableOpacity
                        accessibilityRole="button"
                        disabled={inputLocked}
                        onPress={() => void startRecording({ fromPrepAuto: false })}
                        activeOpacity={0.85}
                        className={`flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3.5 ${
                          inputLocked ? 'opacity-50' : ''
                        }`}
                      >
                        <Mic size={16} color={colors.primaryForeground} />
                        <Text className="text-xs font-extrabold text-primaryForeground">
                          {isVi ? 'Bắt đầu nói ngay' : 'Start Speaking Now'}
                        </Text>
                      </TouchableOpacity>

                      {Platform.OS === 'web' && typeof document !== 'undefined' ? (
                        <TouchableOpacity
                          disabled={inputLocked}
                          onPress={() => {
                            const input = document.createElement('input')
                            input.type = 'file'
                            input.accept = 'audio/*'
                            input.onchange = () => {
                              const file = input.files?.[0]
                              if (!file) return
                              if (file.size > 8 * 1024 * 1024) {
                                showToast({
                                  type: 'error',
                                  message: tUi('File audio tối đa 8MB.'),
                                })
                                return
                              }
                              const reader = new FileReader()
                              reader.onload = () => {
                                const dataUrl =
                                  typeof reader.result === 'string' ? reader.result : ''
                                if (dataUrl) {
                                  prepStartedForSessionRef.current = true
                                  prepDeadlineRef.current = null
                                  setWebAudioDataUrl(dataUrl)
                                  setWebAudioMimeType(file.type || undefined)
                                  setLocalUri(null)
                                  loadedSrcRef.current = null
                                  setSpeakingPhase('RECORDED')
                                }
                              }
                              reader.readAsDataURL(file)
                            }
                            input.click()
                          }}
                          className={`rounded-xl bg-surface border border-border px-3.5 py-3 justify-center ${
                            inputLocked ? 'opacity-50' : ''
                          }`}
                        >
                          <Text className="text-xs font-bold text-primary">{tUi('Tải audio')}</Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  </View>
                ) : (
                  <View className="gap-2">
                    <View className="flex-row gap-2">
                      <TouchableOpacity
                        accessibilityRole="button"
                        disabled={inputLocked}
                        onPress={() => void startRecording({ fromPrepAuto: false })}
                        activeOpacity={0.85}
                        className={`flex-1 flex-row items-center justify-center gap-2 rounded-xl px-4 py-3.5 ${
                          prepExpiredFallback ? 'bg-error' : 'bg-primary'
                        } ${inputLocked ? 'opacity-50' : ''}`}
                      >
                        {prepExpiredFallback ? (
                          <Animated.View
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: 4,
                              backgroundColor: colors.destructiveForeground,
                              opacity: pulseAnim,
                            }}
                          />
                        ) : null}
                        <Mic
                          size={16}
                          color={
                            prepExpiredFallback
                              ? colors.destructiveForeground
                              : colors.primaryForeground
                          }
                        />
                        <Text
                          className={`text-xs font-extrabold ${
                            prepExpiredFallback
                              ? 'text-destructiveForeground'
                              : 'text-primaryForeground'
                          }`}
                        >
                          {prepExpiredFallback
                            ? isVi
                              ? 'Hết giờ chuẩn bị — Bấm để ghi âm ngay'
                              : 'Prep time up — Tap to record now'
                            : t('assessment.startRecording')}
                        </Text>
                      </TouchableOpacity>

                      {Platform.OS === 'web' && typeof document !== 'undefined' ? (
                        <TouchableOpacity
                          disabled={inputLocked}
                          onPress={() => {
                            const input = document.createElement('input')
                            input.type = 'file'
                            input.accept = 'audio/*'
                            input.onchange = () => {
                              const file = input.files?.[0]
                              if (!file) return
                              if (file.size > 8 * 1024 * 1024) {
                                showToast({
                                  type: 'error',
                                  message: tUi('File audio tối đa 8MB.'),
                                })
                                return
                              }
                              const reader = new FileReader()
                              reader.onload = () => {
                                const dataUrl =
                                  typeof reader.result === 'string' ? reader.result : ''
                                if (dataUrl) {
                                  prepStartedForSessionRef.current = true
                                  prepDeadlineRef.current = null
                                  setWebAudioDataUrl(dataUrl)
                                  setWebAudioMimeType(file.type || undefined)
                                  setLocalUri(null)
                                  loadedSrcRef.current = null
                                  setSpeakingPhase('RECORDED')
                                }
                              }
                              reader.readAsDataURL(file)
                            }
                            input.click()
                          }}
                          className={`rounded-xl bg-surfaceSubtle border border-border px-3.5 py-3 justify-center ${
                            inputLocked ? 'opacity-50' : ''
                          }`}
                        >
                          <Text className="text-xs font-bold text-primary">{tUi('Tải audio')}</Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                    <Text
                      className="text-[11px] text-textMuted text-center"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {isVi
                        ? `Giới hạn thời gian trả lời: ${formatDuration(responseTotalSeconds)} (tự động dừng khi hết giờ)`
                        : `Response time limit: ${formatDuration(responseTotalSeconds)} (auto-stops at 00:00)`}
                    </Text>
                  </View>
                )
              ) : null}

              {/* Replay Bar + Re-record Button (supports both local recording & server audio_url) */}
              {!recording && playbackUri ? (
                <View className="gap-2.5">
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={() => void handleToggleReplay()}
                    activeOpacity={0.8}
                    className="flex-row items-center justify-between rounded-xl border border-border bg-surfaceSubtle px-3.5 py-2.5"
                  >
                    <View className="flex-row items-center gap-2.5 flex-1">
                      <View className="h-9 w-9 rounded-full bg-primarySoft border border-primary/20 items-center justify-center">
                        {playerStatus.playing ? (
                          <Pause size={15} color={colors.primary} />
                        ) : (
                          <Play size={15} color={colors.primary} />
                        )}
                      </View>
                      <View className="flex-1">
                        <Text className="text-xs font-bold text-textPrimary">
                          {playerStatus.playing
                            ? isVi
                              ? 'Đang phát bản thu'
                              : 'Playing recording'
                            : isVi
                              ? 'Nghe lại'
                              : t('assessment.listenRecording')}
                        </Text>
                        <Text
                          className="text-[11px] text-textMuted"
                          style={{ fontVariant: ['tabular-nums'] }}
                        >
                          {playerStatus.duration > 0
                            ? `${formatDuration(playerStatus.currentTime)} / ${formatDuration(playerStatus.duration)}`
                            : recordingSeconds > 0
                              ? formatDuration(recordingSeconds)
                              : isVi
                                ? 'Nhấn để nghe lại'
                                : 'Tap to listen'}
                        </Text>
                      </View>
                    </View>
                    <Volume2 size={15} color={colors.textMuted} />
                  </TouchableOpacity>

                  {!inputLocked && (localUri || webAudioDataUrl) ? (
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={isVi ? 'Thu âm lại' : 'Re-record'}
                      onPress={handleReRecord}
                      activeOpacity={0.8}
                      className="flex-row items-center justify-center gap-2 rounded-xl border border-border bg-surfaceSubtle px-4 py-3"
                    >
                      <RotateCcw size={14} color={colors.textPrimary} />
                      <Text className="text-xs font-bold text-textPrimary">
                        {isVi ? 'Thu âm lại' : 'Re-record'}
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              ) : null}
            </View>
          )}

          {/* Live Pending Grading Status Notice */}
          {isPending ? (
            <View className="flex-row items-center gap-2.5 rounded-xl border border-info/30 bg-infoSoft p-3">
              <ActivityIndicator size="small" color={colors.info} />
              <View className="flex-1 gap-0.5">
                <Text className="text-xs font-bold text-info">
                  {skillStatusLabel(result?.status || 'PENDING', isVi)}
                </Text>
                <Text className="text-[11px] text-textSecondary leading-4">
                  {isTeacherWaiting
                    ? isVi
                      ? 'Bài nộp đã chuyển sang giảng viên chấm. Kết quả sẽ tự động cập nhật khi hoàn tất.'
                      : 'Your submission is in the teacher grading queue. Results will update automatically.'
                    : isVi
                      ? 'Hệ thống AI đang phân tích bài làm của bạn. Bạn có thể chuyển sang làm phần khác trong lúc chờ.'
                      : 'AI is grading your submission. You can switch to another section while waiting.'}
                </Text>
              </View>
            </View>
          ) : null}

          {/* Deferred draft ready pill OR Submit / Retry Button */}
          {deferredSubmit && !sent && !result ? (
            isDraftReady ? (
              <View className="flex-row items-center gap-2 rounded-xl border border-success/35 bg-successSoft px-3.5 py-2.5">
                <CheckCircle2 size={15} color={colors.success} />
                <Text className="flex-1 text-xs font-bold text-success leading-4">
                  {isVi
                    ? skill === 'SPEAKING'
                      ? 'Đã lưu bản thu âm — sẽ nộp cùng toàn bộ bài thi'
                      : 'Đã soạn bài viết — sẽ nộp cùng toàn bộ bài thi'
                    : skill === 'SPEAKING'
                      ? 'Recording saved — will submit with the full exam'
                      : 'Essay saved — will submit with the full exam'}
                </Text>
              </View>
            ) : null
          ) : (
            <TouchableOpacity
              accessibilityRole="button"
              disabled={submitDisabled}
              activeOpacity={0.85}
              onPress={() => {
                showConfirm({
                  title: t('courseExam.submitSkillTitle', {
                    skill: skillLabel(skill, isVi),
                  }),
                  message: t('courseExam.submitSkillMsg'),
                  confirmText: t('toeicExam.submitExamConfirm'),
                  cancelText: t('toeicExam.continueExam'),
                  variant: 'primary',
                  onConfirm: async () => {
                    await submit()
                  },
                })
              }}
              className={`flex-row items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3.5 ${
                submitDisabled ? 'opacity-50' : ''
              }`}
            >
              {busy || isPending ? (
                <ActivityIndicator size="small" color={colors.primaryForeground} />
              ) : (
                <Send size={15} color={colors.primaryForeground} />
              )}
              <Text className="text-center text-xs font-extrabold text-primaryForeground">
                {submitButtonLabel}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      ) : null}

      {/* Full Feedback Card (when result exists) */}
      {result ? <CourseSkillFeedback submission={result} /> : null}
    </View>
  )
}
