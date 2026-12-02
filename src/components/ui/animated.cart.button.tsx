// Nút bấm biểu tượng giỏ hàng hỗ trợ trạng thái đã thêm vào giỏ và hiệu ứng đàn hồi mượt mà
import { useRef, useState } from 'react'
import { TouchableOpacity, Animated, Text, View, StyleSheet, type StyleProp, type ViewStyle } from 'react-native'
import { ShoppingCart, Check, Plus } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'

interface AnimatedCartButtonProps {
  onPress: () => unknown | Promise<unknown>
  isInCart?: boolean
  variant?: 'icon' | 'pill'
  size?: number
  buttonSize?: number
  label?: string
  successLabel?: string
  className?: string
  style?: StyleProp<ViewStyle>
  disabled?: boolean
}

const styles = StyleSheet.create({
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
    paddingVertical: 9,
    borderRadius: 14,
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
  const scaleAnim = useRef(new Animated.Value(1)).current
  const [isSuccess, setIsSuccess] = useState(false)
  const [isBusy, setIsBusy] = useState(false)

  const handlePress = async () => {
    if (disabled || isBusy) return
    setIsBusy(true)

    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.86,
        duration: 70,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1.14,
        friction: 3,
        tension: 150,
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
            backgroundColor: isHighlighted ? '#ECFDF5' : '#EEF2FF',
            borderColor: isHighlighted ? '#6EE7B7' : '#C7D2FE',
          },
          style,
        ]}
      >
        <Animated.View style={[styles.pillContent, { transform: [{ scale: scaleAnim }] }]}>
          <ShoppingCart size={size} color={isHighlighted ? '#059669' : '#2B35CE'} strokeWidth={2.2} />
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
    )
  }

  return (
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
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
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
  )
}
