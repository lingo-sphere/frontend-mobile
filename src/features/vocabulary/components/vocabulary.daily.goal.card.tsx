// Khối Hero hợp nhất Mục tiêu học từ vựng hàng ngày (5-20 từ) và nút bắt đầu ôn tập SRS trên di động
import { useState } from 'react'
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useRouter } from 'expo-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronDown, ChevronUp, Flame, Trophy } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { vocabularyService } from '@/features/vocabulary/services/vocabulary.service'
import { showToast } from '@/components/ui/feedback/feedback.service'

const GOAL_OPTIONS = [5, 10, 15, 20] as const

export function VocabularyDailyGoalCard() {
  const router = useRouter()
  const { t, i18n } = useTranslation()
  const isVi = i18n.language !== 'en'
  const { colors, isDark } = useTheme()
  const queryClient = useQueryClient()
  const userId = useAuthStore((state) => state.user?.user_id)

  const [optimisticGoal, setOptimisticGoal] = useState<number | null>(null)
  const [updatingGoal, setUpdatingGoal] = useState(false)
  const [showGoalPicker, setShowGoalPicker] = useState(false)

  const { data: settings } = useQuery({
    queryKey: ['vocabulary', 'settings', userId],
    enabled: Boolean(userId),
    queryFn: () => vocabularyService.getLearningSettings(),
    staleTime: 60 * 1000,
  })

  const { data: dailyProgress } = useQuery({
    queryKey: ['vocabulary', 'daily-progress', userId],
    enabled: Boolean(userId),
    queryFn: () => vocabularyService.getDailyProgress(),
    staleTime: 20 * 1000,
  })

  const remoteGoalRaw = settings?.daily_new_cards_limit ?? settings?.daily_goal
  const remoteGoal =
    typeof remoteGoalRaw === 'number' && remoteGoalRaw >= 5 && remoteGoalRaw <= 20
      ? remoteGoalRaw
      : 20
  const dailyGoal = optimisticGoal ?? remoteGoal

  const completedToday = dailyProgress?.words_reviewed_today ?? 0
  const goalPercent = Math.min(100, Math.round((completedToday / Math.max(1, dailyGoal)) * 100))
  const isGoalReached = completedToday >= dailyGoal

  const handleSelectGoal = async (nextGoal: number) => {
    if (nextGoal === dailyGoal || updatingGoal) {
      setShowGoalPicker(false)
      return
    }
    setOptimisticGoal(nextGoal)
    try {
      setUpdatingGoal(true)
      await vocabularyService.updateLearningSettings({ daily_goal: nextGoal })
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['vocabulary', 'settings', userId] }),
        queryClient.invalidateQueries({ queryKey: ['vocabulary', 'daily-progress', userId] }),
      ])
      setShowGoalPicker(false)
    } catch {
      showToast({
        type: 'error',
        message: isVi ? 'Không thể lưu mục tiêu hôm nay.' : 'Unable to save daily goal.',
      })
    } finally {
      setOptimisticGoal(null)
      setUpdatingGoal(false)
    }
  }

  return (
    <View
      style={{
        backgroundColor: isDark ? '#171C36' : '#14192E',
        borderRadius: 22,
        borderCurve: 'continuous',
        padding: 18,
        borderWidth: 1,
        borderColor: isDark ? 'rgba(129, 140, 248, 0.25)' : 'rgba(255, 255, 255, 0.08)',
        marginBottom: 20,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          marginBottom: 12,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1, minWidth: 0 }}>
          {isGoalReached ? (
            <Trophy size={16} color="#34D399" strokeWidth={2.2} />
          ) : (
            <Flame size={16} color="#FB923C" strokeWidth={2.2} />
          )}
          <Text
            style={{ fontSize: 14, fontWeight: '800', color: '#ffffff' }}
            numberOfLines={1}
          >
            {isVi ? 'Mục tiêu hôm nay' : 'Daily Goal'}
          </Text>
        </View>

        {userId ? (
          <TouchableOpacity
            onPress={() => setShowGoalPicker((prev) => !prev)}
            activeOpacity={0.78}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 10,
              borderCurve: 'continuous',
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
            }}
          >
            <Text
              style={{
                fontSize: 11.5,
                fontWeight: '700',
                color: '#E2E8F0',
                fontVariant: ['tabular-nums'],
              }}
            >
              {isVi ? `Mục tiêu ${dailyGoal} từ` : `Goal ${dailyGoal}`}
            </Text>
            {showGoalPicker ? (
              <ChevronUp size={13} color="#CBD5E1" />
            ) : (
              <ChevronDown size={13} color="#CBD5E1" />
            )}
          </TouchableOpacity>
        ) : null}
      </View>

      {userId ? (
        <>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              marginBottom: 8,
            }}
          >
            <Text
              style={{
                fontSize: 22,
                fontWeight: '900',
                color: '#ffffff',
                letterSpacing: -0.4,
                fontVariant: ['tabular-nums'],
              }}
            >
              {completedToday}
              <Text style={{ fontSize: 14, fontWeight: '700', color: '#94A3B8' }}>
                {' '}
                / {dailyGoal} {isVi ? 'từ' : 'words'}
              </Text>
            </Text>
            <Text
              style={{
                fontSize: 13,
                fontWeight: '800',
                color: isGoalReached ? '#34D399' : '#A5B4FC',
                fontVariant: ['tabular-nums'],
              }}
            >
              {goalPercent}%
            </Text>
          </View>

          <View
            style={{
              height: 6,
              width: '100%',
              borderRadius: 999,
              backgroundColor: 'rgba(255, 255, 255, 0.12)',
              overflow: 'hidden',
              marginBottom: showGoalPicker ? 12 : 14,
            }}
          >
            <View
              style={{
                height: '100%',
                borderRadius: 999,
                backgroundColor: isGoalReached ? '#10B981' : '#6366F1',
                width: `${Math.max(goalPercent, completedToday > 0 ? 6 : 0)}%`,
              }}
            />
          </View>

          {showGoalPicker ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                paddingVertical: 8,
                paddingHorizontal: 10,
                borderRadius: 12,
                borderCurve: 'continuous',
                backgroundColor: 'rgba(255, 255, 255, 0.07)',
                marginBottom: 14,
              }}
            >
              <Text style={{ fontSize: 11.5, fontWeight: '600', color: '#CBD5E1' }}>
                {isVi ? 'Số từ mỗi ngày:' : 'Words / day:'}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {updatingGoal ? <ActivityIndicator size="small" color="#ffffff" /> : null}
                {GOAL_OPTIONS.map((option) => {
                  const active = dailyGoal === option
                  return (
                    <TouchableOpacity
                      key={option}
                      onPress={() => handleSelectGoal(option)}
                      disabled={updatingGoal}
                      activeOpacity={0.8}
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 5,
                        borderRadius: 8,
                        backgroundColor: active ? colors.primary : 'rgba(255, 255, 255, 0.1)',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '800',
                          color: '#ffffff',
                          fontVariant: ['tabular-nums'],
                        }}
                      >
                        {option}
                      </Text>
                    </TouchableOpacity>
                  )
                })}
              </View>
            </View>
          ) : null}
        </>
      ) : (
        <Text style={{ fontSize: 12.5, color: '#CBD5E1', lineHeight: 18, marginBottom: 14 }}>
          {t('vocabulary.srsLongTermDesc')}
        </Text>
      )}

      <TouchableOpacity
        activeOpacity={0.86}
        onPress={() => {
          router.push({
            pathname: '/vocabulary/srs-review',
            params: { sourceType: 'DUE_SRS', sessionType: 'REVIEW' },
          })
        }}
        style={{
          backgroundColor: colors.primary,
          paddingVertical: 12,
          borderRadius: 13,
          borderCurve: 'continuous',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#ffffff' }}>
          {t('vocabulary.startSrsSession')}
        </Text>
      </TouchableOpacity>
    </View>
  )
}
