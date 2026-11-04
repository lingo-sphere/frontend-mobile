// Modal điều chỉnh điểm số mục tiêu TOEIC của học viên với các mốc điểm chuẩn
import { useState, useMemo } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native'
import { useTranslation } from 'react-i18next'
import { Check } from 'lucide-react-native'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { userService } from '@/features/user/services/user.service'
import { AppBottomSheet } from '@/components/ui/modal/app.bottom.sheet'
import { showToast } from '@/components/ui/feedback/feedback.service'
import { theme } from '@/styles/theme'

interface UserScoreEditModalProps {
  visible: boolean
  onClose: () => void
}

export function UserScoreEditModal({ visible, onClose }: UserScoreEditModalProps) {
  const { t } = useTranslation()
  const user = useAuthStore((state) => state.user)
  const setUser = useAuthStore((state) => state.setUser)

  const currentTarget = user?.target_toeic_score ?? user?.target_score ?? 650
  const [selectedScore, setSelectedScore] = useState(currentTarget)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const scoreMilestones = useMemo(
    () => [
      { score: 450, desc: t('modals.milestone450') },
      { score: 550, desc: t('modals.milestone550') },
      { score: 650, desc: t('modals.milestone650') },
      { score: 750, desc: t('modals.milestone750') },
      { score: 850, desc: t('modals.milestone850') },
      { score: 900, desc: t('modals.milestone900') },
    ],
    [t],
  )

  const handleSave = async () => {
    try {
      setIsSubmitting(true)
      await userService.updateProfile({
        target_toeic_score: selectedScore,
      })

      if (user) {
        setUser({
          ...user,
          target_score: selectedScore,
          target_toeic_score: selectedScore,
        })
      }

      showToast({
        type: 'success',
        message: t('modals.scoreTargetUpdated', { score: selectedScore }),
      })
      onClose()
    } catch {
      showToast({
        type: 'error',
        message: t('modals.scoreTargetError'),
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={t('modals.editScoreTitle')}
      subtitle={t('modals.editScoreDesc')}
      footer={
        <View className="flex-row gap-2.5">
          <TouchableOpacity
            className="flex-1 py-3 rounded-xl bg-surfaceSubtle items-center border border-border"
            onPress={onClose}
            disabled={isSubmitting}
            activeOpacity={0.7}
          >
            <Text className="text-xs font-bold text-textSecondary">{t('common.cancel')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 flex-row py-3 rounded-xl bg-primary items-center justify-center shadow-xs"
            onPress={handleSave}
            disabled={isSubmitting}
            activeOpacity={0.85}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color={theme.colors.white} />
            ) : (
              <>
                <Check size={15} color={theme.colors.white} style={{ marginRight: 6 }} />
                <Text className="text-xs font-bold text-white">{t('modals.saveScore')}</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      }
    >
      <View className="gap-2 pb-2">
        {scoreMilestones.map((item) => {
          const isSelected = selectedScore === item.score

          return (
            <TouchableOpacity
              key={item.score}
              className={`flex-row justify-between items-center bg-background border rounded-2xl px-4 py-3 ${
                isSelected ? 'border-primary bg-primarySoft/40' : 'border-border'
              }`}
              onPress={() => setSelectedScore(item.score)}
              activeOpacity={0.7}
            >
              <View className="flex-1 pr-2">
                <Text
                  className={`text-base font-black ${
                    isSelected ? 'text-primary' : 'text-textPrimary'
                  }`}
                >
                  {item.score}+
                </Text>
                <Text className="text-[11px] text-textTertiary mt-0.5">{item.desc}</Text>
              </View>

              <View
                className={`w-5 h-5 rounded-full border-2 items-center justify-center ${
                  isSelected ? 'border-primary' : 'border-border'
                }`}
              >
                {isSelected ? <View className="w-2.5 h-2.5 rounded-full bg-primary" /> : null}
              </View>
            </TouchableOpacity>
          )
        })}
      </View>
    </AppBottomSheet>
  )
}
