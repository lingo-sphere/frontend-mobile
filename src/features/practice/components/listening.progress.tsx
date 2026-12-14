import { useState } from 'react'
import { ActivityIndicator, Text, View } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { api } from '@/services/api.client'
import { useTheme } from '@/contexts/theme.context'
import { progressKeys } from '@/features/progress/keys/progress.keys'
import type {
  SkillsSummary,
  WeaknessAnalysis,
  PracticeDashboardData,
} from '@/features/progress/types/progress.types'
import { Action } from '@/features/practice/components/practice.ui'
import { AnimatedSegmentedControl } from '@/components/ui/motion/animated.segmented.control'
import { formatDimensionLabel, getWeaknessTitle } from '@/features/progress/utils/progress.sync.utils'
import { tUi } from '@/i18n/ui.text'

type Weekly = { attempts?: number; accuracy?: number; correct?: number }
type Dashboard = PracticeDashboardData & {
  weekly_comparison?: {
    this_week?: { listening?: Weekly }
    last_week?: { listening?: Weekly }
    listening_improvement?: number
  }
}
type RecentSession = {
  session_id: string
  exercise_type?: string
  context_name?: string
  score_percent?: number
  status: string
}

export function ListeningProgress({
  owner,
  onContext,
  onSession,
}: {
  owner?: string
  onContext: (id: string) => void
  onSession: (session: RecentSession) => void
}) {
  const { colors } = useTheme()
  const { i18n } = useTranslation()
  const vi = i18n.language.toLowerCase().startsWith('vi')
  const [period, setPeriod] = useState('7d')
  const query = useQuery({
    queryKey: [...progressKeys.all, 'listening-detail', owner, period],
    enabled: Boolean(owner),
    queryFn: async () => {
      const id = encodeURIComponent(owner!)
      const [summary, cefr, weaknesses, dashboard, sessions] = await Promise.all([
        api.get<SkillsSummary>(`/practice/analytics/${id}/summary`, { period }),
        api.get<{ estimated_level: string; confidence: string; recommendation?: string }>(
          `/practice/analytics/${id}/skill/listening/cefr`,
          { period },
        ),
        api.get<WeaknessAnalysis[]>(`/practice/analytics/${id}/skill/listening/weaknesses`, {
          period,
        }),
        api.get<Dashboard>(`/practice/dashboard/${id}`, { period }),
        api.get<{ items: RecentSession[] }>(`/practice/listening/sessions`, {
          userId: owner,
          limit: 5,
          page: 1,
        }),
      ])
      return { summary, cefr, weaknesses, dashboard, sessions }
    },
  })
  const stats = query.data?.summary.skills?.listening
  const cefr = query.data?.cefr
  const weekly = query.data?.dashboard.weekly_comparison
  const behavior =
    query.data?.dashboard.growth_analytics?.advanced_insights?.behavioral_metrics?.listening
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
        {vi ? 'Tiến độ luyện nghe' : 'Listening progress'}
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
        <Text style={text}>
          {vi ? 'Đăng nhập để xem tiến độ.' : 'Sign in to view your progress.'}
        </Text>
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
              {vi ? 'Số câu / bài làm' : 'Questions / attempts'}: {stats?.total_questions ?? 0} /{' '}
              {stats?.total_attempts ?? 0}
            </Text>
            <Text style={text}>
              {vi ? 'Ô chép chính tả' : 'Dictation blanks'}: {stats?.dictation_words ?? 0}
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
            <Text style={text}>
              {vi ? 'Xu hướng' : 'Trend'}:{' '}
              {stats?.trend === 'IMPROVING'
                ? vi
                  ? 'Tiến bộ'
                  : 'Improving'
                : stats?.trend === 'DECLINING'
                  ? vi
                    ? 'Giảm'
                    : 'Declining'
                  : vi
                    ? 'Ổn định / chưa đủ dữ liệu'
                    : 'Stable / insufficient evidence'}
            </Text>
          </View>
          <View style={card}>
            <Text style={heading}>{vi ? 'So sánh theo tuần' : 'Weekly comparison'}</Text>
            <Text style={text}>
              {vi ? 'Tuần này' : 'This week'}:{' '}
              {weekly?.this_week?.listening?.attempts
                ? `${weekly.this_week.listening.accuracy ?? 0}%`
                : '—'}
            </Text>
            <Text style={text}>
              {vi ? 'Tuần trước' : 'Last week'}:{' '}
              {weekly?.last_week?.listening?.attempts
                ? `${weekly.last_week.listening.accuracy ?? 0}%`
                : '—'}
            </Text>
            <Text style={text}>
              {vi ? 'Thời gian trung bình (giây)' : 'Average time (seconds)'}:{' '}
              {behavior?.avg_time_seconds ?? '—'}
            </Text>
            <Text style={text}>
              {vi ? 'Số lần nghe lại trung bình' : 'Average replays'}:{' '}
              {behavior?.avg_replays ?? '—'}
            </Text>
          </View>
          <View style={card}>
            <Text style={heading}>{vi ? 'Chủ đề và dạng bài' : 'Topics and dimensions'}</Text>
            {Object.entries(stats?.by_dimension || {})
              .map(([key, value]) => ({
                key,
                value,
                label:
                  formatDimensionLabel(value.name, vi) ||
                  formatDimensionLabel(key, vi) ||
                  tUi('Kỹ năng nghe'),
              }))
              .map(({ key, value, label }) => (
              <Text key={key} style={text}>
                {label}: {Math.round(value.accuracy)}% · {value.correct}/{value.total}
              </Text>
            ))}
            {Object.entries(stats?.by_context || {})
              .filter(([key, value]) => {
                const k = String(key || '').trim().toLowerCase()
                const n = String(value?.context_name || '').trim().toLowerCase()
                return (
                  Boolean(k) &&
                  k !== 'general' &&
                  k !== 'unknown' &&
                  k !== 'unclassified' &&
                  !n.includes('chưa phân loại') &&
                  n !== 'unclassified' &&
                  Boolean(formatDimensionLabel(value?.context_name, vi))
                )
              })
              .map(([key, value]) => (
              <View key={key} style={{ gap: 6 }}>
                <Text style={text}>
                  {formatDimensionLabel(value.context_name, vi) || tUi('Chủ đề luyện nghe')}: {Math.round(value.accuracy)}% · {value.correct}/
                  {value.total}
                </Text>
                <Action
                  secondary
                  label={vi ? 'Luyện chủ đề này' : 'Practice this topic'}
                  onPress={() => onContext(key)}
                />
              </View>
            ))}
            {!stats?.total_attempts ? (
              <Text style={text}>
                {vi
                  ? 'Hoàn thành bài nghe để có dữ liệu phân tích.'
                  : 'Complete listening practice to build your analytics.'}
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
          <View style={card}>
            <Text style={heading}>{vi ? 'Các phiên gần đây' : 'Recent sessions'}</Text>
            {(query.data?.sessions.items || []).map((item) => (
              <View key={item.session_id} style={{ gap: 6 }}>
                <Text style={text}>
                  {item.context_name || item.exercise_type || 'Listening'} ·{' '}
                  {item.score_percent ?? 0}%
                </Text>
                {item.status === 'COMPLETED' ? (
                  <Action
                    secondary
                    label={vi ? 'Xem kết quả' : 'View result'}
                    onPress={() => onSession(item)}
                  />
                ) : null}
              </View>
            ))}
          </View>
        </>
      )}
    </View>
  )
}
