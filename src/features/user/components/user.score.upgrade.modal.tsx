// Modal xác nhận cập nhật điểm số mới (kỷ lục mới hoặc kết quả test đầu vào) vào hồ sơ năng lực học viên trên ứng dụng di động
import { useState } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native'
import { Award, Sparkles, TrendingUp, TrendingDown, Check, ClipboardCheck } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { theme } from '@/styles/theme'
import { AppBottomSheet } from '@/components/ui/modal/app.bottom.sheet'

export interface ScoreBreakdown {
  total: number
  listening?: number
  reading?: number
  speaking?: number
  writing?: number
  skillsType?: '2SKILLS' | '4SKILLS'
}

export interface UserScoreUpgradeModalProps {
  visible: boolean
  onClose: () => void
  examTitle: string
  currentScores: ScoreBreakdown
  newScores: ScoreBreakdown
  currentTargetScore?: number
  onConfirm: () => Promise<void> | void
  /** record: điểm cao hơn hồ sơ; placement: kết quả test đầu vào (có thể cao hoặc thấp hơn) */
  variant?: 'record' | 'placement'
}

export function UserScoreUpgradeModal({
  visible,
  onClose,
  examTitle,
  currentScores,
  newScores,
  currentTargetScore,
  onConfirm,
  variant = 'record',
}: UserScoreUpgradeModalProps) {
  const { t } = useTranslation()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const diffTotal = newScores.total - currentScores.total
  const diffListening = (newScores.listening ?? 0) - (currentScores.listening ?? 0)
  const diffReading = (newScores.reading ?? 0) - (currentScores.reading ?? 0)
  const diffSpeaking = (newScores.speaking ?? 0) - (currentScores.speaking ?? 0)
  const diffWriting = (newScores.writing ?? 0) - (currentScores.writing ?? 0)

  const isTargetSurpassed =
    currentTargetScore !== undefined && newScores.total >= currentTargetScore
  const is4Skills =
    newScores.skillsType === '4SKILLS' ||
    currentScores.skillsType === '4SKILLS' ||
    Boolean(newScores.speaking || newScores.writing)

  const diffSw = diffSpeaking + diffWriting
  const isImproved = diffTotal > 0 || (is4Skills && diffSw > 0 && diffTotal >= 0)
  const isLower = !isImproved && (diffTotal < 0 || (is4Skills && diffSw < 0))
  const isRecord = variant === 'record' && isImproved
  const placementDesc = isLower
    ? t('modals.placementLowerDesc')
    : isImproved
      ? t('modals.placementHigherDesc')
      : t('modals.placementSameDesc')

  const handleConfirmClick = async () => {
    try {
      setIsSubmitting(true)
      await onConfirm()
      onClose()
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={t('modals.updateScoreTitle')}
      subtitle={examTitle}
      footer={
        <View className="flex-row gap-2.5">
          <TouchableOpacity
            className="flex-1 py-3 rounded-xl bg-surfaceSubtle items-center border border-border"
            onPress={onClose}
            disabled={isSubmitting}
            activeOpacity={0.7}
          >
            <Text className="text-xs font-bold text-textSecondary">{t('modals.keepOldScore')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            className="flex-1 flex-row py-3 rounded-xl bg-primary items-center justify-center shadow-xs gap-1.5"
            onPress={handleConfirmClick}
            disabled={isSubmitting}
            activeOpacity={0.85}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color={theme.colors.white} />
            ) : (
              <>
                <Sparkles size={15} color={theme.colors.white} />
                <Text className="text-xs font-bold text-white">{t('modals.updateProfileScore')}</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      }
    >
      <View className="gap-3.5 pb-2">
        {isRecord ? (
          <View className="flex-row items-center gap-3 p-3.5 bg-amber-500/10 border border-amber-500/20 rounded-2xl">
            <View className="w-10 h-10 rounded-xl bg-amber-500/20 items-center justify-center">
              <Award size={22} color={theme.colors.warning} />
            </View>
            <View className="flex-1">
              <View className="flex-row items-center gap-1.5">
                <Text className="text-xs font-extrabold text-amber-700 dark:text-amber-400">
                  {t('modals.newRecord')}
                </Text>
                <TrendingUp size={13} color={theme.colors.warning} />
              </View>
              <Text className="text-[11px] text-textSecondary leading-4 mt-0.5">
                {t('modals.newRecordDesc')}
              </Text>
            </View>
          </View>
        ) : (
          <View className="flex-row items-center gap-3 p-3.5 bg-primary/10 border border-primary/20 rounded-2xl">
            <View className="w-10 h-10 rounded-xl bg-primary/15 items-center justify-center">
              <ClipboardCheck size={22} color={theme.colors.primary} />
            </View>
            <View className="flex-1">
              <View className="flex-row items-center gap-1.5">
                <Text className="text-xs font-extrabold text-primary">
                  {t('modals.placementResult')}
                </Text>
                {isLower ? (
                  <TrendingDown size={13} color={theme.colors.error} />
                ) : isImproved ? (
                  <TrendingUp size={13} color={theme.colors.primary} />
                ) : null}
              </View>
              <Text className="text-[11px] text-textSecondary leading-4 mt-0.5">
                {placementDesc}
              </Text>
            </View>
          </View>
        )}

        <View className="flex-row gap-2.5">
          <View className="flex-1 bg-surfaceSubtle/60 border border-border rounded-2xl p-3.5">
            <Text className="text-[10px] font-bold text-textTertiary uppercase tracking-wider mb-2">
              {t('modals.currentProfile')}
            </Text>
            <View className="items-baseline flex-row gap-1">
              <Text className="text-2xl font-black text-textSecondary">
                {currentScores.total}
              </Text>
              <Text className="text-[10px] text-textTertiary">{t('common.scoreUnit')}</Text>
            </View>

            <View className="mt-2.5 pt-2.5 border-t border-border/60 gap-1.5">
              {currentScores.listening !== undefined && (
                <View className="flex-row justify-between items-center">
                  <Text className="text-[11px] text-textTertiary">{t('toeic.listening')}:</Text>
                  <Text className="text-[11px] font-semibold text-textSecondary">
                    {currentScores.listening}
                  </Text>
                </View>
              )}
              {currentScores.reading !== undefined && (
                <View className="flex-row justify-between items-center">
                  <Text className="text-[11px] text-textTertiary">{t('toeic.reading')}:</Text>
                  <Text className="text-[11px] font-semibold text-textSecondary">
                    {currentScores.reading}
                  </Text>
                </View>
              )}
              {is4Skills && currentScores.speaking !== undefined && (
                <View className="flex-row justify-between items-center">
                  <Text className="text-[11px] text-textTertiary">{t('practice.speaking')}:</Text>
                  <Text className="text-[11px] font-semibold text-textSecondary">
                    {currentScores.speaking}
                  </Text>
                </View>
              )}
              {is4Skills && currentScores.writing !== undefined && (
                <View className="flex-row justify-between items-center">
                  <Text className="text-[11px] text-textTertiary">{t('practice.writing')}:</Text>
                  <Text className="text-[11px] font-semibold text-textSecondary">
                    {currentScores.writing}
                  </Text>
                </View>
              )}
            </View>
          </View>

          <View className="flex-1 bg-primarySoft/30 border border-primary/40 rounded-2xl p-3.5">
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-[10px] font-extrabold text-primary uppercase tracking-wider">
                {t('modals.newExamScore')}
              </Text>
              {diffTotal > 0 && (
                <View className="bg-emerald-500/15 px-1.5 py-0.5 rounded-md">
                  <Text className="text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">
                    +{diffTotal}
                  </Text>
                </View>
              )}
              {diffTotal < 0 && (
                <View className="bg-rose-500/15 px-1.5 py-0.5 rounded-md">
                  <Text className="text-[10px] font-extrabold text-rose-600 dark:text-rose-400">
                    {diffTotal}
                  </Text>
                </View>
              )}
            </View>
            <View className="items-baseline flex-row gap-1">
              <Text className="text-2xl font-black text-primary">
                {newScores.total}
              </Text>
              <Text className="text-[10px] font-semibold text-primary">{t('common.scoreUnit')}</Text>
            </View>

            <View className="mt-2.5 pt-2.5 border-t border-primary/20 gap-1.5">
              {newScores.listening !== undefined && (
                <View className="flex-row justify-between items-center">
                  <Text className="text-[11px] text-textSecondary">{t('toeic.listening')}:</Text>
                  <View className="flex-row items-center gap-1">
                    <Text className="text-[11px] font-bold text-textPrimary">
                      {newScores.listening}
                    </Text>
                    {diffListening > 0 && (
                      <Text className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400">
                        +{diffListening}
                      </Text>
                    )}
                    {diffListening < 0 && (
                      <Text className="text-[9px] font-bold text-rose-600 dark:text-rose-400">
                        {diffListening}
                      </Text>
                    )}
                  </View>
                </View>
              )}
              {newScores.reading !== undefined && (
                <View className="flex-row justify-between items-center">
                  <Text className="text-[11px] text-textSecondary">{t('toeic.reading')}:</Text>
                  <View className="flex-row items-center gap-1">
                    <Text className="text-[11px] font-bold text-textPrimary">
                      {newScores.reading}
                    </Text>
                    {diffReading > 0 && (
                      <Text className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400">
                        +{diffReading}
                      </Text>
                    )}
                    {diffReading < 0 && (
                      <Text className="text-[9px] font-bold text-rose-600 dark:text-rose-400">
                        {diffReading}
                      </Text>
                    )}
                  </View>
                </View>
              )}
              {is4Skills && newScores.speaking !== undefined && (
                <View className="flex-row justify-between items-center">
                  <Text className="text-[11px] text-textSecondary">{t('practice.speaking')}:</Text>
                  <View className="flex-row items-center gap-1">
                    <Text className="text-[11px] font-bold text-textPrimary">
                      {newScores.speaking}
                    </Text>
                    {diffSpeaking > 0 && (
                      <Text className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400">
                        +{diffSpeaking}
                      </Text>
                    )}
                    {diffSpeaking < 0 && (
                      <Text className="text-[9px] font-bold text-rose-600 dark:text-rose-400">
                        {diffSpeaking}
                      </Text>
                    )}
                  </View>
                </View>
              )}
              {is4Skills && newScores.writing !== undefined && (
                <View className="flex-row justify-between items-center">
                  <Text className="text-[11px] text-textSecondary">{t('practice.writing')}:</Text>
                  <View className="flex-row items-center gap-1">
                    <Text className="text-[11px] font-bold text-textPrimary">
                      {newScores.writing}
                    </Text>
                    {diffWriting > 0 && (
                      <Text className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400">
                        +{diffWriting}
                      </Text>
                    )}
                    {diffWriting < 0 && (
                      <Text className="text-[9px] font-bold text-rose-600 dark:text-rose-400">
                        {diffWriting}
                      </Text>
                    )}
                  </View>
                </View>
              )}
            </View>
          </View>
        </View>

        {isTargetSurpassed && (
          <View className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex-row items-center gap-2.5">
            <Check size={16} color={theme.colors.primary} />
            <Text className="text-[11px] text-emerald-700 dark:text-emerald-300 flex-1 leading-4">
              {t('modals.targetSurpassed', { target: currentTargetScore })}
            </Text>
          </View>
        )}
      </View>
    </AppBottomSheet>
  )
}
