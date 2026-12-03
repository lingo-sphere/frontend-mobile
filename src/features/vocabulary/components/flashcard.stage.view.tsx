// Giao diện thẻ học Flashcard 3D toàn khung với hiệu ứng lật mượt 60fps, xếp chồng thẻ và thanh thao tác cố định phía dưới
import { useEffect } from 'react'
import { View, Text, TouchableOpacity, Pressable, ActivityIndicator } from 'react-native'
import Animated, {
  Easing,
  FadeIn,
  FadeInUp,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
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
  Sparkles,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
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
  onSubmitRating: (rating: 'NO' | 'YES') => void
  onContinue: () => void
}

interface SpringActionButtonProps {
  label: string
  subLabel: string
  icon: React.ReactNode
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
  icon,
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
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {icon}
          <Text style={{ fontSize: 14, fontWeight: '900', color: textColor }}>{label}</Text>
        </View>
        <Text style={{ fontSize: 10.5, fontWeight: '600', color: subTextColor, marginTop: 2 }}>
          {subLabel}
        </Text>
      </Pressable>
    </Animated.View>
  )
}

export function FlashcardStageView({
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
  const cardEnterX = useSharedValue(0)
  const cardEnterScale = useSharedValue(1)
  const cardEnterOpacity = useSharedValue(1)

  useEffect(() => {
    flipProgress.set(
      withSpring(isFlipped ? 180 : 0, {
        damping: 18,
        stiffness: 155,
        mass: 0.9,
      }),
    )
  }, [isFlipped, flipProgress])

  useEffect(() => {
    flipProgress.set(0)
    cardEnterX.set(
      withSequence(
        withTiming(34, { duration: 1 }),
        withSpring(0, { damping: 18, stiffness: 180, mass: 0.85 }),
      ),
    )
    cardEnterScale.set(
      withSequence(
        withTiming(0.94, { duration: 1 }),
        withSpring(1, { damping: 17, stiffness: 180 }),
      ),
    )
    cardEnterOpacity.set(
      withSequence(
        withTiming(0.2, { duration: 1 }),
        withTiming(1, { duration: 240, easing: Easing.out(Easing.cubic) }),
      ),
    )
  }, [cardKey, flipProgress, cardEnterX, cardEnterScale, cardEnterOpacity])

  const cardContainerStyle = useAnimatedStyle(() => ({
    opacity: cardEnterOpacity.value,
    transform: [
      { translateX: cardEnterX.value },
      { scale: cardEnterScale.value },
    ],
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
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 10,
              left: 11,
              right: 11,
              bottom: -7,
              borderRadius: 30,
              backgroundColor: isDark ? 'rgba(19, 31, 55, 0.85)' : 'rgba(238, 242, 255, 0.85)',
              borderWidth: 1,
              borderColor: isDark ? 'rgba(99, 102, 241, 0.2)' : 'rgba(43, 53, 206, 0.14)',
            }}
          />

          <Animated.View style={[{ flex: 1 }, cardContainerStyle]}>
            <View style={{ flex: 1, position: 'relative' }}>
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
                  <View className="flex-row items-center gap-2">
                    <View className="px-3 py-1 rounded-xl bg-primarySoft border border-primary/20">
                      <Text className="text-[11px] font-black text-primary uppercase tracking-wider">
                        {posLabel}
                      </Text>
                    </View>
                    <View className="px-2.5 py-1 rounded-xl bg-surfaceSubtle border border-border/70">
                      <Text className="text-[10.5px] font-bold text-textTertiary">
                        {isEn ? 'Front' : 'Mặt trước'}
                      </Text>
                    </View>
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

                  {prompt.ipa ? (
                    <View className="mt-2.5 px-3.5 py-1 rounded-full bg-surfaceSubtle border border-border/70">
                      <Text className="text-sm font-mono font-semibold text-textSecondary">
                        /{prompt.ipa}/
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
                  <View className="flex-row items-center gap-2">
                    <View className="px-3 py-1 rounded-xl bg-primary items-center justify-center">
                      <Text className="text-[10.5px] font-black text-white uppercase tracking-wider">
                        {isEn ? 'Meaning' : 'Giải nghĩa'}
                      </Text>
                    </View>
                    <View className="px-2.5 py-1 rounded-xl bg-surface border border-border/70">
                      <Text className="text-[10.5px] font-extrabold text-textSecondary uppercase">
                        {posLabel}
                      </Text>
                    </View>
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
                  <View className="w-11 h-11 rounded-2xl bg-primarySoft border border-primary/20 items-center justify-center mb-3">
                    <Sparkles size={20} color={colors.primary} />
                  </View>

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
                    {prompt.ipa ? (
                      <Text className="text-xs font-mono text-textTertiary">/{prompt.ipa}/</Text>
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

              {isLoadingNext ? (
                <Animated.View
                  entering={FadeIn.duration(150)}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    borderRadius: 30,
                    backgroundColor: isDark ? 'rgba(2, 6, 23, 0.55)' : 'rgba(255, 255, 255, 0.65)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ActivityIndicator size="large" color={colors.primary} />
                </Animated.View>
              ) : null}
            </View>
          </Animated.View>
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
          <Animated.View entering={FadeInUp.duration(200)} className="gap-2.5">
            <View className="flex-row gap-3">
              <SpringActionButton
                label={isEn ? 'Review Later' : 'Chưa thuộc'}
                subLabel={isEn ? 'Show again soon' : 'Ôn lại cuối phiên'}
                icon={<RotateCcw size={15} color={colors.error} strokeWidth={2.4} />}
                backgroundColor={isDark ? 'rgba(244, 63, 94, 0.14)' : '#FFF1F2'}
                borderColor={isDark ? 'rgba(244, 63, 94, 0.42)' : '#FECDD3'}
                textColor={isDark ? '#FDA4AF' : '#BE123C'}
                subTextColor={isDark ? '#FB7185' : '#E11D48'}
                disabled={isSubmitting || isLoadingNext}
                onPress={() => onSubmitRating('NO')}
              />

              <SpringActionButton
                label={isEn ? 'Mastered' : 'Đã thuộc'}
                subLabel={isEn ? 'Got it right' : 'Đã ghi nhớ tốt'}
                icon={<Check size={16} color={colors.success} strokeWidth={2.6} />}
                backgroundColor={isDark ? 'rgba(16, 185, 129, 0.16)' : '#ECFDF5'}
                borderColor={isDark ? 'rgba(16, 185, 129, 0.45)' : '#A7F3D0'}
                textColor={isDark ? '#6EE7B7' : '#047857'}
                subTextColor={isDark ? '#34D399' : '#059669'}
                disabled={isSubmitting || isLoadingNext}
                onPress={() => onSubmitRating('YES')}
              />
            </View>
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
}
