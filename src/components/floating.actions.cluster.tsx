// Nút nổi Trợ lý AI gọn nhẹ chạy hoàn toàn trên UI thread với Reanimated + Gesture Handler, hỗ trợ kéo hít mép và ẩn tạm thời
import { useEffect, useState } from 'react'
import { Platform, Pressable, StyleSheet, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import { useTranslation } from 'react-i18next'
import { Sparkles, X } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { AiChatBottomSheet } from '@/features/ai-learning/components/ai.chat.bottom.sheet'
import { useFloatingActionsStore } from '@/stores/floating.actions.store'

const BUTTON_SIZE = 46
const EDGE_MARGIN = 14

export function FloatingActionsCluster() {
  const { t } = useTranslation()
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const { width: screenWidth, height: screenHeight } = useWindowDimensions()

  const [isAiSheetVisible, setIsAiSheetVisible] = useState(false)
  const [isSnappedLeft, setIsSnappedLeft] = useState(false)

  const isAiVisible = useFloatingActionsStore((state) => state.isAiVisible)
  const hideAi = useFloatingActionsStore((state) => state.hideAi)

  const bottomNavHeight = (Platform.OS === 'ios' ? 84 : 68) + 20
  const minY = insets.top + 16
  const maxY = Math.max(minY, screenHeight - bottomNavHeight - BUTTON_SIZE)
  const defaultX = Math.max(EDGE_MARGIN, screenWidth - BUTTON_SIZE - EDGE_MARGIN)
  const defaultY = maxY

  const translateX = useSharedValue(defaultX)
  const translateY = useSharedValue(defaultY)
  const startX = useSharedValue(defaultX)
  const startY = useSharedValue(defaultY)
  const pressScale = useSharedValue(1)

  useEffect(() => {
    const clampedX = translateX.value < screenWidth / 2
      ? EDGE_MARGIN
      : Math.max(EDGE_MARGIN, screenWidth - BUTTON_SIZE - EDGE_MARGIN)
    const clampedY = Math.min(Math.max(translateY.value, minY), maxY)
    translateX.value = clampedX
    translateY.value = clampedY
  }, [screenWidth, minY, maxY, translateX, translateY])

  const openSheet = () => {
    setIsAiSheetVisible(true)
  }

  const panGesture = Gesture.Pan()
    .minDistance(6)
    .onStart(() => {
      startX.value = translateX.value
      startY.value = translateY.value
      pressScale.value = withTiming(1.04, { duration: 110 })
    })
    .onUpdate((event) => {
      translateX.value = startX.value + event.translationX
      translateY.value = startY.value + event.translationY
    })
    .onEnd((event) => {
      pressScale.value = withTiming(1, { duration: 120 })
      const projectedX = translateX.value + event.velocityX * 0.08
      const snapLeft = projectedX + BUTTON_SIZE / 2 < screenWidth / 2
      const targetX = snapLeft
        ? EDGE_MARGIN
        : Math.max(EDGE_MARGIN, screenWidth - BUTTON_SIZE - EDGE_MARGIN)
      const targetY = Math.min(Math.max(translateY.value, minY), maxY)

      translateX.value = withSpring(targetX, { duration: 360, dampingRatio: 0.85 })
      translateY.value = withSpring(targetY, { duration: 360, dampingRatio: 0.85 })
      runOnJS(setIsSnappedLeft)(snapLeft)
    })
    .onFinalize(() => {
      pressScale.value = withTiming(1, { duration: 120 })
    })

  const tapGesture = Gesture.Tap()
    .maxDuration(250)
    .onBegin(() => {
      pressScale.value = withTiming(0.96, { duration: 90 })
    })
    .onFinalize(() => {
      pressScale.value = withTiming(1, { duration: 120 })
    })
    .onEnd((_e, success) => {
      if (success) {
        runOnJS(openSheet)()
      }
    })

  const composedGesture = Gesture.Exclusive(panGesture, tapGesture)

  const animatedWrapperStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: pressScale.value },
    ],
  }))

  return (
    <>
      <AiChatBottomSheet
        visible={isAiSheetVisible}
        onClose={() => setIsAiSheetVisible(false)}
      />

      {isAiVisible ? (
        <Animated.View style={[styles.buttonWrapper, animatedWrapperStyle]}>
          <GestureDetector gesture={composedGesture}>
            <Animated.View
              accessible
              accessibilityRole="button"
              accessibilityLabel={t('aiScreen.tutorTitle')}
              style={[
                styles.button,
                {
                  backgroundColor: colors.primary,
                  borderColor: 'rgba(255, 255, 255, 0.35)',
                  shadowColor: colors.primary,
                },
              ]}
            >
              <Sparkles size={19} color="#ffffff" strokeWidth={2.2} />
            </Animated.View>
          </GestureDetector>

          <Pressable
            onPress={hideAi}
            style={[
              styles.closeBadge,
              isSnappedLeft ? styles.closeBadgeRight : styles.closeBadgeLeft,
            ]}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
          >
            <X size={10} color="#ffffff" strokeWidth={2.5} />
          </Pressable>
        </Animated.View>
      ) : null}
    </>
  )
}

const styles = StyleSheet.create({
  buttonWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    zIndex: 99,
    elevation: 8,
  },
  button: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 6,
  },
  closeBadge: {
    position: 'absolute',
    top: -4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#ffffff',
    zIndex: 100,
  },
  closeBadgeLeft: {
    left: -4,
  },
  closeBadgeRight: {
    right: -4,
  },
})
