// Cấu hình thanh điều hướng đáy Bottom Tabs phong cách FinPay có hiệu ứng chuyển tab và phản hồi chạm mượt mà trên di động
import { useEffect, useMemo } from 'react'
import { Tabs, Redirect } from 'expo-router'
import {
  View,
  Text,
  Pressable,
  Platform,
  ActivityIndicator,
  type GestureResponderEvent,
  type StyleProp,
  type ViewStyle,
  type AccessibilityState,
  type ColorValue,
} from 'react-native'
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated'
import { Home, BookOpen, Layers, Dumbbell, User, type LucideIcon } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useTheme } from '@/contexts/theme.context'
import { FloatingActionsCluster } from '@/components/floating.actions.cluster'
import {
  MOTION_DURATION,
  MOTION_EASING,
  MOTION_SPRING,
  useMotionReduced,
} from '@/components/ui/motion/motion.tokens'

interface AnimatedTabIconProps {
  icon: LucideIcon
  color: ColorValue
  focused: boolean
  pillColor: string
}

function AnimatedTabIcon({ icon: Icon, color, focused, pillColor }: AnimatedTabIconProps) {
  const reducedMotion = useMotionReduced()
  const focusProgress = useSharedValue(focused ? 1 : 0)

  useEffect(() => {
    if (reducedMotion) {
      focusProgress.set(focused ? 1 : 0)
      return
    }
    focusProgress.set(withSpring(focused ? 1 : 0, MOTION_SPRING.tab))
  }, [focused, reducedMotion, focusProgress])

  const pillStyle = useAnimatedStyle(() => ({
    opacity: focusProgress.value,
    transform: [{ scaleX: interpolate(focusProgress.value, [0, 1], [0.55, 1]) }],
  }))

  const iconStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: interpolate(focusProgress.value, [0, 1], [1, 1.08]) },
      { translateY: interpolate(focusProgress.value, [0, 1], [0, -1]) },
    ],
  }))

  return (
    <View
      style={{
        width: 46,
        height: 28,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            inset: 0,
            borderRadius: 14,
            backgroundColor: pillColor,
          },
          pillStyle,
        ]}
      />
      <Animated.View style={iconStyle}>
        <Icon size={20} color={color} strokeWidth={focused ? 2.5 : 1.8} />
      </Animated.View>
    </View>
  )
}

interface AnimatedCenterTabButtonProps {
  label: string
  isSelected: boolean
  onPress?: ((event: GestureResponderEvent) => void) | null
  onLongPress?: ((event: GestureResponderEvent) => void) | null
  accessibilityState?: AccessibilityState
  style?: StyleProp<ViewStyle>
  testID?: string
}

function AnimatedCenterTabButton({
  label,
  isSelected,
  onPress,
  onLongPress,
  accessibilityState,
  style,
  testID,
}: AnimatedCenterTabButtonProps) {
  const { colors } = useTheme()
  const reducedMotion = useMotionReduced()
  const pressScale = useSharedValue(1)
  const activeLift = useSharedValue(isSelected ? 1 : 0)

  useEffect(() => {
    if (reducedMotion) {
      activeLift.set(isSelected ? 1 : 0)
      return
    }
    activeLift.set(withSpring(isSelected ? 1 : 0, MOTION_SPRING.tab))
  }, [isSelected, reducedMotion, activeLift])

  const orbStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: pressScale.value * interpolate(activeLift.value, [0, 1], [1, 1.06]) },
      { translateY: interpolate(activeLift.value, [0, 1], [0, -2]) },
    ],
  }))

  return (
    <Pressable
      onPress={onPress ?? undefined}
      onLongPress={onLongPress ?? undefined}
      accessibilityState={accessibilityState}
      testID={testID}
      onPressIn={() => {
        if (!reducedMotion) {
          pressScale.set(
            withTiming(0.9, {
              duration: MOTION_DURATION.micro,
              easing: MOTION_EASING.standard,
            }),
          )
        }
      }}
      onPressOut={() => {
        if (reducedMotion) {
          pressScale.set(1)
        } else {
          pressScale.set(withSpring(1, MOTION_SPRING.snappy))
        }
      }}
      style={[
        style,
        {
          top: Platform.OS === 'ios' ? -14 : -10,
          justifyContent: 'center',
          alignItems: 'center',
        },
      ]}
    >
      <Animated.View
        style={[
          {
            width: 50,
            height: 50,
            borderRadius: 25,
            backgroundColor: isSelected ? colors.primary : colors.primaryActive,
            justifyContent: 'center',
            alignItems: 'center',
            borderWidth: 3.5,
            borderColor: colors.surface,
            elevation: 8,
            shadowColor: colors.primary,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: isSelected ? 0.42 : 0.28,
            shadowRadius: 8,
          },
          orbStyle,
        ]}
      >
        <Layers size={23} color="#ffffff" strokeWidth={isSelected ? 2.5 : 2.1} />
      </Animated.View>
      <Text
        style={{
          fontSize: 11,
          fontWeight: isSelected ? '800' : '600',
          color: isSelected ? colors.primary : colors.textMuted,
          marginTop: 3,
        }}
      >
        {label}
      </Text>
    </Pressable>
  )
}

export default function TabLayout() {
  const { t } = useTranslation()
  const { colors, isDark } = useTheme()
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const isHydrated = useAuthStore((state) => state.isHydrated)

  const screenOptions = useMemo(
    () => ({
      headerShown: false,
      animation: 'fade' as const,
      sceneStyle: { backgroundColor: colors.background },
      tabBarActiveTintColor: colors.primary,
      tabBarInactiveTintColor: colors.textMuted,
      tabBarShowLabel: true,
      tabBarStyle: {
        backgroundColor: colors.surface,
        borderTopColor: colors.borderLight,
        borderTopWidth: 1,
        height: Platform.OS === 'ios' ? 84 : 68,
        paddingBottom: Platform.OS === 'ios' ? 24 : 10,
        paddingTop: 8,
        overflow: 'visible' as const,
        elevation: 10,
        shadowColor: isDark ? '#000000' : '#0f172a',
        shadowOffset: { width: 0, height: -3 },
        shadowOpacity: isDark ? 0.25 : 0.05,
        shadowRadius: 8,
      },
      tabBarLabelStyle: {
        fontSize: 11,
        fontWeight: '700' as const,
        letterSpacing: -0.1,
        marginTop: 2,
      },
    }),
    [colors.background, colors.primary, colors.textMuted, colors.surface, colors.borderLight, isDark],
  )

  if (!isHydrated) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    )
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Tabs screenOptions={screenOptions}>
        <Tabs.Screen
          name="index"
          options={{
            title: t('nav.dashboard'),
            tabBarIcon: ({ color, focused }) => (
              <AnimatedTabIcon
                icon={Home}
                color={color}
                focused={focused}
                pillColor={colors.primarySoft}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="courses"
          options={{
            title: t('nav.courses'),
            tabBarIcon: ({ color, focused }) => (
              <AnimatedTabIcon
                icon={BookOpen}
                color={color}
                focused={focused}
                pillColor={colors.primarySoft}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="vocabulary"
          options={{
            title: t('nav.vocabulary'),
            tabBarButton: ({ onPress, onLongPress, accessibilityState, style, testID }) => (
              <AnimatedCenterTabButton
                label={t('nav.vocabulary')}
                isSelected={Boolean(accessibilityState?.selected)}
                onPress={onPress}
                onLongPress={onLongPress}
                accessibilityState={accessibilityState}
                style={style}
                testID={testID}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="practice"
          options={{
            title: t('nav.practice'),
            tabBarIcon: ({ color, focused }) => (
              <AnimatedTabIcon
                icon={Dumbbell}
                color={color}
                focused={focused}
                pillColor={colors.primarySoft}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: t('nav.profile'),
            tabBarIcon: ({ color, focused }) => (
              <AnimatedTabIcon
                icon={User}
                color={color}
                focused={focused}
                pillColor={colors.primarySoft}
              />
            ),
          }}
        />
      </Tabs>
      <FloatingActionsCluster />
    </View>
  )
}
