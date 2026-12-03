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
import { router, type Href } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Clock,
  CloudCheck,
  FileText,
  Keyboard as KeyboardIcon,
  Maximize2,
  PenLine,
  Save,
  Send,
  Sparkles,
  X,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { writingPracticeService } from '@/features/practice/services/writing.practice.service'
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

interface WritingWorkspaceProps {
  exercise: WritingExercise
  timeLimitSeconds: number
  initialContent?: string
  parentSubmissionId?: string
  versionNumber?: number
  reviewSessionId?: string
  onBack: () => void
  onFinish: (submission: WritingSubmission) => void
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
  const [imageLoaded, setImageLoaded] = useState(false)
  const [imageError, setImageError] = useState(false)
  const [imageAttempt, setImageAttempt] = useState(0)
  const [imageRatio, setImageRatio] = useState<number | null>(null)
  const [promptCollapsed, setPromptCollapsed] = useState(false)
  const [isEditorFocused, setIsEditorFocused] = useState(false)
  const [keyboardVisible, setKeyboardVisible] = useState(false)
  const [zoomVisible, setZoomVisible] = useState(false)

  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null)
  const editorYRef = useRef(0)

  const hydrated = useRef(false)
  const loadedOk = useRef(false)
  const dirty = useRef(false)
  const language = useRef(vi)
  useEffect(() => {
    language.current = vi
  }, [vi])

  const lock = useRef(false)
  const alive = useRef(true)
  const autoSent = useRef(false)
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
          autoSent.current = !!draft.auto_attempted
          setContent(draft.content)
          setElapsed(draft.elapsed_seconds)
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

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!lock.current) setShowExit(true)
      return true
    })
    return () => back.remove()
  }, [])

  const submit = useCallback(async () => {
    const finalContent = snapshot.current.content.trim()
    if (
      lock.current ||
      !ready ||
      !reviewReady ||
      !owner ||
      !finalContent ||
      (imageRequired && !imageLoaded)
    ) {
      return
    }
    Keyboard.dismiss()
    lock.current = true
    setSubmitting(true)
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
      if (alive.current && useAuthStore.getState().user?.user_id === owner) {
        onFinish(result)
      }
    } catch (error) {
      if (alive.current) {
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
      if (alive.current) setSubmitting(false)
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
    parentSubmissionId,
    versionNumber,
    store,
    qc,
    onFinish,
    vi,
  ])

  useEffect(() => {
    if (
      ready &&
      !paused &&
      reviewReady &&
      timeLimitSeconds > 0 &&
      elapsed >= timeLimitSeconds &&
      !autoSent.current
    ) {
      autoSent.current = true
      snapshot.current.auto_attempted = true
      void submit()
    }
  }, [ready, paused, reviewReady, timeLimitSeconds, elapsed, submit])

  const words = content.trim() ? content.trim().split(/\s+/).length : 0
  const remaining = Math.max(0, timeLimitSeconds - elapsed)
  const minWords = exercise.min_words ?? 0
  const maxWords = exercise.max_words ?? 0
  const wordGoalPercent =
    minWords > 0
      ? Math.min(100, Math.round((words / minWords) * 100))
      : words > 0
        ? 100
        : 0

  const wordStatusColor =
    maxWords > 0 && words > maxWords
      ? '#F43F5E'
      : minWords > 0 && words >= minWords
        ? '#10B981'
        : words > 0
          ? '#F59E0B'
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
    (imageRequired && !imageLoaded)

  const isTimeUrgent = timeLimitSeconds > 0 && remaining <= 60
  const isPortraitImage = imageRatio !== null && imageRatio < 0.95
  const imageFrameHeight = isPortraitImage ? 240 : 196
  const headerTopInset = Math.max(insets.top + 8, Platform.OS === 'ios' ? 54 : 18)

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaView
        edges={['top']}
        style={{
          backgroundColor: '#2B35CE',
          borderBottomLeftRadius: 24,
          borderBottomRightRadius: 24,
          shadowColor: '#1E2594',
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.2,
          shadowRadius: 14,
          elevation: 5,
        }}
      >
        <View style={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 12, gap: 10 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={tr('Quay lại', 'Back')}
              disabled={submitting}
              onPress={() => setShowExit(true)}
              style={{
                width: 38,
                height: 38,
                borderRadius: 13,
                backgroundColor: 'rgba(255, 255, 255, 0.16)',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.22)',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: submitting ? 0.5 : 1,
              }}
            >
              <ChevronLeft size={21} color="#FFFFFF" />
            </AnimatedPressable>

            <View style={{ flex: 1, alignItems: 'center', gap: 1 }}>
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
                  fontSize: 11.5,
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

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                paddingHorizontal: 10,
                paddingVertical: 7,
                borderRadius: 12,
                backgroundColor: isTimeUrgent
                  ? 'rgba(244, 63, 94, 0.28)'
                  : 'rgba(255, 255, 255, 0.16)',
                borderWidth: 1,
                borderColor: isTimeUrgent
                  ? 'rgba(254, 205, 211, 0.65)'
                  : 'rgba(255, 255, 255, 0.22)',
              }}
            >
              <Clock size={13} color="#FFFFFF" />
              <Text
                style={{
                  fontSize: 12.5,
                  fontWeight: '800',
                  color: '#FFFFFF',
                  fontVariant: ['tabular-nums'],
                }}
              >
                {timeLimitSeconds > 0
                  ? formatWritingTime(remaining)
                  : formatWritingTime(elapsed)}
              </Text>
            </View>
          </View>

          <View style={{ gap: 5 }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Text
                style={{
                  fontSize: 11.5,
                  fontWeight: '700',
                  color: 'rgba(255, 255, 255, 0.92)',
                }}
              >
                {words} / {minWords > 0 ? `${minWords}${maxWords > 0 ? `–${maxWords}` : '+'}` : '∞'}{' '}
                {tr('từ', 'words')}
              </Text>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <CloudCheck size={13} color="rgba(255, 255, 255, 0.85)" />
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '600',
                    color: 'rgba(255, 255, 255, 0.85)',
                  }}
                >
                  {saved
                    ? tr('Đã lưu bản nháp', 'Draft saved')
                    : tr('Tự động lưu nháp', 'Auto-saving draft')}
                </Text>
              </View>
            </View>
            <AnimatedProgressBar
              percent={wordGoalPercent}
              height={4.5}
              fillColor={minWords > 0 && words >= minWords ? '#6EE7B7' : '#A5B4FC'}
              trackColor="rgba(255, 255, 255, 0.2)"
            />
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

            {!promptCollapsed ? (
              <View
                style={{
                  paddingHorizontal: 14,
                  paddingBottom: 14,
                  paddingTop: 10,
                  borderTopWidth: 1,
                  borderTopColor: colors.border,
                  gap: 10,
                }}
              >
                <Text
                  selectable
                  style={{
                    fontSize: 14,
                    fontWeight: '700',
                    lineHeight: 20,
                    color: colors.textPrimary,
                  }}
                >
                  {exercise.prompt_en || exercise.prompt}
                </Text>

                {!!vi && exercise.prompt_vi ? (
                  <Text
                    style={{
                      fontSize: 13,
                      lineHeight: 19,
                      color: colors.textSecondary,
                    }}
                  >
                    {exercise.prompt_vi}
                  </Text>
                ) : null}

                {!!exercise.instructions ? (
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
                      style={{
                        fontSize: 12.5,
                        lineHeight: 19,
                        color: colors.textSecondary,
                      }}
                    >
                      {exercise.instructions}
                    </Text>
                  </View>
                ) : null}

                {exercise.task_requirements?.map((text, index) => (
                  <Text
                    key={index}
                    style={{ fontSize: 13, lineHeight: 19, color: colors.textPrimary }}
                  >
                    • {text}
                  </Text>
                ))}

                {!!exercise.source_text ? (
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
                      gap: 5,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                      <FileText size={13} color="#2563EB" />
                      <Text
                        style={{
                          fontSize: 11.5,
                          fontWeight: '800',
                          color: isDark ? '#93C5FD' : '#1D4ED8',
                        }}
                      >
                        {tr('Văn bản / email nguồn', 'Source text / email')}
                      </Text>
                    </View>
                    <Text
                      selectable
                      style={{
                        fontSize: 13,
                        lineHeight: 20,
                        color: colors.textPrimary,
                      }}
                    >
                      {exercise.source_text}
                    </Text>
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
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
                <PenLine size={16} color={colors.primary} />
                <Text style={{ fontSize: 14, fontWeight: '800', color: colors.textPrimary }}>
                  {tr('Bài viết của bạn', 'Your writing')}
                </Text>
              </View>

              <View
                style={{
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: 999,
                  backgroundColor: colors.surfaceSubtle,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Text
                  style={{
                    fontSize: 11.5,
                    fontWeight: '800',
                    color: wordStatusColor,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {words} {tr('từ', 'words')}
                </Text>
              </View>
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
                    <Sparkles size={12} color="#EA580C" />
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
                          ? '#10B981'
                          : '#EA580C',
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
                          ? isDark
                            ? 'rgba(16, 185, 129, 0.18)'
                            : '#ECFDF5'
                          : isDark
                            ? 'rgba(249, 115, 22, 0.14)'
                            : '#FFF7ED',
                        borderWidth: 1,
                        borderColor: matched
                          ? isDark
                            ? 'rgba(16, 185, 129, 0.36)'
                            : '#A7F3D0'
                          : isDark
                            ? 'rgba(249, 115, 22, 0.3)'
                            : '#FED7AA',
                      }}
                    >
                      {matched ? (
                        <Check size={11} color="#10B981" strokeWidth={3} />
                      ) : null}
                      <Text
                        style={{
                          fontSize: 11.5,
                          fontWeight: '700',
                          color: matched
                            ? '#059669'
                            : isDark
                              ? '#FDBA74'
                              : '#9A3412',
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

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <Text style={{ fontSize: 11.5, color: colors.textSecondary }}>
                {tr('Yêu cầu', 'Target')}: {minWords}–{maxWords || '∞'} {tr('từ', 'words')}
              </Text>
              <Text style={{ fontSize: 11.5, color: colors.textTertiary }}>
                {saved
                  ? tr('Đã lưu trên máy', 'Saved on device')
                  : tr('Tự lưu sau 0.5s', 'Auto-saves')}
              </Text>
            </View>
          </View>

          {!!storageError && <WritingError message={storageError} />}
          {!!submitError && <WritingError message={submitError} />}

          {remaining === 0 && timeLimitSeconds > 0 ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                padding: 12,
                borderRadius: 14,
                backgroundColor: isDark ? 'rgba(245, 158, 11, 0.14)' : '#FFFBEB',
                borderWidth: 1,
                borderColor: isDark ? 'rgba(245, 158, 11, 0.3)' : '#FDE68A',
              }}
            >
              <AlertCircle size={16} color="#D97706" />
              <Text
                style={{
                  flex: 1,
                  fontSize: 12.5,
                  fontWeight: '600',
                  color: isDark ? '#FBBF24' : '#B45309',
                }}
              >
                {tr(
                  'Đã hết giờ. Nếu gửi chấm thất bại, nội dung vẫn được giữ để thử lại.',
                  'Time is up. If grading fails, your response is preserved for retry.',
                )}
              </Text>
            </View>
          ) : null}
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
        onClose={() => setShowExit(false)}
        onConfirmExit={() => {
          void persist().finally(() => {
            setShowExit(false)
            onBack()
          })
        }}
      />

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
