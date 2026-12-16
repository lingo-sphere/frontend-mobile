import { listeningText as lt } from '@/features/practice/lib/listening.text'
// Không gian làm bài luyện nghe (TOEIC Part 1–4 & Nghe chép chính tả) với trình phát Studio và thanh nộp bài cố định ở đáy
import { playLearningSoundEffect } from '@/lib/learning.sound.effects'
import { usePreventRemove } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { useEffect, useRef, useState, type ComponentRef } from 'react'
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import Animated, { FadeInLeft, FadeInRight } from 'react-native-reanimated'
import { Image as ExpoImage } from 'expo-image'
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CloudCheck,
  FileText,
  Headphones,
  Lock,
  Play,
  RefreshCw,
  Send,
  Sparkles,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { useListeningLifecycle } from '@/features/practice/hooks/use.listening.lifecycle'
import { useWritingImage } from '@/features/practice/hooks/use.writing.image'
import { listeningLifecycleService as service } from '@/features/practice/services/listening.lifecycle.service'
import type { ListeningKind } from '@/features/practice/types/listening.lifecycle'
import { Action, failureText } from '@/features/practice/components/practice.ui'
import { ListeningAudio } from '@/features/practice/components/listening.audio'
import { ListeningSavedResult } from '@/features/practice/components/listening.saved.result'
import { showConfirm } from '@/components/ui/feedback/feedback.service'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import { AnimatedSegmentedControl } from '@/components/ui/motion/animated.segmented.control'
import { AnimatedProgressBar, AnimatedSkeleton } from '@/components/ui/motion/animated.skeleton'
import { useMotionReduced } from '@/components/ui/motion/motion.tokens'

export { ListeningSavedResult }

function DictationInput({
  sessionId,
  blank,
  value,
  disabled,
  checked,
  inputRef,
  onChange,
  onNext,
}: {
  sessionId: string
  blank: { key: string; label: string; inputLength?: number }
  value: string
  disabled: boolean
  checked?: { user_answer: string; correct_answer: string; is_correct: boolean }
  inputRef: (node: ComponentRef<typeof TextInput> | null) => void
  onChange: (value: string) => void
  onNext: () => void
}) {
  useTranslation('listening')

  const { colors, isDark } = useTheme()
  const [feedback, setFeedback] = useState<{ answer: string; correct: boolean } | null>(null)
  const [error, setError] = useState(false)
  const normalized = value.normalize('NFC')

  useEffect(() => {
    if (disabled || !blank.inputLength || normalized.length !== blank.inputLength) {
      return
    }
    let active = true
    const timer = setTimeout(() => {
      void service
        .checkBlank(sessionId, blank.key, normalized)
        .then((result) => {
          if (active) {
            playLearningSoundEffect(result.is_correct ? 'correct' : 'incorrect')
            setFeedback({ answer: normalized, correct: result.is_correct })
            setError(false)
          }
        })
        .catch(() => {
          if (active) setError(true)
        })
    }, 350)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [sessionId, blank.key, blank.inputLength, normalized, disabled])

  const current = checked
    ? checked.is_correct
    : feedback?.answer === normalized
      ? feedback.correct
      : undefined

  const borderColor =
    current === true ? colors.success : current === false ? colors.error : colors.border

  const backgroundColor =
    current === true
      ? isDark
        ? 'rgba(16, 185, 129, 0.1)'
        : '#F0FDF4'
      : current === false
        ? isDark
          ? 'rgba(244, 63, 94, 0.1)'
          : '#FFF1F2'
        : colors.surfaceSubtle

  return (
    <View style={{ gap: 6 }}>
      <TextInput
        ref={inputRef}
        accessibilityLabel={lt('Ô {{v0}}', { v0: blank.label })}
        autoCapitalize="none"
        autoCorrect={false}
        value={checked ? checked.user_answer : value}
        editable={!disabled}
        returnKeyType="next"
        onSubmitEditing={onNext}
        placeholder={lt('Nhập từ bạn nghe được…')}
        placeholderTextColor={colors.textTertiary}
        onChangeText={(text) => {
          const next = text.normalize('NFC')
          const trimmed = blank.inputLength ? next.slice(0, blank.inputLength) : next
          setError(false)
          onChange(trimmed)
          if (
            blank.inputLength &&
            trimmed.length === blank.inputLength &&
            normalized.length < blank.inputLength
          ) {
            onNext()
          }
        }}
        style={{
          minHeight: 46,
          borderRadius: 14,
          borderWidth: 1.5,
          borderColor,
          backgroundColor,
          paddingHorizontal: 14,
          paddingVertical: 10,
          fontSize: 15,
          fontWeight: '600',
          color: colors.textPrimary,
          textDecorationLine:
            checked && !checked.is_correct && checked.user_answer ? 'line-through' : 'none',
        }}
      />
      {checked && !checked.is_correct && (
        <Text style={{ fontSize: 13, fontWeight: '700', color: colors.success }}>
          {lt('Đáp án đúng:')} {checked.correct_answer}
        </Text>
      )}
      {error && !checked && (
        <Text style={{ fontSize: 12, color: colors.textSecondary }}>
          {lt('Chưa kiểm tra được, hãy thử sửa lại.')}{' '}
        </Text>
      )}
    </View>
  )
}

function InlineErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  useTranslation('listening')

  const { colors, isDark } = useTheme()
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
        padding: 12,
        borderRadius: 16,
        backgroundColor: isDark ? 'rgba(244, 63, 94, 0.14)' : '#FFF1F2',
        borderWidth: 1,
        borderColor: isDark ? 'rgba(244, 63, 94, 0.3)' : '#FECDD3',
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
        <AlertCircle size={17} color={colors.error} />
        <Text
          accessibilityRole="alert"
          style={{ flex: 1, fontSize: 13, fontWeight: '600', color: colors.error }}
        >
          {message}
        </Text>
      </View>
      {onRetry ? (
        <AnimatedPressable
          accessibilityRole="button"
          accessibilityLabel={lt('Thử lại')}
          onPress={onRetry}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 5,
            paddingHorizontal: 11,
            paddingVertical: 7,
            borderRadius: 10,
            backgroundColor: colors.surface,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <RefreshCw size={13} color={colors.textPrimary} />
          <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textPrimary }}>
            {lt('Thử lại')}{' '}
          </Text>
        </AnimatedPressable>
      ) : null}
    </View>
  )
}

export interface ListeningSetupPreview {
  difficulty?: string
  cefrLevel?: string
  categoryLabel?: string
  durationSeconds?: number
  questionCount?: number
  totalSegments?: number
  totalWords?: number
}

export function ListeningWorkspace({
  kind,
  resumeId,
  exerciseId,
  title,
  preview,
  filters,
  onStarted,
  onBack,
  onCompleted,
}: {
  kind: ListeningKind
  resumeId?: string
  exerciseId?: string
  title?: string
  preview?: ListeningSetupPreview
  filters: Parameters<typeof service.create>[2]
  onStarted: (id: string) => void
  onBack: () => void
  onCompleted: () => void
}) {
  const DICTATION_DIFFICULTY_OPTIONS = [
    { value: 'EASY', label: lt('Dễ') },
    { value: 'MEDIUM', label: lt('Trung bình') },
    { value: 'HARD', label: lt('Khó') },
  ] as const
  const SPEED_OPTIONS = [
    { value: '0.5', label: '0.5×' },
    { value: '0.75', label: '0.75×' },
    { value: '1', label: '1×' },
    { value: '1.25', label: '1.25×' },
    { value: '1.5', label: '1.5×' },
  ] as const

  const { colors, isDark } = useTheme()
  const { i18n } = useTranslation()
  const vi = i18n.language.toLowerCase().startsWith('vi')
  const insets = useSafeAreaInsets()
  const reducedMotion = useMotionReduced()
  const state = useListeningLifecycle(kind, resumeId, onStarted)

  const [preset, setPreset] = useState('standard')
  const [difficulty, setDifficulty] = useState('MEDIUM')
  const [leaveError, setLeaveError] = useState('')
  const [hintBusy, setHintBusy] = useState('')
  const [hintError, setHintError] = useState('')
  const [hints, setHints] = useState<Record<string, { hint: string; hints_remaining: number }>>({})
  const [navDirection, setNavDirection] = useState<'next' | 'prev'>('next')

  const lock = useRef(false)
  const completed = useRef(false)
  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null)
  const blankInputs = useRef<Record<string, ComponentRef<typeof TextInput> | null>>({})

  const group = state.session?.groups[state.draft.current_index]
  const image = useWritingImage(
    group?.image,
    !!group && (group.showImageBefore || group.hasListened || !!state.result),
  )
  const expired = false
  const isTimeUrgent = false
  const elapsedSeconds = Math.max(0, Math.floor(state.elapsedSeconds || 0))
  const elapsedTime = `${String(Math.floor(elapsedSeconds / 60)).padStart(2, '0')}:${String(elapsedSeconds % 60).padStart(2, '0')}`
  const headerTimerText = elapsedTime

  useEffect(() => {
    if (!state.result) completed.current = false
    if (state.result && !completed.current) {
      completed.current = true
      onCompleted()
    }
  }, [state.result, onCompleted])

  async function leave(after: () => void = onBack) {
    if (lock.current || state.busy) return
    lock.current = true
    try {
      if (state.session && !state.result) await state.save()
      after()
    } catch (e) {
      setLeaveError(failureText(e))
    } finally {
      lock.current = false
    }
  }

  const exitDialog = useRef(false)
  const requestLeave = (after: () => void = onBack) => {
    if (state.busy || lock.current || exitDialog.current) return
    if (!state.session || state.result) {
      after()
      return
    }
    exitDialog.current = true
    showConfirm({
      title: vi ? lt('Rời khỏi bài luyện nghe?') : 'Leave listening practice?',
      message: vi
        ? lt('Bài nghe chưa được nộp. Nếu thoát ngay bây giờ, bạn sẽ cần bắt đầu lượt mới khi quay lại.')
        : 'This listening exercise has not been submitted yet. If you leave now, you will need to start a new attempt when you return.',
      confirmText: vi ? lt('Thoát bài nghe') : 'Exit listening',
      cancelText: vi ? lt('Tiếp tục làm') : 'Keep practicing',
      onCancel: () => {
        exitDialog.current = false
      },
      onConfirm: async () => {
        exitDialog.current = false
        await leave(after)
      },
    })
  }
  // Covers Android system Back and native navigation gestures.
  usePreventRemove(Boolean(state.session && !state.result), ({ repeat }) => requestLeave(repeat))

  async function hint(key: string) {
    if (hintBusy || state.busy || !state.session) return
    setHintBusy(key)
    setHintError('')
    try {
      const next = await service.hint(state.session.id, key)
      setHints((previous) => ({ ...previous, [key]: next }))
      await state.refreshSession()
    } catch (e) {
      setHintError(failureText(e))
    } finally {
      setHintBusy('')
    }
  }

  const total =
    state.session?.groups.reduce((n, g) => n + g.questions.length + g.blanks.length, 0) || 0
  const answered = Object.values(state.draft.answers).filter((a) => a.trim()).length
  const answerPercent = total > 0 ? Math.round((answered / total) * 100) : 0
  const groupCount = state.session?.groups.length ?? 0
  const canGoPrev = !state.busy && state.draft.current_index > 0
  const canGoNext = !state.busy && state.draft.current_index < groupCount - 1

  const handleNavigateGroup = (delta: -1 | 1) => {
    if (!state.session) return
    const nextIndex = state.draft.current_index + delta
    if (nextIndex < 0 || nextIndex >= state.session.groups.length) return
    setNavDirection(delta > 0 ? 'next' : 'prev')
    state.update({
      current_index: nextIndex,
      audio_position: state.session.groups[nextIndex].start,
    })
    scrollRef.current?.scrollTo({ y: 0, animated: true })
  }

  const handleRequestSubmit = () => {
    if (state.busy) return
    showConfirm({
      title: lt('Xác nhận nộp bài'),
      message: lt(
        'Bạn đã trả lời {{v0}}/{{v1}} câu. Nộp bài để chấm điểm và lưu kết quả lên hệ thống?',
        { v0: answered, v1: total },
      ),
      confirmText: lt('Nộp bài ngay'),
      cancelText: lt('Tiếp tục làm'),
      onConfirm: () => {
        void state.submit()
      },
    })
  }

  const saveLabel =
    state.saveStatus === 'saving'
      ? lt('Đang lưu…')
      : state.saveStatus === 'saved'
        ? lt('Đã lưu tiến độ')
        : state.saveStatus === 'error'
          ? lt('Chưa lưu lên server')
          : lt('Tự động lưu')

  const headerTitle = state.result
    ? lt('Kết quả bài nghe')
    : state.session?.title || lt('Chuẩn bị bài nghe')

  const headerSubtitle =
    state.session && group && !state.result
      ? lt('Phần {{v0}}/{{v1}} · {{v2}}', {
          v0: state.draft.current_index + 1,
          v1: groupCount,
          v2: group.title,
        })
      : kind === 'dictation'
        ? lt('Nghe chép chính tả · Lưu tiến độ tự động')
        : lt('Luyện nghe TOEIC · Lưu tiến độ tự động')

  const groupEntering = reducedMotion
    ? undefined
    : navDirection === 'next'
      ? FadeInRight.duration(220)
      : FadeInLeft.duration(220)

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaView
        edges={['top']}
        style={{
          backgroundColor: colors.primary,
          borderBottomLeftRadius: 26,
          borderBottomRightRadius: 26,
          shadowColor: colors.primary,
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.2,
          shadowRadius: 14,
          elevation: 5,
        }}
      >
        <View style={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 14, gap: 12 }}>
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
              accessibilityLabel={lt('Quay lại')}
              onPress={() => requestLeave()}
              style={{
                width: 40,
                height: 40,
                borderRadius: 14,
                backgroundColor: 'rgba(255, 255, 255, 0.16)',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.22)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ChevronLeft size={22} color="#FFFFFF" />
            </AnimatedPressable>

            <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
              <Text
                numberOfLines={1}
                accessibilityRole="header"
                style={{
                  fontSize: 17,
                  fontWeight: '800',
                  color: '#FFFFFF',
                  letterSpacing: -0.2,
                }}
              >
                {headerTitle}
              </Text>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 12,
                  fontWeight: '500',
                  color: 'rgba(255, 255, 255, 0.82)',
                }}
              >
                {headerSubtitle}
              </Text>
            </View>

            {state.session && group && !state.result ? (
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
                <Clock size={14} color="#FFFFFF" />
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '800',
                    color: '#FFFFFF',
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {headerTimerText}
                </Text>
              </View>
            ) : (
              <View style={{ width: 40 }} />
            )}
          </View>

          {state.session && !state.result ? (
            <View style={{ gap: 6 }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: 'rgba(255, 255, 255, 0.92)',
                  }}
                >
                  {answered}/{total} {lt('câu đã trả lời')}{' '}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <CloudCheck
                    size={13}
                    color={state.saveStatus === 'error' ? '#FECDD3' : 'rgba(255, 255, 255, 0.85)'}
                  />
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '600',
                      color: state.saveStatus === 'error' ? '#FECDD3' : 'rgba(255, 255, 255, 0.85)',
                    }}
                  >
                    {saveLabel}
                  </Text>
                </View>
              </View>
              <AnimatedProgressBar
                percent={answerPercent}
                height={5}
                fillColor="#A5B4FC"
                trackColor="rgba(255, 255, 255, 0.2)"
              />
            </View>
          ) : null}
        </View>
      </SafeAreaView>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 14,
            paddingBottom: 28,
            gap: 14,
          }}
        >
          {!!state.error && (
            <InlineErrorBanner
              message={state.error}
              onRetry={() =>
                void (state.session
                  ? state.pendingSubmit
                    ? state.submit()
                    : state.save().catch((e) => setLeaveError(failureText(e)))
                  : resumeId
                    ? state.reload()
                    : state.start(exerciseId, filters, preset, difficulty))
              }
            />
          )}

          {!!hintError && (
            <InlineErrorBanner
              message={hintError}
              onRetry={() =>
                void state
                  .refreshSession()
                  .then(() => setHintError(''))
                  .catch((e) => setHintError(failureText(e)))
              }
            />
          )}
          {!!leaveError && <InlineErrorBanner message={leaveError} onRetry={() => void leave()} />}

          {state.saveStatus === 'error' && state.session && !state.result ? (
            <InlineErrorBanner
              message={lt('Tiến độ chưa được đồng bộ lên máy chủ.')}
              onRetry={() => void state.save().catch((e) => setLeaveError(failureText(e)))}
            />
          ) : null}
          {state.saveStatus === 'error' && state.session && !state.result ? (
            <Action
              secondary
              label={vi ? lt('Tải bản đã lưu') : 'Load saved version'}
              disabled={state.busy}
              onPress={() =>
                showConfirm({
                  title: vi ? lt('Tải bản đã lưu?') : 'Load saved version?',
                  message: vi
                    ? lt('Thay bản nháp trên máy bằng tiến độ mới nhất trên máy chủ.')
                    : 'Replace this device’s draft with the latest server progress.',
                  confirmText: vi ? lt('Tải bản đã lưu') : 'Load saved version',
                  cancelText: vi ? lt('Hủy') : 'Cancel',
                  onConfirm: async () => {
                    setHints({})
                    await state.reload()
                  },
                })
              }
            />
          ) : null}

          {!!state.busy && !state.session ? (
            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: 22,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 24,
                alignItems: 'center',
                gap: 12,
              }}
            >
              <ActivityIndicator size="large" color={colors.primary} />
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: '600',
                  color: colors.textSecondary,
                }}
              >
                {lt('Đang chuẩn bị phòng luyện nghe…')}{' '}
              </Text>
            </View>
          ) : state.result ? (
            (() => {
              const retryExerciseId = exerciseId || state.session?.exerciseId
              const retryPreset = state.session?.preset || preset
              const retryDifficulty = state.session?.difficulty || difficulty
              const canRetry = kind !== 'dictation' || Boolean(retryExerciseId)
              return (
                <ListeningSavedResult
                  result={state.result}
                  onBack={onBack}
                  hideBackButton
                  onRetry={
                    canRetry
                      ? () => {
                          setHints({})
                          void state.start(retryExerciseId, filters, retryPreset, retryDifficulty)
                        }
                      : undefined
                  }
                  busy={state.busy}
                />
              )
            })()
          ) : !state.session ? (
            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: 24,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 20,
                gap: 18,
                shadowColor: '#0F172A',
                shadowOffset: { width: 0, height: 6 },
                shadowOpacity: isDark ? 0.24 : 0.07,
                shadowRadius: 16,
                elevation: 3,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <View
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 16,
                    backgroundColor: isDark ? 'rgba(99, 102, 241, 0.2)' : '#EEF2FF',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Headphones size={26} color={colors.primary} />
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text
                    style={{
                      fontSize: 17,
                      fontWeight: '800',
                      color: colors.textPrimary,
                    }}
                  >
                    {resumeId
                      ? lt('Tiếp tục phiên luyện nghe')
                      : title || lt('Thiết lập phiên luyện')}
                  </Text>
                  <Text
                    style={{
                      fontSize: 13,
                      lineHeight: 19,
                      color: colors.textSecondary,
                    }}
                  >
                    {kind === 'dictation'
                      ? lt('Chọn mức hỗ trợ điền từ trước khi nghe đoạn hội thoại.')
                      : vi
                        ? 'Đồng hồ tự động đếm thời gian làm bài và không khóa đáp án.'
                        : 'Elapsed timer tracks your practice time without locking answers.'}
                  </Text>
                </View>
              </View>

              {!resumeId &&
              (preview?.cefrLevel ||
                preview?.categoryLabel ||
                preview?.questionCount ||
                preview?.totalSegments) ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {preview.cefrLevel ? (
                    <View
                      style={{
                        paddingHorizontal: 9,
                        paddingVertical: 4,
                        borderRadius: 999,
                        backgroundColor: colors.surfaceSubtle,
                        borderWidth: 1,
                        borderColor: colors.border,
                      }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '700', color: colors.primary }}>
                        CEFR {preview.cefrLevel}
                      </Text>
                    </View>
                  ) : null}
                  {preview.categoryLabel ? (
                    <View
                      style={{
                        paddingHorizontal: 9,
                        paddingVertical: 4,
                        borderRadius: 999,
                        backgroundColor: colors.surfaceSubtle,
                        borderWidth: 1,
                        borderColor: colors.border,
                      }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textSecondary }}>
                        {preview.categoryLabel}
                      </Text>
                    </View>
                  ) : null}
                  {preview.questionCount ? (
                    <View
                      style={{
                        paddingHorizontal: 9,
                        paddingVertical: 4,
                        borderRadius: 999,
                        backgroundColor: colors.surfaceSubtle,
                        borderWidth: 1,
                        borderColor: colors.border,
                      }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textSecondary }}>
                        {preview.questionCount} {lt('câu hỏi')}
                      </Text>
                    </View>
                  ) : null}
                  {preview.totalSegments ? (
                    <View
                      style={{
                        paddingHorizontal: 9,
                        paddingVertical: 4,
                        borderRadius: 999,
                        backgroundColor: colors.surfaceSubtle,
                        borderWidth: 1,
                        borderColor: colors.border,
                      }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textSecondary }}>
                        {preview.totalSegments} {vi ? 'đoạn' : 'segments'}
                      </Text>
                    </View>
                  ) : null}
                </View>
              ) : null}

              {resumeId ? (
                <AnimatedPressable
                  accessibilityRole="button"
                  accessibilityLabel={lt('Tải lại phiên')}
                  onPress={() => state.reload()}
                  style={{
                    minHeight: 50,
                    borderRadius: 16,
                    backgroundColor: colors.primary,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                  }}
                >
                  <RefreshCw size={18} color="#FFFFFF" />
                  <Text style={{ fontSize: 15, fontWeight: '700', color: '#FFFFFF' }}>
                    {lt('Tải lại phiên')}{' '}
                  </Text>
                </AnimatedPressable>
              ) : (
                <>
                  {kind === 'dictation' ? (
                    <View style={{ gap: 8 }}>
                      <Text
                        style={{
                          fontSize: 13,
                          fontWeight: '700',
                          color: colors.textPrimary,
                        }}
                      >
                        {lt('Mức hỗ trợ điền từ')}
                      </Text>
                      <AnimatedSegmentedControl
                        options={DICTATION_DIFFICULTY_OPTIONS}
                        value={difficulty}
                        onChange={setDifficulty}
                        compact
                      />
                    </View>
                  ) : null}

                  <Text
                    style={{
                      fontSize: 12,
                      lineHeight: 18,
                      color: colors.textSecondary,
                    }}
                  >
                    {vi
                      ? 'Không giới hạn thời gian · Đồng hồ đếm thời gian làm bài và tự động lưu tiến độ.'
                      : 'Untimed practice · Elapsed timer with automatic progress saving.'}
                  </Text>

                  <AnimatedPressable
                    accessibilityRole="button"
                    accessibilityLabel={lt('Bắt đầu làm bài')}
                    disabled={state.busy}
                    onPress={() => void state.start(exerciseId, filters, preset, difficulty)}
                    style={{
                      minHeight: 52,
                      borderRadius: 16,
                      backgroundColor: colors.primary,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      shadowColor: colors.primary,
                      shadowOffset: { width: 0, height: 6 },
                      shadowOpacity: 0.28,
                      shadowRadius: 10,
                      elevation: 4,
                    }}
                  >
                    {state.busy ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <>
                        <Play size={18} color="#FFFFFF" fill="#FFFFFF" />
                        <Text style={{ fontSize: 15, fontWeight: '800', color: '#FFFFFF' }}>
                          {lt('Bắt đầu làm bài')}{' '}
                        </Text>
                      </>
                    )}
                  </AnimatedPressable>
                </>
              )}
            </View>
          ) : group ? (
            <Animated.View
              key={`${state.session.id}:${group.index}`}
              entering={groupEntering}
              style={{ gap: 14 }}
            >
              {state.session.groups.length > 1 ? (
                <View style={{ gap: 8 }}>
                  <Text style={{ color: colors.textSecondary, fontWeight: '700' }}>
                    {vi ? lt('Chọn nhanh câu / nhóm / đoạn') : 'Jump to question / group / segment'}
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {state.session.groups.map((item, index) => {
                      const keys = [
                        ...item.questions.map((q) => q.key),
                        ...item.blanks.map((b) => b.key),
                      ]
                      const count = keys.filter((key) => state.draft.answers[key]?.trim()).length
                      const done = keys.length > 0 && count === keys.length
                      const active = index === state.draft.current_index
                      const label = `${index + 1} · ${count}/${keys.length}`
                      return (
                        <AnimatedPressable
                          key={item.index}
                          accessibilityRole="button"
                          accessibilityLabel={`${vi ? lt('Phần') : 'Group'} ${label}, ${active ? (vi ? lt('đang làm') : 'current') : done ? (vi ? lt('đã trả lời') : 'answered') : vi ? lt('chưa hoàn tất') : 'incomplete'}`}
                          accessibilityState={{ selected: active, disabled: state.busy }}
                          disabled={state.busy}
                          onPress={() => {
                            setNavDirection(index > state.draft.current_index ? 'next' : 'prev')
                            state.update({ current_index: index, audio_position: item.start })
                            scrollRef.current?.scrollTo({ y: 0, animated: true })
                          }}
                          style={{
                            minHeight: 44,
                            minWidth: 48,
                            padding: 10,
                            borderWidth: active ? 2 : 1,
                            borderRadius: 12,
                            borderColor: active ? colors.primary : colors.border,
                            backgroundColor: done ? (isDark ? '#064E3B' : '#D1FAE5') : colors.surface,
                          }}
                        >
                          <Text style={{ color: colors.textPrimary }}>
                            {label}
                            {done ? ' ✓' : ''}
                          </Text>
                        </AnimatedPressable>
                      )
                    })}
                  </View>
                </View>
              ) : null}
              <ListeningAudio
                key={`${state.session.id}:${group.index}`}
                group={group}
                kind={kind}
                sessionId={state.session.id}
                position={state.draft.audio_position}
                speed={state.draft.playback_speed}
                disabled={state.busy || expired}
                onPosition={state.position}
                onRefresh={state.refreshSession}
              />

              {
                <View style={{ gap: 6 }}>
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: colors.textSecondary,
                      paddingHorizontal: 2,
                    }}
                  >
                    {lt('Tốc độ phát audio')}{' '}
                  </Text>
                  <AnimatedSegmentedControl
                    options={SPEED_OPTIONS}
                    value={String(state.draft.playback_speed)}
                    disabled={state.busy || expired}
                    onChange={(next) => state.update({ playback_speed: Number(next) })}
                    compact
                  />
                </View>
              }

              {!!group.image &&
                (group.showImageBefore || group.hasListened) &&
                (image.data ? (
                  <View
                    style={{
                      backgroundColor: colors.surface,
                      borderRadius: 20,
                      borderWidth: 1,
                      borderColor: colors.border,
                      overflow: 'hidden',
                      shadowColor: '#0F172A',
                      shadowOffset: { width: 0, height: 4 },
                      shadowOpacity: isDark ? 0.24 : 0.07,
                      shadowRadius: 12,
                      elevation: 2,
                    }}
                  >
                    <ExpoImage
                      accessibilityLabel={lt('Hình minh họa bài nghe')}
                      source={{ uri: image.data }}
                      style={{ width: '100%', height: 192 }}
                      contentFit="cover"
                      transition={180}
                    />
                  </View>
                ) : image.error ? (
                  <InlineErrorBanner
                    message={lt('Không tải được hình minh họa bài nghe.')}
                    onRetry={() => void image.refetch()}
                  />
                ) : (
                  <AnimatedSkeleton height={192} borderRadius={20} />
                ))}

              {expired ? (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                    paddingHorizontal: 14,
                    paddingVertical: 11,
                    borderRadius: 14,
                    backgroundColor: isDark ? 'rgba(245, 158, 11, 0.14)' : '#FFFBEB',
                    borderWidth: 1,
                    borderColor: isDark ? 'rgba(245, 158, 11, 0.3)' : '#FDE68A',
                  }}
                >
                  <Clock size={16} color={colors.warning} />
                  <Text
                    style={{
                      flex: 1,
                      fontSize: 13,
                      fontWeight: '600',
                      color: isDark ? '#FBBF24' : '#B45309',
                    }}
                  >
                    {lt(
                      'Đã hết thời gian trả lời phần này. Bạn có thể chuyển phần hoặc nộp bài.',
                    )}{' '}
                  </Text>
                </View>
              ) : null}

              {group.showQuestionsBefore || group.hasListened ? (
                <>
                  {group.questions.map((q, questionIndex) => {
                    const selectedKey = state.draft.answers[q.key]
                    const optionsDisabled =
                      state.busy || state.pendingSubmit || expired || Boolean(group.completed)

                    return (
                      <View
                        key={q.key}
                        style={{
                          backgroundColor: colors.surface,
                          borderRadius: 20,
                          borderWidth: 1,
                          borderColor: colors.border,
                          padding: 15,
                          gap: 10,
                          shadowColor: '#0F172A',
                          shadowOffset: { width: 0, height: 3 },
                          shadowOpacity: isDark ? 0.2 : 0.05,
                          shadowRadius: 10,
                          elevation: 2,
                        }}
                      >
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 8,
                          }}
                        >
                          <View
                            style={{
                              paddingHorizontal: 9,
                              paddingVertical: 4,
                              borderRadius: 999,
                              backgroundColor: isDark ? 'rgba(99, 102, 241, 0.22)' : '#EEF2FF',
                            }}
                          >
                            <Text
                              style={{
                                fontSize: 12,
                                fontWeight: '800',
                                color: colors.primary,
                              }}
                            >
                              {lt('Câu')} {questionIndex + 1}
                            </Text>
                          </View>
                          <Text
                            style={{
                              flex: 1,
                              fontSize: 14,
                              fontWeight: '700',
                              lineHeight: 20,
                              color: colors.textPrimary,
                            }}
                          >
                            {kind === 'part1'
                              ? lt('Nghe và chọn mô tả phù hợp nhất với bức ảnh')
                              : kind === 'part2'
                                ? lt('Nghe câu hỏi và chọn câu trả lời phù hợp nhất')
                                : q.text.trim()
                                  ? q.text
                                  : lt('Chọn đáp án phù hợp nhất')}
                          </Text>
                        </View>
                        {vi && q.textVi ? (
                          <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                            {q.textVi}
                          </Text>
                        ) : null}

                        {kind === 'part1' || kind === 'part2' ? (
                          <View
                            style={{
                              flexDirection: 'row',
                              flexWrap: 'wrap',
                              gap: 10,
                            }}
                          >
                            {q.options.map((option) => {
                              const isSelected = selectedKey === option.key
                              const isThreeCols = q.options.length === 3
                              return (
                                <AnimatedPressable
                                  key={option.key}
                                  accessibilityRole="radio"
                                  accessibilityState={{
                                    selected: isSelected,
                                    disabled: optionsDisabled,
                                  }}
                                  accessibilityLabel={lt('Đáp án {{v0}}', { v0: option.key })}
                                  disabled={optionsDisabled}
                                  onPress={() =>
                                    state.update({
                                      answers: {
                                        ...state.draft.answers,
                                        [q.key]: option.key,
                                      },
                                    })
                                  }
                                  style={{
                                    width: isThreeCols ? '31%' : '48%',
                                    flexGrow: 1,
                                    minHeight: 56,
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: 10,
                                    paddingHorizontal: 12,
                                    paddingVertical: 11,
                                    borderRadius: 15,
                                    borderWidth: 1.5,
                                    borderColor: isSelected ? colors.primary : colors.border,
                                    backgroundColor: isSelected
                                      ? isDark
                                        ? 'rgba(99, 102, 241, 0.22)'
                                        : '#EEF2FF'
                                      : colors.surfaceSubtle,
                                    opacity: optionsDisabled && !isSelected ? 0.6 : 1,
                                  }}
                                >
                                  <View
                                    style={{
                                      width: 32,
                                      height: 32,
                                      borderRadius: 10,
                                      backgroundColor: isSelected ? colors.primary : colors.surface,
                                      borderWidth: isSelected ? 0 : 1,
                                      borderColor: colors.border,
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                    }}
                                  >
                                    <Text
                                      style={{
                                        fontSize: 14,
                                        fontWeight: '900',
                                        color: isSelected ? '#FFFFFF' : colors.textPrimary,
                                      }}
                                    >
                                      {option.key}
                                    </Text>
                                  </View>

                                  {isSelected ? (
                                    <View
                                      style={{
                                        width: 20,
                                        height: 20,
                                        borderRadius: 10,
                                        backgroundColor: colors.primary,
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                      }}
                                    >
                                      <Check size={12} color="#FFFFFF" strokeWidth={3} />
                                    </View>
                                  ) : null}
                                </AnimatedPressable>
                              )
                            })}
                          </View>
                        ) : (
                          <View style={{ gap: 8 }}>
                            {q.options.map((option) => {
                              const isSelected = selectedKey === option.key
                              return (
                                <AnimatedPressable
                                  key={option.key}
                                  accessibilityRole="radio"
                                  accessibilityState={{
                                    selected: isSelected,
                                    disabled: optionsDisabled,
                                  }}
                                  accessibilityLabel={`${option.key}. ${option.text}`}
                                  disabled={optionsDisabled}
                                  onPress={() =>
                                    state.update({
                                      answers: {
                                        ...state.draft.answers,
                                        [q.key]: option.key,
                                      },
                                    })
                                  }
                                  style={{
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    gap: 12,
                                    paddingHorizontal: 12,
                                    paddingVertical: 11,
                                    borderRadius: 15,
                                    borderWidth: 1.5,
                                    borderColor: isSelected ? colors.primary : colors.border,
                                    backgroundColor: isSelected
                                      ? isDark
                                        ? 'rgba(99, 102, 241, 0.18)'
                                        : '#EEF2FF'
                                      : colors.surfaceSubtle,
                                    opacity: optionsDisabled && !isSelected ? 0.6 : 1,
                                  }}
                                >
                                  <View
                                    style={{
                                      width: 30,
                                      height: 30,
                                      borderRadius: 10,
                                      backgroundColor: isSelected ? colors.primary : colors.surface,
                                      borderWidth: isSelected ? 0 : 1,
                                      borderColor: colors.border,
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                    }}
                                  >
                                    <Text
                                      style={{
                                        fontSize: 13,
                                        fontWeight: '800',
                                        color: isSelected ? '#FFFFFF' : colors.textSecondary,
                                      }}
                                    >
                                      {option.key}
                                    </Text>
                                  </View>

                                  <Text
                                    style={{
                                      flex: 1,
                                      fontSize: 14,
                                      lineHeight: 20,
                                      fontWeight: isSelected ? '700' : '500',
                                      color: isSelected
                                        ? isDark
                                          ? '#E0E7FF'
                                          : '#1E1B4B'
                                        : colors.textPrimary,
                                    }}
                                  >
                                    {option.text}
                                  </Text>

                                  {isSelected ? (
                                    <View
                                      style={{
                                        width: 22,
                                        height: 22,
                                        borderRadius: 11,
                                        backgroundColor: colors.primary,
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                      }}
                                    >
                                      <Check size={13} color="#FFFFFF" strokeWidth={3} />
                                    </View>
                                  ) : null}
                                </AnimatedPressable>
                              )
                            })}
                          </View>
                        )}
                      </View>
                    )
                  })}

                  {(!!group.preview || group.blanks.length > 0) && (
                    <View
                      style={{
                        backgroundColor: colors.surface,
                        borderRadius: 20,
                        borderWidth: 1,
                        borderColor: colors.border,
                        padding: 16,
                        gap: 14,
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <FileText size={16} color={colors.primary} />
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: '800',
                            letterSpacing: 0.5,
                            color: colors.textSecondary,
                          }}
                        >
                          {lt('ĐIỀN NHỮNG GÌ BẠN NGHE ĐƯỢC')}{' '}
                        </Text>
                      </View>

                      {!!group.preview && (
                        <View
                          style={{
                            padding: 12,
                            borderRadius: 14,
                            backgroundColor: colors.surfaceSubtle,
                            borderWidth: 1,
                            borderColor: colors.border,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 14,
                              lineHeight: 24,
                              color: colors.textPrimary,
                            }}
                          >
                            {group.preview}
                          </Text>
                        </View>
                      )}

                      {group.blanks.map((blank, index) => (
                        <View
                          key={blank.key}
                          style={{
                            gap: 8,
                            paddingTop: index > 0 ? 12 : 0,
                            borderTopWidth: index > 0 ? 1 : 0,
                            borderTopColor: colors.border,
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
                            <Text
                              style={{
                                fontSize: 12,
                                fontWeight: '700',
                                color: colors.textSecondary,
                              }}
                            >
                              {lt('Ô')} {blank.label}
                              {blank.firstLetter
                                ? lt(' · Bắt đầu "{{v0}}"', { v0: blank.firstLetter })
                                : ''}
                              {blank.length ? lt(' · {{v0}} ký tự', { v0: blank.length }) : ''}
                            </Text>

                            {!group.completed && (() => {
                              const hintsRemaining =
                                hints[blank.key]?.hints_remaining ?? blank.hintsAvailable
                              const hintDisabled =
                                expired ||
                                state.busy ||
                                !!hintBusy ||
                                state.session?.settings?.enable_hints === false ||
                                hintsRemaining <= 0
                              return (
                                <AnimatedPressable
                                  accessibilityRole="button"
                                  accessibilityLabel={lt('Gợi ý ô {{v0}}', { v0: blank.label })}
                                  disabled={hintDisabled}
                                  onPress={() => void hint(blank.key)}
                                  style={{
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    gap: 4,
                                    paddingHorizontal: 10,
                                    paddingVertical: 5,
                                    borderRadius: 999,
                                    backgroundColor: isDark ? 'rgba(99, 102, 241, 0.2)' : '#EEF2FF',
                                    opacity: hintDisabled ? 0.45 : 1,
                                  }}
                                >
                                  <Sparkles size={12} color={colors.primary} />
                                  <Text
                                    style={{
                                      fontSize: 11,
                                      fontWeight: '700',
                                      color: colors.primary,
                                    }}
                                  >
                                    {lt('Gợi ý (')}
                                    {Math.max(0, hintsRemaining)})
                                  </Text>
                                </AnimatedPressable>
                              )
                            })()}
                          </View>

                          <DictationInput
                            sessionId={state.session!.id}
                            blank={blank}
                            value={state.draft.answers[blank.key] || ''}
                            disabled={
                              state.busy || state.pendingSubmit || expired || !!group.completed
                            }
                            checked={group.checkedResult?.answers?.find(
                              (a) => a.blank_index === Number(blank.key.split('_')[1]),
                            )}
                            inputRef={(node) => {
                              blankInputs.current[blank.key] = node
                            }}
                            onNext={() => {
                              const next = group.blanks[index + 1]
                              if (next) blankInputs.current[next.key]?.focus()
                            }}
                            onChange={(answer) =>
                              state.update({
                                answers: {
                                  ...state.draft.answers,
                                  [blank.key]: answer,
                                },
                              })
                            }
                          />

                          {!!(hints[blank.key]?.hint || blank.hint) && (
                            <Text
                              style={{
                                fontSize: 13,
                                fontWeight: '600',
                                color: colors.primary,
                              }}
                            >
                              {lt('Gợi ý:')} {hints[blank.key]?.hint || blank.hint}
                            </Text>
                          )}
                        </View>
                      ))}

                      {kind === 'dictation' &&
                        state.session.settings?.show_answers_immediately &&
                        !group.completed && (
                          <AnimatedPressable
                            accessibilityRole="button"
                            accessibilityLabel={lt('Kiểm tra đoạn')}
                            disabled={state.busy || expired}
                            onPress={() => void state.check()}
                            style={{
                              minHeight: 46,
                              borderRadius: 14,
                              backgroundColor: isDark ? 'rgba(99, 102, 241, 0.18)' : '#EEF2FF',
                              borderWidth: 1,
                              borderColor: isDark ? 'rgba(129, 140, 248, 0.35)' : '#C7D2FE',
                              flexDirection: 'row',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: 8,
                              opacity: state.busy || expired ? 0.5 : 1,
                            }}
                          >
                            <CheckCircle2 size={17} color={colors.primary} />
                            <Text
                              style={{
                                fontSize: 14,
                                fontWeight: '700',
                                color: colors.primary,
                              }}
                            >
                              {lt('Kiểm tra đoạn này')}{' '}
                            </Text>
                          </AnimatedPressable>
                        )}
                    </View>
                  )}

                  {!!group.checkedResult && (
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 8,
                        padding: 14,
                        borderRadius: 16,
                        backgroundColor: isDark ? 'rgba(16, 185, 129, 0.14)' : '#ECFDF5',
                        borderWidth: 1,
                        borderColor: isDark ? 'rgba(16, 185, 129, 0.3)' : '#A7F3D0',
                      }}
                    >
                      <CheckCircle2 size={18} color={colors.success} />
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: '700',
                          color: colors.success,
                        }}
                      >
                        {lt('Kết quả đoạn:')} {group.checkedResult.score_percent}%
                      </Text>
                    </View>
                  )}

                  {!!group.dialogue?.length && (
                    <View
                      style={{
                        backgroundColor: colors.surface,
                        borderRadius: 20,
                        borderWidth: 1,
                        borderColor: colors.border,
                        padding: 16,
                        gap: 10,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '800',
                          letterSpacing: 0.4,
                          color: colors.textSecondary,
                        }}
                      >
                        {lt('BẢN GHI ÂM THANH (TRANSCRIPT)')}{' '}
                      </Text>
                      {group.dialogue.map((line, lineIndex) => (
                        <View key={lineIndex} style={{ gap: 2 }}>
                          <Text
                            style={{
                              fontSize: 14,
                              lineHeight: 21,
                              fontWeight: '600',
                              color: colors.textPrimary,
                            }}
                          >
                            {line.text}
                          </Text>
                          {vi && !!line.text_vi && (
                            <Text
                              style={{
                                fontSize: 13,
                                lineHeight: 20,
                                color: colors.textSecondary,
                              }}
                            >
                              {line.text_vi}
                            </Text>
                          )}
                        </View>
                      ))}
                    </View>
                  )}
                </>
              ) : (
                <View
                  style={{
                    backgroundColor: colors.surface,
                    borderRadius: 20,
                    borderWidth: 1,
                    borderColor: colors.border,
                    padding: 20,
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <View
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 14,
                      backgroundColor: colors.surfaceSubtle,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Lock size={20} color={colors.textSecondary} />
                  </View>
                  <Text
                    style={{
                      textAlign: 'center',
                      fontSize: 13,
                      lineHeight: 20,
                      color: colors.textSecondary,
                    }}
                  >
                    {lt(
                      'Nghe hết audio để mở câu hỏi. Thời gian trả lời bắt đầu sau lượt nghe đầu tiên.',
                    )}{' '}
                  </Text>
                </View>
              )}
            </Animated.View>
          ) : (
            <InlineErrorBanner message={lt('Phiên chưa có câu hỏi. Hãy quay lại danh sách.')} />
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {state.session && !state.result && group ? (
        <View
          style={{
            backgroundColor: colors.surface,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            paddingHorizontal: 16,
            paddingTop: 12,
            paddingBottom: Math.max(insets.bottom, 12),
            shadowColor: '#0F172A',
            shadowOffset: { width: 0, height: -4 },
            shadowOpacity: isDark ? 0.3 : 0.08,
            shadowRadius: 12,
            elevation: 8,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            {groupCount > 1 ? (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: colors.surfaceSubtle,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                  padding: 3,
                  gap: 3,
                }}
              >
                <AnimatedPressable
                  accessibilityRole="button"
                  accessibilityLabel={lt('Phần trước')}
                  disabled={!canGoPrev}
                  onPress={() => handleNavigateGroup(-1)}
                  style={{
                    minHeight: 44,
                    paddingHorizontal: 11,
                    borderRadius: 13,
                    backgroundColor: canGoPrev ? colors.surface : 'transparent',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 3,
                    opacity: canGoPrev ? 1 : 0.38,
                  }}
                >
                  <ChevronLeft size={17} color={colors.textPrimary} />
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: '700',
                      color: colors.textPrimary,
                    }}
                  >
                    {lt('Trước')}{' '}
                  </Text>
                </AnimatedPressable>

                <View
                  style={{
                    width: 1,
                    height: 22,
                    backgroundColor: colors.border,
                  }}
                />

                <AnimatedPressable
                  accessibilityRole="button"
                  accessibilityLabel={lt('Phần tiếp')}
                  disabled={!canGoNext}
                  onPress={() => handleNavigateGroup(1)}
                  style={{
                    minHeight: 44,
                    paddingHorizontal: 11,
                    borderRadius: 13,
                    backgroundColor: canGoNext ? colors.surface : 'transparent',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 3,
                    opacity: canGoNext ? 1 : 0.38,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: '700',
                      color: colors.textPrimary,
                    }}
                  >
                    {lt('Tiếp')}{' '}
                  </Text>
                  <ChevronRight size={17} color={colors.textPrimary} />
                </AnimatedPressable>
              </View>
            ) : (
              <View
                style={{
                  minHeight: 50,
                  paddingHorizontal: 13,
                  borderRadius: 16,
                  backgroundColor:
                    answered >= total && total > 0
                      ? isDark
                        ? 'rgba(16, 185, 129, 0.14)'
                        : '#ECFDF5'
                      : colors.surfaceSubtle,
                  borderWidth: 1,
                  borderColor:
                    answered >= total && total > 0
                      ? isDark
                        ? 'rgba(16, 185, 129, 0.35)'
                        : '#A7F3D0'
                      : colors.border,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 9,
                }}
              >
                <View
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 10,
                    backgroundColor:
                      answered >= total && total > 0
                        ? isDark
                          ? 'rgba(16, 185, 129, 0.22)'
                          : '#D1FAE5'
                        : isDark
                          ? 'rgba(99, 102, 241, 0.18)'
                          : '#EEF2FF',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                    <CheckCircle2
                      size={16}
                      color={answered >= total && total > 0 ? colors.success : colors.primary}
                    />
                  </View>
                  <View>
                    <Text
                      style={{
                        fontSize: 10.5,
                        fontWeight: '600',
                        color: colors.textSecondary,
                      }}
                    >
                      {lt('Đã chọn')}{' '}
                    </Text>
                    <Text
                      style={{
                        fontSize: 13.5,
                        fontWeight: '800',
                        fontVariant: ['tabular-nums'],
                        color: answered >= total && total > 0 ? colors.success : colors.textPrimary,
                      }}
                    >
                    {answered}/{total} {lt('câu')}{' '}
                  </Text>
                </View>
              </View>
            )}

            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel={lt('Nộp bài')}
              disabled={state.busy}
              onPress={handleRequestSubmit}
              style={{
                flex: 1,
                minHeight: 50,
                paddingHorizontal: 18,
                borderRadius: 16,
                backgroundColor: colors.primary,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                shadowColor: colors.primary,
                shadowOffset: { width: 0, height: 5 },
                shadowOpacity: 0.3,
                shadowRadius: 10,
                elevation: 4,
                opacity: state.busy ? 0.65 : 1,
              }}
            >
              {state.busy ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Send size={16} color="#FFFFFF" />
                  <Text
                    style={{
                      fontSize: 15,
                      fontWeight: '800',
                      color: '#FFFFFF',
                      letterSpacing: 0.1,
                    }}
                  >
                    {lt('Nộp bài')}{' '}
                  </Text>
                </>
              )}
            </AnimatedPressable>
          </View>
        </View>
      ) : null}

      {state.result ? (
        <View
          style={{
            backgroundColor: colors.surface,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            paddingHorizontal: 16,
            paddingTop: 12,
            paddingBottom: Math.max(insets.bottom, 12),
          }}
        >
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={lt('Quay lại danh sách bài nghe')}
            onPress={onBack}
            style={{
              minHeight: 48,
              borderRadius: 14,
              backgroundColor: colors.primary,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: 15, fontWeight: '800', color: '#FFFFFF' }}>
              {lt('Quay lại danh sách bài nghe')}{' '}
            </Text>
          </AnimatedPressable>
        </View>
      ) : null}
    </View>
  )
}
