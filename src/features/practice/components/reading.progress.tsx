// Tab Tiến độ Reading trên Mobile: tổng quan, CEFR, kỹ năng thành phần, tốc độ đọc và điểm yếu.

import { useState } from 'react'
import { ActivityIndicator, Text, View } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { api } from '@/services/api.client'
import { useTheme } from '@/contexts/theme.context'
import { progressKeys } from '@/features/progress/keys/progress.keys'
import type {
  PracticeDashboardData,
  SkillsSummary,
  WeaknessAnalysis,
} from '@/features/progress/types/progress.types'
import { Action } from '@/features/practice/components/practice.ui'
import { AnimatedSegmentedControl } from '@/components/ui/motion/animated.segmented.control'
import { formatReadingSkillLabel } from '@/features/practice/lib/reading.display'
import { getWeaknessTitle, isOpaqueDimensionKey } from '@/features/progress/utils/progress.sync.utils'

type ReadingBehavior = {
  avg_reading_speed_wpm?: number
  avg_time_per_question_seconds?: number
  total_reading_time_seconds?: number
}

export function ReadingProgress({
  owner,
  onPractice,
}: {
  owner?: string
  onPractice: () => void
}) {
  const { colors } = useTheme()
  const { i18n } = useTranslation()
  const vi = i18n.language.toLowerCase().startsWith('vi')
  const [period, setPeriod] = useState('7d')
  const query = useQuery({
    queryKey: [...progressKeys.all, 'reading-detail', owner, period],
    enabled: Boolean(owner),
    queryFn: async () => {
      const id = encodeURIComponent(owner!)
      const [summary, cefr, weaknesses, dashboard] = await Promise.all([
        api.get<SkillsSummary>(`/practice/analytics/${id}/summary`, { period }),
        api.get<{ estimated_level: string; confidence: string; recommendation?: string }>(
          `/practice/analytics/${id}/skill/reading/cefr`,
          { period },
        ),
        api.get<WeaknessAnalysis[]>(`/practice/analytics/${id}/skill/reading/weaknesses`, {
          period,
        }),
        api.get<PracticeDashboardData>(`/practice/dashboard/${id}`, { period }),
      ])
      return { summary, cefr, weaknesses, dashboard }
    },
  })
  const stats = query.data?.summary.skills?.reading
  const cefr = query.data?.cefr
  const behavior = (
    query.data?.dashboard?.growth_analytics?.advanced_insights?.behavioral_metrics as
      | Record<string, ReadingBehavior | undefined>
      | undefined
  )?.reading
  const wpm = Math.round(behavior?.avg_reading_speed_wpm ?? 0)
  const avgSeconds = Math.round(behavior?.avg_time_per_question_seconds ?? 0)
  const totalMinutes = Math.round((behavior?.total_reading_time_seconds ?? 0) / 60)
  const dimensions = Object.entries(stats?.by_dimension || {}).filter(
    ([key]) => key !== 'general' && !isOpaqueDimensionKey(key),
  )

  const card = {
    padding: 16,
    gap: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  } as const
  const heading = { color: colors.textPrimary, fontWeight: '700' as const, fontSize: 16 }
  const text = { color: colors.textSecondary, lineHeight: 22 }

  return (
    <View style={{ gap: 14 }}>
      <Text accessibilityRole="header" style={heading}>
        {vi ? 'Tiến độ luyện đọc' : 'Reading progress'}
      </Text>
      <AnimatedSegmentedControl
        value={period}
        onChange={setPeriod}
        options={[
          { value: '7d', label: vi ? '7 ngày' : '7 days' },
          { value: '30d', label: vi ? '30 ngày' : '30 days' },
          { value: '90d', label: vi ? '90 ngày' : '90 days' },
          { value: 'all', label: vi ? 'Tất cả' : 'All' },
        ]}
      />
      {!owner ? (
        <Text style={text}>{vi ? 'Đăng nhập để xem tiến độ.' : 'Sign in to view your progress.'}</Text>
      ) : query.isPending ? (
        <ActivityIndicator color={colors.primary} />
      ) : query.error ? (
        <View style={card}>
          <Text accessibilityRole="alert" style={text}>
            {query.error.message}
          </Text>
          <Action secondary label={vi ? 'Thử lại' : 'Retry'} onPress={() => void query.refetch()} />
        </View>
      ) : (
        <>
          <View style={card}>
            <Text style={heading}>{vi ? 'Tổng quan' : 'Overview'}</Text>
            <Text style={text}>
              {vi ? 'Độ chính xác' : 'Accuracy'}:{' '}
              {stats?.total_questions ? `${Math.round(stats.accuracy)}%` : '—'}
            </Text>
            <Text style={text}>
              {vi ? 'Bài đọc / câu hỏi đã làm' : 'Passages / questions'}: {stats?.total_attempts ?? 0} /{' '}
              {stats?.total_questions ?? 0}
            </Text>
            <Text style={text}>
              CEFR:{' '}
              {cefr && cefr.confidence !== 'LOW'
                ? cefr.estimated_level
                : vi
                  ? 'Chưa đủ dữ liệu'
                  : 'Not enough evidence'}
            </Text>
            {cefr?.confidence ? (
              <Text style={text}>
                {vi ? 'Độ tin cậy' : 'Confidence'}: {cefr.confidence}
              </Text>
            ) : null}
            {cefr?.recommendation ? <Text style={text}>{cefr.recommendation}</Text> : null}
          </View>

          <View style={card}>
            <Text style={heading}>{vi ? 'Nhịp độ đọc' : 'Reading pace'}</Text>
            <Text style={text}>
              {vi ? 'Tốc độ đọc' : 'Reading speed'}: {wpm > 0 ? `${wpm} WPM` : '—'}
            </Text>
            <Text style={text}>
              {vi ? 'Thời gian mỗi câu' : 'Time per question'}: {avgSeconds > 0 ? `${avgSeconds}s` : '—'}
            </Text>
            <Text style={text}>
              {vi ? 'Tổng thời gian đọc' : 'Total reading time'}:{' '}
              {totalMinutes > 0 ? `${totalMinutes} ${vi ? 'phút' : 'min'}` : '—'}
            </Text>
          </View>

          <View style={card}>
            <Text style={heading}>{vi ? 'Kỹ năng đọc hiểu' : 'Reading sub-skills'}</Text>
            {dimensions.map(([key, value]) => (
              <Text key={key} style={text}>
                {formatReadingSkillLabel(key.toUpperCase(), vi)}: {Math.round(value.accuracy)}% ·{' '}
                {value.correct}/{value.total}
              </Text>
            ))}
            {!dimensions.length ? (
              <Text style={text}>
                {vi
                  ? 'Hoàn thành thêm bài đọc Part 6 và Part 7 để có phân tích chi tiết.'
                  : 'Complete more Part 6 and Part 7 passages for a detailed breakdown.'}
              </Text>
            ) : null}
          </View>

          <View style={card}>
            <Text style={heading}>{vi ? 'Điểm yếu cần ôn' : 'Weaknesses to review'}</Text>
            {(query.data?.weaknesses || []).map((item, index) => (
              <View key={`${item.dimension_id}-${index}`} style={{ gap: 6 }}>
                <Text style={text}>
                  {getWeaknessTitle(item, vi)} · {Math.round(item.accuracy)}%
                </Text>
                {item.recommended_actions?.map((action) => (
                  <Text key={action} style={text}>
                    • {action}
                  </Text>
                ))}
              </View>
            ))}
            {!query.data?.weaknesses.length ? (
              <Text style={text}>
                {vi
                  ? 'Chưa ghi nhận điểm yếu trong khoảng thời gian này.'
                  : 'No weaknesses recorded for this period.'}
              </Text>
            ) : null}
          </View>

          <Action label={vi ? 'Vào luyện đọc' : 'Practice reading'} onPress={onPractice} />
        </>
      )}
    </View>
  )
}
