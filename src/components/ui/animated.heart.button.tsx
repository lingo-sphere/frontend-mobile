// Nút bấm biểu tượng trái tim yêu thích khóa học hỗ trợ hoạt ảnh phóng to nảy mượt mà
import { useRef } from 'react'
import { TouchableOpacity, Animated, StyleSheet } from 'react-native'
import { Heart } from 'lucide-react-native'

interface AnimatedHeartButtonProps {
  isLiked: boolean
  onPress: () => unknown | Promise<unknown>
  size?: number
  className?: string
  activeColor?: string
  inactiveColor?: string
  disabled?: boolean
  hitSlop?: { top?: number; bottom?: number; left?: number; right?: number }
}

export function AnimatedHeartButton({
  isLiked,
  onPress,
  size = 18,
  className = '',
  activeColor = '#ef4444',
  inactiveColor = '#ffffff',
  disabled = false,
  hitSlop = { top: 8, bottom: 8, left: 8, right: 8 },
}: AnimatedHeartButtonProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current
  const burstScaleAnim = useRef(new Animated.Value(0.8)).current
  const burstOpacityAnim = useRef(new Animated.Value(0)).current

  const handlePress = async () => {
    if (disabled) return

    burstScaleAnim.setValue(0.8)
    burstOpacityAnim.setValue(0.7)

    Animated.parallel([
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 0.72,
          duration: 70,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1.35,
          friction: 3,
          tension: 160,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 4,
          tension: 120,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(burstScaleAnim, {
        toValue: 1.8,
        duration: 320,
        useNativeDriver: true,
      }),
      Animated.timing(burstOpacityAnim, {
        toValue: 0,
        duration: 320,
        useNativeDriver: true,
      }),
    ]).start()

    await onPress()
  }

  return (
    <TouchableOpacity
      onPress={handlePress}
      disabled={disabled}
      activeOpacity={0.8}
      hitSlop={hitSlop}
      className={`items-center justify-center ${className}`}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.burstCircle,
          {
            width: size * 1.8,
            height: size * 1.8,
            borderRadius: (size * 1.8) / 2,
            backgroundColor: activeColor,
            opacity: burstOpacityAnim,
            transform: [{ scale: burstScaleAnim }],
          },
        ]}
      />
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <Heart
          size={size}
          color={isLiked ? activeColor : inactiveColor}
          fill={isLiked ? activeColor : 'transparent'}
        />
      </Animated.View>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  burstCircle: {
    position: 'absolute',
  },
})
