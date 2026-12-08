// Ghi âm câu Speaking chuẩn ETS: đếm ngược thời gian chuẩn bị và trả lời theo đồng hồ thực, hỗ trợ bỏ qua chuẩn bị, phát lại và thu âm lại.
import { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Alert, Text, TextInput, TouchableOpacity, View } from 'react-native'
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated'
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio'
import { CheckCircle2, Clock, Mic, RotateCcw, Square, Volume2 } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/contexts/theme.context'
import { useMotionReduced } from '@/components/ui/motion/motion.tokens'
import { audioFromUri } from '@/features/practice/lib/speaking.audio'
import { useImperativeAudioPlayer } from '@/lib/audio.playback'
import { preparePlayableAudioUri } from '@/lib/media.utils'

type SpeakingPhase = 'PREP' | 'READY' | 'RECORDING' | 'RECORDED'

interface Props {
  selectedOption?: string
  prepTimeSeconds?: number
  responseTimeSeconds?: number
  locked?: boolean
  onSelectAnswer: (answer: string) => void
}

const WAVEFORM_BARS = [0.35, 0.6, 0.9, 0.45, 0.8, 1, 0.55, 0.75, 0.95, 0.5, 0.85, 0.65, 0.4, 0.9, 0.7, 0.5]

function formatMmSs(totalSeconds: number) {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const minutes = Math.floor(safe / 60)
  const seconds = safe % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function ExamSpeakingRecorder({
  selectedOption,
  prepTimeSeconds,
  responseTimeSeconds,
  locked = false,
  onSelectAnswer,
}: Props) {
  const { i18n } = useTranslation()
  const vi = i18n.language.toLowerCase().startsWith('vi')
  const { colors, isDark } = useTheme()
  const reducedMotion = useMotionReduced()
  const speechRecordingPreset = {
    ...RecordingPresets.HIGH_QUALITY,
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 48000,
  }
  const recorder = useAudioRecorder(speechRecordingPreset)

  const prepDuration = Math.max(0, prepTimeSeconds || 45)
  const responseDuration = Math.max(1, responseTimeSeconds || 60)
  const hasAudio = Boolean(selectedOption?.startsWith('data:audio'))

  const [phase, setPhase] = useState<SpeakingPhase>(() =>
    hasAudio ? 'RECORDED' : prepDuration > 0 ? 'PREP' : 'READY',
  )
  const [prepRemaining, setPrepRemaining] = useState(prepDuration)
  const [responseRemaining, setResponseRemaining] = useState(responseDuration)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const [prepExpiredFallback, setPrepExpiredFallback] = useState(false)
  const [localUri, setLocalUri] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [isReplaying, setIsReplaying] = useState(false)
  const [preparingReplay, setPreparingReplay] = useState(false)

  const stoppingRef = useRef(false)
  const startingRef = useRef(false)
  const phaseRef = useRef<SpeakingPhase>(phase)
  const lockedRef = useRef(locked)
  const recorderRef = useRef(recorder)
  const mountedRef = useRef(true)
  const prepDeadlineRef = useRef<number | null>(null)
  const recordDeadlineRef = useRef<number | null>(null)
  const prepTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const prepAutoTriggeredRef = useRef(false)
  const startRef = useRef<(options?: { fromAutoPrep?: boolean }) => Promise<void>>(async () => undefined)
  const stopRef = useRef<() => Promise<void>>(async () => undefined)

  phaseRef.current = phase
  lockedRef.current = locked
  recorderRef.current = recorder

  const clearPrepTimer = useCallback(() => {
    if (prepTimerRef.current) {
      clearInterval(prepTimerRef.current)
      prepTimerRef.current = null
    }
    prepDeadlineRef.current = null
  }, [])

  const clearRecordTimer = useCallback(() => {
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current)
      recordTimerRef.current = null
    }
    recordDeadlineRef.current = null
  }, [])

  const { playUrl, stop: stopPlayback } = useImperativeAudioPlayer({
    onFinish: () => {
      if (mountedRef.current) {
        setIsReplaying(false)
      }
    },
  })

  // Hiệu ứng nhịp nhẹ cho nút ghi âm ngay khi hết giờ chuẩn bị nhưng cần người dùng bấm thủ công
  const pulseScale = useSharedValue(1)
  useEffect(() => {
    if (phase === 'READY' && prepExpiredFallback && !reducedMotion && !locked) {
      pulseScale.set(
        withRepeat(
          withSequence(
            withTiming(1.03, { duration: 550 }),
            withTiming(1, { duration: 550 }),
          ),
          -1,
          false,
        ),
      )
      return () => {
        cancelAnimation(pulseScale)
        pulseScale.set(1)
      }
    }
    cancelAnimation(pulseScale)
    pulseScale.set(1)
    return undefined
  }, [phase, prepExpiredFallback, reducedMotion, locked, pulseScale])

  const pulseAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }))

  // Đồng bộ nếu đáp án audio đã có sẵn được khôi phục hoặc bị xóa từ bên ngoài
  useEffect(() => {
    if (hasAudio) {
      clearPrepTimer()
      if (phaseRef.current !== 'RECORDING') {
        setPhase('RECORDED')
      }
      return
    }
    setLocalUri(null)
    setIsReplaying(false)
    stopPlayback()
    if (phaseRef.current === 'RECORDED') {
      setPhase('READY')
    }
  }, [hasAudio, clearPrepTimer, stopPlayback])

  // Dừng ngay mọi đồng hồ, phát lại và micro khi bài thi bị khóa (hết giờ, đang nộp hoặc đã có kết quả)
  useEffect(() => {
    if (!locked) return
    clearPrepTimer()
    clearRecordTimer()
    stopPlayback()
    setIsReplaying(false)
    if (phaseRef.current === 'RECORDING') {
      phaseRef.current = hasAudio ? 'RECORDED' : 'READY'
      if (!stoppingRef.current) {
        void recorderRef.current
          .stop()
          .catch(() => undefined)
          .finally(() => {
            void setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => undefined)
          })
      }
      setPhase(hasAudio ? 'RECORDED' : 'READY')
    } else if (phaseRef.current === 'PREP') {
      phaseRef.current = 'READY'
      setPhase('READY')
    }
  }, [locked, hasAudio, clearPrepTimer, clearRecordTimer, stopPlayback])

  // Dọn dẹp toàn bộ đồng hồ, ghi âm và phát lại khi rời câu hoặc thoát màn
  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      clearPrepTimer()
      clearRecordTimer()
      stopPlayback()
      if (phaseRef.current === 'RECORDING') {
        phaseRef.current = 'READY'
        void recorderRef.current.stop().catch(() => undefined)
      }
    }
  }, [clearPrepTimer, clearRecordTimer, stopPlayback])

  const stop = useCallback(async () => {
    if (stoppingRef.current) return
    stoppingRef.current = true
    clearRecordTimer()
    setBusy(true)
    try {
      await recorderRef.current.stop()
      const uri = recorderRef.current.uri
      if (!uri) throw new Error('missing uri')
      const audio = await audioFromUri(uri)
      if (!mountedRef.current) return
      setLocalUri(uri)
      setPrepExpiredFallback(false)
      setPhase('RECORDED')
      onSelectAnswer(audio.audio_data)
    } catch (error) {
      if (mountedRef.current) {
        setPhase('READY')
        if (!lockedRef.current) {
          Alert.alert(
            vi ? 'Không lưu được bản ghi' : 'Could not save the recording',
            error instanceof Error ? error.message : '',
          )
        }
      }
    } finally {
      stoppingRef.current = false
      if (mountedRef.current) {
        setBusy(false)
      }
    }
  }, [clearRecordTimer, onSelectAnswer, vi])

  stopRef.current = stop

  const start = useCallback(
    async (options?: { fromAutoPrep?: boolean }) => {
      if (lockedRef.current || startingRef.current || phaseRef.current === 'RECORDING') return
      startingRef.current = true
      clearPrepTimer()
      stopPlayback()
      setIsReplaying(false)
      setBusy(true)
      try {
        const permission = await requestRecordingPermissionsAsync()
        if (!mountedRef.current || lockedRef.current) return
        if (!permission.granted) {
          setPrepExpiredFallback(Boolean(options?.fromAutoPrep))
          setPhase('READY')
          Alert.alert(
            vi ? 'Cần quyền micro' : 'Microphone permission needed',
            vi
              ? 'Hãy cấp quyền micro để ghi âm câu trả lời.'
              : 'Allow microphone access to record your answer.',
          )
          return
        }
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true })
        await recorderRef.current.prepareToRecordAsync()
        if (!mountedRef.current || lockedRef.current) return
        recorderRef.current.record()
        recordDeadlineRef.current = Date.now() + responseDuration * 1000
        setResponseRemaining(responseDuration)
        setElapsedSeconds(0)
        setPrepExpiredFallback(false)
        setPhase('RECORDING')
      } catch {
        if (mountedRef.current) {
          setPrepExpiredFallback(Boolean(options?.fromAutoPrep))
          setPhase('READY')
          if (!options?.fromAutoPrep && !lockedRef.current) {
            Alert.alert(vi ? 'Không bắt đầu được ghi âm' : 'Could not start recording')
          }
        }
      } finally {
        startingRef.current = false
        if (mountedRef.current) {
          setBusy(false)
        }
      }
    },
    [clearPrepTimer, responseDuration, stopPlayback, vi],
  )

  startRef.current = start

  // Đồng hồ đếm ngược giai đoạn chuẩn bị (wall-clock anchored, tick 250ms tránh trôi giờ)
  useEffect(() => {
    if (phase !== 'PREP' || locked) {
      clearPrepTimer()
      return
    }
    if (prepDuration <= 0) {
      setPhase('READY')
      return
    }

    prepAutoTriggeredRef.current = false
    const deadline = Date.now() + prepDuration * 1000
    prepDeadlineRef.current = deadline
    setPrepRemaining(prepDuration)

    const tick = () => {
      if (!mountedRef.current || lockedRef.current || !prepDeadlineRef.current) return
      const msLeft = Math.max(0, prepDeadlineRef.current - Date.now())
      const nextSeconds = Math.ceil(msLeft / 1000)
      setPrepRemaining((prev) => (prev === nextSeconds ? prev : nextSeconds))
      if (msLeft <= 0 && !prepAutoTriggeredRef.current) {
        prepAutoTriggeredRef.current = true
        clearPrepTimer()
        void startRef.current({ fromAutoPrep: true })
      }
    }

    tick()
    prepTimerRef.current = setInterval(tick, 250)
    return () => {
      clearPrepTimer()
    }
  }, [phase, locked, prepDuration, clearPrepTimer])

  // Đồng hồ đếm ngược giai đoạn trả lời (wall-clock anchored, tự động dừng khi chạm 00:00)
  useEffect(() => {
    if (phase !== 'RECORDING' || locked) {
      clearRecordTimer()
      return
    }

    const deadline = recordDeadlineRef.current ?? Date.now() + responseDuration * 1000
    recordDeadlineRef.current = deadline

    const tick = () => {
      if (!mountedRef.current || lockedRef.current || !recordDeadlineRef.current) return
      const msLeft = Math.max(0, recordDeadlineRef.current - Date.now())
      const nextRemaining = Math.ceil(msLeft / 1000)
      const nextElapsed = Math.min(
        responseDuration,
        Math.max(0, Math.floor((responseDuration * 1000 - msLeft) / 1000)),
      )
      setResponseRemaining((prev) => (prev === nextRemaining ? prev : nextRemaining))
      setElapsedSeconds((prev) => (prev === nextElapsed ? prev : nextElapsed))
      if (msLeft <= 0) {
        clearRecordTimer()
        void stopRef.current()
      }
    }

    tick()
    recordTimerRef.current = setInterval(tick, 250)
    return () => {
      clearRecordTimer()
    }
  }, [phase, locked, responseDuration, clearRecordTimer])

  async function toggleReplay() {
    if (locked) return
    if (isReplaying) {
      stopPlayback()
      setIsReplaying(false)
      return
    }
    const source = localUri || selectedOption
    if (!source) return
    setPreparingReplay(true)
    try {
      const playableUri = localUri || (await preparePlayableAudioUri(source))
      if (!mountedRef.current || lockedRef.current) return
      if (!localUri && playableUri) {
        setLocalUri(playableUri)
      }
      const started = await playUrl(playableUri)
      if (!mountedRef.current) return
      setIsReplaying(started)
    } finally {
      if (mountedRef.current) {
        setPreparingReplay(false)
      }
    }
  }

  function discardRecording() {
    if (locked) return
    clearPrepTimer()
    clearRecordTimer()
    stopPlayback()
    setIsReplaying(false)
    setLocalUri(null)
    setElapsedSeconds(0)
    setResponseRemaining(responseDuration)
    setPrepExpiredFallback(false)
    setPhase('READY')
    onSelectAnswer('')
  }

  function handleReRecord() {
    if (locked) return
    clearPrepTimer()
    clearRecordTimer()
    stopPlayback()
    setIsReplaying(false)
    setLocalUri(null)
    setElapsedSeconds(0)
    setResponseRemaining(responseDuration)
    setPrepExpiredFallback(false)
    setPhase('READY')
    onSelectAnswer('')
    void start({ fromAutoPrep: false })
  }

  const prepProgressPercent =
    prepDuration > 0 ? Math.max(0, Math.min(100, Math.round((prepRemaining / prepDuration) * 100))) : 0
  const responseProgressPercent =
    responseDuration > 0
      ? Math.max(0, Math.min(100, Math.round((responseRemaining / responseDuration) * 100)))
      : 0

  const isResponseCritical = responseRemaining <= 10
  const isResponseWarning = !isResponseCritical && responseRemaining <= 15
  const recordingAccentColor = isResponseCritical
    ? colors.error
    : isResponseWarning
      ? colors.warning
      : colors.primary
  const primaryTextOnSoft = isDark ? '#C7D2FE' : colors.primary
  const cardBorderColor =
    phase === 'RECORDING'
      ? recordingAccentColor
      : phase === 'RECORDED'
        ? colors.success
        : phase === 'PREP'
          ? colors.primary
          : prepExpiredFallback
            ? colors.warning
            : colors.border

  const notesValue = selectedOption?.startsWith('data:audio') ? '' : selectedOption || ''
  const notesEditable = !locked && (phase === 'PREP' || phase === 'READY')

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 5,
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: 999,
            backgroundColor: colors.surfaceSubtle,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Clock size={12} color={colors.textSecondary} />
          <Text
            style={{
              fontSize: 11.5,
              fontWeight: '700',
              color: colors.textSecondary,
              fontVariant: ['tabular-nums'],
            }}
          >
            {vi ? 'Chuẩn bị' : 'Prep'}: {prepDuration}s
          </Text>
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 5,
            paddingHorizontal: 10,
            paddingVertical: 5,
            borderRadius: 999,
            backgroundColor: colors.surfaceSubtle,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Mic size={12} color={colors.textSecondary} />
          <Text
            style={{
              fontSize: 11.5,
              fontWeight: '700',
              color: colors.textSecondary,
              fontVariant: ['tabular-nums'],
            }}
          >
            {vi ? 'Trả lời' : 'Response'}: {responseDuration}s
          </Text>
        </View>
      </View>

      <View
        style={{
          alignItems: 'center',
          gap: 12,
          padding: 16,
          borderRadius: 18,
          borderWidth: 1.5,
          borderColor: cardBorderColor,
          backgroundColor: colors.surfaceSubtle,
        }}
      >
        {phase === 'PREP' ? (
          <>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 999,
                backgroundColor: colors.primarySoft,
              }}
            >
              <Clock size={12} color={primaryTextOnSoft} />
              <Text style={{ fontSize: 11, fontWeight: '800', color: primaryTextOnSoft }}>
                {vi ? 'Giai đoạn chuẩn bị ETS' : 'ETS Preparation Phase'}
              </Text>
            </View>

            <Text
              style={{
                fontSize: 19,
                fontWeight: '900',
                color: prepRemaining <= 5 ? colors.warning : colors.textPrimary,
                fontVariant: ['tabular-nums'],
                textAlign: 'center',
              }}
            >
              {vi
                ? `Thời gian chuẩn bị: ${formatMmSs(prepRemaining)}`
                : `Preparation time: ${formatMmSs(prepRemaining)}`}
            </Text>

            <View
              style={{
                width: '100%',
                height: 7,
                borderRadius: 999,
                backgroundColor: colors.border,
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  width: `${prepProgressPercent}%`,
                  height: '100%',
                  borderRadius: 999,
                  backgroundColor: prepRemaining <= 5 ? colors.warning : colors.primary,
                }}
              />
            </View>

            <Text
              style={{
                fontSize: 12,
                lineHeight: 17,
                color: colors.textSecondary,
                textAlign: 'center',
              }}
            >
              {vi
                ? 'Đọc đề và chuẩn bị dàn ý. Hết giờ hệ thống sẽ tự động ghi âm.'
                : 'Review the prompt and outline key points. Recording starts automatically at 00:00.'}
            </Text>

            <TouchableOpacity
              accessibilityRole="button"
              disabled={busy || locked}
              onPress={() => void start({ fromAutoPrep: false })}
              activeOpacity={0.85}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 7,
                paddingHorizontal: 20,
                paddingVertical: 12,
                borderRadius: 14,
                backgroundColor: colors.primary,
                opacity: busy || locked ? 0.55 : 1,
              }}
            >
              {busy ? (
                <ActivityIndicator size="small" color={colors.primaryForeground} />
              ) : (
                <Mic size={16} color={colors.primaryForeground} />
              )}
              <Text style={{ color: colors.primaryForeground, fontWeight: '800', fontSize: 13.5 }}>
                {vi ? 'Bắt đầu nói ngay' : 'Start speaking now'}
              </Text>
            </TouchableOpacity>
          </>
        ) : phase === 'RECORDING' ? (
          <>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: 10,
                paddingVertical: 4,
                borderRadius: 999,
                backgroundColor: isResponseCritical
                  ? colors.errorSoft
                  : isResponseWarning
                    ? colors.warningSoft
                    : colors.primarySoft,
              }}
            >
              <View
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  backgroundColor: isResponseCritical
                    ? colors.error
                    : isResponseWarning
                      ? colors.warning
                      : colors.error,
                }}
              />
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: '800',
                  color: isResponseCritical
                    ? colors.error
                    : isResponseWarning
                      ? colors.warning
                      : primaryTextOnSoft,
                }}
              >
                {vi ? 'Đang ghi âm câu trả lời' : 'Recording response'}
              </Text>
            </View>

            <Text
              style={{
                fontSize: 22,
                fontWeight: '900',
                color: recordingAccentColor,
                fontVariant: ['tabular-nums'],
                textAlign: 'center',
              }}
            >
              {vi
                ? `Còn lại: ${formatMmSs(responseRemaining)}`
                : `Remaining: ${formatMmSs(responseRemaining)}`}
            </Text>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, height: 28 }}>
              {WAVEFORM_BARS.map((ratio, idx) => {
                const wave =
                  ((elapsedSeconds + idx) % 3 === 0
                    ? 1
                    : (elapsedSeconds + idx) % 2 === 0
                      ? 0.65
                      : 0.4) * ratio
                return (
                  <View
                    key={idx}
                    style={{
                      width: 4,
                      height: Math.max(6, Math.round(26 * wave)),
                      borderRadius: 999,
                      backgroundColor: recordingAccentColor,
                    }}
                  />
                )
              })}
            </View>

            <View
              style={{
                width: '100%',
                height: 7,
                borderRadius: 999,
                backgroundColor: colors.border,
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  width: `${responseProgressPercent}%`,
                  height: '100%',
                  borderRadius: 999,
                  backgroundColor: recordingAccentColor,
                }}
              />
            </View>

            <TouchableOpacity
              accessibilityRole="button"
              disabled={busy || locked}
              onPress={() => void stop()}
              activeOpacity={0.85}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: 18,
                paddingVertical: 12,
                borderRadius: 14,
                backgroundColor: colors.error,
                opacity: busy || locked ? 0.55 : 1,
              }}
            >
              {busy ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Square size={15} color="#FFFFFF" fill="#FFFFFF" />
              )}
              <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13.5 }}>
                {vi ? 'Dừng và lưu' : 'Stop and save'}
              </Text>
            </TouchableOpacity>
          </>
        ) : phase === 'RECORDED' && hasAudio ? (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <CheckCircle2 size={18} color={colors.success} />
              <Text style={{ fontWeight: '800', color: colors.textPrimary, fontSize: 14 }}>
                {vi ? 'Đã lưu bản ghi âm' : 'Recording saved'}
              </Text>
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
              <TouchableOpacity
                accessibilityRole="button"
                disabled={preparingReplay || locked}
                onPress={() => void toggleReplay()}
                activeOpacity={0.85}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: isReplaying ? colors.primary : colors.border,
                  backgroundColor: isReplaying ? colors.primarySoft : colors.surface,
                  opacity: preparingReplay || locked ? 0.5 : 1,
                }}
              >
                {preparingReplay ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : isReplaying ? (
                  <Square size={13} color={primaryTextOnSoft} fill={primaryTextOnSoft} />
                ) : (
                  <Volume2 size={14} color={primaryTextOnSoft} />
                )}
                <Text
                  style={{
                    fontWeight: '700',
                    color: isReplaying ? primaryTextOnSoft : colors.textPrimary,
                  }}
                >
                  {isReplaying ? (vi ? 'Dừng phát' : 'Stop') : vi ? 'Nghe lại' : 'Replay'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="button"
                disabled={busy || locked}
                onPress={handleReRecord}
                activeOpacity={0.85}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: colors.border,
                  backgroundColor: colors.surface,
                  opacity: busy || locked ? 0.5 : 1,
                }}
              >
                <RotateCcw size={14} color={colors.textPrimary} />
                <Text style={{ fontWeight: '700', color: colors.textPrimary }}>
                  {vi ? 'Thu âm lại' : 'Re-record'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="button"
                disabled={busy || locked}
                onPress={discardRecording}
                activeOpacity={0.85}
                style={{
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: isDark ? 'rgba(244, 63, 94, 0.42)' : 'rgba(225, 29, 72, 0.32)',
                  backgroundColor: colors.errorSoft,
                  opacity: busy || locked ? 0.5 : 1,
                }}
              >
                <Text style={{ fontWeight: '700', color: colors.error }}>
                  {vi ? 'Xóa bản thu' : 'Discard'}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <Animated.View style={[{ width: '100%', alignItems: 'center', gap: 10 }, pulseAnimatedStyle]}>
            {prepExpiredFallback ? (
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '700',
                  color: colors.warning,
                  textAlign: 'center',
                }}
              >
                {vi
                  ? 'Đã hết thời gian chuẩn bị. Hãy cấp quyền micro và bấm nút bên dưới.'
                  : 'Preparation time has ended. Allow microphone access and tap below.'}
              </Text>
            ) : null}

            <TouchableOpacity
              accessibilityRole="button"
              disabled={busy || locked}
              onPress={() => void start({ fromAutoPrep: false })}
              activeOpacity={0.85}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 7,
                paddingHorizontal: 18,
                paddingVertical: 13,
                borderRadius: 14,
                backgroundColor: prepExpiredFallback ? colors.error : colors.primary,
                opacity: busy || locked ? 0.55 : 1,
              }}
            >
              {busy ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Mic size={16} color="#FFFFFF" />
              )}
              <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13.5, textAlign: 'center' }}>
                {prepExpiredFallback
                  ? vi
                    ? 'Hết giờ chuẩn bị — Bấm để ghi âm ngay'
                    : 'Prep time ended — Tap to record now'
                  : vi
                    ? 'Bắt đầu ghi âm'
                    : 'Start recording'}
              </Text>
            </TouchableOpacity>
          </Animated.View>
        )}
      </View>

      <View style={{ gap: 6 }}>
        <Text style={{ fontSize: 12, fontWeight: '700', color: colors.textSecondary }}>
          {vi ? 'Ghi chú dàn ý trước khi nói (tùy chọn)' : 'Speaking outline / notes (optional)'}
        </Text>
        <TextInput
          multiline
          editable={notesEditable}
          value={notesValue}
          onChangeText={(text) => onSelectAnswer(text)}
          placeholder={
            vi
              ? 'Ghi nhanh ý chính trong lúc chuẩn bị...'
              : 'Jot down key points while preparing...'
          }
          placeholderTextColor={colors.textTertiary}
          style={{
            minHeight: 72,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
            padding: 12,
            fontSize: 13,
            color: colors.textPrimary,
            textAlignVertical: 'top',
            opacity: notesEditable ? 1 : 0.55,
          }}
        />
      </View>
    </View>
  )
}
