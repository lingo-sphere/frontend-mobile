// Thẻ mục tiêu học từ vựng hàng ngày (5-20 từ/ngày), tiến độ hôm nay và lối tắt ôn từ sai đồng bộ với Web trên di động
import { useState } from 'react'
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Target, Trophy, AlertTriangle, ChevronRight, Bookmark } from 'lucide-react-native'
import { theme } from '@/styles/theme'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { vocabularyService } from '@/features/vocabulary/services/vocabulary.service'
import { showToast } from '@/components/ui/feedback/feedback.service'

const GOAL_OPTIONS = [5, 10, 15, 20] as const

export interface VocabularyDailyGoalCardProps {
  onOpenWrongWords: () => void
  onOpenNotebook: () => void
}

export function VocabularyDailyGoalCard({
  onOpenWrongWords,
  onOpenNotebook,
}: VocabularyDailyGoalCardProps) {
  const { i18n } = useTranslation()
  const isVi = i18n.language !== 'en'
  const queryClient = useQueryClient()
  const userId = useAuthStore((state) => state.user?.user_id)

  const [optimisticGoal, setOptimisticGoal] = useState<number | null>(null)
  const [updatingGoal, setUpdatingGoal] = useState(false)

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

  const { data: wrongWordsRes } = useQuery({
    queryKey: ['vocabulary', 'wrong-words', 'summary', userId],
    enabled: Boolean(userId),
    queryFn: () => vocabularyService.getWrongWords({ status: 'ACTIVE', page: 1, limit: 1 }),
    staleTime: 30 * 1000,
  })

  const { data: savedRes } = useQuery({
    queryKey: ['vocabulary', 'saved', 'summary', userId],
    enabled: Boolean(userId),
    queryFn: () => vocabularyService.getSavedVocabulary({ page: 1, limit: 1 }),
    staleTime: 30 * 1000,
  })

  if (!userId) return null

  const remoteGoalRaw = settings?.daily_new_cards_limit ?? settings?.daily_goal
  const remoteGoal =
    typeof remoteGoalRaw === 'number' && remoteGoalRaw >= 5 && remoteGoalRaw <= 20
      ? remoteGoalRaw
      : 20
  const dailyGoal = optimisticGoal ?? remoteGoal

  const completedToday = dailyProgress?.words_reviewed_today ?? 0
  const goalPercent = Math.min(100, Math.round((completedToday / Math.max(1, dailyGoal)) * 100))
  const isGoalReached = completedToday >= dailyGoal
  const wrongWordsCount = wrongWordsRes?.pagination?.total ?? 0
  const savedWordsCount = savedRes?.pagination?.total ?? 0

  const handleSelectGoal = async (nextGoal: number) => {
    if (nextGoal === dailyGoal || updatingGoal) return
    setOptimisticGoal(nextGoal)
    try {
      setUpdatingGoal(true)
      await vocabularyService.updateLearningSettings({ daily_goal: nextGoal })
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['vocabulary', 'settings', userId] }),
        queryClient.invalidateQueries({ queryKey: ['vocabulary', 'daily-progress', userId] }),
      ])
      showToast({
        type: 'success',
        message: isVi ? `Đã lưu mục tiêu ${nextGoal} từ/ngày` : `Saved goal: ${nextGoal} words/day`,
      })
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
    <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-xs mb-5">
      <View className="flex-row items-center justify-between mb-3">
        <View className="flex-row items-center gap-2">
          <View className="w-9 h-9 rounded-2xl bg-primarySoft border border-primary/20 items-center justify-center">
            <Target size={18} color={theme.colors.primary} />
          </View>
          <View>
            <Text className="text-sm font-black text-textPrimary">
              {isVi ? 'Mục tiêu hôm nay' : 'Today’s Goal'}
            </Text>
            <Text className="text-[11px] font-semibold text-textSecondary">
              {completedToday} / {dailyGoal} {isVi ? 'từ đã ôn' : 'words reviewed'}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center gap-1 bg-primarySoft px-2.5 py-1 rounded-full border border-primary/20">
          {isGoalReached ? <Trophy size={12} color={theme.colors.primary} /> : null}
          <Text className="text-[11px] font-black text-primary">{goalPercent}%</Text>
        </View>
      </View>

      <View className="h-2 w-full rounded-full bg-surfaceSubtle overflow-hidden mb-3">
        <View
          className="h-full rounded-full bg-primary"
          style={{ width: `${Math.max(goalPercent, completedToday > 0 ? 6 : 0)}%` }}
        />
      </View>

      <View className="flex-row items-center justify-between mb-3.5">
        <Text className="text-[11px] font-bold text-textSecondary">
          {isVi ? 'Chọn mục tiêu:' : 'Daily target:'}
        </Text>
        <View className="flex-row items-center gap-1.5">
          {updatingGoal ? <ActivityIndicator size="small" color={theme.colors.primary} /> : null}
          {GOAL_OPTIONS.map((option) => {
            const active = dailyGoal === option
            return (
              <TouchableOpacity
                key={option}
                onPress={() => handleSelectGoal(option)}
                disabled={updatingGoal}
                activeOpacity={0.8}
                className={`px-2.5 py-1 rounded-lg border ${
                  active ? 'bg-primary border-primary' : 'bg-surfaceSubtle border-border/80'
                }`}
              >
                <Text
                  className={`text-[11px] font-extrabold ${
                    active ? 'text-white' : 'text-textSecondary'
                  }`}
                >
                  {option}
                </Text>
              </TouchableOpacity>
            )
          })}
        </View>
      </View>

      <View className="flex-row gap-2.5 pt-3 border-t border-border/60">
        <TouchableOpacity
          onPress={onOpenWrongWords}
          activeOpacity={0.82}
          className="flex-1 flex-row items-center justify-between bg-amber-50/90 px-3 py-2.5 rounded-2xl border border-amber-200/80"
        >
          <View className="flex-row items-center gap-2 flex-1 mr-1">
            <AlertTriangle size={15} color="#D97706" />
            <View className="flex-1">
              <Text className="text-[11px] font-extrabold text-amber-900" numberOfLines={1}>
                {isVi ? 'Ôn từ hay sai' : 'Wrong Words'}
              </Text>
              <Text className="text-[10px] font-bold text-amber-700">
                {wrongWordsCount} {isVi ? 'từ cần cứu' : 'to review'}
              </Text>
            </View>
          </View>
          <ChevronRight size={14} color="#D97706" />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onOpenNotebook}
          activeOpacity={0.82}
          className="flex-1 flex-row items-center justify-between bg-primarySoft/70 px-3 py-2.5 rounded-2xl border border-primary/20"
        >
          <View className="flex-row items-center gap-2 flex-1 mr-1">
            <Bookmark size={15} color={theme.colors.primary} />
            <View className="flex-1">
              <Text className="text-[11px] font-extrabold text-textPrimary" numberOfLines={1}>
                {isVi ? 'Sổ tay đã lưu' : 'Saved Words'}
              </Text>
              <Text className="text-[10px] font-bold text-primary">
                {savedWordsCount} {isVi ? 'từ vựng' : 'words'}
              </Text>
            </View>
          </View>
          <ChevronRight size={14} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>
    </View>
  )
}
