// Không gian làm bài luyện nghe (TOEIC Part 1–4 & Nghe chép chính tả) với trình phát Studio và thanh nộp bài cố định ở đáy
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
import { failureText } from '@/features/practice/components/practice.ui'
import { ListeningAudio } from '@/features/practice/components/listening.audio'
import { ListeningSavedResult } from '@/features/practice/components/listening.saved.result'
import { showConfirm } from '@/components/ui/feedback/feedback.service'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import { AnimatedSegmentedControl } from '@/components/ui/motion/animated.segmented.control'
import {
  AnimatedProgressBar,
  AnimatedSkeleton,
} from '@/components/ui/motion/animated.skeleton'
import { useMotionReduced } from '@/components/ui/motion/motion.tokens'

export { ListeningSavedResult }

const PRESET_OPTIONS = [
  { value: 'quick', label: 'Nhanh' },
  { value: 'standard', label: 'Tiêu chuẩn' },
  { value: 'intensive', label: 'Chuyên sâu' },
] as const

const DICTATION_DIFFICULTY_OPTIONS = [
  { value: 'EASY', label: 'Dễ' },
  { value: 'MEDIUM', label: 'Trung bình' },
  { value: 'HARD', label: 'Khó' },
] as const

const SPEED_OPTIONS = [
  { value: '0.75', label: '0.75×' },
  { value: '1', label: '1×' },
  { value: '1.25', label: '1.25×' },
] as const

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
  const { colors, isDark } = useTheme()
  const [feedback, setFeedback] = useState<{ answer: string; correct: boolean } | null>(
    null,
  )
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
    current === true
      ? '#10B981'
      : current === false
        ? '#F43F5E'
        : colors.border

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
        accessibilityLabel={`Ô ${blank.label}`}
        autoCapitalize="none"
        autoCorrect={false}
        value={checked ? checked.user_answer : value}
        editable={!disabled}
        returnKeyType="next"
        onSubmitEditing={onNext}
        placeholder="Nhập từ bạn nghe được…"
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
            checked && !checked.is_correct && checked.user_answer
              ? 'line-through'
              : 'none',
        }}
      />
      {checked && !checked.is_correct && (
        <Text style={{ fontSize: 13, fontWeight: '700', color: '#10B981' }}>
          Đáp án đúng: {checked.correct_answer}
        </Text>
      )}
      {error && !checked && (
        <Text style={{ fontSize: 12, color: colors.textSecondary }}>
          Chưa kiểm tra được, hãy thử sửa lại.
        </Text>
      )}
    </View>
  )
}

function InlineErrorBanner({
  message,
  onRetry,
}: {
  message: string
  onRetry?: () => void
}) {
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
          accessibilityLabel="Thử lại"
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
            Thử lại
          </Text>
        </AnimatedPressable>
      ) : null}
    </View>
  )
}

export function ListeningWorkspace({
  kind,
  resumeId,
  exerciseId,
  filters,
  onStarted,
  onBack,
  onCompleted,
}: {
  kind: ListeningKind
  resumeId?: string
  exerciseId?: string
  filters: Parameters<typeof service.create>[2]
  onStarted: (id: string) => void
  onBack: () => void
  onCompleted: () => void
}) {
  const { colors, isDark } = useTheme()
  const insets = useSafeAreaInsets()
  const reducedMotion = useMotionReduced()
  const state = useListeningLifecycle(kind, resumeId, onStarted)

  const [preset, setPreset] = useState('standard')
  const [difficulty, setDifficulty] = useState('MEDIUM')
  const [leaveError, setLeaveError] = useState('')
  const [hintBusy, setHintBusy] = useState('')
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
  const expired = Boolean(group && !group.untimed && state.remaining <= 0)
  const isTimeUrgent = Boolean(group && !group.untimed && state.remaining <= 5)

  useEffect(() => {
    if (state.result && !completed.current) {
      completed.current = true
      onCompleted()
    }
  }, [state.result, onCompleted])

  async function leave() {
    if (lock.current || state.busy) return
    lock.current = true
    try {
      if (state.session && !state.result) await state.save()
      onBack()
    } catch (e) {
      setLeaveError(failureText(e))
    } finally {
      lock.current = false
    }
  }

  async function hint(key: string) {
    if (hintBusy || state.busy || !state.session) return
    setHintBusy(key)
    setLeaveError('')
    try {
      await service.hint(state.session.id, key)
      await state.refreshSession()
    } catch (e) {
      setLeaveError(failureText(e))
    } finally {
      setHintBusy('')
    }
  }

  const total =
    state.session?.groups.reduce(
      (n, g) => n + g.questions.length + g.blanks.length,
      0,
    ) || 0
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
      title: 'Xác nhận nộp bài',
      message: `Bạn đã trả lời ${answered}/${total} câu. Nộp bài để chấm điểm và lưu kết quả lên hệ thống?`,
      confirmText: 'Nộp bài ngay',
      cancelText: 'Tiếp tục làm',
      onConfirm: () => {
        void state.submit()
      },
    })
  }

  const saveLabel =
    state.saveStatus === 'saving'
      ? 'Đang lưu…'
      : state.saveStatus === 'saved'
        ? 'Đã lưu tiến độ'
        : state.saveStatus === 'error'
          ? 'Chưa lưu lên server'
          : 'Tự động lưu'

  const headerTitle = state.result
    ? 'Kết quả bài nghe'
    : state.session?.title || 'Chuẩn bị bài nghe'

  const headerSubtitle =
    state.session && group && !state.result
      ? `Phần ${state.draft.current_index + 1}/${groupCount} · ${group.title}`
      : kind === 'dictation'
        ? 'Nghe chép chính tả · Lưu tiến độ tự động'
        : 'Luyện nghe TOEIC · Lưu tiến độ tự động'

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
          backgroundColor: '#2B35CE',
          borderBottomLeftRadius: 26,
          borderBottomRightRadius: 26,
          shadowColor: '#1E2594',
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
              accessibilityLabel="Quay lại"
              onPress={() => void leave()}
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

            {state.session && group && !state.result && !group.untimed ? (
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
                  {Math.max(0, state.remaining)}s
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
                  {answered}/{total} câu đã trả lời
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <CloudCheck
                    size={13}
                    color={
                      state.saveStatus === 'error'
                        ? '#FECDD3'
                        : 'rgba(255, 255, 255, 0.85)'
                    }
                  />
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '600',
                      color:
                        state.saveStatus === 'error'
                          ? '#FECDD3'
                          : 'rgba(255, 255, 255, 0.85)',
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
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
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

          {!!leaveError && (
            <InlineErrorBanner
              message={leaveError}
              onRetry={() => void leave()}
            />
          )}

          {state.saveStatus === 'error' && state.session && !state.result ? (
            <InlineErrorBanner
              message="Tiến độ chưa được đồng bộ lên máy chủ."
              onRetry={() =>
                void state.save().catch((e) => setLeaveError(failureText(e)))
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
                Đang chuẩn bị phòng luyện nghe…
              </Text>
            </View>
          ) : state.result ? (
            <ListeningSavedResult result={state.result} />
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
                    {resumeId ? 'Tiếp tục phiên luyện nghe' : 'Thiết lập phiên luyện'}
                  </Text>
                  <Text
                    style={{
                      fontSize: 13,
                      lineHeight: 19,
                      color: colors.textSecondary,
                    }}
                  >
                    {kind === 'dictation'
                      ? 'Chọn mức hỗ trợ điền từ trước khi nghe đoạn hội thoại.'
                      : 'Chọn nhịp thời gian trả lời phù hợp trước khi bắt đầu.'}
                  </Text>
                </View>
              </View>

              {resumeId ? (
                <AnimatedPressable
                  accessibilityRole="button"
                  accessibilityLabel="Tải lại phiên"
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
                    Tải lại phiên
                  </Text>
                </AnimatedPressable>
              ) : (
                <>
                  {kind !== 'dictation' ? (
                    <View style={{ gap: 8 }}>
                      <Text
                        style={{
                          fontSize: 13,
                          fontWeight: '700',
                          color: colors.textPrimary,
                        }}
                      >
                        Thời gian trả lời
                      </Text>
                      <AnimatedSegmentedControl
                        options={PRESET_OPTIONS}
                        value={preset}
                        onChange={setPreset}
                        compact
                      />
                    </View>
                  ) : (
                    <View style={{ gap: 8 }}>
                      <Text
                        style={{
                          fontSize: 13,
                          fontWeight: '700',
                          color: colors.textPrimary,
                        }}
                      >
                        Mức hỗ trợ điền từ
                      </Text>
                      <AnimatedSegmentedControl
                        options={DICTATION_DIFFICULTY_OPTIONS}
                        value={difficulty}
                        onChange={setDifficulty}
                        compact
                      />
                    </View>
                  )}

                  <AnimatedPressable
                    accessibilityRole="button"
                    accessibilityLabel="Bắt đầu làm bài"
                    disabled={state.busy}
                    onPress={() =>
                      void state.start(exerciseId, filters, preset, difficulty)
                    }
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
                        <Text
                          style={{ fontSize: 15, fontWeight: '800', color: '#FFFFFF' }}
                        >
                          Bắt đầu làm bài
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
              <ListeningAudio
                key={`${state.session.id}:${group.index}`}
                group={group}
                kind={kind}
                sessionId={state.session.id}
                position={state.draft.audio_position}
                speed={state.draft.playback_speed}
                disabled={state.busy || (!group.untimed && !!group.completed)}
                onPosition={state.position}
                onRefresh={state.refreshSession}
              />

              {kind === 'dictation' ? (
                <View style={{ gap: 6 }}>
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: colors.textSecondary,
                      paddingHorizontal: 2,
                    }}
                  >
                    Tốc độ phát audio
                  </Text>
                  <AnimatedSegmentedControl
                    options={SPEED_OPTIONS}
                    value={String(state.draft.playback_speed)}
                    onChange={(next) =>
                      state.update({ playback_speed: Number(next) })
                    }
                    compact
                  />
                </View>
              ) : null}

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
                      accessibilityLabel="Hình minh họa bài nghe"
                      source={{ uri: image.data }}
                      style={{ width: '100%', height: 192 }}
                      contentFit="cover"
                      transition={180}
                    />
                  </View>
                ) : image.error ? (
                  <InlineErrorBanner
                    message="Không tải được hình minh họa bài nghe."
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
                    backgroundColor: isDark
                      ? 'rgba(245, 158, 11, 0.14)'
                      : '#FFFBEB',
                    borderWidth: 1,
                    borderColor: isDark
                      ? 'rgba(245, 158, 11, 0.3)'
                      : '#FDE68A',
                  }}
                >
                  <Clock size={16} color="#D97706" />
                  <Text
                    style={{
                      flex: 1,
                      fontSize: 13,
                      fontWeight: '600',
                      color: isDark ? '#FBBF24' : '#B45309',
                    }}
                  >
                    Đã hết thời gian trả lời phần này. Bạn có thể chuyển phần hoặc nộp bài.
                  </Text>
                </View>
              ) : null}

              {group.showQuestionsBefore || group.hasListened ? (
                <>
                  {group.questions.map((q, questionIndex) => {
                    const selectedKey = state.draft.answers[q.key]
                    const optionsDisabled =
                      state.busy ||
                      state.pendingSubmit ||
                      expired ||
                      Boolean(group.completed)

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
                              backgroundColor: isDark
                                ? 'rgba(99, 102, 241, 0.22)'
                                : '#EEF2FF',
                            }}
                          >
                            <Text
                              style={{
                                fontSize: 12,
                                fontWeight: '800',
                                color: colors.primary,
                              }}
                            >
                              Câu {questionIndex + 1}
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
                              ? 'Nghe và chọn mô tả phù hợp nhất với bức ảnh'
                              : kind === 'part2'
                                ? 'Nghe câu hỏi và chọn câu trả lời phù hợp nhất'
                                : q.text.trim()
                                  ? q.text
                                  : 'Chọn đáp án phù hợp nhất'}
                          </Text>
                        </View>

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
                                  accessibilityLabel={`Đáp án ${option.key}`}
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
                                    borderColor: isSelected
                                      ? colors.primary
                                      : colors.border,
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
                                      backgroundColor: isSelected
                                        ? colors.primary
                                        : colors.surface,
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
                                        color: isSelected
                                          ? '#FFFFFF'
                                          : colors.textPrimary,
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
                                  borderColor: isSelected
                                    ? colors.primary
                                    : colors.border,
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
                                    backgroundColor: isSelected
                                      ? colors.primary
                                      : colors.surface,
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
                                      color: isSelected
                                        ? '#FFFFFF'
                                        : colors.textSecondary,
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
                          ĐIỀN NHỮNG GÌ BẠN NGHE ĐƯỢC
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
                              Ô {blank.label}
                              {blank.firstLetter
                                ? ` · Bắt đầu "${blank.firstLetter}"`
                                : ''}
                              {blank.length ? ` · ${blank.length} ký tự` : ''}
                            </Text>

                            {!!state.session?.settings?.enable_hints &&
                              blank.hintsAvailable > 0 &&
                              !group.completed && (
                                <AnimatedPressable
                                  accessibilityRole="button"
                                  accessibilityLabel={`Gợi ý ô ${blank.label}`}
                                  disabled={expired || state.busy || !!hintBusy}
                                  onPress={() => void hint(blank.key)}
                                  style={{
                                    flexDirection: 'row',
                                    alignItems: 'center',
                                    gap: 4,
                                    paddingHorizontal: 10,
                                    paddingVertical: 5,
                                    borderRadius: 999,
                                    backgroundColor: isDark
                                      ? 'rgba(99, 102, 241, 0.2)'
                                      : '#EEF2FF',
                                    opacity:
                                      expired || state.busy || !!hintBusy ? 0.5 : 1,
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
                                    Gợi ý ({blank.hintsAvailable})
                                  </Text>
                                </AnimatedPressable>
                              )}
                          </View>

                          <DictationInput
                            sessionId={state.session!.id}
                            blank={blank}
                            value={state.draft.answers[blank.key] || ''}
                            disabled={
                              state.busy ||
                              state.pendingSubmit ||
                              expired ||
                              !!group.completed
                            }
                            checked={group.checkedResult?.answers?.find(
                              (a) =>
                                a.blank_index === Number(blank.key.split('_')[1]),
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

                          {!!blank.hint && (
                            <Text
                              style={{
                                fontSize: 13,
                                fontWeight: '600',
                                color: colors.primary,
                              }}
                            >
                              Gợi ý: {blank.hint}
                            </Text>
                          )}
                        </View>
                      ))}

                      {kind === 'dictation' &&
                        state.session.settings?.show_answers_immediately &&
                        !group.completed && (
                          <AnimatedPressable
                            accessibilityRole="button"
                            accessibilityLabel="Kiểm tra đoạn"
                            disabled={state.busy || expired}
                            onPress={() => void state.check()}
                            style={{
                              minHeight: 46,
                              borderRadius: 14,
                              backgroundColor: isDark
                                ? 'rgba(99, 102, 241, 0.18)'
                                : '#EEF2FF',
                              borderWidth: 1,
                              borderColor: isDark
                                ? 'rgba(129, 140, 248, 0.35)'
                                : '#C7D2FE',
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
                              Kiểm tra đoạn này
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
                        backgroundColor: isDark
                          ? 'rgba(16, 185, 129, 0.14)'
                          : '#ECFDF5',
                        borderWidth: 1,
                        borderColor: isDark
                          ? 'rgba(16, 185, 129, 0.3)'
                          : '#A7F3D0',
                      }}
                    >
                      <CheckCircle2 size={18} color="#10B981" />
                      <Text
                        style={{
                          fontSize: 14,
                          fontWeight: '700',
                          color: '#059669',
                        }}
                      >
                        Kết quả đoạn: {group.checkedResult.score_percent}%
                      </Text>
                    </View>
                  )}

                  {!!group.completed &&
                    state.session.settings?.show_transcript_after &&
                    group.dialogue && (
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
                          BẢN GHI ÂM THANH (TRANSCRIPT)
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
                            {!!line.text_vi && (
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
                    Nghe hết audio để mở câu hỏi. Thời gian trả lời bắt đầu sau lượt nghe đầu tiên.
                  </Text>
                </View>
              )}
            </Animated.View>
          ) : (
            <InlineErrorBanner message="Phiên chưa có câu hỏi. Hãy quay lại danh sách." />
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
                  accessibilityLabel="Phần trước"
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
                    Trước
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
                  accessibilityLabel="Phần tiếp"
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
                    Tiếp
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
                    color={
                      answered >= total && total > 0
                        ? '#10B981'
                        : colors.primary
                    }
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
                    Đã chọn
                  </Text>
                  <Text
                    style={{
                      fontSize: 13.5,
                      fontWeight: '800',
                      fontVariant: ['tabular-nums'],
                      color:
                        answered >= total && total > 0
                          ? '#059669'
                          : colors.textPrimary,
                    }}
                  >
                    {answered}/{total} câu
                  </Text>
                </View>
              </View>
            )}

            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel="Nộp bài"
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
                    Nộp bài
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
            accessibilityLabel="Quay lại danh sách bài nghe"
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
              Quay lại danh sách bài nghe
            </Text>
          </AnimatedPressable>
        </View>
      ) : null}
    </View>
  )
}
