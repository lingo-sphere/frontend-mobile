// Màn hình xác thực đăng nhập và đăng ký hợp nhất với thanh chuyển đổi tab cho ứng dụng di động
import { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native'
import { useRouter, useLocalSearchParams } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import {
  User,
  Mail,
  Lock,
  Phone,
  Eye,
  EyeOff,
  Sparkles,
  AlertCircle,
  ArrowRight,
  Check,
} from 'lucide-react-native'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useGoogleAuth } from '@/features/auth/hooks/use.google.auth'
import { GoogleIcon } from '@/features/auth/components/google.icon'
import { AuthInput } from '@/features/auth/components/auth.input'
import { AuthBackground } from '@/features/auth/components/auth.background'
import { theme } from '@/styles/theme'

export default function LoginScreen() {
  const router = useRouter()
  const params = useLocalSearchParams<{ tab?: 'login' | 'register' }>()
  const { login, register, isLoading, error, clearError } = useAuthStore()
  const {
    signInWithGoogle,
    isLoading: isGoogleLoading,
    isPromptReady,
    googleError,
    clearGoogleError,
  } = useGoogleAuth()

  const [tab, setTab] = useState<'login' | 'register'>(
    params.tab === 'register' ? 'register' : 'login',
  )
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('nguyennamtinh9999@gmail.com')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [password, setPassword] = useState('12345678')
  const [showPassword, setShowPassword] = useState(false)
  const [clientError, setClientError] = useState<string | null>(null)

  const switchTab = (nextTab: 'login' | 'register') => {
    setTab(nextTab)
    setClientError(null)
    clearError()
    clearGoogleError()
  }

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
      <AuthBackground />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <ScrollView
          contentContainerClassName="flex-grow justify-center px-6 py-6"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="items-center mb-5 mt-2">
            <View className="w-16 h-16 rounded-[22px] bg-primary items-center justify-center shadow-lg shadow-emerald-500/30 mb-3">
              <Sparkles size={32} color="#ffffff" />
            </View>
            <View className="flex-row items-center bg-emerald-50 border border-emerald-200/60 px-3 py-1 rounded-full mb-1.5">
              <Text className="text-[10px] font-extrabold text-emerald-700 tracking-wider uppercase">
                ✦ AI-Powered Learning ✦
              </Text>
            </View>
            <Text className="text-2xl font-black text-slate-900 tracking-tight">LingoSphere</Text>
            <Text className="text-xs text-slate-500 text-center mt-1 px-4 font-medium">
              Học tiếng Anh thông minh với AI & Lộ trình chuẩn ETS
            </Text>
          </View>

          <View
            className="bg-white rounded-[32px] p-6 border border-slate-100 shadow-xl"
            style={{
              shadowColor: '#0f172a',
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.05,
              shadowRadius: 20,
              elevation: 4,
            }}
          >
            <View className="flex-row bg-slate-100/90 p-1 rounded-2xl mb-5">
              <TouchableOpacity
                className={`flex-1 py-2.5 rounded-xl items-center justify-center ${
                  tab === 'login' ? 'bg-white shadow-xs' : ''
                }`}
                onPress={() => switchTab('login')}
                activeOpacity={0.8}
              >
                <Text
                  className={`text-xs ${
                    tab === 'login'
                      ? 'font-black text-slate-900'
                      : 'font-bold text-slate-500'
                  }`}
                >
                  Đăng nhập
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className={`flex-1 py-2.5 rounded-xl items-center justify-center ${
                  tab === 'register' ? 'bg-white shadow-xs' : ''
                }`}
                onPress={() => switchTab('register')}
                activeOpacity={0.8}
              >
                <Text
                  className={`text-xs ${
                    tab === 'register'
                      ? 'font-black text-slate-900'
                      : 'font-bold text-slate-500'
                  }`}
                >
                  Đăng ký
                </Text>
              </TouchableOpacity>
            </View>

            {tab === 'login' ? (
              <>
                <Text className="text-lg font-black text-slate-900">Chào mừng trở lại! 👋</Text>
                <Text className="text-xs text-slate-500 mt-0.5 mb-4">
                  Đăng nhập để tiếp tục lộ trình học TOEIC của bạn
                </Text>
              </>
            ) : (
              <>
                <Text className="text-lg font-black text-slate-900">Khởi đầu hành trình 🚀</Text>
                <Text className="text-xs text-slate-500 mt-0.5 mb-4">
                  Tạo tài khoản để bứt phá mục tiêu TOEIC cùng LingoSphere
                </Text>
              </>
            )}

            {activeError && (
              <View className="flex-row items-center bg-red-50 rounded-2xl p-3 mb-4 border border-red-200">
                <AlertCircle size={18} color={theme.colors.error} />
                <Text className="flex-1 text-xs text-red-600 font-semibold ml-2.5">
                  {activeError}
                </Text>
              </View>
            )}

            {tab === 'register' && (
              <AuthInput
                label="Họ và tên"
                renderIcon={(color) => <User size={18} color={color} />}
                placeholder="Nguyễn Văn A"
                autoCorrect={false}
                value={fullName}
                onChangeText={(val) => {
                  setFullName(val)
                  if (activeError) setClientError(null)
                }}
              />
            )}

            <AuthInput
              label="Địa chỉ Email"
              renderIcon={(color) => <Mail size={18} color={color} />}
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

            {tab === 'register' && (
              <AuthInput
                label="Số điện thoại (Không bắt buộc)"
                renderIcon={(color) => <Phone size={18} color={color} />}
                placeholder="0912 345 678"
                keyboardType="phone-pad"
                value={phoneNumber}
                onChangeText={setPhoneNumber}
              />
            )}

            <AuthInput
              label="Mật khẩu"
              renderIcon={(color) => <Lock size={18} color={color} />}
              placeholder={tab === 'register' ? 'Tối thiểu 6 ký tự' : '••••••••'}
              secureTextEntry={!showPassword}
              value={password}
              onChangeText={(val) => {
                setPassword(val)
                if (activeError) setClientError(null)
              }}
              labelRight={
                tab === 'login' ? (
                  <TouchableOpacity
                    onPress={() => router.push('/(auth)/forgot-password')}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Text className="text-xs font-bold text-primary">Quên mật khẩu?</Text>
                  </TouchableOpacity>
                ) : password.length > 0 ? (
                  <View className="flex-row items-center">
                    {password.length >= 6 ? (
                      <View className="flex-row items-center bg-emerald-50 px-2 py-0.5 rounded-md">
                        <Check size={11} color={theme.colors.primary} strokeWidth={3} />
                        <Text className="text-[10px] font-bold text-emerald-700 ml-1">
                          Đủ độ dài
                        </Text>
                      </View>
                    ) : (
                      <Text className="text-[10px] font-semibold text-amber-600">
                        {password.length}/6 ký tự
                      </Text>
                    )}
                  </View>
                ) : undefined
              }
              rightElement={
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  className="p-1"
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  {showPassword ? (
                    <EyeOff size={18} color={theme.colors.textDisabled} />
                  ) : (
                    <Eye size={18} color={theme.colors.textDisabled} />
                  )}
                </TouchableOpacity>
              }
            />

            <TouchableOpacity
              className={`bg-primary rounded-2xl items-center justify-center shadow-md shadow-emerald-500/25 mt-1 ${
                isLoading ? 'opacity-70' : ''
              }`}
              style={{ height: 52 }}
              onPress={tab === 'login' ? handleLogin : handleRegister}
              disabled={isLoading}
              activeOpacity={0.85}
            >
              {isLoading ? (
                <ActivityIndicator color={theme.colors.primaryForeground} />
              ) : (
                <View className="flex-row items-center justify-center">
                  <Text className="text-white text-sm font-black mr-2">
                    {tab === 'login' ? 'Đăng nhập' : 'Đăng ký tài khoản'}
                  </Text>
                  <ArrowRight size={17} color="#ffffff" strokeWidth={2.5} />
                </View>
              )}
            </TouchableOpacity>

            {tab === 'login' && (
              <TouchableOpacity
                onPress={() => {
                  setEmail('nguyennamtinh9999@gmail.com')
                  setPassword('12345678')
                  setClientError(null)
                }}
                className="flex-row items-center justify-center py-2 px-3 rounded-xl bg-emerald-50/80 border border-emerald-200/50 mt-3"
                activeOpacity={0.7}
              >
                <Sparkles size={12} color={theme.colors.primary} />
                <Text className="text-[11px] font-bold text-emerald-700 ml-1.5">
                  Điền nhanh tài khoản thử nghiệm
                </Text>
              </TouchableOpacity>
            )}

            <View className="flex-row items-center my-4">
              <View className="flex-1 h-[1px] bg-slate-200/80" />
              <Text className="text-[10px] font-bold text-slate-400 px-3 uppercase tracking-wider">
                Hoặc tiếp tục với
              </Text>
              <View className="flex-1 h-[1px] bg-slate-200/80" />
            </View>

            <TouchableOpacity
              className={`bg-white rounded-2xl border border-slate-200 items-center justify-center shadow-xs ${
                !isPromptReady || isGoogleLoading || isLoading ? 'opacity-60' : ''
              }`}
              style={{ height: 50 }}
              onPress={signInWithGoogle}
              disabled={!isPromptReady || isGoogleLoading || isLoading}
              activeOpacity={0.8}
            >
              {isGoogleLoading ? (
                <ActivityIndicator size="small" color={theme.colors.textPrimary} />
              ) : (
                <View className="flex-row items-center justify-center">
                  <GoogleIcon size={18} />
                  <Text className="text-xs font-bold text-slate-800 ml-2.5">
                    {tab === 'login' ? 'Đăng nhập với Google' : 'Đăng ký với Google'}
                  </Text>
                </View>
              )}
            </TouchableOpacity>

            {tab === 'register' && (
              <Text className="text-[11px] text-slate-400 text-center mt-4 leading-4 px-2">
                Bằng việc đăng ký, bạn đồng ý với Điều khoản dịch vụ và Chính sách bảo mật của LingoSphere.
              </Text>
            )}

            <View className="flex-row justify-center items-center mt-5">
              <Text className="text-xs text-slate-500 font-medium">
                {tab === 'login' ? 'Chưa có tài khoản?' : 'Đã có tài khoản?'}
              </Text>
              <TouchableOpacity onPress={() => switchTab(tab === 'login' ? 'register' : 'login')}>
                <Text className="text-xs font-extrabold text-primary ml-1.5">
                  {tab === 'login' ? 'Đăng ký ngay' : 'Đăng nhập'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
