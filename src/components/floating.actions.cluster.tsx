// Component các nút nổi độc lập hỗ trợ kéo thả riêng biệt hít mép màn hình và nút tắt tạm thời
import React, { useState, useRef, useEffect } from 'react'
import {
  TouchableOpacity,
  Platform,
  StyleSheet,
  PanResponder,
  Animated,
  useWindowDimensions,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { MessageCircle, Sparkles, X } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { AiChatBottomSheet } from '@/features/ai-learning/components/ai.chat.bottom.sheet'
import { useFloatingActionsStore } from '@/stores/floating.actions.store'

const BUTTON_SIZE = 48
const EDGE_MARGIN = 16

interface DraggableItemProps {
  initialX: number
  initialY: number
  minY: number
  maxY: number
  screenWidth: number
  onPress: () => void
  onClose: () => void
  backgroundColor: string
  accessibilityLabel: string
  children: React.ReactNode
}

function DraggableItem({
  initialX,
  initialY,
  minY,
  maxY,
  screenWidth,
  onPress,
  onClose,
  backgroundColor,
  accessibilityLabel,
  children,
}: DraggableItemProps) {
  const { t } = useTranslation()
  const pan = useRef(new Animated.ValueXY({ x: initialX, y: initialY })).current
  const currentPos = useRef({ x: initialX, y: initialY })
  const isDragging = useRef(false)
  const [isSnappedLeft, setIsSnappedLeft] = useState(false)

  useEffect(() => {
    const listenerId = pan.addListener((value) => {
      currentPos.current = value
    })
    return () => {
      pan.removeListener(listenerId)
    }
  }, [pan])

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return Math.abs(gestureState.dx) > 6 || Math.abs(gestureState.dy) > 6
      },
      onPanResponderGrant: () => {
        isDragging.current = true
        pan.setOffset({
          x: currentPos.current.x,
          y: currentPos.current.y,
        })
        pan.setValue({ x: 0, y: 0 })
      },
      onPanResponderMove: (_, gestureState) => {
        pan.setValue({ x: gestureState.dx, y: gestureState.dy })
      },
      onPanResponderRelease: () => {
        pan.flattenOffset()
        setTimeout(() => {
          isDragging.current = false
        }, 60)

        const finalX = currentPos.current.x
        const finalY = currentPos.current.y

        const shouldSnapLeft = finalX + BUTTON_SIZE / 2 < screenWidth / 2
        setIsSnappedLeft(shouldSnapLeft)

        const targetX = shouldSnapLeft ? EDGE_MARGIN : screenWidth - BUTTON_SIZE - EDGE_MARGIN
        const targetY = Math.min(Math.max(finalY, minY), maxY)

        Animated.spring(pan, {
          toValue: { x: targetX, y: targetY },
          friction: 6,
          tension: 90,
          useNativeDriver: false,
        }).start()
      },
      onPanResponderTerminate: () => {
        pan.flattenOffset()
        isDragging.current = false
        const shouldSnapLeft = currentPos.current.x + BUTTON_SIZE / 2 < screenWidth / 2
        setIsSnappedLeft(shouldSnapLeft)
        const targetX = shouldSnapLeft ? EDGE_MARGIN : screenWidth - BUTTON_SIZE - EDGE_MARGIN
        const targetY = Math.min(Math.max(currentPos.current.y, minY), maxY)

        Animated.spring(pan, {
          toValue: { x: targetX, y: targetY },
          friction: 6,
          tension: 90,
          useNativeDriver: false,
        }).start()
      },
    }),
  ).current

  const handlePress = () => {
    if (!isDragging.current) {
      onPress()
    }
  }

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={[
        styles.buttonWrapper,
        {
          transform: pan.getTranslateTransform(),
        },
      ]}
    >
      <TouchableOpacity
        onPress={handlePress}
        style={[styles.button, { backgroundColor }]}
        activeOpacity={0.85}
        accessibilityLabel={accessibilityLabel}
      >
        {children}
      </TouchableOpacity>

      <TouchableOpacity
        onPress={onClose}
        style={[
          styles.closeBadge,
          isSnappedLeft ? styles.closeBadgeRight : styles.closeBadgeLeft,
        ]}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        activeOpacity={0.8}
        accessibilityLabel={t('common.close')}
      >
        <X size={10} color="#ffffff" strokeWidth={2.5} />
      </TouchableOpacity>
    </Animated.View>
  )
}

export function FloatingActionsCluster() {
  const { t } = useTranslation()
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const { width: screenWidth, height: screenHeight } = useWindowDimensions()
  const [isAiSheetVisible, setIsAiSheetVisible] = useState(false)
  const isAiVisible = useFloatingActionsStore((state) => state.isAiVisible)
  const isCommunityVisible = useFloatingActionsStore((state) => state.isCommunityVisible)
  const hideAi = useFloatingActionsStore((state) => state.hideAi)
  const hideCommunity = useFloatingActionsStore((state) => state.hideCommunity)

  const defaultX = screenWidth - BUTTON_SIZE - EDGE_MARGIN
  const bottomNavHeight = Platform.OS === 'ios' ? 88 : 74
  const minY = insets.top + 16
  const maxY = Math.max(minY, screenHeight - insets.bottom - bottomNavHeight - BUTTON_SIZE)

  const defaultAiY = Math.max(minY, maxY - BUTTON_SIZE - 12)
  const defaultCommunityY = maxY

  return (
    <>
      <AiChatBottomSheet
        visible={isAiSheetVisible}
        onClose={() => setIsAiSheetVisible(false)}
      />

      {isAiVisible && (
        <DraggableItem
          initialX={defaultX}
          initialY={defaultAiY}
          minY={minY}
          maxY={maxY}
          screenWidth={screenWidth}
          backgroundColor={colors.primary}
          accessibilityLabel={t('aiScreen.tutorTitle')}
          onPress={() => setIsAiSheetVisible(true)}
          onClose={hideAi}
        >
          <Sparkles size={20} color="#ffffff" strokeWidth={2.2} />
        </DraggableItem>
      )}

      {isCommunityVisible && (
        <DraggableItem
          initialX={defaultX}
          initialY={defaultCommunityY}
          minY={minY}
          maxY={maxY}
          screenWidth={screenWidth}
          backgroundColor={colors.primary}
          accessibilityLabel={t('nav.community')}
          onPress={() => router.push('/community')}
          onClose={hideCommunity}
        >
          <MessageCircle size={20} color="#ffffff" strokeWidth={2.2} />
        </DraggableItem>
      )}
    </>
  )
}

const styles = StyleSheet.create({
  buttonWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    zIndex: 99,
    elevation: 10,
  },
  button: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.35)',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  closeBadge: {
    position: 'absolute',
    top: -3,
    width: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    borderWidth: 1.5,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
    elevation: 12,
  },
  closeBadgeLeft: {
    left: -3,
  },
  closeBadgeRight: {
    right: -3,
  },
})
