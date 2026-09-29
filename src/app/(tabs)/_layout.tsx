// Cấu hình thanh điều hướng đáy Bottom Tabs cho 5 phân hệ cốt lõi của ứng dụng di động
import { Tabs, Redirect } from 'expo-router'
import { View, Platform, ActivityIndicator } from 'react-native'
import { Home, BookOpen, Layers, Dumbbell, User } from 'lucide-react-native'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { theme } from '@/styles/theme'

export default function TabLayout() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const isHydrated = useAuthStore((state) => state.isHydrated)

  if (!isHydrated) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#ffffff' }}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    )
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarStyle: {
          backgroundColor: '#ffffff',
          borderTopColor: '#edf2f1',
          borderTopWidth: 1,
          height: Platform.OS === 'ios' ? 86 : 68,
          paddingBottom: Platform.OS === 'ios' ? 28 : 10,
          paddingTop: 8,
          elevation: 10,
          shadowColor: '#0f172a',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.03,
          shadowRadius: 12,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
          letterSpacing: -0.1,
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Tổng quan',
          tabBarIcon: ({ color, focused }) => (
            <View className={`items-center justify-center ${focused ? 'w-10 h-7 rounded-full bg-primarySoft' : 'w-10 h-7'}`}>
              <Home size={20} color={color} strokeWidth={focused ? 2.4 : 1.8} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="courses"
        options={{
          title: 'Khóa học',
          tabBarIcon: ({ color, focused }) => (
            <View className={`items-center justify-center ${focused ? 'w-10 h-7 rounded-full bg-primarySoft' : 'w-10 h-7'}`}>
              <BookOpen size={20} color={color} strokeWidth={focused ? 2.4 : 1.8} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="vocabulary"
        options={{
          title: 'Từ vựng',
          tabBarIcon: ({ color, focused }) => (
            <View className={`items-center justify-center ${focused ? 'w-10 h-7 rounded-full bg-primarySoft' : 'w-10 h-7'}`}>
              <Layers size={20} color={color} strokeWidth={focused ? 2.4 : 1.8} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="practice"
        options={{
          title: 'Luyện tập',
          tabBarIcon: ({ color, focused }) => (
            <View className={`items-center justify-center ${focused ? 'w-10 h-7 rounded-full bg-primarySoft' : 'w-10 h-7'}`}>
              <Dumbbell size={20} color={color} strokeWidth={focused ? 2.4 : 1.8} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Cá nhân',
          tabBarIcon: ({ color, focused }) => (
            <View className={`items-center justify-center ${focused ? 'w-10 h-7 rounded-full bg-primarySoft' : 'w-10 h-7'}`}>
              <User size={20} color={color} strokeWidth={focused ? 2.4 : 1.8} />
            </View>
          ),
        }}
      />
    </Tabs>
  )
}
