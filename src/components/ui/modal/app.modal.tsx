// Component Modal trung tâm dùng chung chạy trên UI thread Reanimated hỗ trợ bàn phím và Dark Mode
import type React from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  type ScrollViewInstance,
  type ViewInstance,
  StyleSheet,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
  TextInput,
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

export interface AppModalProps {
  visible: boolean
  onClose: () => void
  title?: string
  subtitle?: string
  icon?: React.ReactNode
  children: React.ReactNode
  footer?: React.ReactNode
  showCloseButton?: boolean
  closeOnBackdropPress?: boolean
  maxWidth?: number
  maxHeightRatio?: number
  scrollable?: boolean
}

export function AppModal({
  visible,
  onClose,
  title,
  subtitle,
  icon,
  children,
  footer,
  showCloseButton = true,
  closeOnBackdropPress = true,
  maxWidth = 420,
  maxHeightRatio = 0.85,
  scrollable = true,
}: AppModalProps) {
  const { height: screenHeight } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const { colors } = useTheme()
  const reducedMotion = useMotionReduced()
  const [isAnimatingOut, setIsAnimatingOut] = useState(false)
  const modalVisible = visible || isAnimatingOut

  const opacity = useSharedValue(0)
  const scale = useSharedValue(0.94)
  const translateY = useSharedValue(14)

  const [keyboardHeight, setKeyboardHeight] = useState(0)
  const scrollRef = useRef<ScrollViewInstance>(null)
  const contentRef = useRef<ViewInstance>(null)

  // iOS: KeyboardAvoidingView chỉ đẩy khung lên, không thu nhỏ -> modal cao bị tràn khỏi mép trên
  // và ô đang nhập bị bàn phím/footer che. Giới hạn chiều cao theo vùng còn lại phía trên bàn phím.
  const keyboardOffset = Platform.OS === 'ios' ? keyboardHeight : 0
  const availableHeight =
    screenHeight - insets.top - (keyboardOffset > 0 ? keyboardOffset : insets.bottom) - 32
  const maxModalHeight = Math.max(
    220,
    Math.min(
      Math.round((screenHeight - insets.top - insets.bottom) * maxHeightRatio),
      680,
      availableHeight,
    ),
  )

  const scrollFocusedInputIntoView = useCallback(() => {
    const input = TextInput.State.currentlyFocusedInput()
    const content = contentRef.current
    if (!input || !content || !scrollRef.current) return
    input.measureLayout(
      content,
      (_x, y) => {
        scrollRef.current?.scrollTo({ y: Math.max(0, y - 72), animated: true })
      },
      () => undefined,
    )
  }, [])

  useEffect(() => {
    if (!visible) return
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow'
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide'
    let scrollTimer: ReturnType<typeof setTimeout> | null = null
    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates.height)
      if (scrollTimer) clearTimeout(scrollTimer)
      // Chờ modal co lại theo chiều cao mới rồi mới cuộn tới ô đang nhập
      scrollTimer = setTimeout(scrollFocusedInputIntoView, Platform.OS === 'ios' ? 280 : 80)
    })
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardHeight(0))
    return () => {
      showSub.remove()
      hideSub.remove()
      if (scrollTimer) clearTimeout(scrollTimer)
      setKeyboardHeight(0)
    }
  }, [visible, scrollFocusedInputIntoView])

  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const wasVisibleRef = useRef(false)

  const finishClose = useCallback((shouldNotify: boolean) => {
    setIsAnimatingOut(false)
    if (shouldNotify) {
      onCloseRef.current()
    }
  }, [])

  useEffect(() => {
    if (visible) {
      if (wasVisibleRef.current) return
      wasVisibleRef.current = true
      if (reducedMotion) {
        opacity.set(1)
        scale.set(1)
        translateY.set(0)
        return
      }
      opacity.set(0)
      scale.set(0.94)
      translateY.set(14)
      opacity.set(
        withTiming(1, {
          duration: MOTION_DURATION.normal,
          easing: MOTION_EASING.enter,
        }),
      )
      scale.set(withSpring(1, MOTION_SPRING.gentle))
      translateY.set(withSpring(0, MOTION_SPRING.gentle))
    } else {
      wasVisibleRef.current = false
      if (isAnimatingOut) {
        if (reducedMotion) {
          opacity.set(0)
          runOnJS(finishClose)(false)
          return
        }
        scale.set(
          withTiming(0.95, {
            duration: MOTION_DURATION.fast,
            easing: MOTION_EASING.exit,
          }),
        )
        opacity.set(
          withTiming(
            0,
            {
              duration: MOTION_DURATION.fast,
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
    }
  }, [visible, isAnimatingOut, reducedMotion, opacity, scale, translateY, finishClose])

  const handleDismiss = () => {
    if (reducedMotion) {
      opacity.set(0)
      finishClose(true)
      return
    }
    setIsAnimatingOut(true)
    scale.set(
      withTiming(0.95, {
        duration: MOTION_DURATION.fast,
        easing: MOTION_EASING.exit,
      }),
    )
    opacity.set(
      withTiming(
        0,
        {
          duration: MOTION_DURATION.fast,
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
    opacity: opacity.value,
  }))

  const cardStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }, { translateY: translateY.value }],
  }))

  if (!modalVisible) return null

  return (
    <Modal
      visible={modalVisible}
      transparent statusBarTranslucent
      animationType="none"
      onRequestClose={handleDismiss}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 justify-center items-center p-4"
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

        <Animated.View
          className="w-full bg-surface rounded-3xl border border-border shadow-2xl overflow-hidden flex-col"
          style={[{ maxWidth, maxHeight: maxModalHeight }, cardStyle]}
        >
          {title || showCloseButton ? (
            <View className="flex-row items-center justify-between px-5 py-4 border-b border-borderLight bg-surface">
              <View className="flex-row items-center gap-2.5 flex-1 pr-2">
                {icon ? (
                  <View className="w-8 h-8 rounded-xl bg-primarySoft items-center justify-center border border-primary/20">
                    {icon}
                  </View>
                ) : null}
                <View className="flex-1">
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
              </View>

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
          ) : null}

          {scrollable ? (
            <ScrollView
              ref={scrollRef}
              style={{ flexGrow: 0, flexShrink: 1 }}
              contentContainerStyle={{ padding: 18 }}
              showsVerticalScrollIndicator={false}
              bounces={false}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="interactive"
            >
              <View ref={contentRef} collapsable={false}>
                {children}
              </View>
            </ScrollView>
          ) : (
            <View className="p-4 flex-shrink">{children}</View>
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
