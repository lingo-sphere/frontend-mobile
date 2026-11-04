// Biểu đồ đường cong diện tích SVG trực quan hóa tiến độ tăng trưởng điểm số trên thiết bị di động
import { useState, useId } from 'react'
import { useTranslation } from 'react-i18next'
import {
  View,
  Text,
  LayoutChangeEvent,
} from 'react-native'
import Svg, {
  Path,
  Defs,
  LinearGradient,
  Stop,
  Line,
  Circle,
  Text as SvgText,
  G,
  Rect,
} from 'react-native-svg'
import { Sparkles, Calendar } from 'lucide-react-native'
import { theme } from '@/styles/theme'
import type { GrowthChartDataPoint } from '@/features/progress/hooks/use.progress.growth.analytics'

export interface GrowthMobileChartProps {
  data: GrowthChartDataPoint[]
  unit?: string
  maxScore?: number
  baselineScore?: number
  targetScore?: number
  accentColor?: string
  height?: number
  emptyMessage?: string
}

export function GrowthMobileChart({
  data,
  unit = '%',
  maxScore = 100,
  baselineScore,
  targetScore,
  accentColor = theme.colors.primary,
  height = 220,
  emptyMessage,
}: GrowthMobileChartProps) {
  const { t } = useTranslation()
  const displayEmptyMessage = emptyMessage || t('progressScreen.emptyGrowthChart')
  const gradientId = useId()
  const [containerWidth, setContainerWidth] = useState<number>(340)
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width
    if (w > 0 && Math.abs(w - containerWidth) > 2) {
      setContainerWidth(Math.round(w))
    }
  }

  const paddingLeft = 34
  const paddingRight = 68
  const paddingTop = 20
  const paddingBottom = 26

  const plotWidth = Math.max(120, containerWidth - paddingLeft - paddingRight)
  const plotHeight = Math.max(80, height - paddingTop - paddingBottom)

  const activePoint =
    selectedIndex !== null && data[selectedIndex]
      ? data[selectedIndex]
      : data.length > 0
        ? data[data.length - 1]
        : null

  if (!data || data.length === 0) {
    return (
      <View
        onLayout={handleLayout}
        style={{ height }}
        className="w-full bg-surfaceSubtle/60 rounded-3xl border border-dashed border-border items-center justify-center p-6"
      >
        <View className="w-12 h-12 rounded-2xl bg-primarySoft/60 items-center justify-center mb-3">
          <Sparkles size={22} color={accentColor} />
        </View>
        <Text className="text-xs font-bold text-textPrimary text-center mb-1">
          {t('progressScreen.startBreakthroughJourney')}
        </Text>
        <Text className="text-[11px] text-textTertiary text-center leading-4 max-w-[240px]">
          {displayEmptyMessage}
        </Text>
      </View>
    )
  }

  const yTicks =
    maxScore <= 100
      ? [0, 25, 50, 75, 100]
      : [0, 250, 500, 750, 990]

  const getY = (val: number) => {
    const clamped = Math.max(0, Math.min(maxScore, val))
    const ratio = clamped / maxScore
    return paddingTop + plotHeight - ratio * plotHeight
  }

  const coords = data.map((pt, index) => {
    const x =
      data.length === 1
        ? paddingLeft + plotWidth / 2
        : paddingLeft + (index / (data.length - 1)) * plotWidth
    const y = getY(pt.score)
    return { x, y, pt, index }
  })

  let linePath = ''
  let areaPath = ''

  if (coords.length === 1) {
    const cy = coords[0].y
    linePath = `M ${paddingLeft} ${cy} L ${paddingLeft + plotWidth} ${cy}`
    areaPath = `M ${paddingLeft} ${cy} L ${paddingLeft + plotWidth} ${cy} L ${paddingLeft + plotWidth} ${paddingTop + plotHeight} L ${paddingLeft} ${paddingTop + plotHeight} Z`
  } else if (coords.length > 1) {
    let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`
    for (let i = 0; i < coords.length - 1; i++) {
      const p0 = coords[i === 0 ? i : i - 1]
      const p1 = coords[i]
      const p2 = coords[i + 1]
      const p3 = coords[i + 2 < coords.length ? i + 2 : i + 1]

      const dx = p2.x - p1.x
      if (dx <= 0.5) {
        d += ` L ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
        continue
      }

      const cp1x = p1.x + dx * 0.36
      const cp2x = p2.x - dx * 0.36
      const cp1y = p1.y + (p2.y - p0.y) * 0.18
      const cp2y = p2.y - (p3.y - p1.y) * 0.18

      d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
    }
    linePath = d
    const first = coords[0]
    const last = coords[coords.length - 1]
    const bottomY = (paddingTop + plotHeight).toFixed(1)
    areaPath = `${d} L ${last.x.toFixed(1)} ${bottomY} L ${first.x.toFixed(1)} ${bottomY} Z`
  }

  const rawBaselineY =
    typeof baselineScore === 'number' && baselineScore > 0 ? getY(baselineScore) : null
  const rawTargetY =
    typeof targetScore === 'number' && targetScore > 0 ? getY(targetScore) : null

  let baselineBadgeY = rawBaselineY
  let targetBadgeY = rawTargetY
  if (rawBaselineY !== null && rawTargetY !== null) {
    const diff = Math.abs(rawBaselineY - rawTargetY)
    if (diff < 18) {
      if (rawTargetY < rawBaselineY) {
        targetBadgeY = rawTargetY - (18 - diff) / 2
        baselineBadgeY = rawBaselineY + (18 - diff) / 2
      } else {
        targetBadgeY = rawTargetY + (18 - diff) / 2
        baselineBadgeY = rawBaselineY - (18 - diff) / 2
      }
    }
  }

  const maxTicks = 5
  const step = Math.max(1, Math.ceil((coords.length - 1) / (maxTicks - 1)))
  const visibleTicks = coords.filter(
    (c, idx) => idx === 0 || idx === coords.length - 1 || idx % step === 0
  )

  return (
    <View onLayout={handleLayout} className="w-full">
      {activePoint && (
        <View className="mb-2 bg-surfaceSubtle/80 border border-border/80 rounded-2xl p-2.5 flex-row items-center justify-between">
          <View className="flex-1 pr-2">
            <View className="flex-row items-center gap-1.5">
              <Text className="text-xs font-extrabold text-textPrimary" numberOfLines={1}>
                {activePoint.stage}
              </Text>
              {activePoint.isBaseline && (
                <View className="bg-amber-500/15 px-1.5 py-0.2 rounded">
                  <Text className="text-[9px] font-bold text-amber-700 dark:text-amber-400">
                    Baseline
                  </Text>
                </View>
              )}
            </View>
            <View className="flex-row items-center gap-1 mt-0.5">
              <Calendar size={10} color={theme.colors.textTertiary} />
              <Text className="text-[10px] text-textTertiary" numberOfLines={1}>
                {activePoint.fullDate || activePoint.dateLabel}
                {activePoint.metaLabel ? ` • ${activePoint.metaLabel}` : ''}
              </Text>
            </View>
          </View>
          <View className="items-end">
            <Text className="text-base font-black text-primary">
              {activePoint.score}
              <Text className="text-[11px] font-bold text-textSecondary">{unit}</Text>
            </Text>
            {activePoint.tooltipExtra && (
              <Text className="text-[9px] font-semibold text-textTertiary">
                {activePoint.tooltipExtra}
              </Text>
            )}
          </View>
        </View>
      )}

      <View className="bg-surface rounded-3xl border border-border/80 p-2 shadow-xs">
        <Svg width={containerWidth - 16} height={height}>
          <Defs>
            <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={accentColor} stopOpacity="0.22" />
              <Stop offset="75%" stopColor={accentColor} stopOpacity="0.05" />
              <Stop offset="100%" stopColor={accentColor} stopOpacity="0.00" />
            </LinearGradient>
          </Defs>

          {yTicks.map((tick) => {
            const y = getY(tick)
            return (
              <G key={`ytick-${tick}`}>
                <Line
                  x1={paddingLeft}
                  y1={y}
                  x2={paddingLeft + plotWidth}
                  y2={y}
                  stroke={theme.colors.borderLight}
                  strokeDasharray="3,3"
                  strokeWidth="0.8"
                />
                <SvgText
                  x={paddingLeft - 6}
                  y={y + 3.5}
                  fontSize="9"
                  fill={theme.colors.textTertiary}
                  textAnchor="end"
                  fontWeight="500"
                >
                  {tick}
                </SvgText>
              </G>
            )
          })}

          {rawTargetY !== null && (
            <G>
              <Line
                x1={paddingLeft}
                y1={rawTargetY}
                x2={paddingLeft + plotWidth + 6}
                y2={rawTargetY}
                stroke={theme.colors.primary}
                strokeDasharray="4,3"
                strokeWidth="1.2"
              />
              {targetBadgeY !== null && (
                <G>
                  <Rect
                    x={paddingLeft + plotWidth + 6}
                    y={targetBadgeY - 8}
                    width={56}
                    height={16}
                    rx={4}
                    fill={theme.colors.primary}
                    opacity={0.12}
                  />
                  <SvgText
                    x={paddingLeft + plotWidth + 34}
                    y={targetBadgeY + 3.5}
                    fontSize="8.5"
                    fill={theme.colors.primary}
                    fontWeight="700"
                    textAnchor="middle"
                  >
                    {targetScore}
                    {t('progressScreen.targetUnitLabel', { unit })}
                  </SvgText>
                </G>
              )}
            </G>
          )}

          {rawBaselineY !== null && (
            <G>
              <Line
                x1={paddingLeft}
                y1={rawBaselineY}
                x2={paddingLeft + plotWidth + 6}
                y2={rawBaselineY}
                stroke={theme.colors.warning}
                strokeDasharray="4,3"
                strokeWidth="1.2"
              />
              {baselineBadgeY !== null && (
                <G>
                  <Rect
                    x={paddingLeft + plotWidth + 6}
                    y={baselineBadgeY - 8}
                    width={56}
                    height={16}
                    rx={4}
                    fill={theme.colors.warning}
                    opacity={0.15}
                  />
                  <SvgText
                    x={paddingLeft + plotWidth + 34}
                    y={baselineBadgeY + 3.5}
                    fontSize="8.5"
                    fill={theme.colors.warning}
                    fontWeight="700"
                    textAnchor="middle"
                  >
                    {baselineScore}
                    {unit} Baseline
                  </SvgText>
                </G>
              )}
            </G>
          )}

          {areaPath ? <Path d={areaPath} fill={`url(#${gradientId})`} /> : null}

          {linePath ? (
            <Path
              d={linePath}
              fill="none"
              stroke={accentColor}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}

          {visibleTicks.map((c) => {
            return (
              <G key={`xtick-${c.index}`}>
                <Line
                  x1={c.x}
                  y1={paddingTop + plotHeight}
                  x2={c.x}
                  y2={paddingTop + plotHeight + 4}
                  stroke={theme.colors.border}
                  strokeWidth="1"
                />
                <SvgText
                  x={c.x}
                  y={paddingTop + plotHeight + 15}
                  fontSize="9"
                  fill={theme.colors.textTertiary}
                  textAnchor="middle"
                  fontWeight="500"
                >
                  {c.pt.dateLabel}
                </SvgText>
              </G>
            )
          })}

          {coords.map((c) => {
            const isSelected = activePoint === c.pt
            return (
              <G key={`point-${c.index}`}>
                <Circle
                  cx={c.x}
                  cy={c.y}
                  r={isSelected ? 6 : 3.5}
                  fill={isSelected ? accentColor : theme.colors.surface}
                  stroke={accentColor}
                  strokeWidth={isSelected ? 2.5 : 1.8}
                />
                {isSelected && (
                  <Circle
                    cx={c.x}
                    cy={c.y}
                    r={2}
                    fill={theme.colors.surface}
                  />
                )}
                <Circle
                  cx={c.x}
                  cy={c.y}
                  r={16}
                  fill="transparent"
                  onPress={() => setSelectedIndex(c.index)}
                />
              </G>
            )
          })}
        </Svg>
      </View>
    </View>
  )
}
