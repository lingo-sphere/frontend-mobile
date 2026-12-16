// Phòng làm bài luyện viết Writing Studio với chống che ô nhập khi mở bàn phím, theo dõi từ khóa trực tiếp và tự động lưu nháp
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react'
import {
  ActivityIndicator,
  AppState,
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { Image as ExpoImage } from 'expo-image'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { randomUUID } from 'expo-crypto'
import { router, usePreventRemove, type Href } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Clock,
  CloudCheck,
  FileText,
  HelpCircle,
  Info,
  Keyboard as KeyboardIcon,
  Lightbulb,
  ListChecks,
  Mail,
  Maximize2,
  PenLine,
  Save,
  Send,
  Sparkles,
  X,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  WritingQueuedError,
  writingPracticeService,
} from '@/features/practice/services/writing.practice.service'
import { refreshAfterActivity } from '@/features/progress/utils/refresh.after.activity'
import { writingSrsService } from '@/features/practice/services/writing.srs.service'
import { useWritingImage } from '@/features/practice/hooks/use.writing.image'
import { useWritingReviewSession } from '@/features/practice/hooks/use.writing.srs'
import { writingSrsKey } from '@/features/practice/types/writing.srs'
import {
  WritingDraftStore,
  type MobileWritingDraft,
} from '@/features/practice/lib/writing.mobile'
import {
  formatWritingTime,
  type WritingExercise,
  type WritingSubmission,
} from '@/features/practice/types/writing.practice'
import { WritingExitModal } from '@/features/practice/components/writing.exit.modal'
import {
  WritingAction,
  WritingError,
} from '@/features/practice/components/writing.ui'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import {
  AnimatedProgressBar,
  AnimatedSkeleton,
} from '@/components/ui/motion/animated.skeleton'

function normalizePromptBlock(text?: string | null): string {
  return (text || '').trim().replace(/\s+/g, ' ').toLowerCase()
}

function stripVietnameseEmailBlock(text: string): string {
  return text
    .replace(/\n*-{2,}\s*\n*---\s*EMAIL ĐẾN\s*---[\s\S]*$/i, '')
    .replace(/\n*---\s*EMAIL ĐẾN\s*---[\s\S]*$/i, '')
    .trim()
}

function resolveWritingPromptBlocks(
  exercise: WritingExercise & { source_text_vi?: string },
) {
  const isEmail = exercise.exercise_type === 'WRITE_EMAIL'
  const rawSourceText = (
    exercise.source_text ||
    exercise.incoming_email?.body ||
    ''
  ).trim()
  const sourceText = isEmail
    ? stripVietnameseEmailBlock(rawSourceText)
    : rawSourceText
  const rawPromptEn = (exercise.prompt_en || exercise.prompt || '').trim()

  const normSource = normalizePromptBlock(sourceText)
  const normPrompt = normalizePromptBlock(rawPromptEn)

  let promptEn = rawPromptEn
  if (normSource && normPrompt) {
    if (normPrompt === normSource || normSource.includes(normPrompt)) {
      promptEn = ''
    } else if (normPrompt.startsWith(normSource)) {
      promptEn = rawPromptEn
        .slice(sourceText.length)
        .replace(/^\s*-{3,}\s*/g, '')
        .trim()
    }
  }

  const rawSourceTextVi = (exercise.source_text_vi || '').trim()
  const sourceTextVi = isEmail ? '' : rawSourceTextVi

  let promptVi = (exercise.prompt_vi || '').trim()
  if (isEmail && promptVi) {
    const normPromptVi = normalizePromptBlock(promptVi)
    const normSourceVi = normalizePromptBlock(rawSourceTextVi)
    if (normSourceVi && normPromptVi === normSourceVi) {
      promptVi = ''
    } else if (normSourceVi && normPromptVi.startsWith(normSourceVi)) {
      promptVi = promptVi
        .slice(rawSourceTextVi.length)
        .replace(/^\s*-{3,}\s*/g, '')
        .trim()
    } else if (/---\s*EMAIL ĐẾN\s*---/i.test(promptVi)) {
      const match = promptVi.match(
        /\[(?:DIRECTIONS|HƯỚNG DẪN|YÊU CẦU)[^\]]*\][\s\S]*$/i,
      )
      promptVi = match ? match[0].trim() : ''
    }
  }
  if (
    !promptVi ||
    (promptEn && normalizePromptBlock(promptVi) === normalizePromptBlock(promptEn))
  ) {
    promptVi = ''
  }

  const rawInstructions = (exercise.instructions || '').trim()
  const normInst = normalizePromptBlock(rawInstructions)
  const instructions =
    normInst &&
    normInst !== normalizePromptBlock(promptEn) &&
    normInst !== normalizePromptBlock(promptVi) &&
    normInst !== normSource &&
    !normalizePromptBlock(promptEn).includes(normInst) &&
    !normalizePromptBlock(promptVi).includes(normInst)
      ? rawInstructions
      : ''

  return {
    isEmail,
    sourceText,
    sourceTextVi,
    promptEn,
    promptVi,
    instructions,
  }
}

function getStructureHints(exerciseType: string, vi: boolean): string[] {
  switch (exerciseType) {
    case 'WRITE_EMAIL':
      return vi
        ? [
            'Mở đầu: Chào người nhận phù hợp (VD: Dear Marcus,) và xác nhận đã nắm thông tin từ email nguồn.',
            'Thân bài: Trả lời trực tiếp, đầy đủ từng yêu cầu trong đề theo từng đoạn ngắn rõ ý.',
            'Kết thư: Đề nghị hỗ trợ/trao đổi thêm nếu cần và ký tên chuyên nghiệp (VD: Best regards,).',
          ]
        : [
            'Opening: Greet the recipient appropriately (e.g., Dear Marcus,) and acknowledge the incoming email.',
            'Body: Address every required task clearly in short, focused paragraphs.',
            'Closing: Offer follow-up support if needed and end with a professional sign-off (e.g., Best regards,).',
          ]
    case 'DESCRIBE_PICTURE':
      return vi
        ? [
            'Câu 1: Giới thiệu chủ thể chính và hành động nổi bật nhất trong bức ảnh.',
            'Câu 2: Mô tả bối cảnh, ánh sáng hoặc vị trí xung quanh để làm rõ khung cảnh.',
            'Sử dụng đúng thì (hiện tại đơn hoặc hiện tại tiếp diễn) và lồng ghép đủ từ khóa đề bài.',
          ]
        : [
            'Sentence 1: Identify the main subject and primary action in the picture.',
            'Sentence 2: Describe the setting, lighting, or surrounding details.',
            'Use consistent tenses (present simple or continuous) and include all required keywords.',
          ]
    case 'EXPRESS_OPINION':
      return vi
        ? [
            'Mở bài: Nêu bối cảnh ngắn gọn và khẳng định rõ quan điểm của bạn.',
            'Thân bài: Trình bày 2 luận điểm chính, mỗi luận điểm kèm giải thích hoặc ví dụ cụ thể.',
            'Kết bài: Tóm tắt lại quan điểm bằng cách diễn đạt mới, tránh lặp nguyên văn mở bài.',
          ]
        : [
            'Introduction: Briefly introduce the topic and state your position clearly.',
            'Body: Present 2 main reasons, each supported by an explanation or concrete example.',
            'Conclusion: Restate your thesis in fresh words without adding brand-new arguments.',
          ]
    case 'PARAPHRASING':
      return vi
        ? [
            'Đọc kỹ câu gốc để giữ nguyên ý nghĩa, thì và sắc thái câu.',
            'Thay đổi cấu trúc ngữ pháp hoặc dùng từ đồng nghĩa phù hợp ngữ cảnh.',
          ]
        : [
            'Preserve the original meaning, tense, and tone.',
            'Vary sentence structure or use context-appropriate synonyms.',
          ]
    default:
      return vi
        ? [
            'Đọc kỹ yêu cầu đề bài và đảm bảo trả lời đủ các ý chính.',
            'Kiểm tra lại chia động từ, mạo từ (a/an/the) và chính tả trước khi nộp.',
          ]
        : [
            'Read the prompt carefully and address all key requirements.',
            'Check subject-verb agreement, articles, and spelling before submitting.',
          ]
  }
}

interface WritingWorkspaceProps {
  exercise: WritingExercise
  timeLimitSeconds: number
  initialContent?: string
  parentSubmissionId?: string
  versionNumber?: number
  reviewSessionId?: string
  onBack: () => void
  onFinish: (submission: WritingSubmission) => void
  /** Gọi khi bài đã lưu nhưng còn đang chấm nền (không phải lỗi). */
  onQueued?: () => void
}

export function WritingWorkspace({
  exercise,
  timeLimitSeconds,
  initialContent = '',
  parentSubmissionId,
  versionNumber = 1,
  reviewSessionId,
  onBack,
  onFinish,
  onQueued,
}: WritingWorkspaceProps) {
  const { i18n } = useTranslation()
  const { colors, isDark } = useTheme()
  const insets = useSafeAreaInsets()
  const vi = i18n.language.startsWith('vi')
  const tr = (a: string, b: string) => (vi ? a : b)

  const owner = useAuthStore((state) => state.user?.user_id || '')
  const store = useMemo(
    () =>
      new WritingDraftStore(
        AsyncStorage,
        `writing-draft:${owner}:${exercise.id}:${
          reviewSessionId || parentSubmissionId || 'practice'
        }`,
      ),
    [owner, exercise.id, reviewSessionId, parentSubmissionId],
  )

  const [content, setContent] = useState(initialContent)
  const [elapsed, setElapsed] = useState(0)
  const [ready, setReady] = useState(false)
  const [storageError, setStorageError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [saved, setSaved] = useState(false)
  const [showExit, setShowExit] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [pendingClock, setPendingClock] = useState(false)
  const [imageLoaded, setImageLoaded] = useState(false)
  const [imageError, setImageError] = useState(false)
  const [imageAttempt, setImageAttempt] = useState(0)
  const [imageRatio, setImageRatio] = useState<number | null>(null)
  const [promptCollapsed, setPromptCollapsed] = useState(false)
  const [hintsOpen, setHintsOpen] = useState(false)
  const [gradingElapsed, setGradingElapsed] = useState(0)
  const [isEditorFocused, setIsEditorFocused] = useState(false)
  const [keyboardVisible, setKeyboardVisible] = useState(false)
  const [zoomVisible, setZoomVisible] = useState(false)

  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null)
  const editorYRef = useRef(0)
  const backgroundedRef = useRef(false)

  const hydrated = useRef(false)
  const loadedOk = useRef(false)
  const dirty = useRef(false)
  const language = useRef(vi)
  useEffect(() => {
    language.current = vi
  }, [vi])

  const lock = useRef(false)
  const alive = useRef(true)
  const snapshot = useRef<MobileWritingDraft>({
    content: initialContent,
    elapsed_seconds: 0,
    updated_at: '',
  })
  const clock = useRef({ base: 0, anchor: 0 })

  const qc = useQueryClient()
  const review = useWritingReviewSession(reviewSessionId || null)
  const hint = useMutation({
    mutationFn: () => writingSrsService.hint(reviewSessionId!),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: writingSrsKey })
    },
  })

  const imageId = exercise.prompt_image_id || exercise.media_id
  const image = useWritingImage(imageId)
  const imageRequired = exercise.exercise_type === 'DESCRIBE_PICTURE'

  useEffect(() => {
    if (!imageRequired || !image.data || imageLoaded) return
    let active = true
    void ExpoImage.prefetch(image.data)
      .then((ok) => {
        if (active && ok) {
          setImageLoaded(true)
          setImageError(false)
        }
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [imageRequired, image.data, imageLoaded, imageAttempt])

  const scrollToEditor = useCallback(() => {
    const targetY = Math.max(0, editorYRef.current - 12)
    setTimeout(() => {
      scrollRef.current?.scrollTo({ y: targetY, animated: true })
    }, 90)
  }, [])

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow'
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide'
    const showSub = Keyboard.addListener(showEvent, () => {
      setKeyboardVisible(true)
      scrollToEditor()
    })
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardVisible(false)
    })
    return () => {
      showSub.remove()
      hideSub.remove()
    }
  }, [scrollToEditor])

  const [checkedAt, setCheckedAt] = useState(() => Date.now())
  useEffect(() => {
    const tick = () => setCheckedAt(Date.now())
    const timer = setInterval(tick, 1000)
    const app = AppState.addEventListener('change', (state) => {
      if (state === 'active') tick()
    })
    return () => {
      clearInterval(timer)
      app.remove()
    }
  }, [])

  const reviewReady =
    !reviewSessionId ||
    (!review.isError &&
      !review.isFetching &&
      !!review.data?.can_submit &&
      !review.data.submission_id &&
      review.data.exercise_id === exercise.id &&
      new Date(review.data.expires_at).getTime() > checkedAt &&
      !hint.isPending)

  const paused =
    showExit ||
    pendingClock ||
    submitting ||
    hint.isPending ||
    !reviewReady ||
    (imageRequired && !imageLoaded)

  const reviewExpired =
    !!review.data && new Date(review.data.expires_at).getTime() <= checkedAt

  const persist = useCallback(async () => {
    if (!hydrated.current || (!loadedOk.current && !dirty.current)) return false
    try {
      await store.save({
        time_limit_seconds: timeLimitSeconds,
        ...snapshot.current,
        updated_at: new Date().toISOString(),
      })
      if (alive.current) {
        setStorageError('')
        setSaved(true)
      }
      return true
    } catch {
      if (alive.current) {
        setStorageError(
          vi
            ? 'Không lưu được bản nháp trên thiết bị. Hãy giữ trang mở hoặc sao chép nội dung trước khi thoát.'
            : 'Unable to save the device draft. Keep this screen open or copy your writing before leaving.',
        )
      }
      return false
    }
  }, [store, vi, timeLimitSeconds])

  useEffect(() => {
    alive.current = true
    let active = true
    void store
      .load()
      .then((draft) => {
        if (!active) return
        loadedOk.current = true
        if (draft) {
          snapshot.current = draft
          setContent(draft.content)
          setElapsed(draft.elapsed_seconds)
          setPendingClock(Boolean(draft.submission_pending))
          clock.current = { base: draft.elapsed_seconds, anchor: Date.now() }
        } else {
          clock.current = { base: 0, anchor: Date.now() }
        }
      })
      .catch(() => {
        if (active) {
          setStorageError(
            language.current
              ? 'Không đọc được bản nháp. Nội dung mới vẫn có thể được nhập; chưa có xác nhận lưu trên thiết bị.'
              : 'The saved draft could not be read. New writing can still be entered, but storage is unconfirmed.',
          )
        }
      })
      .finally(() => {
        if (active) {
          hydrated.current = true
          setReady(true)
        }
      })
    return () => {
      active = false
      alive.current = false
      if (hydrated.current && (loadedOk.current || dirty.current)) {
        void store
          .save({ ...snapshot.current, updated_at: new Date().toISOString() })
          .catch(() => undefined)
      }
    }
  }, [store])

  useEffect(() => {
    if (!ready) return
    const timer = setTimeout(() => void persist(), 500)
    return () => clearTimeout(timer)
  }, [content, ready, persist])

  useEffect(() => {
    if (!ready) return
    clock.current = {
      base: snapshot.current.elapsed_seconds,
      anchor: Date.now(),
    }
    if (paused) return
    const tick = () => {
      if (lock.current || snapshot.current.submission_pending) return
      const seconds =
        clock.current.base +
        Math.floor((Date.now() - clock.current.anchor) / 1000)
      snapshot.current.elapsed_seconds = seconds
      setElapsed(seconds)
    }
    const timer = setInterval(tick, 1000)
    const app = AppState.addEventListener('change', (state) => {
      if (state === 'active') tick()
      else void persist()
    })
    return () => {
      clearInterval(timer)
      app.remove()
    }
  }, [ready, paused, persist])

  const [leaving, setLeaving] = useState(false)
  const repeatExit = useRef<(() => void) | null>(null)

  usePreventRemove(!leaving && !submitting && !lock.current, ({ repeat }) => {
    repeatExit.current = repeat
    setShowExit(true)
  })

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!lock.current && !leaving) {
        repeatExit.current = null
        setShowExit(true)
      }
      return true
    })
    return () => back.remove()
  }, [leaving])

  useEffect(() => {
    if (!submitting) {
      setGradingElapsed(0)
      return
    }
    setGradingElapsed(0)
    const timer = setInterval(() => {
      setGradingElapsed((prev) => prev + 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [submitting])

  const handleContinueInBackground = useCallback(() => {
    backgroundedRef.current = true
    lock.current = false
    setSubmitting(false)
    void qc.invalidateQueries({ queryKey: ['practice'] })
    if (onQueued) {
      onQueued()
    } else {
      onBack()
    }
  }, [qc, onQueued, onBack])

  const GLOBAL_MAX_WRITING_WORDS = 1000
  const submit = useCallback(async () => {
    const finalContent = snapshot.current.content.trim()
    const finalWords = finalContent ? finalContent.split(/\s+/).length : 0
    if (
      lock.current ||
      !ready ||
      !reviewReady ||
      !owner ||
      !finalContent ||
      finalWords > GLOBAL_MAX_WRITING_WORDS ||
      (imageRequired && !imageLoaded)
    ) {
      if (finalWords > GLOBAL_MAX_WRITING_WORDS) {
        setSubmitError(
          vi
            ? `Bài viết đang vượt giới hạn tối đa ${GLOBAL_MAX_WRITING_WORDS} từ (${finalWords} từ). Vui lòng rút gọn trước khi nộp.`
            : `Your response exceeds the maximum limit of ${GLOBAL_MAX_WRITING_WORDS} words (${finalWords} words). Please shorten it before submitting.`,
        )
      }
      return
    }
    Keyboard.dismiss()
    backgroundedRef.current = false
    lock.current = true
    setSubmitting(true)
    setPendingClock(true)
    snapshot.current.submission_pending = true
    setSubmitError('')
    if (
      snapshot.current.request_content !== finalContent ||
      !snapshot.current.request_id
    ) {
      snapshot.current.request_id = randomUUID()
      snapshot.current.request_content = finalContent
    }
    await persist()
    try {
      const result = await writingPracticeService.submitWritingSubmission({
        request_id: snapshot.current.request_id,
        review_session_id: reviewSessionId,
        exercise_id: exercise.id,
        user_content: finalContent,
        time_spent_seconds: snapshot.current.elapsed_seconds,
        parent_submission_id: parentSubmissionId,
        version_number: versionNumber,
      })
      if (
        result.status !== 'COMPLETED' ||
        !result.id ||
        !Number.isFinite(result.overall_score)
      ) {
        throw new Error(
          vi
            ? 'Kết quả chấm chưa hợp lệ. Bài viết vẫn được giữ lại.'
            : 'The grading response is invalid. Your writing is preserved.',
        )
      }
      await store.clear().catch(() => undefined)
      void qc.invalidateQueries({ queryKey: ['practice'] })
      void qc.invalidateQueries({ queryKey: writingSrsKey })
      refreshAfterActivity(qc)
      if (
        !backgroundedRef.current &&
        alive.current &&
        useAuthStore.getState().user?.user_id === owner
      ) {
        onFinish(result)
      }
    } catch (error) {
      if (error instanceof WritingQueuedError) {
        await store.clear().catch(() => undefined)
        refreshAfterActivity(qc)
        void qc.invalidateQueries({ queryKey: ['practice'] })
        if (
          !backgroundedRef.current &&
          alive.current &&
          useAuthStore.getState().user?.user_id === owner
        ) {
          onQueued?.()
        }
        return
      }
      if (!backgroundedRef.current && alive.current) {
        setSubmitError(
          error instanceof Error
            ? error.message
            : vi
              ? 'Chưa chấm được bài. Nội dung được giữ lại; hãy thử lại.'
              : 'Grading failed. Your response is preserved; please retry.',
        )
      }
    } finally {
      lock.current = false
      if (!backgroundedRef.current && alive.current) setSubmitting(false)
    }
  }, [
    ready,
    reviewReady,
    owner,
    imageRequired,
    imageLoaded,
    persist,
    reviewSessionId,
    exercise.id,
    exercise.max_words,
    parentSubmissionId,
    versionNumber,
    store,
    qc,
    onFinish,
    onQueued,
    vi,
  ])

  const words = content.trim() ? content.trim().split(/\s+/).length : 0
  const minWords = exercise.min_words ?? 0
  const maxWords = exercise.max_words ?? 0
  const wordGoalPercent =
    minWords > 0
      ? Math.min(100, Math.round((words / minWords) * 100))
      : words > 0
        ? 100
        : 0

  const wordStatusColor =
    words > GLOBAL_MAX_WRITING_WORDS
      ? colors.error
      : maxWords > 0 && words > maxWords
        ? colors.warning
        : minWords > 0 && words >= minWords
          ? colors.success
          : words > 0
            ? colors.warning
            : colors.textSecondary

  const lowerContent = content.toLowerCase()
  const keywordStatuses = useMemo(
    () =>
      (exercise.keywords || []).map((kw) => ({
        keyword: kw,
        matched: lowerContent.includes(kw.toLowerCase()),
      })),
    [exercise.keywords, lowerContent],
  )
  const matchedKeywordsCount = keywordStatuses.filter((item) => item.matched).length

  const updateContent = (value: string) => {
    if (lock.current) return
    snapshot.current.submission_pending = false
    setPendingClock(false)
    dirty.current = true
    snapshot.current.content = value
    setContent(value)
    setSaved(false)
  }

  const blocked =
    !ready ||
    !reviewReady ||
    submitting ||
    !content.trim() ||
    words > GLOBAL_MAX_WRITING_WORDS ||
    (imageRequired && !imageLoaded)

  const isTimeUrgent = false
  const isPortraitImage = imageRatio !== null && imageRatio < 0.95
  const imageFrameHeight = isPortraitImage ? 240 : 196
  const headerTopInset = Math.max(insets.top + 8, Platform.OS === 'ios' ? 54 : 18)

  const promptBlocks = useMemo(
    () => resolveWritingPromptBlocks(exercise),
    [exercise],
  )
  const structureHints = useMemo(
    () => getStructureHints(exercise.exercise_type, vi),
    [exercise.exercise_type, vi],
  )
  const aiHints = useMemo(
    () => (exercise.ai_hints || []).filter((item) => Boolean(item && item.trim())),
    [exercise.ai_hints],
  )
  const backgroundContext = useMemo(() => {
    const text = vi
      ? exercise.background_context_vi || exercise.background_context
      : exercise.background_context || exercise.background_context_vi
    return (text || '').trim()
  }, [exercise.background_context, exercise.background_context_vi, vi])
  const directionsList = useMemo(() => {
    const primary = vi
      ? exercise.directions_vi?.length
        ? exercise.directions_vi
        : exercise.directions
      : exercise.directions?.length
        ? exercise.directions
        : exercise.directions_vi
    return (primary || []).filter((item) => Boolean(item && item.trim()))
  }, [exercise.directions, exercise.directions_vi, vi])
  const guidingQuestions = useMemo(
    () =>
      (exercise.guiding_questions || []).filter((item) =>
        Boolean(item && item.trim()),
      ),
    [exercise.guiding_questions],
  )
  const incomingEmail = exercise.incoming_email
  const hasStructuredEmailMeta = Boolean(
    incomingEmail &&
      (incomingEmail.from ||
        incomingEmail.to ||
        incomingEmail.subject ||
        incomingEmail.date),
  )

  const gradingSteps = useMemo(
    () =>
      vi
        ? [
            'Đang kiểm tra mức độ đáp ứng yêu cầu đề bài…',
            'Đang phân tích ngữ pháp, chính tả và cấu trúc câu…',
            'Đang đánh giá vốn từ vựng, văn phong và sự mạch lạc…',
            'Đang tổng hợp điểm 6 tiêu chí và bản nâng cấp gợi ý…',
          ]
        : [
            'Checking task fulfillment and requirements…',
            'Analyzing grammar, spelling, and sentence structure…',
            'Evaluating vocabulary, register, and coherence…',
            'Compiling 6 criteria scores and suggested revision…',
          ],
    [vi],
  )
  const activeGradingStep =
    gradingSteps[Math.min(gradingSteps.length - 1, Math.floor(gradingElapsed / 3))]

  const handleTogglePromptFromHeader = () => {
    if (promptCollapsed) {
      setPromptCollapsed(false)
      setTimeout(() => {
        scrollRef.current?.scrollTo({ y: 0, animated: true })
      }, 60)
    } else {
      setPromptCollapsed(true)
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaView
        edges={['top']}
        style={{
          backgroundColor: colors.primary,
          borderBottomLeftRadius: 24,
          borderBottomRightRadius: 24,
          shadowColor: colors.primaryActive,
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.2,
          shadowRadius: 14,
          elevation: 5,
        }}
      >
        <View style={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 12 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
            }}
          >
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={tr('Quay lại', 'Back')}
              disabled={submitting}
              onPress={() => setShowExit(true)}
              style={{
                width: 36,
                height: 36,
                borderRadius: 12,
                backgroundColor: 'rgba(255, 255, 255, 0.16)',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.22)',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: submitting ? 0.5 : 1,
              }}
            >
              <ChevronLeft size={20} color="#FFFFFF" />
            </AnimatedPressable>

            <View style={{ flex: 1, gap: 1 }}>
              <Text
                numberOfLines={1}
                accessibilityRole="header"
                style={{
                  fontSize: 15,
                  fontWeight: '800',
                  color: '#FFFFFF',
                }}
              >
                {vi ? exercise.title_vi || exercise.title : exercise.title}
              </Text>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 11,
                  fontWeight: '600',
                  color: 'rgba(255, 255, 255, 0.82)',
                }}
              >
                {exercise.grading_standard === 'TOEIC'
                  ? 'TOEIC Writing'
                  : tr('Giao tiếp thực tế', 'Practical Writing')}{' '}
                · {exercise.cefr_level || 'B1'}
              </Text>
            </View>

            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={
                promptCollapsed
                  ? tr('Xem đề bài', 'Show prompt')
                  : tr('Ẩn đề bài', 'Hide prompt')
              }
              onPress={handleTogglePromptFromHeader}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingHorizontal: 9,
                paddingVertical: 7,
                borderRadius: 11,
                backgroundColor: promptCollapsed
                  ? 'rgba(255, 255, 255, 0.24)'
                  : 'rgba(255, 255, 255, 0.14)',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.26)',
              }}
            >
              <BookOpen size={12} color="#FFFFFF" />
              <Text
                style={{
                  fontSize: 11.5,
                  fontWeight: '800',
                  color: '#FFFFFF',
                }}
              >
                {promptCollapsed ? tr('Xem đề', 'Prompt') : tr('Ẩn đề', 'Hide')}
              </Text>
            </AnimatedPressable>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                paddingHorizontal: 9,
                paddingVertical: 7,
                borderRadius: 11,
                backgroundColor: isTimeUrgent
                  ? 'rgba(244, 63, 94, 0.28)'
                  : 'rgba(255, 255, 255, 0.16)',
                borderWidth: 1,
                borderColor: isTimeUrgent
                  ? 'rgba(254, 205, 211, 0.65)'
                  : 'rgba(255, 255, 255, 0.22)',
              }}
            >
              <Clock size={12.5} color="#FFFFFF" />
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '800',
                  color: '#FFFFFF',
                  fontVariant: ['tabular-nums'],
                }}
              >
                {formatWritingTime(elapsed)}
              </Text>
            </View>
          </View>
        </View>
      </SafeAreaView>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 14,
            paddingBottom: 24,
            gap: 12,
          }}
        >
          {!ready ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                padding: 14,
                borderRadius: 16,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <ActivityIndicator color={colors.primary} />
              <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textSecondary }}>
                {tr('Đang mở bản nháp…', 'Loading draft…')}
              </Text>
            </View>
          ) : null}

          {!!reviewSessionId && (
            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: 20,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 15,
                gap: 10,
              }}
            >
              <Text style={{ fontSize: 14, fontWeight: '800', color: colors.textPrimary }}>
                {tr('Mục tiêu lượt ôn Writing', 'Writing review targets')}
              </Text>
              {review.isPending ? (
                <ActivityIndicator color={colors.primary} />
              ) : review.isError ? (
                <WritingError
                  message={review.error.message}
                  retryLabel={tr('Thử lại', 'Retry')}
                  onRetry={() => void review.refetch()}
                />
              ) : (
                review.data && (
                  <>
                    <Text style={{ fontSize: 13, color: colors.textSecondary, lineHeight: 19 }}>
                      {review.data.mode === 'REWRITE'
                        ? tr(
                            'Sửa bài gốc không xác nhận vận dụng độc lập.',
                            'Revising the original does not establish independent transfer.',
                          )
                        : tr(
                            'Vận dụng mục tiêu trong bài khác.',
                            'Apply the target in a different task.',
                          )}
                    </Text>
                    {review.data.targets.map((target) => (
                      <Text
                        key={target.id}
                        style={{ fontSize: 13, fontWeight: '700', color: colors.textPrimary }}
                      >
                        • {vi ? target.label : target.label_en}
                      </Text>
                    ))}
                    {review.data.submission_id ? (
                      <WritingAction
                        label={tr('Mở kết quả đã lưu', 'Open saved result')}
                        onPress={() =>
                          router.replace(
                            `/practice/writing-result?submission_id=${
                              review.data!.submission_id
                            }` as Href,
                          )
                        }
                      />
                    ) : !review.data.can_submit || reviewExpired ? (
                      <WritingError
                        message={tr(
                          'Lượt ôn đã thay đổi, tạm dừng hoặc không còn khả dụng. Hãy quay lại sổ tay.',
                          'This review changed, is paused, or is no longer available. Return to your notebook.',
                        )}
                      />
                    ) : (
                      <WritingAction
                        secondary
                        label={
                          review.data.assisted
                            ? tr('Đã dùng gợi ý trong lượt ôn', 'Hint used in this review')
                            : tr('Xem gợi ý · ghi nhận có hỗ trợ', 'Show hint · recorded as assisted')
                        }
                        disabled={submitting || review.data.assisted}
                        busy={hint.isPending}
                        onPress={() => hint.mutate()}
                      />
                    )}
                    {!!review.data.assisted &&
                      review.data.targets.map((target) => (
                        <View key={target.id} style={{ gap: 3 }}>
                          <Text selectable style={{ fontSize: 13, color: colors.textPrimary }}>
                            {target.original}
                            {target.corrected ? ` → ${target.corrected}` : ''}
                          </Text>
                          <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                            {target.explanation}
                          </Text>
                        </View>
                      ))}
                  </>
                )
              )}
              {!!hint.isError && <WritingError message={hint.error.message} />}
            </View>
          )}

          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 22,
              borderWidth: 1,
              borderColor: colors.border,
              overflow: 'hidden',
              shadowColor: '#0F172A',
              shadowOffset: { width: 0, height: 3 },
              shadowOpacity: isDark ? 0.2 : 0.05,
              shadowRadius: 10,
              elevation: 2,
            }}
          >
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={
                promptCollapsed
                  ? tr('Mở đề bài', 'Expand prompt')
                  : tr('Thu gọn đề bài', 'Collapse prompt')
              }
              onPress={() => setPromptCollapsed((prev) => !prev)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 14,
                paddingVertical: 12,
                gap: 8,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                <View
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 10,
                    backgroundColor: isDark ? 'rgba(99, 102, 241, 0.2)' : '#EEF2FF',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <BookOpen size={15} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13, fontWeight: '800', color: colors.textPrimary }}>
                    {tr('Đề bài & tài liệu tham khảo', 'Task prompt & reference')}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={{ fontSize: 11, color: colors.textSecondary }}
                  >
                    {promptCollapsed
                      ? exercise.prompt_vi || exercise.prompt_en || exercise.title
                      : tr('Chạm để thu gọn khi đang gõ bài', 'Tap to collapse while typing')}
                  </Text>
                </View>
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 3,
                  paddingHorizontal: 9,
                  paddingVertical: 5,
                  borderRadius: 999,
                  backgroundColor: colors.surfaceSubtle,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textSecondary }}>
                  {promptCollapsed ? tr('Mở đề', 'Show') : tr('Thu gọn', 'Hide')}
                </Text>
                {promptCollapsed ? (
                  <ChevronDown size={13} color={colors.textSecondary} />
                ) : (
                  <ChevronUp size={13} color={colors.textSecondary} />
                )}
              </View>
            </AnimatedPressable>

            <View
              pointerEvents={promptCollapsed ? 'none' : 'auto'}
              accessibilityElementsHidden={promptCollapsed}
              importantForAccessibility={
                promptCollapsed ? 'no-hide-descendants' : 'auto'
              }
              style={
                promptCollapsed
                  ? { height: 0, opacity: 0, overflow: 'hidden' }
                  : {
                      paddingHorizontal: 14,
                      paddingBottom: 14,
                      paddingTop: 10,
                      borderTopWidth: 1,
                      borderTopColor: colors.border,
                      gap: 10,
                    }
              }
            >
                {backgroundContext ? (
                  <View
                    style={{
                      paddingHorizontal: 11,
                      paddingVertical: 9,
                      borderRadius: 12,
                      backgroundColor: colors.surfaceSubtle,
                      borderWidth: 1,
                      borderColor: colors.border,
                      gap: 4,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <Info size={12.5} color={colors.primary} />
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: '800',
                          textTransform: 'uppercase',
                          letterSpacing: 0.4,
                          color: colors.textTertiary,
                        }}
                      >
                        {tr('Bối cảnh', 'Background context')}
                      </Text>
                    </View>
                    <Text
                      selectable
                      style={{
                        fontSize: 13,
                        lineHeight: 19,
                        color: colors.textSecondary,
                      }}
                    >
                      {backgroundContext}
                    </Text>
                  </View>
                ) : null}

                {promptBlocks.promptEn ? (
                  <Text
                    selectable
                    style={{
                      fontSize: 14,
                      fontWeight: '700',
                      lineHeight: 20,
                      color: colors.textPrimary,
                    }}
                  >
                    {promptBlocks.promptEn}
                  </Text>
                ) : null}

                {vi && promptBlocks.promptVi ? (
                  <Text
                    selectable
                    style={{
                      fontSize: 13,
                      lineHeight: 19,
                      color: colors.textSecondary,
                    }}
                  >
                    {promptBlocks.promptVi}
                  </Text>
                ) : null}

                {promptBlocks.instructions ? (
                  <View
                    style={{
                      paddingHorizontal: 11,
                      paddingVertical: 9,
                      borderRadius: 12,
                      backgroundColor: colors.surfaceSubtle,
                      borderWidth: 1,
                      borderColor: colors.border,
                    }}
                  >
                    <Text
                      selectable
                      style={{
                        fontSize: 12.5,
                        lineHeight: 19,
                        color: colors.textSecondary,
                      }}
                    >
                      {promptBlocks.instructions}
                    </Text>
                  </View>
                ) : null}

                {directionsList.length > 0 ? (
                  <View
                    style={{
                      padding: 11,
                      borderRadius: 12,
                      backgroundColor: colors.surfaceSubtle,
                      borderWidth: 1,
                      borderColor: colors.border,
                      gap: 5,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <ListChecks size={13} color={colors.primary} />
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: '800',
                          textTransform: 'uppercase',
                          letterSpacing: 0.4,
                          color: colors.textTertiary,
                        }}
                      >
                        {tr('Hướng dẫn thực hiện', 'Directions')}
                      </Text>
                    </View>
                    {directionsList.map((dir, idx) => (
                      <Text
                        key={idx}
                        style={{
                          fontSize: 12.5,
                          lineHeight: 19,
                          color: colors.textPrimary,
                        }}
                      >
                        {idx + 1}. {dir}
                      </Text>
                    ))}
                  </View>
                ) : null}

                {exercise.task_requirements && exercise.task_requirements.length > 0 ? (
                  <View style={{ gap: 4 }}>
                    {exercise.task_requirements.map((text, index) => (
                      <Text
                        key={index}
                        style={{ fontSize: 13, lineHeight: 19, color: colors.textPrimary }}
                      >
                        • {text}
                      </Text>
                    ))}
                  </View>
                ) : null}

                {hasStructuredEmailMeta || promptBlocks.sourceText ? (
                  <View
                    style={{
                      padding: 12,
                      borderRadius: 14,
                      backgroundColor: isDark
                        ? 'rgba(59, 130, 246, 0.12)'
                        : '#EFF6FF',
                      borderWidth: 1,
                      borderColor: isDark
                        ? 'rgba(59, 130, 246, 0.25)'
                        : '#BFDBFE',
                      gap: 6,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      {promptBlocks.isEmail || hasStructuredEmailMeta ? (
                        <Mail size={13} color="#2563EB" />
                      ) : (
                        <FileText size={13} color="#2563EB" />
                      )}
                      <Text
                        style={{
                          fontSize: 11.5,
                          fontWeight: '800',
                          color: isDark ? '#93C5FD' : '#1D4ED8',
                        }}
                      >
                        {promptBlocks.isEmail || hasStructuredEmailMeta
                          ? tr('Email nguồn', 'Incoming email')
                          : tr('Văn bản nguồn', 'Source text')}
                      </Text>
                    </View>

                    {hasStructuredEmailMeta ? (
                      <View
                        style={{
                          paddingBottom: promptBlocks.sourceText ? 8 : 0,
                          borderBottomWidth: promptBlocks.sourceText ? 1 : 0,
                          borderBottomColor: isDark
                            ? 'rgba(59, 130, 246, 0.22)'
                            : '#BFDBFE',
                          gap: 3,
                        }}
                      >
                        {incomingEmail?.from ? (
                          <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                            <Text style={{ fontWeight: '800', color: colors.textPrimary }}>
                              From:{' '}
                            </Text>
                            {incomingEmail.from}
                          </Text>
                        ) : null}
                        {incomingEmail?.to ? (
                          <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                            <Text style={{ fontWeight: '800', color: colors.textPrimary }}>
                              To:{' '}
                            </Text>
                            {incomingEmail.to}
                          </Text>
                        ) : null}
                        {incomingEmail?.subject ? (
                          <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                            <Text style={{ fontWeight: '800', color: colors.textPrimary }}>
                              Subject:{' '}
                            </Text>
                            {incomingEmail.subject}
                          </Text>
                        ) : null}
                        {incomingEmail?.date ? (
                          <Text style={{ fontSize: 11.5, color: colors.textTertiary }}>
                            {incomingEmail.date}
                          </Text>
                        ) : null}
                      </View>
                    ) : null}

                    {promptBlocks.sourceText ? (
                      <Text
                        selectable
                        style={{
                          fontSize: 13,
                          lineHeight: 20,
                          color: colors.textPrimary,
                        }}
                      >
                        {promptBlocks.sourceText}
                      </Text>
                    ) : null}

                    {vi && promptBlocks.sourceTextVi ? (
                      <Text
                        selectable
                        style={{
                          fontSize: 12,
                          lineHeight: 18,
                          fontStyle: 'italic',
                          color: colors.textSecondary,
                          paddingTop: 6,
                          borderTopWidth: 1,
                          borderTopColor: isDark
                            ? 'rgba(59, 130, 246, 0.2)'
                            : '#BFDBFE',
                        }}
                      >
                        {promptBlocks.sourceTextVi}
                      </Text>
                    ) : null}
                  </View>
                ) : null}

                {guidingQuestions.length > 0 ? (
                  <View
                    style={{
                      padding: 12,
                      borderRadius: 14,
                      backgroundColor: isDark
                        ? 'rgba(99, 102, 241, 0.12)'
                        : '#EEF2FF',
                      borderWidth: 1,
                      borderColor: isDark
                        ? 'rgba(129, 140, 248, 0.26)'
                        : '#C7D2FE',
                      gap: 7,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <HelpCircle size={13} color={colors.primary} />
                      <Text
                        style={{
                          fontSize: 11.5,
                          fontWeight: '800',
                          color: isDark ? '#A5B4FC' : colors.primary,
                        }}
                      >
                        {tr('Câu hỏi gợi ý', 'Guiding questions')}
                      </Text>
                    </View>
                    {guidingQuestions.map((question, idx) => (
                      <View
                        key={idx}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'flex-start',
                          gap: 8,
                        }}
                      >
                        <View
                          style={{
                            width: 20,
                            height: 20,
                            borderRadius: 6,
                            backgroundColor: isDark
                              ? 'rgba(99, 102, 241, 0.28)'
                              : 'rgba(43, 53, 206, 0.12)',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginTop: 1,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 10.5,
                              fontWeight: '800',
                              color: isDark ? '#C7D2FE' : colors.primary,
                            }}
                          >
                            {idx + 1}
                          </Text>
                        </View>
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text
                            style={{
                              fontSize: 12.5,
                              fontWeight: '600',
                              lineHeight: 18,
                              color: colors.textPrimary,
                            }}
                          >
                            {question}
                          </Text>
                          {vi && exercise.guiding_questions_vi?.[idx] ? (
                            <Text
                              style={{
                                fontSize: 11.5,
                                fontStyle: 'italic',
                                lineHeight: 17,
                                color: colors.textSecondary,
                              }}
                            >
                              {exercise.guiding_questions_vi[idx]}
                            </Text>
                          ) : null}
                        </View>
                      </View>
                    ))}
                  </View>
                ) : null}

                {!!image.isPending && imageId ? (
                  <AnimatedSkeleton height={200} borderRadius={16} />
                ) : null}

                {!!imageRequired && !imageId ? (
                  <WritingError
                    message={tr(
                      'Bài mô tả ảnh chưa có ảnh khả dụng. Hãy chọn bài khác.',
                      'This picture task has no available image. Choose another task.',
                    )}
                  />
                ) : null}

                {!!image.isError ? (
                  <WritingError
                    message={tr(
                      'Không tải được ảnh đề bài.',
                      'The task image could not be loaded.',
                    )}
                    onRetry={() => void image.refetch()}
                    retryLabel={tr('Thử lại', 'Retry')}
                  />
                ) : null}

                {!!image.data ? (
                  <AnimatedPressable
                    accessibilityRole="button"
                    accessibilityLabel={tr('Phóng to ảnh đề bài', 'Zoom task image')}
                    scaleTo={0.985}
                    onPress={() => setZoomVisible(true)}
                    style={{
                      width: '100%',
                      height: imageFrameHeight,
                      borderRadius: 16,
                      overflow: 'hidden',
                      backgroundColor: isDark ? '#0F172A' : '#E2E8F0',
                      borderWidth: 1,
                      borderColor: colors.border,
                      position: 'relative',
                    }}
                  >
                    <ExpoImage
                      source={{ uri: image.data }}
                      style={{
                        position: 'absolute',
                        top: 0,
                        right: 0,
                        bottom: 0,
                        left: 0,
                        opacity: isDark ? 0.42 : 0.62,
                      }}
                      contentFit="cover"
                      blurRadius={24}
                    />
                    <ExpoImage
                      key={imageAttempt}
                      accessibilityLabel={tr('Ảnh đề bài', 'Task image')}
                      source={{ uri: image.data }}
                      style={{ width: '100%', height: '100%' }}
                      contentFit="contain"
                      transition={180}
                      onLoad={(event) => {
                        setImageLoaded(true)
                        setImageError(false)
                        const { width, height } = event.source
                        if (width > 0 && height > 0) {
                          setImageRatio(width / height)
                        }
                      }}
                      onError={() => {
                        setImageLoaded(false)
                        setImageError(true)
                      }}
                    />
                    <View
                      style={{
                        position: 'absolute',
                        right: 8,
                        bottom: 8,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 4,
                        paddingHorizontal: 9,
                        paddingVertical: 5,
                        borderRadius: 999,
                        backgroundColor: 'rgba(15, 23, 42, 0.68)',
                      }}
                    >
                      <Maximize2 size={11} color="#FFFFFF" />
                      <Text style={{ fontSize: 10.5, fontWeight: '700', color: '#FFFFFF' }}>
                        {tr('Phóng to', 'Zoom')}
                      </Text>
                    </View>
                  </AnimatedPressable>
                ) : null}

                {!!imageError ? (
                  <WritingError
                    message={tr(
                      'Không hiển thị được ảnh đề bài.',
                      'The task image could not be displayed.',
                    )}
                    retryLabel={tr('Tải lại ảnh', 'Reload image')}
                    onRetry={() => {
                      setImageError(false)
                      setImageAttempt((value) => value + 1)
                    }}
                  />
                ) : null}
            </View>
          </View>

          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 20,
              borderWidth: 1,
              borderColor: colors.border,
              overflow: 'hidden',
            }}
          >
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={tr('Gợi ý & Cấu trúc', 'Hints & Structure')}
              accessibilityState={{ expanded: hintsOpen }}
              onPress={() => setHintsOpen((prev) => !prev)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingHorizontal: 14,
                paddingVertical: 12,
                gap: 8,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 9,
                    backgroundColor: colors.warningSoft,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Lightbulb size={14} color={colors.warning} />
                </View>
                <Text
                  style={{
                    flex: 1,
                    fontSize: 13,
                    fontWeight: '800',
                    color: colors.textPrimary,
                  }}
                >
                  {tr('Gợi ý & Cấu trúc', 'Hints & Structure')}
                </Text>
              </View>
              {hintsOpen ? (
                <ChevronUp size={16} color={colors.textSecondary} />
              ) : (
                <ChevronDown size={16} color={colors.textSecondary} />
              )}
            </AnimatedPressable>

            {hintsOpen ? (
              <View
                style={{
                  paddingHorizontal: 14,
                  paddingBottom: 14,
                  paddingTop: 10,
                  borderTopWidth: 1,
                  borderTopColor: colors.border,
                  gap: 12,
                }}
              >
                <View style={{ gap: 5 }}>
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '800',
                      textTransform: 'uppercase',
                      letterSpacing: 0.4,
                      color: colors.textTertiary,
                    }}
                  >
                    {tr('Bố cục gợi ý', 'Suggested structure')}
                  </Text>
                  {structureHints.map((item, idx) => (
                    <Text
                      key={idx}
                      style={{
                        fontSize: 13,
                        lineHeight: 19,
                        color: colors.textSecondary,
                      }}
                    >
                      • {item}
                    </Text>
                  ))}
                </View>

                {aiHints.length > 0 ? (
                  <View style={{ gap: 5 }}>
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '800',
                        textTransform: 'uppercase',
                        letterSpacing: 0.4,
                        color: colors.textTertiary,
                      }}
                    >
                      {tr('Lưu ý thêm từ AI', 'Additional AI hints')}
                    </Text>
                    {aiHints.map((hintItem, idx) => (
                      <Text
                        key={idx}
                        style={{
                          fontSize: 13,
                          lineHeight: 19,
                          color: colors.textSecondary,
                        }}
                      >
                        • {hintItem}
                      </Text>
                    ))}
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>

          <View
            onLayout={(event) => {
              editorYRef.current = event.nativeEvent.layout.y
            }}
            style={{
              backgroundColor: colors.surface,
              borderRadius: 22,
              borderWidth: 1.5,
              borderColor: isEditorFocused ? colors.primary : colors.border,
              padding: 14,
              gap: 12,
              shadowColor: isEditorFocused ? colors.primary : '#0F172A',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: isEditorFocused ? 0.14 : isDark ? 0.2 : 0.05,
              shadowRadius: 12,
              elevation: 2,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
              <PenLine size={16} color={colors.primary} />
              <Text style={{ fontSize: 14, fontWeight: '800', color: colors.textPrimary }}>
                {tr('Bài viết của bạn', 'Your writing')}
              </Text>
            </View>

            {keywordStatuses.length > 0 ? (
              <View style={{ gap: 6 }}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <Sparkles size={12} color={colors.primary} />
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '700',
                        color: colors.textSecondary,
                      }}
                    >
                      {tr('Từ khóa bắt buộc', 'Required keywords')}
                    </Text>
                  </View>
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '800',
                      color:
                        matchedKeywordsCount === keywordStatuses.length
                          ? colors.success
                          : colors.textSecondary,
                    }}
                  >
                    {matchedKeywordsCount}/{keywordStatuses.length}
                  </Text>
                </View>

                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {keywordStatuses.map(({ keyword, matched }) => (
                    <View
                      key={keyword}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 4,
                        paddingHorizontal: 9,
                        paddingVertical: 5,
                        borderRadius: 10,
                        backgroundColor: matched
                          ? colors.successSoft
                          : colors.surfaceSubtle,
                        borderWidth: 1,
                        borderColor: matched
                          ? isDark
                            ? 'rgba(16, 185, 129, 0.36)'
                            : '#A7F3D0'
                          : colors.border,
                      }}
                    >
                      {matched ? (
                        <Check size={11} color={colors.success} strokeWidth={3} />
                      ) : null}
                      <Text
                        style={{
                          fontSize: 11.5,
                          fontWeight: '700',
                          color: matched ? colors.success : colors.textSecondary,
                        }}
                      >
                        {keyword}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}

            <TextInput
              accessibilityLabel={tr('Nội dung bài viết', 'Writing response')}
              placeholder={tr('Bắt đầu viết bài của bạn tại đây…', 'Start writing your response here…')}
              placeholderTextColor={colors.textTertiary}
              value={content}
              onChangeText={updateContent}
              onFocus={() => {
                setIsEditorFocused(true)
                scrollToEditor()
              }}
              onBlur={() => setIsEditorFocused(false)}
              editable={!!ready && !submitting}
              maxLength={20000}
              multiline
              scrollEnabled={false}
              textAlignVertical="top"
              style={{
                minHeight: keyboardVisible ? 150 : 210,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: colors.border,
                backgroundColor: colors.surfaceSubtle,
                paddingHorizontal: 14,
                paddingVertical: 12,
                fontSize: 15,
                lineHeight: 24,
                color: colors.textPrimary,
              }}
            />

            <View style={{ gap: 7 }}>
              <AnimatedProgressBar
                percent={wordGoalPercent}
                height={4}
                fillColor={wordStatusColor}
                trackColor={colors.surfaceSubtle}
              />
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    color: colors.textSecondary,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  <Text style={{ fontWeight: '800', color: wordStatusColor }}>
                    {words}
                  </Text>{' '}
                  /{' '}
                  {minWords > 0
                    ? `${minWords}${maxWords > 0 ? `–${maxWords}` : '+'}`
                    : maxWords > 0
                      ? `0–${maxWords}`
                      : '∞'}{' '}
                  {tr('từ', 'words')}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <CloudCheck
                    size={13}
                    color={saved ? colors.success : colors.textTertiary}
                  />
                  <Text
                    style={{
                      fontSize: 11.5,
                      fontWeight: '600',
                      color: saved ? colors.success : colors.textTertiary,
                    }}
                  >
                    {saved
                      ? tr('Đã lưu trên máy', 'Saved on device')
                      : tr('Tự lưu', 'Auto-save')}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {!!storageError && <WritingError message={storageError} />}
          {!!submitError && <WritingError message={submitError} />}
        </ScrollView>

        <View
          style={{
            backgroundColor: colors.surface,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            paddingHorizontal: 16,
            paddingTop: keyboardVisible ? 8 : 12,
            paddingBottom: keyboardVisible ? 8 : Math.max(insets.bottom, 12),
            shadowColor: '#0F172A',
            shadowOffset: { width: 0, height: -4 },
            shadowOpacity: isDark ? 0.28 : 0.08,
            shadowRadius: 12,
            elevation: 8,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            {keyboardVisible ? (
              <AnimatedPressable
                accessibilityRole="button"
                accessibilityLabel={tr('Ẩn bàn phím', 'Dismiss keyboard')}
                onPress={() => Keyboard.dismiss()}
                style={{
                  minHeight: 44,
                  paddingHorizontal: 13,
                  borderRadius: 13,
                  backgroundColor: colors.surfaceSubtle,
                  borderWidth: 1,
                  borderColor: colors.border,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <KeyboardIcon size={16} color={colors.textPrimary} />
                <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textPrimary }}>
                  {tr('Ẩn phím', 'Done')}
                </Text>
              </AnimatedPressable>
            ) : (
              <AnimatedPressable
                accessibilityRole="button"
                accessibilityLabel={tr('Lưu bản nháp', 'Save draft')}
                disabled={!ready || submitting}
                onPress={() => void persist()}
                style={{
                  minHeight: 50,
                  paddingHorizontal: 14,
                  borderRadius: 15,
                  backgroundColor: colors.surfaceSubtle,
                  borderWidth: 1,
                  borderColor: colors.border,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  opacity: !ready || submitting ? 0.5 : 1,
                }}
              >
                <Save size={16} color={colors.textPrimary} />
                <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textPrimary }}>
                  {tr('Lưu nháp', 'Save')}
                </Text>
              </AnimatedPressable>
            )}

            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={tr('Nộp bài & chấm điểm', 'Submit for grading')}
              disabled={blocked}
              onPress={() => void submit()}
              style={{
                flex: 1,
                minHeight: keyboardVisible ? 44 : 50,
                paddingHorizontal: 16,
                borderRadius: keyboardVisible ? 13 : 15,
                backgroundColor: colors.primary,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                opacity: blocked ? 0.45 : 1,
                shadowColor: colors.primary,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: blocked ? 0 : 0.28,
                shadowRadius: 8,
                elevation: blocked ? 0 : 4,
              }}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Send size={15} color="#FFFFFF" />
                  <Text style={{ fontSize: 14, fontWeight: '800', color: '#FFFFFF' }}>
                    {tr('Nộp bài & chấm điểm', 'Submit for grading')}
                  </Text>
                </>
              )}
            </AnimatedPressable>
          </View>
        </View>
      </KeyboardAvoidingView>

      <WritingExitModal
        visible={showExit}
        storageWarning={!!storageError}
        onClose={() => {
          repeatExit.current = null
          setShowExit(false)
        }}
        onConfirmExit={() => {
          void persist().finally(() => {
            setShowExit(false)
            setLeaving(true)
            const repeat = repeatExit.current
            repeatExit.current = null
            if (repeat) repeat()
            else onBack()
          })
        }}
      />

      <Modal
        visible={submitting}
        animationType="fade"
        transparent
        statusBarTranslucent
        onRequestClose={() => {
          if (gradingElapsed >= 12) handleContinueInBackground()
        }}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(15, 23, 42, 0.72)',
            justifyContent: 'center',
            alignItems: 'center',
            paddingHorizontal: 22,
          }}
        >
          <View
            style={{
              width: '100%',
              maxWidth: 380,
              backgroundColor: colors.surface,
              borderRadius: 26,
              borderWidth: 1,
              borderColor: colors.border,
              padding: 24,
              alignItems: 'center',
              gap: 14,
              shadowColor: '#000000',
              shadowOffset: { width: 0, height: 14 },
              shadowOpacity: 0.25,
              shadowRadius: 24,
              elevation: 10,
            }}
          >
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: 20,
                backgroundColor: colors.primarySoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ActivityIndicator size="small" color={colors.primary} />
            </View>

            <View style={{ alignItems: 'center', gap: 6 }}>
              <Text
                style={{
                  fontSize: 17,
                  fontWeight: '800',
                  color: colors.textPrimary,
                  textAlign: 'center',
                }}
              >
                {tr('AI đang chấm bài viết của bạn', 'AI is grading your writing')}
              </Text>
              <Text
                style={{
                  fontSize: 13.5,
                  lineHeight: 20,
                  color: colors.textSecondary,
                  textAlign: 'center',
                }}
              >
                {activeGradingStep}
              </Text>
            </View>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor: colors.surfaceSubtle,
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Sparkles size={13} color={colors.primary} />
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '700',
                  color: colors.textSecondary,
                  fontVariant: ['tabular-nums'],
                }}
              >
                {tr(`Đang phân tích · ${gradingElapsed}s`, `Analyzing · ${gradingElapsed}s`)}
              </Text>
            </View>

            {gradingElapsed >= 12 ? (
              <View style={{ width: '100%', gap: 8, paddingTop: 4 }}>
                <Text
                  style={{
                    fontSize: 12,
                    lineHeight: 18,
                    color: colors.textTertiary,
                    textAlign: 'center',
                  }}
                >
                  {tr(
                    'Hệ thống đang chấm chi tiết. Bạn có thể chuyển sang học phần khác — kết quả sẽ tự lưu trong Lịch sử.',
                    'Detailed grading is in progress. You can continue learning — the result will appear in History.',
                  )}
                </Text>
                <AnimatedPressable
                  accessibilityRole="button"
                  accessibilityLabel={tr(
                    'Tiếp tục học khi chấm nền',
                    'Continue learning in background',
                  )}
                  onPress={handleContinueInBackground}
                  style={{
                    minHeight: 46,
                    paddingHorizontal: 16,
                    paddingVertical: 11,
                    borderRadius: 14,
                    backgroundColor: colors.primarySoft,
                    borderWidth: 1,
                    borderColor: colors.primary,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 13.5,
                      fontWeight: '800',
                      color: colors.primary,
                    }}
                  >
                    {tr('Tiếp tục học khi chấm nền', 'Continue learning in background')}
                  </Text>
                </AnimatedPressable>
              </View>
            ) : null}
          </View>
        </View>
      </Modal>

      {image.data ? (
        <Modal
          visible={zoomVisible}
          animationType="fade"
          transparent
          statusBarTranslucent
          onRequestClose={() => setZoomVisible(false)}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: 'rgba(2, 6, 23, 0.94)',
              justifyContent: 'center',
              alignItems: 'center',
              paddingHorizontal: 14,
              paddingTop: headerTopInset,
              paddingBottom: Math.max(insets.bottom, 16) + 16,
            }}
          >
            <View style={{ position: 'absolute', top: headerTopInset, right: 16, zIndex: 10 }}>
              <AnimatedPressable
                accessibilityRole="button"
                accessibilityLabel={tr('Đóng ảnh phóng to', 'Close zoomed image')}
                onPress={() => setZoomVisible(false)}
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 21,
                  backgroundColor: 'rgba(255, 255, 255, 0.16)',
                  borderWidth: 1,
                  borderColor: 'rgba(255, 255, 255, 0.28)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={20} color="#FFFFFF" />
              </AnimatedPressable>
            </View>
            <ExpoImage
              accessibilityLabel={tr('Ảnh đề bài phóng to', 'Zoomed task image')}
              source={{ uri: image.data }}
              style={{ width: '100%', height: '82%' }}
              contentFit="contain"
              transition={160}
            />
          </View>
        </Modal>
      ) : null}
    </View>
  )
}
