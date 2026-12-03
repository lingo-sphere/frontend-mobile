// Biểu đồ mạng nhện SVG trực quan hóa năng lực các kỹ năng học tập trên thiết bị di động
import { useMemo } from 'react'
import { View, Text } from 'react-native'
import Svg, {
  Polygon,
  Line,
  Circle,
  Text as SvgText,
  G,
  Defs,
  LinearGradient,
  Stop,
} from 'react-native-svg'
import { Sparkles } from 'lucide-react-native'
import { theme } from '@/styles/theme'

export interface RadarDataPoint {
  axis: string
  value: number // 0 -> 100
  color?: string
}

interface SkillRadarChartProps {
  data: RadarDataPoint[]
  title?: string
  subtitle?: string
  accentColor?: string
  size?: number
}

export function SkillRadarChart({
  data,
  title,
  subtitle,
  accentColor = theme.colors.primary,
  size = 300,
}: SkillRadarChartProps) {
  if (!data || data.length < 3) {
    return null
  }

  const center = size / 2
  const maxRadius = size * 0.36
  const totalAxes = data.length
  const angleStep = (2 * Math.PI) / totalAxes

  // Helper tính tọa độ dựa trên góc và bán kính
  const getCoordinates = (index: number, ratio: number) => {
    const angle = index * angleStep - Math.PI / 2
    const r = maxRadius * ratio
    const x = center + r * Math.cos(angle)
    const y = center + r * Math.sin(angle)
    return { x, y, angle }
  }

  // 5 mức vòng tròn/đa giác lưới: 20%, 40%, 60%, 80%, 100%
  const gridLevels = [0.2, 0.4, 0.6, 0.8, 1.0]

  const gridPolygons = useMemo(() => {
    return gridLevels.map((level) => {
      const points = Array.from({ length: totalAxes }, (_, i) => {
        const { x, y } = getCoordinates(i, level)
        return `${x.toFixed(1)},${y.toFixed(1)}`
      }).join(' ')
      return { level, points }
    })
  }, [totalAxes, size])

  // Trục thẳng từ tâm đến đỉnh
  const axes = useMemo(() => {
    return Array.from({ length: totalAxes }, (_, i) => {
      const end = getCoordinates(i, 1.0)
      const labelPos = getCoordinates(i, 1.18)
      return {
        x1: center,
        y1: center,
        x2: end.x,
        y2: end.y,
        labelX: labelPos.x,
        labelY: labelPos.y,
        label: data[i].axis,
        value: Math.round(data[i].value),
      }
    })
  }, [totalAxes, data, size])

  // Đa giác dữ liệu người dùng
  const dataPolygon = useMemo(() => {
    const points = data.map((d, i) => {
      const ratio = Math.max(0.08, Math.min(1.0, (d.value || 0) / 100))
      const { x, y } = getCoordinates(i, ratio)
      return { x, y, raw: `${x.toFixed(1)},${y.toFixed(1)}` }
    })
    return {
      pointsString: points.map((p) => p.raw).join(' '),
      vertices: points,
    }
  }, [data, totalAxes, size])

  // Điểm trung bình tổng quát
  const averageScore = Math.round(
    data.reduce((sum, d) => sum + (d.value || 0), 0) / data.length
  )

  return (
    <View className="bg-surface rounded-3xl p-4 border border-border/80 shadow-xs mb-4">
      {/* Header */}
      <View className="flex-row items-center justify-between mb-2">
        <View className="flex-1">
          <View className="flex-row items-center gap-1.5 mb-0.5">
            <Sparkles size={14} color={accentColor} />
            <Text className="text-sm font-black text-textPrimary">
              {title || 'Biểu đồ mạng nhện kỹ năng'}
            </Text>
          </View>
          {subtitle ? (
            <Text className="text-[11px] text-textTertiary">{subtitle}</Text>
          ) : null}
        </View>

        <View className="bg-primary/10 px-2.5 py-1 rounded-xl border border-primary/20 items-center">
          <Text className="text-[10px] font-bold text-textTertiary">Trung bình</Text>
          <Text className="text-sm font-black text-primary">{averageScore}%</Text>
        </View>
      </View>

      {/* SVG Chart */}
      <View className="items-center justify-center my-2">
        <Svg width={size} height={size}>
          <Defs>
            <LinearGradient id="radarFill" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={accentColor} stopOpacity={0.4} />
              <Stop offset="100%" stopColor={accentColor} stopOpacity={0.1} />
            </LinearGradient>
          </Defs>

          {/* Vòng lưới đa giác */}
          <G>
            {gridPolygons.map(({ level, points }) => (
              <Polygon
                key={level}
                points={points}
                fill="none"
                stroke={theme.colors.border}
                strokeWidth={level === 1.0 ? 1.2 : 0.7}
                strokeDasharray={level === 1.0 ? undefined : '3,3'}
              />
            ))}
          </G>

          {/* Các trục nan hoa */}
          <G>
            {axes.map((axis, i) => (
              <Line
                key={i}
                x1={axis.x1}
                y1={axis.y1}
                x2={axis.x2}
                y2={axis.y2}
                stroke={theme.colors.border}
                strokeWidth={0.8}
              />
            ))}
          </G>

          {/* Đa giác năng lực người dùng */}
          <Polygon
            points={dataPolygon.pointsString}
            fill="url(#radarFill)"
            stroke={accentColor}
            strokeWidth={2.2}
          />

          {/* Điểm tròn ở các đỉnh */}
          {dataPolygon.vertices.map((p, i) => (
            <Circle
              key={i}
              cx={p.x}
              cy={p.y}
              r={4}
              fill="#ffffff"
              stroke={accentColor}
              strokeWidth={2}
            />
          ))}

          {/* Nhãn văn bản ở mỗi trục */}
          {axes.map((axis, i) => (
            <G key={i}>
              <SvgText
                x={axis.labelX}
                y={axis.labelY - 5}
                fontSize={10}
                fontWeight="bold"
                fill={theme.colors.textPrimary}
                textAnchor="middle"
              >
                {axis.label}
              </SvgText>
              <SvgText
                x={axis.labelX}
                y={axis.labelY + 8}
                fontSize={9}
                fontWeight="800"
                fill={axis.value >= 70 ? theme.colors.success : theme.colors.primary}
                textAnchor="middle"
              >
                {axis.value}%
              </SvgText>
            </G>
          ))}
        </Svg>
      </View>
    </View>
  )
}

