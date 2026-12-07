// Giao diện thẻ học Flashcard 3D toàn khung với hiệu ứng lật mượt 60fps, vuốt trái/phải chọn nhanh và thanh thao tác cố định phía dưới
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { View, Text, TouchableOpacity, Pressable, ActivityIndicator } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  FadeInUp,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import {
  Volume2,
  Bookmark,
  RotateCcw,
  RotateCw,
  Check,
  ArrowRight,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import {
  FLASHCARD_RATING_OPTIONS,
  type FlashcardRating,
} from '@/features/vocabulary/lib/vocabulary.parity'
import type { FeedbackState, QuestionPrompt } from '@/features/vocabulary/types/vocabulary.session'

export interface FlashcardStageViewProps {
  cardKey: string
  prompt: QuestionPrompt
  isEn: boolean
  isFlipped: boolean
  isSaved: boolean
  isSaving: boolean
  isSubmitting: boolean
  isLoadingNext: boolean
  feedback: FeedbackState | null
  bottomInset: number
  onFlip: () => void
  onPlayAudio: (accent: 'us' | 'uk') => void
  onToggleSave: () => void
  onSubmitRating: (rating: FlashcardRating) => void
  onContinue: () => void
}

interface SpringActionButtonProps {
  label: string
  subLabel: string
  backgroundColor: string
  borderColor: string
  textColor: string
  subTextColor: string
  disabled: boolean
  onPress: () => void
}

function SpringActionButton({
  label,
  subLabel,
  backgroundColor,
  borderColor,
  textColor,
  subTextColor,
  disabled,
  onPress,
}: SpringActionButtonProps) {
  const scale = useSharedValue(1)

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }))

  return (
    <Animated.View style={[{ flex: 1 }, animatedStyle]}>
      <Pressable
        onPress={onPress}
        disabled={disabled}
        onPressIn={() => {
          scale.set(withSpring(0.95, { damping: 16, stiffness: 320 }))
        }}
        onPressOut={() => {
          scale.set(withSpring(1, { damping: 14, stiffness: 260 }))
        }}
        style={{
          backgroundColor,
          borderColor,
          borderWidth: 1.5,
          borderRadius: 20,
          paddingVertical: 14,
          paddingHorizontal: 12,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? 0.55 : 1,
          shadowColor: borderColor,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.14,
          shadowRadius: 8,
          elevation: 2,
        }}
      >
        <Text style={{ fontSize: 14, fontWeight: '900', color: textColor }}>{label}</Text>
        <Text style={{ fontSize: 10.5, fontWeight: '600', color: subTextColor, marginTop: 2 }}>
          {subLabel}
        </Text>
      </Pressable>
    </Animated.View>
  )
}

export const FlashcardStageView = memo(function FlashcardStageView({
  cardKey,
  prompt,
  isEn,
  isFlipped,
  isSaved,
  isSaving,
  isSubmitting,
  isLoadingNext,
  feedback,
  bottomInset,
  onFlip,
  onPlayAudio,
  onToggleSave,
  onSubmitRating,
  onContinue,
}: FlashcardStageViewProps) {
  const { colors, isDark } = useTheme()

  const flipProgress = useSharedValue(0)
  const cardEnterScale = useSharedValue(1)
  const cardEnterOpacity = useSharedValue(1)
  const swipeX = useSharedValue(0)
  const isSwipeLocked = useSharedValue(false)
  const [showSlowSpinner, setShowSlowSpinner] = useState(false)

  const onSubmitRatingRef = useRef(onSubmitRating)
  onSubmitRatingRef.current = onSubmitRating
  const prevCardKeyRef = useRef(cardKey)

  const isBusy = isSubmitting || isLoadingNext || Boolean(feedback)

  useEffect(() => {
    isSwipeLocked.value = isBusy
    if (!isBusy && Math.abs(swipeX.value) > 10) {
      swipeX.value = withSpring(0, { damping: 20, stiffness: 300, mass: 0.7 })
    }
  }, [isBusy, isSwipeLocked, swipeX])

  useEffect(() => {
    if (!isLoadingNext && !isSubmitting) {
      setShowSlowSpinner(false)
      return
    }
    const timer = setTimeout(() => {
      setShowSlowSpinner(true)
    }, 220)
    return () => clearTimeout(timer)
  }, [isLoadingNext, isSubmitting])

  const triggerSwipeRating = useCallback((rating: FlashcardRating) => {
    onSubmitRatingRef.current(rating)
  }, [])

  const handleButtonRating = useCallback(
    (rating: FlashcardRating) => {
      if (isBusy) return
      isSwipeLocked.value = true
      const targetX = rating === 'again' ? -420 : 420
      swipeX.value = withTiming(targetX, {
        duration: 155,
        easing: Easing.out(Easing.cubic),
      })
      onSubmitRatingRef.current(rating)
    },
    [isBusy, isSwipeLocked, swipeX],
  )

  const swipeGesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-16, 16])
        .failOffsetY([-22, 22])
        .onUpdate((e) => {
          if (isSwipeLocked.value) return
          swipeX.value = e.translationX
        })
        .onEnd((e) => {
          if (isSwipeLocked.value) return
          if (e.translationX > 88 || e.velocityX > 650) {
            isSwipeLocked.value = true
            runOnJS(triggerSwipeRating)('good')
            swipeX.value = withTiming(440, {
              duration: 155,
              easing: Easing.out(Easing.cubic),
            })
          } else if (e.translationX < -88 || e.velocityX < -650) {
            isSwipeLocked.value = true
            runOnJS(triggerSwipeRating)('again')
            swipeX.value = withTiming(-440, {
              duration: 155,
              easing: Easing.out(Easing.cubic),
            })
          } else {
            swipeX.value = withSpring(0, { damping: 20, stiffness: 300, mass: 0.7 })
          }
        }),
    [isSwipeLocked, swipeX, triggerSwipeRating],
  )

  useEffect(() => {
    // Không kích hoạt hiệu ứng lật 3D khi cardKey vừa đổi (tránh lật giữa không trung)
    if (prevCardKeyRef.current !== cardKey) return
    flipProgress.value = withSpring(isFlipped ? 180 : 0, {
      damping: 20,
      stiffness: 185,
      mass: 0.8,
    })
  }, [isFlipped, cardKey, flipProgress])

  useEffect(() => {
    if (prevCardKeyRef.current === cardKey) return
    prevCardKeyRef.current = cardKey

    cancelAnimation(flipProgress)
    cancelAnimation(swipeX)
    cancelAnimation(cardEnterScale)
    cancelAnimation(cardEnterOpacity)

    flipProgress.value = 0
    swipeX.value = 0
    isSwipeLocked.value = false
    cardEnterScale.value = 0.94
    cardEnterOpacity.value = 0.78

    cardEnterScale.value = withTiming(1, {
      duration: 180,
      easing: Easing.out(Easing.cubic),
    })
    cardEnterOpacity.value = withTiming(1, {
      duration: 165,
      easing: Easing.out(Easing.cubic),
    })
  }, [cardKey, flipProgress, swipeX, isSwipeLocked, cardEnterScale, cardEnterOpacity])

  const cardContainerStyle = useAnimatedStyle(() => {
    const rotateDeg = interpolate(swipeX.value, [-260, 0, 260], [-10, 0, 10])
    return {
      opacity: cardEnterOpacity.value,
      transform: [
        { translateX: swipeX.value },
        { rotateZ: `${rotateDeg}deg` },
        { scale: cardEnterScale.value },
      ],
    }
  })

  const nextCardPeekStyle = useAnimatedStyle(() => {
    const progress = Math.min(1, Math.abs(swipeX.value) / 140)
    return {
      transform: [{ scale: interpolate(progress, [0, 1], [0.96, 1]) }],
      opacity: interpolate(progress, [0, 1], [0.85, 1]),
    }
  })

  const swipeRightHintStyle = useAnimatedStyle(() => ({
    opacity: interpolate(swipeX.value, [18, 88], [0, 1], 'clamp'),
  }))

  const swipeLeftHintStyle = useAnimatedStyle(() => ({
    opacity: interpolate(swipeX.value, [-88, -18], [1, 0], 'clamp'),
  }))

  const frontAnimatedStyle = useAnimatedStyle(() => {
    const rotateY = `${flipProgress.value}deg`
    const midScale = interpolate(flipProgress.value, [0, 90, 180], [1, 0.96, 1])
    const opacity = flipProgress.value < 90 ? 1 : 0
    return {
      opacity,
      transform: [{ perspective: 1200 }, { rotateY }, { scale: midScale }],
    }
  })

  const backAnimatedStyle = useAnimatedStyle(() => {
    const rotateY = `${flipProgress.value + 180}deg`
    const midScale = interpolate(flipProgress.value, [0, 90, 180], [1, 0.96, 1])
    const opacity = flipProgress.value >= 90 ? 1 : 0
    return {
      opacity,
      transform: [{ perspective: 1200 }, { rotateY }, { scale: midScale }],
    }
  })

  const firstExample = prompt.examples && prompt.examples.length > 0 ? prompt.examples[0] : null
  const posLabel = prompt.part_of_speech || (isEn ? 'Vocabulary' : 'Từ vựng')
  const cleanIpa = useMemo(() => {
    const raw = (prompt.ipa || '').trim().replace(/^\/+|\/+$/g, '').trim()
    if (!raw || !/\/\s*\([^)]+\)\s*\//.test(raw)) return raw
    const wl = String(prompt.word || '').trim().toLowerCase()
    const variantRegex = /\(([^)]+)\)\s*\/([^/]+?)(?=\/|\s*\(|$)/g
    let m: RegExpExecArray | null
    while ((m = variantRegex.exec(raw)) !== null) {
      const variants = m[1].split(/[,;]/).map((v) => v.trim().toLowerCase())
      const ipa = m[2].trim().replace(/^\/+|\/+$/g, '').trim()
      if (ipa && variants.includes(wl)) return ipa
    }
    return raw.split(/\s*\/\s*\(/)[0].trim().replace(/^\/+|\/+$/g, '').trim() || raw
  }, [prompt.ipa, prompt.word])

  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1, paddingHorizontal: 18, paddingTop: 6, paddingBottom: 18 }}>
        <View style={{ flex: 1, position: 'relative' }}>
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 20,
              left: 22,
              right: 22,
              bottom: -14,
              borderRadius: 30,
              backgroundColor: isDark ? 'rgba(30, 41, 59, 0.45)' : 'rgba(43, 53, 206, 0.06)',
              borderWidth: 1,
              borderColor: isDark ? 'rgba(51, 65, 85, 0.4)' : 'rgba(43, 53, 206, 0.08)',
            }}
          />
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: 'absolute',
                top: 10,
                left: 11,
                right: 11,
                bottom: -7,
                borderRadius: 30,
                backgroundColor: isDark ? 'rgba(19, 31, 55, 0.92)' : 'rgba(238, 242, 255, 0.92)',
                borderWidth: 1,
                borderColor: isDark ? 'rgba(99, 102, 241, 0.24)' : 'rgba(43, 53, 206, 0.16)',
                alignItems: 'center',
                justifyContent: 'center',
              },
              nextCardPeekStyle,
            ]}
          >
            {showSlowSpinner ? (
              <Animated.View entering={FadeIn.duration(120)}>
                <ActivityIndicator size="small" color={colors.primary} />
              </Animated.View>
            ) : null}
          </Animated.View>

          <GestureDetector gesture={swipeGesture}>
          <Animated.View style={[{ flex: 1 }, cardContainerStyle]}>
            <View style={{ flex: 1, position: 'relative' }}>
              <Animated.View
                pointerEvents="none"
                style={[
                  {
                    position: 'absolute',
                    top: 18,
                    left: 18,
                    zIndex: 30,
                    paddingHorizontal: 14,
                    paddingVertical: 6,
                    borderRadius: 14,
                    backgroundColor: '#10B981',
                  },
                  swipeRightHintStyle,
                ]}
              >
                <Text style={{ color: '#ffffff', fontSize: 12, fontWeight: '900' }}>
                  {isEn ? 'Good →' : 'Tốt →'}
                </Text>
              </Animated.View>

              <Animated.View
                pointerEvents="none"
                style={[
                  {
                    position: 'absolute',
                    top: 18,
                    right: 18,
                    zIndex: 30,
                    paddingHorizontal: 14,
                    paddingVertical: 6,
                    borderRadius: 14,
                    backgroundColor: '#E11D48',
                  },
                  swipeLeftHintStyle,
                ]}
              >
                <Text style={{ color: '#ffffff', fontSize: 12, fontWeight: '900' }}>
                  {isEn ? '← Again' : '← Học lại'}
                </Text>
              </Animated.View>
              <Animated.View
                pointerEvents={isFlipped ? 'none' : 'auto'}
                style={[
                  {
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backfaceVisibility: 'hidden',
                    backgroundColor: colors.surface,
                    borderRadius: 30,
                    borderWidth: 1.5,
                    borderColor: isDark ? 'rgba(99, 102, 241, 0.35)' : 'rgba(43, 53, 206, 0.18)',
                    padding: 22,
                    justifyContent: 'space-between',
                    shadowColor: isDark ? '#000000' : colors.primary,
                    shadowOffset: { width: 0, height: 10 },
                    shadowOpacity: isDark ? 0.35 : 0.08,
                    shadowRadius: 20,
                    elevation: 6,
                  },
                  frontAnimatedStyle,
                ]}
              >
                <View className="flex-row items-center justify-between">
                  <View className="px-3 py-1 rounded-xl bg-primarySoft border border-primary/20">
                    <Text className="text-[11px] font-black text-primary uppercase tracking-wider">
                      {posLabel}
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={onToggleSave}
                    disabled={isSaving}
                    activeOpacity={0.75}
                    className={`w-10 h-10 rounded-2xl items-center justify-center border ${
                      isSaved ? 'bg-primary border-primary' : 'bg-surfaceSubtle border-border'
                    }`}
                  >
                    {isSaving ? (
                      <ActivityIndicator size="small" color={isSaved ? '#ffffff' : colors.primary} />
                    ) : (
                      <Bookmark
                        size={17}
                        color={isSaved ? '#ffffff' : colors.textSecondary}
                        fill={isSaved ? '#ffffff' : 'transparent'}
                      />
                    )}
                  </TouchableOpacity>
                </View>

                <Pressable
                  onPress={onFlip}
                  style={{
                    flex: 1,
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingVertical: 16,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 38,
                      fontWeight: '900',
                      color: colors.textPrimary,
                      letterSpacing: -0.8,
                      textAlign: 'center',
                    }}
                  >
                    {prompt.word}
                  </Text>

                  {cleanIpa ? (
                    <View className="mt-2.5 px-3.5 py-1 rounded-full bg-surfaceSubtle border border-border/70">
                      <Text className="text-sm font-mono font-semibold text-textSecondary">
                        /{cleanIpa}/
                      </Text>
                    </View>
                  ) : null}

                  <View className="flex-row items-center gap-3 mt-6">
                    <TouchableOpacity
                      onPress={() => onPlayAudio('us')}
                      activeOpacity={0.82}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 7,
                        backgroundColor: colors.primary,
                        paddingHorizontal: 18,
                        paddingVertical: 10,
                        borderRadius: 16,
                        shadowColor: colors.primary,
                        shadowOffset: { width: 0, height: 4 },
                        shadowOpacity: 0.25,
                        shadowRadius: 8,
                        elevation: 3,
                      }}
                    >
                      <Volume2 size={16} color="#ffffff" />
                      <Text className="text-xs font-black text-white tracking-wide">US</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => onPlayAudio('uk')}
                      activeOpacity={0.82}
                      className="flex-row items-center gap-1.5 bg-primarySoft border border-primary/30 px-4 py-2.5 rounded-2xl"
                    >
                      <Volume2 size={16} color={colors.primary} />
                      <Text className="text-xs font-black text-primary tracking-wide">UK</Text>
                    </TouchableOpacity>
                  </View>

                  {firstExample?.e ? (
                    <View className="mt-6 w-full bg-surfaceSubtle/90 border border-border/70 rounded-2xl px-4 py-3">
                      <Text className="text-[12.5px] italic text-textSecondary text-center leading-5">
                        "{firstExample.e}"
                      </Text>
                    </View>
                  ) : null}
                </Pressable>

                <TouchableOpacity
                  onPress={onFlip}
                  activeOpacity={0.78}
                  className="flex-row items-center justify-center gap-2 py-2.5 px-4 rounded-2xl bg-surfaceSubtle/80 border border-border/60"
                >
                  <RotateCw size={14} color={colors.primary} />
                  <Text className="text-xs font-bold text-textSecondary">
                    {isEn ? 'Tap card to reveal meaning' : 'Chạm vào thẻ để lật xem nghĩa'}
                  </Text>
                </TouchableOpacity>
              </Animated.View>

              <Animated.View
                pointerEvents={isFlipped ? 'auto' : 'none'}
                style={[
                  {
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backfaceVisibility: 'hidden',
                    backgroundColor: isDark ? '#111C3D' : '#F8FAFF',
                    borderRadius: 30,
                    borderWidth: 1.5,
                    borderColor: isDark ? 'rgba(129, 140, 248, 0.45)' : 'rgba(43, 53, 206, 0.28)',
                    padding: 22,
                    justifyContent: 'space-between',
                    shadowColor: isDark ? '#000000' : colors.primary,
                    shadowOffset: { width: 0, height: 10 },
                    shadowOpacity: isDark ? 0.38 : 0.1,
                    shadowRadius: 20,
                    elevation: 6,
                  },
                  backAnimatedStyle,
                ]}
              >
                <View className="flex-row items-center justify-between">
                  <View className="px-3 py-1 rounded-xl bg-primarySoft border border-primary/20">
                    <Text className="text-[11px] font-black text-primary uppercase tracking-wider">
                      {posLabel}
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={onToggleSave}
                    disabled={isSaving}
                    activeOpacity={0.75}
                    className={`w-10 h-10 rounded-2xl items-center justify-center border ${
                      isSaved ? 'bg-primary border-primary' : 'bg-surface border-border'
                    }`}
                  >
                    {isSaving ? (
                      <ActivityIndicator size="small" color={isSaved ? '#ffffff' : colors.primary} />
                    ) : (
                      <Bookmark
                        size={17}
                        color={isSaved ? '#ffffff' : colors.textSecondary}
                        fill={isSaved ? '#ffffff' : 'transparent'}
                      />
                    )}
                  </TouchableOpacity>
                </View>

                <Pressable
                  onPress={onFlip}
                  style={{
                    flex: 1,
                    alignItems: 'center',
                    justifyContent: 'center',
                    paddingVertical: 14,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 26,
                      fontWeight: '900',
                      color: colors.primary,
                      textAlign: 'center',
                      lineHeight: 34,
                    }}
                  >
                    {prompt.meaning_vi || (isEn ? 'Meaning unavailable' : 'Đang cập nhật nghĩa')}
                  </Text>

                  <View className="flex-row items-center gap-2 mt-3">
                    <Text className="text-base font-extrabold text-textPrimary">{prompt.word}</Text>
                    {cleanIpa ? (
                      <Text className="text-xs font-mono text-textTertiary">/{cleanIpa}/</Text>
                    ) : null}
                    <TouchableOpacity
                      onPress={() => onPlayAudio('us')}
                      activeOpacity={0.78}
                      className="w-8 h-8 rounded-full bg-primarySoft border border-primary/25 items-center justify-center"
                    >
                      <Volume2 size={14} color={colors.primary} />
                    </TouchableOpacity>
                  </View>

                  {firstExample?.e ? (
                    <View className="mt-5 w-full bg-surface border border-border rounded-2xl px-4 py-3.5">
                      <Text className="text-[12.5px] italic font-medium text-textPrimary text-center leading-5">
                        "{firstExample.e}"
                      </Text>
                      {firstExample.v ? (
                        <Text className="text-[11.5px] text-textSecondary text-center mt-1.5 leading-4">
                          {firstExample.v}
                        </Text>
                      ) : null}
                    </View>
                  ) : null}
                </Pressable>

                <TouchableOpacity
                  onPress={onFlip}
                  activeOpacity={0.78}
                  className="flex-row items-center justify-center gap-2 py-2.5 px-4 rounded-2xl bg-surface border border-border/70"
                >
                  <RotateCcw size={13} color={colors.textSecondary} />
                  <Text className="text-xs font-bold text-textSecondary">
                    {isEn ? 'Flip back to front' : 'Chạm để lật lại mặt trước'}
                  </Text>
                </TouchableOpacity>
              </Animated.View>
            </View>
          </Animated.View>
          </GestureDetector>
        </View>
      </View>

      <View
        style={{
          backgroundColor: colors.surface,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          paddingHorizontal: 18,
          paddingTop: 14,
          paddingBottom: Math.max(bottomInset, 16),
          shadowColor: '#000000',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: isDark ? 0.25 : 0.05,
          shadowRadius: 12,
          elevation: 8,
        }}
      >
        {!feedback ? (
          <Animated.View entering={FadeInUp.duration(200)} className="gap-2">
            {[FLASHCARD_RATING_OPTIONS.slice(0, 2), FLASHCARD_RATING_OPTIONS.slice(2, 4)].map(
              (row, rowIdx) => (
                <View key={rowIdx} className="flex-row gap-2.5">
                  {row.map((opt) => {
                    const palette =
                      opt.key === 'again'
                        ? {
                            bg: isDark ? 'rgba(244, 63, 94, 0.14)' : '#FFF1F2',
                            border: isDark ? 'rgba(244, 63, 94, 0.42)' : '#FECDD3',
                            text: isDark ? '#FDA4AF' : '#BE123C',
                            sub: isDark ? '#FB7185' : '#E11D48',
                          }
                        : opt.key === 'hard'
                          ? {
                              bg: isDark ? 'rgba(245, 158, 11, 0.14)' : '#FFFBEB',
                              border: isDark ? 'rgba(245, 158, 11, 0.4)' : '#FDE68A',
                              text: isDark ? '#FCD34D' : '#B45309',
                              sub: isDark ? '#FBBF24' : '#D97706',
                            }
                          : opt.key === 'good'
                            ? {
                                bg: isDark ? 'rgba(59, 130, 246, 0.14)' : '#EFF6FF',
                                border: isDark ? 'rgba(59, 130, 246, 0.42)' : '#BFDBFE',
                                text: isDark ? '#93C5FD' : '#1D4ED8',
                                sub: isDark ? '#60A5FA' : '#2563EB',
                              }
                            : {
                                bg: isDark ? 'rgba(16, 185, 129, 0.16)' : '#ECFDF5',
                                border: isDark ? 'rgba(16, 185, 129, 0.45)' : '#A7F3D0',
                                text: isDark ? '#6EE7B7' : '#047857',
                                sub: isDark ? '#34D399' : '#059669',
                              }
                    return (
                      <SpringActionButton
                        key={opt.key}
                        label={isEn ? opt.labelEn : opt.labelVi}
                        subLabel={isEn ? opt.hintEn : opt.hintVi}
                        backgroundColor={palette.bg}
                        borderColor={palette.border}
                        textColor={palette.text}
                        subTextColor={palette.sub}
                        disabled={isSubmitting || isLoadingNext}
                        onPress={() => handleButtonRating(opt.key)}
                      />
                    )
                  })}
                </View>
              ),
            )}

            <TouchableOpacity
              onPress={() => handleButtonRating('master')}
              disabled={isSubmitting || isLoadingNext}
              activeOpacity={0.82}
              style={{
                backgroundColor: isDark ? 'rgba(16, 185, 129, 0.12)' : '#F0FDF4',
                borderColor: isDark ? 'rgba(16, 185, 129, 0.35)' : '#BBF7D0',
                borderWidth: 1,
                borderRadius: 14,
                paddingVertical: 10,
                paddingHorizontal: 14,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: isSubmitting || isLoadingNext ? 0.55 : 1,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '800',
                  color: isDark ? '#6EE7B7' : '#15803D',
                }}
              >
                {isEn
                  ? 'Mastered (Exclude from future review)'
                  : 'Thành thạo (Đánh dấu đã thuộc hẳn)'}
              </Text>
            </TouchableOpacity>
          </Animated.View>
        ) : (
          <Animated.View entering={FadeInUp.duration(220)} className="gap-3">
            <View
              className={`flex-row items-center gap-3 p-3.5 rounded-2xl border ${
                feedback.is_correct
                  ? 'bg-successSoft border-success/30'
                  : 'bg-primarySoft border-primary/30'
              }`}
            >
              <View
                className={`w-9 h-9 rounded-xl items-center justify-center ${
                  feedback.is_correct ? 'bg-success' : 'bg-primary'
                }`}
              >
                {feedback.is_correct ? (
                  <Check size={18} color="#ffffff" strokeWidth={2.6} />
                ) : (
                  <RotateCcw size={16} color="#ffffff" strokeWidth={2.4} />
                )}
              </View>
              <View className="flex-1">
                <Text className="text-xs font-black text-textPrimary">
                  {feedback.is_correct
                    ? isEn
                      ? 'Great job! Progress saved'
                      : 'Tuyệt vời! Đã ghi nhận thuộc từ'
                    : isEn
                      ? 'Scheduled for review at the end'
                      : 'Sẽ ôn lại thẻ này ở cuối phiên'}
                </Text>
                {feedback.message ? (
                  <Text className="text-[11px] text-textSecondary mt-0.5" numberOfLines={2}>
                    {feedback.message}
                  </Text>
                ) : null}
              </View>
            </View>

            <TouchableOpacity
              onPress={onContinue}
              disabled={isLoadingNext}
              activeOpacity={0.86}
              style={{
                backgroundColor: colors.primary,
                paddingVertical: 15,
                borderRadius: 18,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                shadowColor: colors.primary,
                shadowOffset: { width: 0, height: 5 },
                shadowOpacity: 0.28,
                shadowRadius: 10,
                elevation: 4,
              }}
            >
              <Text className="text-sm font-black text-white tracking-wide">
                {isEn ? 'Next Card' : 'Thẻ tiếp theo'}
              </Text>
              <ArrowRight size={16} color="#ffffff" strokeWidth={2.5} />
            </TouchableOpacity>
          </Animated.View>
        )}
      </View>
    </View>
  )
})
