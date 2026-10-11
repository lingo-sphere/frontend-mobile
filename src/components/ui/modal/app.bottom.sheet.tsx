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
  scrollable = true,
}: AppBottomSheetProps) {
  const { height: screenHeight } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const [internalVisible, setInternalVisible] = useState(visible)

  const fadeAnim = useRef(new Animated.Value(0)).current
  const translateYAnim = useRef(new Animated.Value(screenHeight)).current

  const maxSheetHeight = Math.round(screenHeight * maxHeightRatio)

  const handleDismiss = (callback?: () => void) => {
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
    if (visible) {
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
    } else if (internalVisible) {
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
  }, [visible, screenHeight])

  if (!internalVisible && !visible) return null

  return (
    <Modal
      visible={internalVisible}
      transparent
      animationType="none"
      onRequestClose={() => handleDismiss()}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 justify-end"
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

        <Animated.View
          className="w-full bg-surface rounded-t-[32px] border-t border-border shadow-2xl overflow-hidden flex-col"
          style={{
            maxHeight: maxSheetHeight,
            paddingBottom: insets.bottom + 8,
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
