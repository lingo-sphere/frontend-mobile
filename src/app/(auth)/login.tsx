// Màn hình đăng nhập tài khoản học viên LingoSphere cho ứng dụng di động
import { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native'
import { useRouter } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { Mail, Lock, Eye, EyeOff, Sparkles, AlertCircle, ArrowRight } from 'lucide-react-native'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useGoogleAuth } from '@/features/auth/hooks/use.google.auth'
import { GoogleIcon } from '@/features/auth/components/google.icon'
import { theme } from '@/styles/theme'

export default function LoginScreen() {
  const router = useRouter()
  const { login, isLoading, error, clearError } = useAuthStore()
  const {
    signInWithGoogle,
    isLoading: isGoogleLoading,
    isPromptReady,
    googleError,
    clearGoogleError,
  } = useGoogleAuth()

  const [email, setEmail] = useState('nguyennamtinh9999@gmail.com')
  const [password, setPassword] = useState('12345678')
  const [showPassword, setShowPassword] = useState(false)
  const [clientError, setClientError] = useState<string | null>(null)

  const handleLogin = async () => {
    setClientError(null)
    clearError()
    clearGoogleError()

    if (!email.trim()) {
      setClientError('Vui lòng nhập địa chỉ email')
      return
    }
    if (!password) {
      setClientError('Vui lòng nhập mật khẩu')
      return
    }

    try {
      await login({ email: email.trim().toLowerCase(), password })
      router.replace('/(tabs)')
    } catch {}
  }

  const activeError = clientError || googleError || error

  return (
    <SafeAreaView className="flex-1 bg-background">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <ScrollView
          contentContainerClassName="flex-grow justify-center px-6 py-6"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="items-center mb-6">
            <View className="w-18 h-18 rounded-3xl bg-surface items-center justify-center border border-border mb-3 shadow-sm">
              <Sparkles size={36} color={theme.colors.primary} />
            </View>
            <Text className="text-2xl font-black text-textPrimary tracking-tight">LingoSphere</Text>
            <Text className="text-xs text-textSecondary text-center mt-1 px-4 font-medium">Học tiếng Anh thông minh với AI & Lộ trình chuẩn ETS</Text>
          </View>

          <View className="bg-surface rounded-3xl p-6 border border-border shadow-sm">
            <Text className="text-xl font-extrabold text-textPrimary mb-1">Đăng nhập</Text>
            <Text className="text-xs text-textTertiary mb-4">Chào mừng bạn quay lại hệ sinh thái LingoSphere</Text>

            {activeError && (
              <View className="flex-row items-center bg-errorSoft rounded-2xl p-3 mb-4 border border-[#fca5a5]">
                <AlertCircle size={18} color={theme.colors.error} />
                <Text className="flex-1 text-xs text-error font-medium ml-2">{activeError}</Text>
              </View>
            )}

            <View className="mb-4">
              <Text className="text-xs font-bold text-textSecondary mb-1.5">Địa chỉ Email</Text>
              <View className="flex-row items-center bg-surfaceSubtle rounded-2xl border border-border px-3.5 h-12">
                <Mail size={18} color={theme.colors.textTertiary} className="mr-2" />
                <TextInput
                  className="flex-1 text-xs text-textPrimary font-medium h-full"
                  placeholder="name@example.com"
                  placeholderTextColor={theme.colors.textDisabled}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={email}
                  onChangeText={(val) => {
                    setEmail(val)
                    if (activeError) setClientError(null)
                  }}
                />
              </View>
            </View>

            <View className="mb-4">
              <View className="flex-row justify-between items-center mb-1.5">
                <Text className="text-xs font-bold text-textSecondary">Mật khẩu</Text>
                <TouchableOpacity
                  onPress={() => router.push('/(auth)/forgot-password')}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Text className="text-xs font-bold text-primary">Quên mật khẩu?</Text>
                </TouchableOpacity>
              </View>
              <View className="flex-row items-center bg-surfaceSubtle rounded-2xl border border-border px-3.5 h-12">
                <Lock size={18} color={theme.colors.textTertiary} className="mr-2" />
                <TextInput
                  className="flex-1 text-xs text-textPrimary font-medium h-full"
                  placeholder="••••••••"
                  placeholderTextColor={theme.colors.textDisabled}
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={(val) => {
                    setPassword(val)
                    if (activeError) setClientError(null)
                  }}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  className="p-1"
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  {showPassword ? (
                    <EyeOff size={18} color={theme.colors.textTertiary} />
                  ) : (
                    <Eye size={18} color={theme.colors.textTertiary} />
                  )}
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity
              className={`bg-primary rounded-2xl h-12 items-center justify-center mt-2 shadow-xs ${
                isLoading ? 'opacity-70' : ''
              }`}
              onPress={handleLogin}
              disabled={isLoading}
              activeOpacity={0.85}
            >
              {isLoading ? (
                <ActivityIndicator color={theme.colors.primaryForeground} />
              ) : (
                <View className="flex-row items-center justify-center">
                  <Text className="text-primaryForeground text-sm font-extrabold mr-2">Đăng nhập</Text>
                  <ArrowRight size={16} color={theme.colors.primaryForeground} />
                </View>
              )}
            </TouchableOpacity>

            <View className="flex-row items-center my-4">
              <View className="flex-1 h-[1px] bg-borderLight" />
              <Text className="text-[11px] font-semibold text-textTertiary px-3 uppercase tracking-wider">Hoặc tiếp tục với</Text>
              <View className="flex-1 h-[1px] bg-borderLight" />
            </View>

            <TouchableOpacity
              className={`bg-white rounded-2xl border border-border h-12 items-center justify-center shadow-xs ${
                !isPromptReady || isGoogleLoading || isLoading ? 'opacity-60' : ''
              }`}
              onPress={signInWithGoogle}
              disabled={!isPromptReady || isGoogleLoading || isLoading}
              activeOpacity={0.8}
            >
              {isGoogleLoading ? (
                <ActivityIndicator size="small" color={theme.colors.textPrimary} />
              ) : (
                <View className="flex-row items-center justify-center">
                  <GoogleIcon size={18} />
                  <Text className="text-xs font-bold text-textPrimary ml-2.5">Đăng nhập với Google</Text>
                </View>
              )}
            </TouchableOpacity>

            <View className="flex-row justify-center items-center mt-5">
              <Text className="text-xs text-textSecondary font-medium">Chưa có tài khoản?</Text>
              <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
                <Text className="text-xs font-bold text-primary ml-1.5">Đăng ký ngay</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
