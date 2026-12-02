// Thanh chuyển đổi tab đăng nhập và đăng ký có hiệu ứng trượt lò xo mượt mà trên luồng giao diện gốc
import { useEffect, useRef, useState } from 'react'
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { theme } from '@/styles/theme'

export type AuthTab = 'login' | 'register'

interface AuthTabSwitcherProps {
  activeTab: AuthTab
  loginLabel: string
  registerLabel: string
  onChangeTab: (nextTab: AuthTab) => void
}

const CONTAINER_PADDING = 4

export function AuthTabSwitcher({
  activeTab,
  loginLabel,
  registerLabel,
  onChangeTab,
}: AuthTabSwitcherProps) {
  const [containerWidth, setContainerWidth] = useState(0)
  const hasMeasuredRef = useRef(false)
  const translateX = useSharedValue(0)

  const segmentWidth = containerWidth > CONTAINER_PADDING * 2
    ? (containerWidth - CONTAINER_PADDING * 2) / 2
    : 0

  useEffect(() => {
    if (segmentWidth <= 0) return
    const targetX = activeTab === 'login' ? 0 : segmentWidth
    if (!hasMeasuredRef.current) {
      hasMeasuredRef.current = true
      translateX.value = targetX
      return
    }
    translateX.value = withSpring(targetX, {
      damping: 22,
      stiffness: 260,
      mass: 0.75,
    })
  }, [activeTab, segmentWidth, translateX])

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }))

  const handleLayout = (event: LayoutChangeEvent) => {
    const nextWidth = event.nativeEvent.layout.width
    if (nextWidth > 0 && nextWidth !== containerWidth) {
      setContainerWidth(nextWidth)
    }
  }

  return (
    <View style={styles.container} onLayout={handleLayout}>
      {segmentWidth > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[styles.indicator, { width: segmentWidth }, indicatorStyle]}
        />
      )}

      <Pressable
        style={styles.tabButton}
        onPress={() => onChangeTab('login')}
        accessibilityRole="tab"
        accessibilityState={{ selected: activeTab === 'login' }}
      >
        <Text
          style={[
            styles.tabLabel,
            activeTab === 'login' ? styles.activeLabel : styles.inactiveLabel,
          ]}
        >
          {loginLabel}
        </Text>
      </Pressable>

      <Pressable
        style={styles.tabButton}
        onPress={() => onChangeTab('register')}
        accessibilityRole="tab"
        accessibilityState={{ selected: activeTab === 'register' }}
      >
        <Text
          style={[
            styles.tabLabel,
            activeTab === 'register' ? styles.activeLabel : styles.inactiveLabel,
          ]}
        >
          {registerLabel}
        </Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surfaceSubtle,
    padding: CONTAINER_PADDING,
    borderRadius: 16,
    marginBottom: 20,
    position: 'relative',
  },
  indicator: {
    position: 'absolute',
    top: CONTAINER_PADDING,
    bottom: CONTAINER_PADDING,
    left: CONTAINER_PADDING,
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  tabLabel: {
    fontSize: 12,
  },
  activeLabel: {
    fontWeight: '900',
    color: theme.colors.textPrimary,
  },
  inactiveLabel: {
    fontWeight: '700',
    color: theme.colors.textTertiary,
  },
})
