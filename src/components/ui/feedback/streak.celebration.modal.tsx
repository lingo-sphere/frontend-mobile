// Component modal vinh danh chuỗi Streak học tập liên tục cho học viên trên ứng dụng di động
import { useEffect, useRef, useState, useCallback } from 'react'
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  Animated,
  Easing,
  StyleSheet,
} from 'react-native'
import { Flame, Trophy, Sparkles, X, ArrowRight, ShieldCheck } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useSegments } from 'expo-router'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { notificationService } from '@/features/notifications/services/notification.service'
import { userService } from '@/features/user/services/user.service'
import { storage } from '@/lib/storage'
import { theme } from '@/styles/theme'

export function StreakCelebrationModal() {
  const { t } = useTranslation()
  const segments = useSegments()
  const user = useAuthStore((s) => s.user)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const isAuthLoading = useAuthStore((s) => s.isLoading)

  const [isOpen, setIsOpen] = useState(false)
  const [streak, setStreak] = useState(1)
  const [isNewRecord, setIsNewRecord] = useState(false)
  const [streakFreezesLeft, setStreakFreezesLeft] = useState<number | undefined>(undefined)
  const [notificationId, setNotificationId] = useState<string | null>(null)

  const fadeAnim = useRef(new Animated.Value(0)).current
  const scaleAnim = useRef(new Animated.Value(0.9)).current
  const translateYAnim = useRef(new Animated.Value(14)).current
  const pulseAnim = useRef(new Animated.Value(1)).current

  const isInAuthFlow = segments[0] === '(auth)'
  const userId = user?.user_id

  const checkStreakNotification = useCallback(async () => {
    if (!isAuthenticated || isAuthLoading || isInAuthFlow) return

    const today = new Date().toISOString().split('T')[0]
    const dailyKey = userId ? `lingo_streak_daily_${userId}` : ''

    try {
      const list = await notificationService.getMyNotifications({
        is_read: false,
        category: 'GAMIFICATION',
      })

      let foundEventNotif = false
      if (Array.isArray(list) && list.length > 0) {
        const notif = list.find((n) => n.notification_type === 'STREAK_UPDATED' && !n.is_read)
        if (notif) {
          const notifData = (notif.data || {}) as Record<string, unknown>
          const currentStreak = Number(notifData.current_streak) || user?.streak_count || 1
          const record = !!notifData.is_new_record
          const freezes = notifData.streak_freezes_left !== undefined ? Number(notifData.streak_freezes_left) : undefined

          setStreak(currentStreak)
          setIsNewRecord(record)
          setStreakFreezesLeft(freezes)
          setNotificationId(notif._id || notif.id || null)
          setIsOpen(true)
          foundEventNotif = true
          if (dailyKey) {
            await storage.set(dailyKey, today)
          }
        }
      }

      if (foundEventNotif) return

      let streakCount = user?.streak_count ?? 0
      let freezesLeft: number | undefined = undefined

      if (streakCount < 1) {
        const gamification = await userService.getGamificationProfile().catch(() => null)
        if (gamification) {
          streakCount = gamification.current_streak ?? 0
          freezesLeft = gamification.streak_freezes_left
        }
      }

      if (streakCount >= 1 && dailyKey) {
        const lastCelebrated = await storage.get<string>(dailyKey)
        if (lastCelebrated !== today) {
          setStreak(streakCount)
          setIsNewRecord(false)
          setStreakFreezesLeft(freezesLeft)
          setNotificationId(null)
          setIsOpen(true)
          await storage.set(dailyKey, today)
        }
      }
    } catch {
      return
    }
  }, [isAuthenticated, isAuthLoading, isInAuthFlow, userId, user?.streak_count])

  useEffect(() => {
    checkStreakNotification()
  }, [checkStreakNotification])

  useEffect(() => {
    if (isOpen) {
      fadeAnim.setValue(0)
      scaleAnim.setValue(0.9)
      translateYAnim.setValue(14)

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

      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.08,
            duration: 800,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      ).start()
    }
  }, [isOpen, fadeAnim, scaleAnim, translateYAnim, pulseAnim])

  if (!isOpen) return null

  const handleDismiss = () => {
    if (notificationId) {
      notificationService.markAsRead(notificationId).catch(() => {})
    }
    if (userId) {
      const today = new Date().toISOString().split('T')[0]
      storage.set(`lingo_streak_daily_${userId}`, today).catch(() => {})
    }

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
      setIsOpen(false)
    })
  }

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="none"
      onRequestClose={handleDismiss}
    >
      <View className="flex-1 justify-center items-center p-5">
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: 'rgba(15, 23, 42, 0.72)',
              opacity: fadeAnim,
            },
          ]}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={handleDismiss}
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
              paddingTop: 24,
              paddingBottom: 22,
              paddingHorizontal: 22,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: 'rgba(245, 158, 11, 0.3)',
              shadowColor: '#f59e0b',
              shadowOffset: { width: 0, height: 16 },
              shadowOpacity: 0.18,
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
          <TouchableOpacity
            onPress={handleDismiss}
            className="absolute top-4 right-4 p-1 rounded-full"
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <X size={18} color={theme.colors.textTertiary} />
          </TouchableOpacity>

          <View className="mb-3">
            {isNewRecord ? (
              <View className="flex-row items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30">
                <Trophy size={13} color="#f59e0b" />
                <Text className="text-[11px] font-black uppercase text-amber-600 tracking-wider">
                  {t('dashboard.newRecord') || 'Kỷ lục mới!'}
                </Text>
              </View>
            ) : (
              <View className="flex-row items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/10 border border-orange-500/20">
                <Sparkles size={13} color="#f97316" />
                <Text className="text-[11px] font-bold text-orange-600">
                  {t('dashboard.keepStreak') || 'Giữ vững chuỗi học tập!'}
                </Text>
              </View>
            )}
          </View>

          <Animated.View
            style={{
              width: 80,
              height: 80,
              borderRadius: 40,
              backgroundColor: '#ffedd5',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16,
              borderWidth: 2,
              borderColor: 'rgba(249, 115, 22, 0.3)',
              transform: [{ scale: pulseAnim }],
            }}
          >
            <View
              style={{
                width: 62,
                height: 62,
                borderRadius: 31,
                backgroundColor: '#f97316',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Flame size={36} color="#ffffff" fill="#ffffff" />
            </View>
          </Animated.View>

          <Text className="text-2xl font-black text-textPrimary text-center mb-1.5 tracking-tight">
            {streak} {t('common.streakDays') || 'Ngày Liên Tiếp!'}
          </Text>

          <Text className="text-xs text-textSecondary text-center leading-relaxed mb-4 px-1">
            {isNewRecord
              ? (t('dashboard.streakNewRecordDesc') || 'Tuyệt đỉnh! Bạn vừa lập kỷ lục chuỗi Streak dài nhất từ trước tới nay. Hãy tiếp tục bứt phá nhé!')
              : streak >= 7
              ? (t('dashboard.streakStrongDesc') || 'Phong độ rất vững vàng! Thói quen học tập hàng ngày đang đưa bạn đến gần mục tiêu hơn bao giờ hết.')
              : (t('dashboard.streakNormalDesc') || 'Một ngày học tập tuyệt vời đã hoàn thành. Hãy quay lại vào ngày mai để tiếp tục chuỗi nhé!')}
          </Text>

          {streakFreezesLeft !== undefined && streakFreezesLeft > 0 && (
            <View className="flex-row items-center justify-center gap-1.5 p-2 rounded-xl bg-slate-50 border border-slate-200/80 mb-4 w-full">
              <ShieldCheck size={14} color="#0284c7" />
              <Text className="text-[11px] text-slate-600">
                {t('dashboard.streakFreezesCount', { count: streakFreezesLeft }) || `Bạn đang có ${streakFreezesLeft} Khiên bảo vệ Streak`}
              </Text>
            </View>
          )}

          <TouchableOpacity
            className="w-full h-12 rounded-2xl items-center justify-center flex-row shadow-xs active:opacity-85"
            style={{ backgroundColor: '#f97316' }}
            onPress={handleDismiss}
            activeOpacity={0.85}
          >
            <Text className="text-sm font-bold text-white mr-2">
              {t('dashboard.continueLearning') || 'Tiếp tục học ngay'}
            </Text>
            <ArrowRight size={16} color="#ffffff" />
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  )
}
