import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Image,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  AppState,
  BackHandler,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { randomUUID } from 'expo-crypto'
import { router, type Href } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { theme } from '@/styles/theme'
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
import { WritingAction, WritingError, WritingSection } from '@/features/practice/components/writing.ui'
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
  const { i18n } = useTranslation(),
    vi = i18n.language.startsWith('vi'),
    tr = (a: string, b: string) => (vi ? a : b)
  const owner = useAuthStore(
    (state) => state.user?.user_id || state.user?.id || '',
  )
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
  const [content, setContent] = useState(initialContent),
    [elapsed, setElapsed] = useState(0),
    [ready, setReady] = useState(false),
    [storageError, setStorageError] = useState(''),
    [submitError, setSubmitError] = useState(''),
    [saved, setSaved] = useState(false),
    [showExit, setShowExit] = useState(false),
    [submitting, setSubmitting] = useState(false),
    [imageLoaded, setImageLoaded] = useState(false),
    [imageError, setImageError] = useState(false),
    [imageAttempt, setImageAttempt] = useState(0)
  const hydrated = useRef(false),
    loadedOk = useRef(false),
    dirty = useRef(false),
    language = useRef(vi)
  useEffect(() => {
    language.current = vi
  }, [vi])
  const lock = useRef(false),
    alive = useRef(true),
    autoSent = useRef(false),
    snapshot = useRef<MobileWritingDraft>({
      content: initialContent,
      elapsed_seconds: 0,
      updated_at: '',
    }),
    clock = useRef({ base: 0, anchor: 0 })
  const qc = useQueryClient(),
    review = useWritingReviewSession(reviewSessionId || null)
  const hint = useMutation({
    mutationFn: () => writingSrsService.hint(reviewSessionId!),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: writingSrsKey })
    },
  })
  const imageId = exercise.prompt_image_id || exercise.media_id
  const image = useWritingImage(imageId)
  const imageRequired = exercise.exercise_type === 'DESCRIBE_PICTURE'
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
      if (alive.current)
        setStorageError(
          vi
            ? 'Không lưu được bản nháp trên thiết bị. Hãy giữ trang mở hoặc sao chép nội dung trước khi thoát.'
            : 'Unable to save the device draft. Keep this screen open or copy your writing before leaving.',
        )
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
        } else clock.current = { base: 0, anchor: Date.now() }
      })
      .catch(() => {
        if (active)
          setStorageError(
            language.current
              ? 'Không đọc được bản nháp. Nội dung mới vẫn có thể được nhập; chưa có xác nhận lưu trên thiết bị.'
              : 'The saved draft could not be read. New writing can still be entered, but storage is unconfirmed.',
          )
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
      if (hydrated.current && (loadedOk.current || dirty.current))
        void store
          .save({ ...snapshot.current, updated_at: new Date().toISOString() })
          .catch(() => undefined)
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
    )
      return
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
      )
        throw new Error(
          vi
            ? 'Kết quả chấm chưa hợp lệ. Bài viết vẫn được giữ lại.'
            : 'The grading response is invalid. Your writing is preserved.',
        )
      await store.clear().catch(() => undefined)
      void qc.invalidateQueries({ queryKey: ['practice'] })
      void qc.invalidateQueries({ queryKey: writingSrsKey })
      if (
        alive.current &&
        (useAuthStore.getState().user?.user_id ||
          useAuthStore.getState().user?.id) === owner
      )
        onFinish(result)
    } catch (error) {
      if (alive.current)
        setSubmitError(
          error instanceof Error
            ? error.message
            : vi
              ? 'Chưa chấm được bài. Nội dung được giữ lại; hãy thử lại.'
              : 'Grading failed. Your response is preserved; please retry.',
        )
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
  const words = content.trim() ? content.trim().split(/\s+/).length : 0,
    remaining = Math.max(0, timeLimitSeconds - elapsed)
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
  return (
    <KeyboardAvoidingView
      className="flex-1 bg-surfaceSubtle"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <SafeAreaView className="flex-1" edges={['top', 'bottom']}>
        <View className="px-4 py-3 bg-surface border-b border-border flex-row items-center gap-3">
          <WritingAction
            secondary
            label={tr('Quay lại', 'Back')}
            disabled={submitting}
            onPress={() => setShowExit(true)}
          />
          <View className="flex-1">
            <Text numberOfLines={2} className="font-bold text-textPrimary">
              {vi ? exercise.title_vi || exercise.title : exercise.title}
            </Text>
            <Text className="text-xs text-textSecondary">
              {timeLimitSeconds > 0
                ? formatWritingTime(remaining)
                : formatWritingTime(elapsed)}{' '}
              · {exercise.cefr_level}
            </Text>
          </View>
        </View>
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 24 }}
          keyboardShouldPersistTaps="handled"
        >
          {!ready && (
            <ActivityIndicator
              accessibilityLabel={tr('Đang mở bản nháp', 'Loading draft')}
            />
          )}
          {!!reviewSessionId && (
            <WritingSection>
              <Text className="font-bold text-textPrimary">
                {tr('Mục tiêu lượt ôn Writing', 'Writing review targets')}
              </Text>
              {review.isPending ? (
                <ActivityIndicator />
              ) : review.isError ? (
                <WritingError
                  message={review.error.message}
                  retryLabel={tr('Thử lại', 'Retry')}
                  onRetry={() => void review.refetch()}
                />
              ) : (
                review.data && (
                  <>
                    <Text className="text-sm text-textSecondary">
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
                        className="text-sm font-semibold text-textPrimary"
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
                            ? tr(
                                'Đã dùng gợi ý trong lượt ôn',
                                'Hint used in this review',
                              )
                            : tr(
                                'Xem gợi ý · ghi nhận có hỗ trợ',
                                'Show hint · recorded as assisted',
                              )
                        }
                        disabled={submitting || review.data.assisted}
                        busy={hint.isPending}
                        onPress={() => hint.mutate()}
                      />
                    )}
                    {!!review.data.assisted &&
                      review.data.targets.map((target) => (
                        <View key={target.id} className="gap-1">
                          <Text selectable className="text-sm text-textPrimary">
                            {target.original}
                            {target.corrected ? ` → ${target.corrected}` : ''}
                          </Text>
                          <Text className="text-sm text-textSecondary">
                            {target.explanation}
                          </Text>
                        </View>
                      ))}
                  </>
                )
              )}
              {!!hint.isError && <WritingError message={hint.error.message} />}
            </WritingSection>
          )}
          <WritingSection>
            <Text className="text-sm font-bold text-textPrimary">
              {exercise.grading_standard === 'TOEIC'
                ? 'TOEIC Writing'
                : tr(
                    'Luyện giao tiếp thực tế · 0–100',
                    'Practical communication · 0–100',
                  )}
            </Text>
            <Text selectable className="text-sm text-textPrimary">
              {exercise.prompt_en || exercise.prompt}
            </Text>
            {!!vi && exercise.prompt_vi && (
              <Text className="text-sm text-textSecondary">
                {exercise.prompt_vi}
              </Text>
            )}
            {!!exercise.instructions && (
              <Text className="text-sm text-textSecondary">
                {exercise.instructions}
              </Text>
            )}
            {exercise.task_requirements?.map((text, index) => (
              <Text key={index} className="text-sm text-textPrimary">
                • {text}
              </Text>
            ))}
            {!!exercise.source_text && (
              <View className="gap-1">
                <Text className="text-xs font-bold text-textSecondary">
                  {tr('Văn bản / email nguồn', 'Source text / email')}
                </Text>
                <Text selectable className="text-sm text-textPrimary">
                  {exercise.source_text}
                </Text>
              </View>
            )}
            {!!exercise.keywords?.length && (
              <Text className="text-sm text-textSecondary">
                {tr('Từ khóa', 'Keywords')}: {exercise.keywords.join(' · ')}
              </Text>
            )}
            {!!image.isPending && imageId && <ActivityIndicator />}
            {!!imageRequired && !imageId && (
              <WritingError
                message={tr(
                  'Bài mô tả ảnh chưa có ảnh khả dụng. Hãy chọn bài khác.',
                  'This picture task has no available image. Choose another task.',
                )}
              />
            )}
            {!!image.isError && (
              <WritingError
                message={tr(
                  'Không tải được ảnh đề bài.',
                  'The task image could not be loaded.',
                )}
                onRetry={() => void image.refetch()}
                retryLabel={tr('Thử lại', 'Retry')}
              />
            )}
            {!!image.data && (
              <Image
                key={imageAttempt}
                accessibilityLabel={tr('Ảnh đề bài', 'Task image')}
                source={{ uri: image.data }}
                style={{ width: '100%', height: 230, borderRadius: 12 }}
                resizeMode="contain"
                onLoad={() => {
                  setImageLoaded(true)
                  setImageError(false)
                }}
                onError={() => {
                  setImageLoaded(false)
                  setImageError(true)
                }}
              />
            )}
            {!!imageError && (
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
            )}
          </WritingSection>
          <WritingSection>
            <Text className="font-bold text-textPrimary">
              {tr('Bài viết của bạn', 'Your writing')}
            </Text>
            <TextInput
              accessibilityLabel={tr('Nội dung bài viết', 'Writing response')}
              placeholder={tr('Bắt đầu viết ở đây…', 'Start writing here…')}
              placeholderTextColor={theme.colors.textTertiary}
              value={content}
              onChangeText={updateContent}
              editable={!!ready && !submitting}
              maxLength={20000}
              multiline
              textAlignVertical="top"
              className="border border-border rounded-xl p-3 text-base text-textPrimary bg-surfaceSubtle"
              style={{ minHeight: 240 }}
            />
            <Text className="text-xs text-textSecondary">
              {words} {tr('từ', 'words')} · {tr('Tối thiểu', 'Minimum')}:{' '}
              {exercise.min_words ?? 0} · {tr('Tối đa', 'Maximum')}:{' '}
              {exercise.max_words || '∞'}
            </Text>
            <Text className="text-xs text-textSecondary">
              {saved
                ? tr(
                    'Đã lưu bản nháp trên thiết bị theo tài khoản.',
                    'Device draft saved for your account.',
                  )
                : tr(
                    'Bản nháp được tự lưu trên thiết bị.',
                    'Your draft is saved automatically on this device.',
                  )}
            </Text>
            <WritingAction
              secondary
              label={tr('Lưu bản nháp', 'Save draft')}
              disabled={!ready || submitting}
              onPress={() => void persist()}
            />
          </WritingSection>
          {!!storageError && <WritingError message={storageError} />}
          {!!submitError && <WritingError message={submitError} />}
          {remaining === 0 && timeLimitSeconds > 0 && (
            <Text className="text-sm text-textSecondary">
              {tr(
                'Đã hết giờ. Nếu gửi chấm thất bại, nội dung vẫn được giữ để thử lại.',
                'Time is up. If grading fails, your response is preserved for retry.',
              )}
            </Text>
          )}
        </ScrollView>
        <View className="p-4 border-t border-border bg-surface">
          <WritingAction
            label={tr('Nộp bài & chấm điểm', 'Submit for grading')}
            disabled={blocked}
            busy={submitting}
            onPress={() => void submit()}
          />
        </View>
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
      </SafeAreaView>
    </KeyboardAvoidingView>
  )
}
