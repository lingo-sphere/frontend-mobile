// Màn hình xác thực đăng nhập và đăng ký hợp nhất với hiệu ứng chuyển đổi tab mượt mà cho ứng dụng di động
import { isValidEmail } from '@/features/auth/lib/validation'
import { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
} from 'react-native'
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInLeft,
  FadeInRight,
  FadeOut,
  FadeOutUp,
  LinearTransition,
} from 'react-native-reanimated'
import { useRouter, useLocalSearchParams } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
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
import { AuthTabSwitcher, type AuthTab } from '@/features/auth/components/auth.tab.switcher'
import { theme } from '@/styles/theme'

const DEFAULT_STUDENT_EMAIL = 'nguyennamtinh9999@gmail.com'
const DEFAULT_STUDENT_PASSWORD = '12345678'

const FORM_LAYOUT_TRANSITION = LinearTransition.duration(260).easing(Easing.out(Easing.cubic))
const FIELD_ENTERING = FadeInDown.duration(220).easing(Easing.out(Easing.cubic))
const FIELD_EXITING = FadeOutUp.duration(160).easing(Easing.in(Easing.cubic))
const HEADING_ENTER_RIGHT = FadeInRight.duration(220).easing(Easing.out(Easing.cubic))
const HEADING_ENTER_LEFT = FadeInLeft.duration(220).easing(Easing.out(Easing.cubic))

export default function LoginScreen() {
  const router = useRouter()
  const { t } = useTranslation()
  const params = useLocalSearchParams<{ tab?: AuthTab }>()
  const { login, register, isLoading, error, clearError } = useAuthStore()
  const {
    signInWithGoogle,
    isLoading: isGoogleLoading,
    isPromptReady,
    googleError,
    clearGoogleError,
  } = useGoogleAuth()

  const initialTab: AuthTab = params.tab === 'register' ? 'register' : 'login'
  const [tab, setTab] = useState<AuthTab>(initialTab)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState(initialTab === 'login' ? DEFAULT_STUDENT_EMAIL : '')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [password, setPassword] = useState(initialTab === 'login' ? DEFAULT_STUDENT_PASSWORD : '')
  const [showPassword, setShowPassword] = useState(false)
  const [clientError, setClientError] = useState<string | null>(null)

  const switchTab = (nextTab: AuthTab) => {
    if (nextTab === tab) return
    setTab(nextTab)
    if (nextTab === 'register' && email === DEFAULT_STUDENT_EMAIL && password === DEFAULT_STUDENT_PASSWORD) {
      setEmail('')
      setPassword('')
    } else if (nextTab === 'login' && !email && !password) {
      setEmail(DEFAULT_STUDENT_EMAIL)
      setPassword(DEFAULT_STUDENT_PASSWORD)
    }
    setClientError(null)
    clearError()
    clearGoogleError()
  }

  const handleLogin = async () => {
    setClientError(null)
    clearError()
    clearGoogleError()

    if (!email.trim()) {
      setClientError(t('auth.enterEmailValidation'))
      return
    }
    if (!isValidEmail(email)) {
      setClientError(t('auth.invalidEmailFormat'))
      return
    }
    if (!password) {
      setClientError(t('auth.enterPasswordValidation'))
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
      setClientError(t('auth.enterFullNameValidation'))
      return
    }
    if (!email.trim()) {
      setClientError(t('auth.enterEmailValidation'))
      return
    }
    if (!isValidEmail(email)) {
      setClientError(t('auth.invalidEmailFormat'))
      return
    }
    if (!password || password.length < 6) {
      setClientError(t('auth.passwordMinLength'))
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
            <View className="w-16 h-16 rounded-[22px] bg-primary items-center justify-center shadow-lg shadow-indigo-500/30 mb-3">
              <Sparkles size={32} color="#ffffff" />
            </View>
            <View className="flex-row items-center bg-primarySoft border border-primary/20 px-3 py-1 rounded-full mb-1.5">
              <Text className="text-[10px] font-extrabold text-primary tracking-wider uppercase">
                {t('auth.aiPoweredLearning')}
              </Text>
            </View>
            <Text className="text-2xl font-black text-textPrimary tracking-tight">LingoSphere</Text>
            <Text className="text-xs text-textSecondary text-center mt-1 px-4 font-medium">
              {t('auth.appSlogan')}
            </Text>
          </View>

          <Animated.View layout={FORM_LAYOUT_TRANSITION} style={styles.card}>
            <AuthTabSwitcher
              activeTab={tab}
              loginLabel={t('auth.login')}
              registerLabel={t('auth.register')}
              onChangeTab={switchTab}
            />

            <View style={styles.headingWrapper}>
              <Animated.View
                key={tab}
                entering={tab === 'register' ? HEADING_ENTER_RIGHT : HEADING_ENTER_LEFT}
                layout={FORM_LAYOUT_TRANSITION}
              >
                {tab === 'login' ? (
                  <>
                    <Text className="text-lg font-black text-textPrimary">{t('auth.welcomeBack')}</Text>
                    <Text className="text-xs text-textSecondary mt-0.5 mb-4">
                      {t('auth.loginSubtitle')}
                    </Text>
                  </>
                ) : (
                  <>
                    <Text className="text-lg font-black text-textPrimary">{t('auth.startJourney')}</Text>
                    <Text className="text-xs text-textSecondary mt-0.5 mb-4">
                      {t('auth.registerSubtitle')}
                    </Text>
                  </>
                )}
              </Animated.View>
            </View>

            {activeError && (
              <Animated.View
                entering={FIELD_ENTERING}
                exiting={FIELD_EXITING}
                layout={FORM_LAYOUT_TRANSITION}
              >
                <View className="flex-row items-center bg-red-50 rounded-2xl p-3 mb-4 border border-red-200">
                  <AlertCircle size={18} color={theme.colors.error} />
                  <Text className="flex-1 text-xs text-red-600 font-semibold ml-2.5">
                    {activeError}
                  </Text>
                </View>
              </Animated.View>
            )}

            {tab === 'register' && (
              <Animated.View
                entering={FIELD_ENTERING}
                exiting={FIELD_EXITING}
                layout={FORM_LAYOUT_TRANSITION}
              >
                <AuthInput
                  label={t('auth.fullName')}
                  renderIcon={(color) => <User size={18} color={color} />}
                  placeholder={t('auth.fullNamePlaceholder')}
                  autoCorrect={false}
                  value={fullName}
                  onChangeText={(val) => {
                    setFullName(val)
                    if (activeError) setClientError(null)
                  }}
                />
              </Animated.View>
            )}

            <Animated.View layout={FORM_LAYOUT_TRANSITION}>
              <AuthInput
                label={t('auth.email')}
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
            </Animated.View>

            {tab === 'register' && (
              <Animated.View
                entering={FIELD_ENTERING}
                exiting={FIELD_EXITING}
                layout={FORM_LAYOUT_TRANSITION}
              >
                <AuthInput
                  label={t('auth.phoneOptional')}
                  renderIcon={(color) => <Phone size={18} color={color} />}
                  placeholder="0912 345 678"
                  keyboardType="phone-pad"
                  value={phoneNumber}
                  onChangeText={setPhoneNumber}
                />
              </Animated.View>
            )}

            <Animated.View layout={FORM_LAYOUT_TRANSITION}>
              <AuthInput
                label={t('auth.password')}
                renderIcon={(color) => <Lock size={18} color={color} />}
                placeholder={tab === 'register' ? t('auth.passwordMinLength') : '••••••••'}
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
                      <Text className="text-xs font-bold text-primary">{t('auth.forgotPassword')}</Text>
                    </TouchableOpacity>
                  ) : password.length > 0 ? (
                    <View className="flex-row items-center">
                      {password.length >= 6 ? (
                        <View className="flex-row items-center bg-emerald-50 px-2 py-0.5 rounded-md">
                          <Check size={11} color={theme.colors.primary} strokeWidth={3} />
                          <Text className="text-[10px] font-bold text-emerald-700 ml-1">
                            {t('auth.lengthSufficient')}
                          </Text>
                        </View>
                      ) : (
                        <Text className="text-[10px] font-semibold text-amber-600">
                          {t('auth.charsCount', { current: password.length, total: 6 })}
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
            </Animated.View>

            <Animated.View layout={FORM_LAYOUT_TRANSITION}>
              <TouchableOpacity
                className={`bg-primary rounded-2xl items-center justify-center shadow-md shadow-indigo-500/25 mt-1 ${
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
                      {tab === 'login' ? t('auth.login') : t('auth.registerButton')}
                    </Text>
                    <ArrowRight size={17} color="#ffffff" strokeWidth={2.5} />
                  </View>
                )}
              </TouchableOpacity>

              <View className="flex-row items-center my-4">
                <View className="flex-1 h-[1px] bg-border" />
                <Text className="text-[10px] font-bold text-textTertiary px-3 uppercase tracking-wider">
                  {t('auth.orContinueWith')}
                </Text>
                <View className="flex-1 h-[1px] bg-border" />
              </View>

              <TouchableOpacity
                className={`bg-surface rounded-2xl border border-border items-center justify-center shadow-xs ${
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
                    <Text className="text-xs font-bold text-textPrimary ml-2.5">
                      {tab === 'login' ? t('auth.loginWithGoogle') : t('auth.registerGoogle')}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>

              {tab === 'register' && (
                <Animated.View
                  entering={FadeIn.duration(220)}
                  exiting={FadeOut.duration(140)}
                  layout={FORM_LAYOUT_TRANSITION}
                >
                  <Text className="text-[11px] text-textTertiary text-center mt-4 leading-4 px-2">
                    {t('auth.agreeTerms')}
                  </Text>
                </Animated.View>
              )}

              <View className="flex-row justify-center items-center mt-5">
                <Text className="text-xs text-textSecondary font-medium">
                  {tab === 'login' ? t('auth.noAccount') : t('auth.hasAccount')}
                </Text>
                <TouchableOpacity onPress={() => switchTab(tab === 'login' ? 'register' : 'login')}>
                  <Text className="text-xs font-extrabold text-primary ml-1.5">
                    {tab === 'login' ? t('auth.registerNow') : t('auth.login')}
                  </Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: 32,
    padding: 24,
    borderWidth: 1,
    borderColor: theme.colors.border,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 20,
    elevation: 4,
  },
  headingWrapper: {
    overflow: 'hidden',
  },
})
