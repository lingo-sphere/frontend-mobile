// Component thanh phản ứng emoji nhanh phong cách Zalo có animation mượt mà cho tin nhắn chat cộng đồng
import React, { useEffect, useState } from 'react'
import { Text, TouchableOpacity, Animated, Easing } from 'react-native'

const QUICK_EMOJIS = ['👍', '❤️', '😂', '😮', '😭', '😡']

export interface QuickReactionProps {
  visible: boolean
  align?: 'left' | 'right'
  onSelect: (emoji: string) => void
  onClose?: () => void
}

export function QuickReaction({
  visible,
  align = 'left',
  onSelect,
}: QuickReactionProps) {
  const [isClosing, setIsClosing] = useState(false)
  const [fadeAnim] = useState(() => new Animated.Value(0))
  const [scaleAnim] = useState(() => new Animated.Value(0.4))
  const [translateYAnim] = useState(() => new Animated.Value(8))

  useEffect(() => {
    let timerId: number | null = null

    if (visible) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 160,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 7,
          tension: 130,
          useNativeDriver: true,
        }),
        Animated.spring(translateYAnim, {
          toValue: 0,
          friction: 7,
          tension: 130,
          useNativeDriver: true,
        }),
      ]).start()
    } else {
      timerId = requestAnimationFrame(() => {
        setIsClosing(true)
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 0,
            duration: 120,
            easing: Easing.in(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(scaleAnim, {
            toValue: 0.4,
            duration: 120,
            useNativeDriver: true,
          }),
          Animated.timing(translateYAnim, {
            toValue: 8,
            duration: 120,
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
        position: 'absolute',
        top: -46,
        [align === 'right' ? 'right' : 'left']: 4,
        opacity: fadeAnim,
        transform: [{ scale: scaleAnim }, { translateY: translateYAnim }],
        zIndex: 50,
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.14,
        shadowRadius: 10,
        elevation: 8,
      }}
      className="flex-row items-center bg-white rounded-full px-3 py-1.5 border border-slate-200/90 gap-1.5"
    >
      {QUICK_EMOJIS.map((emoji) => (
        <TouchableOpacity
          key={emoji}
          activeOpacity={0.65}
          className="w-8 h-8 items-center justify-center active:scale-125"
          onPress={() => onSelect(emoji)}
        >
          <Text className="text-2xl leading-none">{emoji}</Text>
        </TouchableOpacity>
      ))}
    </Animated.View>
  )
}
