// Cấu hình thanh điều hướng đáy Bottom Tabs cho 5 phân hệ cốt lõi của ứng dụng di động
import { useMemo } from 'react'
import { Tabs, Redirect } from 'expo-router'
import { View, Text, TouchableOpacity, Platform, ActivityIndicator } from 'react-native'
import { Home, BookOpen, Layers, Dumbbell, User } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useTheme } from '@/contexts/theme.context'
import { FloatingActionsCluster } from '@/components/floating.actions.cluster'

export default function TabLayout() {
  const { t } = useTranslation()
  const { colors, isDark } = useTheme()
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const isHydrated = useAuthStore((state) => state.isHydrated)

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

  const screenOptions = useMemo(
    () => ({
      headerShown: false,
      tabBarActiveTintColor: colors.primary,
      tabBarInactiveTintColor: colors.textMuted,
      tabBarStyle: {
        backgroundColor: colors.surface,
        borderTopColor: colors.border,
        borderTopWidth: 1,
        height: Platform.OS === 'ios' ? 80 : 66,
        paddingBottom: Platform.OS === 'ios' ? 22 : 10,
        paddingTop: 6,
        overflow: 'visible' as const,
        elevation: 10,
        shadowColor: isDark ? '#000000' : '#0f172a',
        shadowOffset: { width: 0, height: -3 },
        shadowOpacity: isDark ? 0.25 : 0.04,
        shadowRadius: 8,
      },
      tabBarLabelStyle: {
        fontSize: 11,
        fontWeight: '700' as const,
        letterSpacing: -0.1,
        marginTop: 2,
      },
    }),
    [colors.primary, colors.textMuted, colors.surface, colors.border, isDark]
  )

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Tabs screenOptions={screenOptions}>
        <Tabs.Screen
          name="index"
          options={{
            title: t('nav.dashboard'),
            tabBarIcon: ({ color, focused }) => (
              <View
                style={focused ? { backgroundColor: colors.primarySoft } : undefined}
                className={`items-center justify-center ${focused ? 'w-10 h-7 rounded-full' : 'w-10 h-7'}`}
              >
                <Home size={20} color={color} strokeWidth={focused ? 2.4 : 1.8} />
              </View>
            ),
          }}
        />
        <Tabs.Screen
          name="courses"
          options={{
            title: t('nav.courses'),
            tabBarIcon: ({ color, focused }) => (
              <View
                style={focused ? { backgroundColor: colors.primarySoft } : undefined}
                className={`items-center justify-center ${focused ? 'w-10 h-7 rounded-full' : 'w-10 h-7'}`}
              >
                <BookOpen size={20} color={color} strokeWidth={focused ? 2.4 : 1.8} />
              </View>
            ),
          }}
        />
        <Tabs.Screen
          name="vocabulary"
          options={{
            title: t('nav.vocabulary'),
            tabBarButton: ({ onPress, onLongPress, accessibilityState, style, testID }) => {
              const isSelected = Boolean(accessibilityState?.selected)
              return (
                <TouchableOpacity
                  onPress={onPress ?? undefined}
                  onLongPress={onLongPress ?? undefined}
                  accessibilityState={accessibilityState}
                  testID={testID}
                  activeOpacity={0.85}
                  style={[
                    style,
                    {
                      top: Platform.OS === 'ios' ? -14 : -10,
                      justifyContent: 'center',
                      alignItems: 'center',
                    },
                  ]}
                >
                  <View
                    style={{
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
                      shadowOpacity: 0.35,
                      shadowRadius: 8,
                    }}
                  >
                    <Layers size={23} color="#ffffff" strokeWidth={isSelected ? 2.5 : 2.1} />
                  </View>
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: isSelected ? '800' : '600',
                      color: isSelected ? colors.primary : colors.textMuted,
                      marginTop: 3,
                    }}
                  >
                    {t('nav.vocabulary')}
                  </Text>
                </TouchableOpacity>
              )
            },
          }}
        />
        <Tabs.Screen
          name="practice"
          options={{
            title: t('nav.practice'),
            tabBarIcon: ({ color, focused }) => (
              <View
                style={focused ? { backgroundColor: colors.primarySoft } : undefined}
                className={`items-center justify-center ${focused ? 'w-10 h-7 rounded-full' : 'w-10 h-7'}`}
              >
                <Dumbbell size={20} color={color} strokeWidth={focused ? 2.4 : 1.8} />
              </View>
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: t('nav.profile'),
            tabBarIcon: ({ color, focused }) => (
              <View
                style={focused ? { backgroundColor: colors.primarySoft } : undefined}
                className={`items-center justify-center ${focused ? 'w-10 h-7 rounded-full' : 'w-10 h-7'}`}
              >
                <User size={20} color={color} strokeWidth={focused ? 2.4 : 1.8} />
              </View>
            ),
          }}
        />
      </Tabs>
      <FloatingActionsCluster />
    </View>
  )
}
