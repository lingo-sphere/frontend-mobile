// Nút bấm biểu tượng giỏ hàng hỗ trợ trạng thái đã thêm vào giỏ và hiệu ứng đàn hồi chuẩn FinPay
import { useRef, useState } from 'react'
import { TouchableOpacity, Animated, Text, View, StyleSheet, type StyleProp, type ViewStyle } from 'react-native'
import { ShoppingCart, Check, Plus } from 'lucide-react-native'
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
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
    position: 'relative',
  },
  pillButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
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
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#10B981',
    borderWidth: 2,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  badgeAdd: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#2B35CE',
    borderWidth: 2,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
})

export function AnimatedCartButton({
  onPress,
  isInCart = false,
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
        toValue: 1.15,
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
            backgroundColor: isHighlighted ? '#EEF2FF' : '#F8FAFC',
            borderColor: isHighlighted ? '#2B35CE' : '#E2E8F0',
          },
          style,
        ]}
      >
        <Animated.View style={[styles.pillContent, { transform: [{ scale: scaleAnim }] }]}>
          <ShoppingCart size={size} color={isHighlighted ? '#2B35CE' : '#64748B'} strokeWidth={2.2} />
          <Text
            style={[
              styles.pillText,
              { color: isHighlighted ? '#2B35CE' : '#475569' },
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
          backgroundColor: isHighlighted ? '#EEF2FF' : '#ffffff',
          borderColor: isHighlighted ? '#2B35CE' : '#CBD5E1',
        },
        style,
      ]}
    >
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <ShoppingCart
          size={size}
          color={isHighlighted ? '#2B35CE' : '#334155'}
          strokeWidth={2.2}
        />
      </Animated.View>
      {isInCart ? (
        <View style={styles.badgeSuccess}>
          <Check size={8} color="#ffffff" strokeWidth={3.5} />
        </View>
      ) : (
        <View style={styles.badgeAdd}>
          <Plus size={8} color="#ffffff" strokeWidth={3.5} />
        </View>
      )}
    </TouchableOpacity>
  )
}
