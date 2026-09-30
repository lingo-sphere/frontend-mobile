// Component Modal trung tâm dùng chung với hiệu ứng chuyển động mượt mà và hỗ trợ bàn phím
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
  const [internalVisible, setInternalVisible] = useState(visible)

  const fadeAnim = useRef(new Animated.Value(0)).current
  const scaleAnim = useRef(new Animated.Value(0.92)).current
  const translateYAnim = useRef(new Animated.Value(15)).current

  const maxModalHeight = Math.min(
    Math.round((screenHeight - insets.top - insets.bottom) * maxHeightRatio),
    680
  )

  const handleDismiss = (callback?: () => void) => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 170,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 0.94,
        duration: 170,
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
      scaleAnim.setValue(0.92)
      translateYAnim.setValue(15)

      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 220,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 8,
          tension: 70,
          useNativeDriver: true,
        }),
        Animated.spring(translateYAnim, {
          toValue: 0,
          friction: 8,
          tension: 70,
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
        Animated.timing(scaleAnim, {
          toValue: 0.94,
          duration: 160,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setInternalVisible(false)
      })
    }
  }, [visible])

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
        className="flex-1 justify-center items-center p-4"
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
          className="w-full bg-surface rounded-3xl border border-border shadow-2xl overflow-hidden flex-col"
          style={{
            maxWidth,
            maxHeight: maxModalHeight,
            opacity: fadeAnim,
            transform: [
              { scale: scaleAnim },
              { translateY: translateYAnim },
            ],
          }}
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
                      className="text-[11px] font-medium text-textTertiary"
                      numberOfLines={1}
                    >
                      {subtitle}
                    </Text>
                  ) : null}
                </View>
              </View>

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
