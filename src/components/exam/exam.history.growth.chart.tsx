// Biểu đồ tiến bộ điểm số cho màn Lịch sử thi (LIST / CHART view toggle, dùng react-native-svg).
import { View, Text } from 'react-native'
import Svg, { Polyline, Circle, Line } from 'react-native-svg'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@/contexts/theme.context'
import type { UnifiedTestAttempt } from '@/features/toeic/hooks/use.exam.history'

export function ExamHistoryGrowthChart({ attempts }: { attempts: UnifiedTestAttempt[] }) {
  const { i18n } = useTranslation()
  const isEn = i18n.language === 'en'
  const { colors } = useTheme()

  const ordered = [...attempts]
    .filter((a) => typeof a.scoreValue === 'number' && Number.isFinite(a.scoreValue))
    .slice(0, 12)
    .reverse()

  if (ordered.length < 2) {
    return (
      <View className="bg-surface rounded-3xl p-5 border border-border/80 items-center justify-center my-2">
        <Text className="text-sm font-bold text-textPrimary">
          {isEn ? 'Not enough data for chart' : 'Chưa đủ dữ liệu vẽ biểu đồ'}
        </Text>
        <Text className="text-xs text-textSecondary text-center mt-1">
          {isEn
            ? 'Complete at least 2 tests to track your score growth over time.'
            : 'Hoàn thành ít nhất 2 bài thi để theo dõi đường tiến bộ điểm số.'}
        </Text>
      </View>
    )
  }

  const width = 300
  const height = 140
  const padX = 18
  const padY = 16
  const maxVal = Math.max(...ordered.map((a) => a.scoreValue || 0), 100)
  const minVal = 0
  const span = Math.max(1, maxVal - minVal)

  const coords = ordered.map((a, idx) => {
    const x = padX + (idx / Math.max(1, ordered.length - 1)) * (width - padX * 2)
    const y = height - padY - (((a.scoreValue || 0) - minVal) / span) * (height - padY * 2)
    return { x, y, val: a.scoreValue || 0, title: a.title }
  })

  const points = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ')

  return (
    <View className="bg-surface rounded-3xl p-4 border border-border/80 mb-4 gap-3">
      <View className="flex-row items-center justify-between">
        <Text className="text-sm font-black text-textPrimary">
          {isEn ? 'Score Growth Trend' : 'Biểu đồ tiến bộ điểm số'}
        </Text>
        <Text className="text-[11px] font-bold text-primary">
          {ordered.length} {isEn ? 'recent attempts' : 'lần gần nhất'}
        </Text>
      </View>

      <View className="items-center">
        <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
          {[0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = height - padY - ratio * (height - padY * 2)
            return (
              <Line
                key={ratio}
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke={colors.border}
                strokeDasharray="4,4"
                strokeWidth={1}
              />
            )
          })}
          <Polyline
            fill="none"
            stroke={colors.primary}
            strokeWidth={2.5}
            points={points}
          />
          {coords.map((c, idx) => (
            <Circle
              key={idx}
              cx={c.x}
              cy={c.y}
              r={4}
              fill={colors.primary}
              stroke={colors.surface}
              strokeWidth={1.5}
            />
          ))}
        </Svg>
      </View>

      <View className="flex-row justify-between px-2">
        <Text className="text-[11px] font-semibold text-textTertiary">
          {isEn ? 'Oldest' : 'Cũ nhất'}: {coords[0]?.val}
        </Text>
        <Text className="text-[11px] font-bold text-primary">
          {isEn ? 'Latest' : 'Gần nhất'}: {coords[coords.length - 1]?.val}
        </Text>
      </View>
    </View>
  )
}
