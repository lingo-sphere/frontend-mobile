// Nút bấm thêm khóa học vào giỏ hàng hỗ trợ hiệu ứng đàn hồi và chuyển đổi biểu tượng thành công
import { useRef, useState } from 'react'
import { TouchableOpacity, Animated, Text, StyleSheet, type StyleProp, type ViewStyle } from 'react-native'
import { ShoppingBag, Check } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'

interface AnimatedCartButtonProps {
  onPress: () => unknown | Promise<unknown>
  variant?: 'icon' | 'pill'
  size?: number
  label?: string
  successLabel?: string
  className?: string
  style?: StyleProp<ViewStyle>
  disabled?: boolean
}

const styles = StyleSheet.create({
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
    elevation: 1,
  },
  pillButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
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
})

export function AnimatedCartButton({
  onPress,
  variant = 'icon',
  size = 18,
  label = '',
  successLabel = '',
  style,
  disabled = false,
}: AnimatedCartButtonProps) {
  const { t } = useTranslation()
  const scaleAnim = useRef(new Animated.Value(1)).current
  const [isSuccess, setIsSuccess] = useState(false)
  const [isBusy, setIsBusy] = useState(false)

  const handlePress = async () => {
    if (disabled || isBusy) return
    setIsBusy(true)

    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.88,
        duration: 70,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1.18,
        friction: 3,
        tension: 140,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 4,
        tension: 120,
        useNativeDriver: true,
      }),
    ]).start()

    try {
      await onPress()
      setIsSuccess(true)
      setTimeout(() => {
        setIsSuccess(false)
        setIsBusy(false)
      }, 1400)
    } catch {
      setIsBusy(false)
    }
  }

  if (variant === 'pill') {
    return (
      <TouchableOpacity
        onPress={handlePress}
        disabled={disabled || isBusy}
        activeOpacity={0.85}
        style={[
          styles.pillButton,
          {
            backgroundColor: isSuccess ? '#059669' : '#ecfdf5',
            borderColor: isSuccess ? '#059669' : '#a7f3d0',
          },
          style,
        ]}
      >
        <Animated.View style={[styles.pillContent, { transform: [{ scale: scaleAnim }] }]}>
          {isSuccess ? (
            <Check size={size} color="#ffffff" />
          ) : (
            <ShoppingBag size={size} color="#059669" />
          )}
          {label ? (
            <Text
              style={[
                styles.pillText,
                { color: isSuccess ? '#ffffff' : '#047857' },
              ]}
            >
              {isSuccess ? (successLabel || t('courses.enrolled', { defaultValue: 'Đã thêm' })) : label}
            </Text>
          ) : null}
        </Animated.View>
      </TouchableOpacity>
    )
  }

  return (
    <TouchableOpacity
      onPress={handlePress}
      disabled={disabled || isBusy}
      activeOpacity={0.8}
      style={[
        styles.iconButton,
        {
          backgroundColor: isSuccess ? '#059669' : '#ecfdf5',
          borderColor: isSuccess ? '#059669' : '#a7f3d0',
        },
        style,
      ]}
    >
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        {isSuccess ? (
          <Check size={size} color="#ffffff" />
        ) : (
          <ShoppingBag size={size} color="#059669" />
        )}
      </Animated.View>
    </TouchableOpacity>
  )
}
