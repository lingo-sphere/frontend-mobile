import { View, Text } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { ToeicEstimate } from '@/types/toeic.estimate'

export function ToeicEstimateCard({ estimate }: { estimate?: ToeicEstimate | null }) {
  const { t } = useTranslation()
  if (!estimate) return null
  const skills = [
    ['Listening', estimate.listening_scaled_score, 495],
    ['Reading', estimate.reading_scaled_score, 495],
    ['Speaking', estimate.speaking_scaled_score, 200],
    ['Writing', estimate.writing_scaled_score, 200],
  ] as const
  return <View className="gap-2 rounded-2xl border border-border bg-surface p-4 mb-3">
    <Text className="text-sm font-bold text-textPrimary">{t('toeicEstimate.title')}</Text>
    <View className="flex-row flex-wrap gap-3">
      {estimate.total_scaled_score != null && <Text className="font-bold text-primary">L&amp;R {estimate.total_scaled_score}/990</Text>}
      {estimate.sw_total_scaled_score != null && <Text className="font-bold text-primary">S&amp;W {estimate.sw_total_scaled_score}/400</Text>}
    </View>
    {skills.map(([skill, score, max]) => score != null && <Text key={skill} className="text-xs text-textSecondary">{skill}: {score}/{max}</Text>)}
    <Text className="text-xs text-textSecondary">{t('toeicEstimate.note')}</Text>
  </View>
}
