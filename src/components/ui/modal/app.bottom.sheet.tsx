// Component Bottom Sheet dùng chung trượt từ đáy màn hình chạy trên UI thread Reanimated và tương thích Dark Mode
import type React from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  useWindowDimensions,
} from 'react-native'
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { X } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import {
  MOTION_DURATION,
  MOTION_EASING,
  MOTION_SPRING,
  useMotionReduced,
} from '@/components/ui/motion/motion.tokens'

export interface AppBottomSheetProps {
  visible: boolean
  onClose: () => void
  title?: string
  subtitle?: string
  headerRight?: React.ReactNode
  children: React.ReactNode
  footer?: React.ReactNode
  showCloseButton?: boolean
  closeOnBackdropPress?: boolean
  maxHeightRatio?: number
  heightRatio?: number
  scrollable?: boolean
}

export function AppBottomSheet({
  visible,
  onClose,
  title,
  subtitle,
  headerRight,
  children,
  footer,
  showCloseButton = true,
  closeOnBackdropPress = true,
  maxHeightRatio = 0.8,
  heightRatio,
  scrollable = true,
}: AppBottomSheetProps) {
  const { height: screenHeight } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const { colors } = useTheme()
  const reducedMotion = useMotionReduced()

  const [isAnimatingOut, setIsAnimatingOut] = useState(false)
  const [keyboardHeight, setKeyboardHeight] = useState(0)
  const closingRef = useRef(false)
  const onCloseRef = useRef(onClose)
  const modalVisible = visible || isAnimatingOut

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  const backdropOpacity = useSharedValue(0)
  const translateY = useSharedValue(screenHeight)

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow'
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide'

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates.height)
    })
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0)
    })

    return () => {
      showSub.remove()
      hideSub.remove()
    }
  }, [])

  const finishClose = useCallback(
    (shouldNotify: boolean) => {
      if (shouldNotify) {
        onCloseRef.current()
      }
      closingRef.current = false
      setIsAnimatingOut(false)
    },
    [],
  )

  useEffect(() => {
    if (visible) {
      if (closingRef.current) return
      if (reducedMotion) {
        backdropOpacity.set(1)
        translateY.set(0)
        return
      }
      backdropOpacity.set(0)
      translateY.set(screenHeight)
      backdropOpacity.set(
        withTiming(1, {
          duration: MOTION_DURATION.normal,
          easing: MOTION_EASING.enter,
        }),
      )
      translateY.set(withSpring(0, MOTION_SPRING.sheet))
    } else if (isAnimatingOut) {
      if (reducedMotion) {
        backdropOpacity.set(0)
        translateY.set(screenHeight)
        runOnJS(finishClose)(false)
        return
      }
      backdropOpacity.set(
        withTiming(0, {
          duration: MOTION_DURATION.fast,
          easing: MOTION_EASING.exit,
        }),
      )
      translateY.set(
        withTiming(
          screenHeight,
          {
            duration: MOTION_DURATION.normal,
            easing: MOTION_EASING.exit,
          },
          (finished) => {
            if (finished) {
              runOnJS(finishClose)(false)
            }
          },
        ),
      )
    }
  }, [visible, isAnimatingOut, reducedMotion, screenHeight, backdropOpacity, translateY, finishClose])

  const handleDismiss = () => {
    if (closingRef.current) return
    closingRef.current = true
    Keyboard.dismiss()
    if (reducedMotion) {
      backdropOpacity.set(0)
      translateY.set(screenHeight)
      finishClose(true)
      return
    }
    setIsAnimatingOut(true)
    backdropOpacity.set(
      withTiming(0, {
        duration: MOTION_DURATION.fast,
        easing: MOTION_EASING.exit,
      }),
    )
    translateY.set(
      withTiming(
        screenHeight,
        {
          duration: MOTION_DURATION.normal,
          easing: MOTION_EASING.exit,
        },
        (finished) => {
          if (finished) {
            runOnJS(finishClose)(true)
          }
        },
      ),
    )
  }

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }))

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }))

  const maxAvailableHeight = Math.max(
    screenHeight - insets.top - (Platform.OS === 'ios' ? keyboardHeight : 0) - 20,
    180,
  )
  const maxSheetHeight = Math.min(
    Math.round(screenHeight * maxHeightRatio),
    maxAvailableHeight,
  )
  const targetSheetHeight = heightRatio ? Math.round(screenHeight * heightRatio) : undefined
  const sheetHeight = targetSheetHeight
    ? Math.min(targetSheetHeight, maxAvailableHeight)
    : undefined

  if (!modalVisible) return null

  return (
    <Modal
      visible={modalVisible}
      transparent statusBarTranslucent
      animationType="none"
      onRequestClose={handleDismiss}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: 'rgba(0, 0, 0, 0.62)' },
          backdropStyle,
        ]}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={closeOnBackdropPress ? handleDismiss : undefined}
          className="flex-1"
        />
      </Animated.View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 justify-end"
        pointerEvents="box-none"
      >
        <Animated.View
          className="w-full bg-surface rounded-t-[32px] border-t border-border shadow-2xl overflow-hidden flex-col"
          style={[
            {
              maxHeight: maxSheetHeight,
              ...(sheetHeight ? { height: sheetHeight } : {}),
              paddingBottom: keyboardHeight > 0 ? 8 : insets.bottom + 8,
            },
            sheetStyle,
          ]}
        >
          <View className="items-center pt-2.5 pb-1">
            <View className="w-12 h-1.5 rounded-full bg-border" />
          </View>

          {title || showCloseButton ? (
            <View className="flex-row items-center justify-between px-5 py-3 border-b border-borderLight bg-surface">
              <View className="flex-1 pr-2">
                {title ? (
                  <Text
                    className="text-base font-black text-textPrimary"
                    numberOfLines={1}
                  >
                    {title}
                  </Text>
                ) : null}
                {subtitle ? (
                  <Text
                    className="text-[11px] font-medium text-textTertiary mt-0.5"
                    numberOfLines={1}
                  >
                    {subtitle}
                  </Text>
                ) : null}
              </View>

              <View className="flex-row items-center gap-2">
                {headerRight}
                {showCloseButton ? (
                  <TouchableOpacity
                    onPress={handleDismiss}
                    className="w-8 h-8 rounded-full bg-surfaceSubtle items-center justify-center border border-border"
                    activeOpacity={0.7}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <X size={15} color={colors.textSecondary} />
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          ) : null}

          {scrollable ? (
            <ScrollView
              style={{ flexGrow: 0, flexShrink: 1 }}
              contentContainerStyle={{ padding: 18 }}
              showsVerticalScrollIndicator={false}
              bounces={false}
              keyboardShouldPersistTaps="handled"
            >
              {children}
            </ScrollView>
          ) : (
            <View className="flex-1 flex-col overflow-hidden">{children}</View>
          )}

          {footer ? (
            <View className="px-5 py-3 border-t border-borderLight bg-surfaceSubtle/50">
              {footer}
            </View>
          ) : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  )
}
