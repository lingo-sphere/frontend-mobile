// Component Bottom Sheet dùng chung trượt từ đáy màn hình với thanh kéo và hiệu ứng chuyển động mượt mà
import React, { useState, useEffect, useRef } from 'react'
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  Animated,
  Easing,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  useWindowDimensions,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { X } from 'lucide-react-native'
import { theme } from '@/styles/theme'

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
  const [internalVisible, setInternalVisible] = useState(visible)
  const [keyboardHeight, setKeyboardHeight] = useState(0)

  const fadeAnim = useRef(new Animated.Value(0)).current
  const translateYAnim = useRef(new Animated.Value(screenHeight)).current
  const prevVisibleRef = useRef(visible)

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

  const maxAvailableHeight = Math.max(
    screenHeight - insets.top - (Platform.OS === 'ios' ? keyboardHeight : 0) - 20,
    180
  )
  const maxSheetHeight = Math.min(
    Math.round(screenHeight * maxHeightRatio),
    maxAvailableHeight
  )
  const targetSheetHeight = heightRatio ? Math.round(screenHeight * heightRatio) : undefined
  const sheetHeight = targetSheetHeight
    ? Math.min(targetSheetHeight, maxAvailableHeight)
    : undefined

  const handleDismiss = (callback?: () => void) => {
    Keyboard.dismiss()
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 180,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateYAnim, {
        toValue: screenHeight,
        duration: 220,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      setInternalVisible(false)
      onClose()
      callback?.()
    })
  }

  useEffect(() => {
    if (visible && !prevVisibleRef.current) {
      setInternalVisible(true)
      fadeAnim.setValue(0)
      translateYAnim.setValue(screenHeight)

      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(translateYAnim, {
          toValue: 0,
          friction: 8.5,
          tension: 65,
          useNativeDriver: true,
        }),
      ]).start()
    } else if (!visible && prevVisibleRef.current) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 160,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(translateYAnim, {
          toValue: screenHeight,
          duration: 200,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(() => {
        setInternalVisible(false)
      })
    }
    prevVisibleRef.current = visible
  }, [visible])

  if (!internalVisible && !visible) return null

  return (
    <Modal
      visible={internalVisible}
      transparent
      animationType="none"
      onRequestClose={() => handleDismiss()}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: 'rgba(0, 0, 0, 0.65)',
            opacity: fadeAnim,
          },
        ]}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={closeOnBackdropPress ? () => handleDismiss() : undefined}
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
          style={{
            maxHeight: maxSheetHeight,
            ...(sheetHeight ? { height: sheetHeight } : {}),
            paddingBottom: keyboardHeight > 0 ? 8 : insets.bottom + 8,
            transform: [{ translateY: translateYAnim }],
          }}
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
                    onPress={() => handleDismiss()}
                    className="w-8 h-8 rounded-full bg-surfaceSubtle items-center justify-center border border-border"
                    activeOpacity={0.7}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <X size={15} color={theme.colors.textSecondary} />
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          ) : null}

          {scrollable ? (
            <ScrollView
              style={{ flexGrow: 0, flexShrink: 1 }}
              contentContainerStyle={{
                padding: 18,
              }}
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
