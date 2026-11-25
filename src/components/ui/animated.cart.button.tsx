// Nút bấm biểu tượng giỏ hàng hỗ trợ trạng thái đã thêm vào giỏ và hiệu ứng đàn hồi
import { useRef, useState } from 'react'
import { TouchableOpacity, Animated, Text, View, StyleSheet, type StyleProp, type ViewStyle } from 'react-native'
import { ShoppingCart, Check } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'

interface AnimatedCartButtonProps {
  onPress: () => unknown | Promise<unknown>
  isInCart?: boolean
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
    position: 'relative',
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
  badge: {
    position: 'absolute',
    top: -3,
    right: -3,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#047857',
    borderWidth: 1.5,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
})

export function AnimatedCartButton({
  onPress,
  isInCart = false,
  variant = 'icon',
  size = 17,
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

  const isHighlighted = isInCart || isSuccess

  if (variant === 'pill') {
    return (
      <TouchableOpacity
        onPress={handlePress}
        disabled={disabled || isBusy}
        activeOpacity={0.85}
        style={[
          styles.pillButton,
          {
            backgroundColor: isHighlighted ? '#059669' : '#ecfdf5',
            borderColor: isHighlighted ? '#047857' : '#a7f3d0',
          },
          style,
        ]}
      >
        <Animated.View style={[styles.pillContent, { transform: [{ scale: scaleAnim }] }]}>
          <ShoppingCart size={size} color={isHighlighted ? '#ffffff' : '#059669'} />
          <Text
            style={[
              styles.pillText,
              { color: isHighlighted ? '#ffffff' : '#047857' },
            ]}
          >
            {isHighlighted
              ? successLabel || t('courses.inCart', { defaultValue: 'Đã trong giỏ' })
              : label || t('courses.addToCart', { defaultValue: 'Thêm vào giỏ' })}
          </Text>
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
          backgroundColor: isHighlighted ? '#059669' : '#ecfdf5',
          borderColor: isHighlighted ? '#047857' : '#a7f3d0',
        },
        style,
      ]}
    >
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <ShoppingCart size={size} color={isHighlighted ? '#ffffff' : '#059669'} />
      </Animated.View>
      {isInCart ? (
        <View style={styles.badge}>
          <Check size={8} color="#ffffff" strokeWidth={3} />
        </View>
      ) : null}
    </TouchableOpacity>
  )
}
