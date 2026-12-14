// Component modal thông báo kết thúc phiên đăng nhập do tài khoản bị tạm khóa hoặc đăng nhập từ thiết bị khác.
import { useEffect, useRef } from 'react'
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  Animated,
  Easing,
  StyleSheet,
} from 'react-native'
import { Ban, LogOut } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { theme } from '@/styles/theme'

export function SessionKickoutModal() {
  const { t, i18n } = useTranslation()
  const isVi = i18n.language === 'vi'
  const kickoutMessage = useAuthStore((state) => state.kickoutMessage)
  const kickoutReason = useAuthStore((state) => state.kickoutReason)
  const clearKickout = useAuthStore((state) => state.clearKickout)
  const isAccountBlocked = kickoutReason === 'ACCOUNT_BLOCKED'

  const fadeAnim = useRef(new Animated.Value(0)).current
  const scaleAnim = useRef(new Animated.Value(0.9)).current
  const translateYAnim = useRef(new Animated.Value(12)).current

  const isOpen = Boolean(kickoutMessage)

  useEffect(() => {
    if (isOpen) {
      fadeAnim.setValue(0)
      scaleAnim.setValue(0.9)
      translateYAnim.setValue(12)

      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 220,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 8,
          tension: 75,
          useNativeDriver: true,
        }),
        Animated.spring(translateYAnim, {
          toValue: 0,
          friction: 8,
          tension: 75,
          useNativeDriver: true,
        }),
      ]).start()
    }
  }, [isOpen, fadeAnim, scaleAnim, translateYAnim])

  if (!isOpen) return null

  const handleAcknowledge = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 160,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 0.94,
        duration: 160,
        useNativeDriver: true,
      }),
    ]).start(() => {
      clearKickout()
    })
  }

  return (
    <Modal
      visible={isOpen}
      transparent statusBarTranslucent
      animationType="none"
      onRequestClose={handleAcknowledge}
    >
      <View className="flex-1 justify-center items-center p-5">
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: 'rgba(15, 23, 42, 0.65)',
              opacity: fadeAnim,
            },
          ]}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={handleAcknowledge}
            className="flex-1"
          />
        </Animated.View>

        <Animated.View
          style={[
            {
              width: '90%',
              maxWidth: 348,
              backgroundColor: theme.colors.surface,
              borderRadius: 28,
              paddingTop: 28,
              paddingBottom: 22,
              paddingHorizontal: 20,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: theme.colors.border,
              shadowColor: '#0f172a',
              shadowOffset: { width: 0, height: 16 },
              shadowOpacity: 0.16,
              shadowRadius: 28,
              elevation: 16,
            },
            {
              opacity: fadeAnim,
              transform: [
                { scale: scaleAnim },
                { translateY: translateYAnim },
              ],
            },
          ]}
        >
          <View
            style={{
              width: 66,
              height: 66,
              borderRadius: 33,
              backgroundColor: 'rgba(225, 29, 72, 0.10)',
              borderWidth: 1.5,
              borderColor: 'rgba(225, 29, 72, 0.28)',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16,
            }}
          >
            <View
              style={{
                width: 46,
                height: 46,
                borderRadius: 23,
                backgroundColor: 'rgba(225, 29, 72, 0.18)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {isAccountBlocked ? (
                <Ban size={26} color={theme.colors.error} />
              ) : (
                <LogOut size={26} color={theme.colors.error} />
              )}
            </View>
          </View>

          <Text
            className="text-[17px] font-black text-textPrimary text-center mb-2 tracking-tight px-1"
            style={{ letterSpacing: -0.3 }}
          >
            {isAccountBlocked
              ? isVi
                ? 'Tài khoản đã bị tạm khóa'
                : 'Account Suspended'
              : t('common.sessionTerminatedTitle')}
          </Text>

          <Text className="text-[13px] text-textSecondary text-center leading-relaxed mb-6 px-1 font-medium">
            {kickoutMessage || t('common.sessionTerminatedDesc')}
          </Text>

          <View className="w-full">
            <TouchableOpacity
              className="w-full h-12 rounded-2xl items-center justify-center shadow-xs active:opacity-85"
              style={{
                backgroundColor: isAccountBlocked ? theme.colors.error : theme.colors.primary,
              }}
              onPress={handleAcknowledge}
              activeOpacity={0.85}
            >
              <Text className="text-sm font-bold text-white">
                {isAccountBlocked
                  ? isVi
                    ? 'Quay lại đăng nhập'
                    : 'Back to Login'
                  : t('common.understandAndReLogin')}
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  )
}
