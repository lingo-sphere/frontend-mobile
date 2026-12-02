// Component thanh phản ứng emoji nhanh phong cách mạng xã hội hỗ trợ hoạt ảnh mượt mà cho tin nhắn chat cộng đồng
import { useEffect, useState, useRef } from 'react'
import { Text, TouchableOpacity, Animated, Easing } from 'react-native'

const QUICK_EMOJIS = ['👍', '❤️', '😂', '😮', '😭', '😡']

export interface QuickReactionProps {
  visible: boolean
  align?: 'left' | 'right'
  currentReaction?: string
  onSelect: (emoji: string, action: 'add' | 'remove') => void
  onClose?: () => void
  isFloatingOverlay?: boolean
}

export function QuickReaction({
  visible,
  align = 'left',
  currentReaction,
  onSelect,
  isFloatingOverlay = false,
}: QuickReactionProps) {
  const [isClosing, setIsClosing] = useState(false)
  const fadeAnim = useRef(new Animated.Value(0)).current
  const scaleAnim = useRef(new Animated.Value(0.4)).current
  const translateYAnim = useRef(new Animated.Value(8)).current

  useEffect(() => {
    let timerId: number | null = null

    if (visible) {
      setIsClosing(false)
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 180,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 6,
          tension: 150,
          useNativeDriver: true,
        }),
        Animated.spring(translateYAnim, {
          toValue: 0,
          friction: 6,
          tension: 150,
          useNativeDriver: true,
        }),
      ]).start()
    } else {
      timerId = requestAnimationFrame(() => {
        setIsClosing(true)
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 0,
            duration: 130,
            easing: Easing.in(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(scaleAnim, {
            toValue: 0.5,
            duration: 130,
            useNativeDriver: true,
          }),
          Animated.timing(translateYAnim, {
            toValue: 8,
            duration: 130,
            useNativeDriver: true,
          }),
        ]).start(() => {
          setIsClosing(false)
        })
      })
    }

    return () => {
      if (timerId !== null) cancelAnimationFrame(timerId)
    }
  }, [visible, fadeAnim, scaleAnim, translateYAnim])

  if (!visible && !isClosing) return null

  return (
    <Animated.View
      style={{
        ...(isFloatingOverlay
          ? {}
          : {
              position: 'absolute',
              bottom: '100%',
              marginBottom: 8,
              [align === 'right' ? 'right' : 'left']: 0,
            }),
        opacity: fadeAnim,
        transform: [{ scale: scaleAnim }, { translateY: translateYAnim }],
        zIndex: 9999,
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.16,
        shadowRadius: 16,
        elevation: 20,
        backgroundColor: '#ffffff',
      }}
      className="flex-row items-center bg-white rounded-full px-2.5 py-1.5 border border-slate-200 gap-1"
    >
      {QUICK_EMOJIS.map((emoji) => {
        const isCurrent = emoji === currentReaction
        return (
          <TouchableOpacity
            key={emoji}
            activeOpacity={0.65}
            className={`w-10 h-10 rounded-full items-center justify-center ${
              isCurrent
                ? 'bg-slate-100 border border-slate-300/80 shadow-xs'
                : ''
            }`}
            onPress={() => onSelect(emoji, isCurrent ? 'remove' : 'add')}
          >
            <Text style={{ fontSize: 24, lineHeight: 32, includeFontPadding: false, textAlign: 'center' }}>
              {emoji}
            </Text>
          </TouchableOpacity>
        )
      })}
    </Animated.View>
  )
}
