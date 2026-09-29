// Màn hình đăng ký tài khoản học viên mới trên ứng dụng di động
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
import { User, Mail, Lock, Phone, Eye, EyeOff, AlertCircle, ArrowLeft, ArrowRight } from 'lucide-react-native'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useGoogleAuth } from '@/features/auth/hooks/use.google.auth'
import { GoogleIcon } from '@/features/auth/components/google.icon'
import { AuthInput } from '@/features/auth/components/auth.input'
import { theme } from '@/styles/theme'

export default function RegisterScreen() {
  const router = useRouter()
  const { register, isLoading, error, clearError } = useAuthStore()
  const {
    signInWithGoogle,
    isLoading: isGoogleLoading,
    isPromptReady,
    googleError,
    clearGoogleError,
  } = useGoogleAuth()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [clientError, setClientError] = useState<string | null>(null)

  const handleRegister = async () => {
    setClientError(null)
    clearError()
    clearGoogleError()

    if (!fullName.trim()) {
      setClientError('Vui lòng nhập họ và tên')
      return
    }
    if (!email.trim()) {
      setClientError('Vui lòng nhập địa chỉ email')
      return
    }
    if (!password || password.length < 6) {
      setClientError('Mật khẩu phải chứa ít nhất 6 ký tự')
      return
    }

    try {
      await register({
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        phone_number: phoneNumber.trim() || undefined,
      })
      router.push({
        pathname: '/(auth)/verify-otp',
        params: { email: email.trim().toLowerCase() },
      })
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
          contentContainerClassName="flex-grow px-6 py-4"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity
            className="flex-row items-center mb-4"
            onPress={() => router.back()}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <View className="w-10 h-10 rounded-full bg-surface border border-borderLight items-center justify-center mr-2 shadow-xs">
              <ArrowLeft size={18} color={theme.colors.textPrimary} />
            </View>
            <Text className="text-xs font-bold text-textPrimary">Quay lại</Text>
          </TouchableOpacity>

          <View className="bg-surface rounded-3xl p-6 border border-border shadow-sm">
            <Text className="text-xl font-extrabold text-textPrimary">Tạo tài khoản</Text>
            <Text className="text-xs text-textTertiary mt-1 mb-4">Bắt đầu hành trình nâng band điểm TOEIC cùng LingoSphere</Text>

            {activeError && (
              <View className="flex-row items-center bg-errorSoft rounded-2xl p-3 mb-4 border border-[#fca5a5]">
                <AlertCircle size={18} color={theme.colors.error} />
                <Text className="flex-1 text-xs text-error font-medium ml-2">{activeError}</Text>
              </View>
            )}

            <AuthInput
              label="Họ và tên"
              renderIcon={(color) => <User size={19} color={color} />}
              placeholder="Nguyễn Văn A"
              autoCorrect={false}
              value={fullName}
              onChangeText={(val) => {
                setFullName(val)
                if (activeError) setClientError(null)
              }}
            />

            <AuthInput
              label="Địa chỉ Email"
              renderIcon={(color) => <Mail size={19} color={color} />}
              placeholder="name@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              value={email}
              onChangeText={(val) => {
                setEmail(val)
                if (activeError) setClientError(null)
              }}
            />

            <AuthInput
              label="Số điện thoại (Không bắt buộc)"
              renderIcon={(color) => <Phone size={19} color={color} />}
              placeholder="0912345678"
              keyboardType="phone-pad"
              value={phoneNumber}
              onChangeText={setPhoneNumber}
            />

            <AuthInput
              label="Mật khẩu"
              renderIcon={(color) => <Lock size={19} color={color} />}
              placeholder="Tối thiểu 6 ký tự"
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={(val) => {
                setPassword(val)
                if (activeError) setClientError(null)
              }}
              rightElement={
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  className="p-1.5"
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  {showPassword ? (
                    <EyeOff size={19} color={theme.colors.textTertiary} />
                  ) : (
                    <Eye size={19} color={theme.colors.textTertiary} />
                  )}
                </TouchableOpacity>
              }
            />

            <TouchableOpacity
              className={`bg-primary rounded-2xl items-center justify-center mt-2 shadow-xs ${
                isLoading ? 'opacity-70' : ''
              }`}
              style={{ height: 52 }}
              onPress={handleRegister}
              disabled={isLoading}
              activeOpacity={0.85}
            >
              {isLoading ? (
                <ActivityIndicator color={theme.colors.primaryForeground} />
              ) : (
                <View className="flex-row items-center justify-center">
                  <Text className="text-primaryForeground text-sm font-extrabold mr-2">Đăng ký ngay</Text>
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
              className={`bg-white rounded-2xl border border-border items-center justify-center shadow-xs ${
                !isPromptReady || isGoogleLoading || isLoading ? 'opacity-60' : ''
              }`}
              style={{ height: 52 }}
              onPress={signInWithGoogle}
              disabled={!isPromptReady || isGoogleLoading || isLoading}
              activeOpacity={0.8}
            >
              {isGoogleLoading ? (
                <ActivityIndicator size="small" color={theme.colors.textPrimary} />
              ) : (
                <View className="flex-row items-center justify-center">
                  <GoogleIcon size={18} />
                  <Text className="text-xs font-bold text-textPrimary ml-2.5">Đăng ký với Google</Text>
                </View>
              )}
            </TouchableOpacity>

            <View className="flex-row justify-center items-center mt-5">
              <Text className="text-xs text-textSecondary font-medium">Đã có tài khoản?</Text>
              <TouchableOpacity onPress={() => router.replace('/(auth)/login')}>
                <Text className="text-xs font-bold text-primary ml-1.5">Đăng nhập</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
