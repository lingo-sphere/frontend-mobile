// Nút bấm giỏ hàng có hiệu ứng đàn hồi, vòng tỏa sáng và truyền tọa độ để kích hoạt hiệu ứng khóa học nhảy vào giỏ
import { type RefObject, useEffect, useRef, useState } from 'react'
import { TouchableOpacity, Text, View, type ViewInstance, StyleSheet, type StyleProp, type ViewStyle } from 'react-native'
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import { ShoppingCart, Check, Plus } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'

interface AnimatedCartButtonProps {
  onPress: (sourceRef: RefObject<ViewInstance | null>) => unknown | Promise<unknown>
  isInCart?: boolean
  variant?: 'icon' | 'pill'
  size?: number
  buttonSize?: number
  label?: string
  successLabel?: string
  style?: StyleProp<ViewStyle>
  disabled?: boolean
}

export function AnimatedCartButton({
  onPress,
  isInCart = false,
  variant = 'icon',
  size = 18,
  buttonSize = 40,
  label = '',
  successLabel = '',
  style,
  disabled = false,
}: AnimatedCartButtonProps) {
  const { t } = useTranslation()
  const measureRef = useRef<ViewInstance>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const scale = useSharedValue(1)
  const burstProgress = useSharedValue(0)
  const [isSuccess, setIsSuccess] = useState(false)
  const [isBusy, setIsBusy] = useState(false)

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }))

  const burstAnimatedStyle = useAnimatedStyle(() => {
    const progressValue = burstProgress.get()
    const burstScale = interpolate(progressValue, [0, 1], [0.55, 1.75], Extrapolation.CLAMP)
    const burstOpacity = interpolate(
      progressValue,
      [0, 0.2, 1],
      [0, 0.55, 0],
      Extrapolation.CLAMP,
    )
    return {
      opacity: burstOpacity,
      transform: [{ scale: burstScale }],
    }
  })

  const handlePress = async () => {
    if (disabled || isBusy) return

    if (isInCart) {
      scale.set(
        withSequence(
          withTiming(0.92, { duration: 75, easing: Easing.out(Easing.quad) }),
          withSpring(1, { damping: 12, stiffness: 260 }),
        ),
      )
      await onPress(measureRef)
      return
    }

    setIsBusy(true)
    scale.set(
      withSequence(
        withTiming(0.8, { duration: 75, easing: Easing.out(Easing.quad) }),
        withSpring(1.22, { damping: 7, stiffness: 320, mass: 0.65 }),
        withSpring(1, { damping: 10, stiffness: 240 }),
      ),
    )

    burstProgress.set(0)
    burstProgress.set(
      withTiming(1, {
        duration: 420,
        easing: Easing.out(Easing.cubic),
      }),
    )

    try {
      const outcome = await onPress(measureRef)
      if (outcome === false) {
        setIsBusy(false)
        return
      }
      setIsSuccess(true)
      timerRef.current = setTimeout(() => {
        setIsSuccess(false)
        setIsBusy(false)
      }, 1200)
    } catch {
      setIsBusy(false)
    }
  }

  const isHighlighted = isInCart || isSuccess

  if (variant === 'pill') {
    return (
      <View ref={measureRef} collapsable={false} style={styles.pillContainer}>
        <TouchableOpacity
          onPress={handlePress}
          disabled={disabled || isBusy}
          activeOpacity={0.85}
          style={[
            styles.pillButton,
            {
              backgroundColor: isHighlighted ? '#ECFDF5' : '#EEF2FF',
              borderColor: isHighlighted ? '#6EE7B7' : '#C7D2FE',
            },
            style,
          ]}
        >
          <Animated.View style={[styles.pillContent, iconAnimatedStyle]}>
            <ShoppingCart
              size={size}
              color={isHighlighted ? '#059669' : '#2B35CE'}
              strokeWidth={2.2}
            />
            <Text
              style={[
                styles.pillText,
                { color: isHighlighted ? '#059669' : '#2B35CE' },
              ]}
            >
              {isHighlighted
                ? successLabel || t('courses.inCart', { defaultValue: 'Đã trong giỏ' })
                : label || t('courses.addToCart', { defaultValue: 'Thêm vào giỏ' })}
            </Text>
          </Animated.View>
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <View ref={measureRef} collapsable={false} style={styles.iconContainer}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.burstRing,
          {
            width: buttonSize,
            height: buttonSize,
            borderRadius: Math.round(buttonSize * 0.32),
          },
          burstAnimatedStyle,
        ]}
      />
      <TouchableOpacity
        onPress={handlePress}
        disabled={disabled || isBusy}
        activeOpacity={0.82}
        style={[
          styles.iconButton,
          {
            width: buttonSize,
            height: buttonSize,
            backgroundColor: isHighlighted ? '#ECFDF5' : '#EEF2FF',
            borderColor: isHighlighted ? '#6EE7B7' : '#C7D2FE',
            shadowColor: isHighlighted ? '#10B981' : '#2B35CE',
          },
          style,
        ]}
      >
        <Animated.View style={iconAnimatedStyle}>
          <ShoppingCart
            size={size}
            color={isHighlighted ? '#059669' : '#2B35CE'}
            strokeWidth={2.3}
          />
        </Animated.View>
        {isHighlighted ? (
          <View style={styles.badgeSuccess}>
            <Check size={9} color="#ffffff" strokeWidth={3.5} />
          </View>
        ) : (
          <View style={styles.badgeAdd}>
            <Plus size={9} color="#ffffff" strokeWidth={3.5} />
          </View>
        )}
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  iconContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillContainer: {
    position: 'relative',
  },
  burstRing: {
    position: 'absolute',
    backgroundColor: 'rgba(16, 185, 129, 0.24)',
    borderWidth: 1.5,
    borderColor: '#10B981',
  },
  iconButton: {
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
    position: 'relative',
  },
  pillButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  pillContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '800',
  },
  badgeSuccess: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: '#10B981',
    borderWidth: 2,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  badgeAdd: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: '#2B35CE',
    borderWidth: 2,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
})
