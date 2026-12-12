// Lớp nền gradient tuyến tính phủ kín phần tử cha, dùng react-native-svg nên chạy được cả iOS lẫn Android
import { useId } from 'react'
import { StyleSheet } from 'react-native'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'

interface GradientFillProps {
  colors: string[]
  /** Hướng gradient: ngang, dọc hoặc chéo (mặc định chéo trái-trên -> phải-dưới) */
  direction?: 'horizontal' | 'vertical' | 'diagonal'
  borderRadius?: number
  opacity?: number
}

const DIRECTIONS = {
  horizontal: { x1: '0%', y1: '0%', x2: '100%', y2: '0%' },
  vertical: { x1: '0%', y1: '0%', x2: '0%', y2: '100%' },
  diagonal: { x1: '0%', y1: '0%', x2: '100%', y2: '100%' },
} as const

// react-native-svg bỏ qua kênh alpha trong stopColor dạng rgba(), nên tách alpha ra thành stopOpacity
function splitColor(color: string): { color: string; alpha: number } {
  const match = color.match(/^rgba\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*\)$/i)
  if (!match) return { color, alpha: 1 }
  return { color: `rgb(${match[1]}, ${match[2]}, ${match[3]})`, alpha: Number(match[4]) }
}

export function GradientFill({
  colors,
  direction = 'diagonal',
  borderRadius = 0,
  opacity = 1,
}: GradientFillProps) {
  const id = `grad-${useId().replace(/:/g, '')}`
  const last = Math.max(1, colors.length - 1)
  return (
    <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
      <Defs>
        <LinearGradient id={id} {...DIRECTIONS[direction]}>
          {colors.map((raw, idx) => {
            const { color, alpha } = splitColor(raw)
            return (
              <Stop
                key={`${raw}-${idx}`}
                offset={`${(idx / last) * 100}%`}
                stopColor={color}
                stopOpacity={alpha * opacity}
              />
            )
          })}
        </LinearGradient>
      </Defs>
      <Rect
        x="0"
        y="0"
        width="100%"
        height="100%"
        rx={borderRadius}
        ry={borderRadius}
        fill={`url(#${id})`}
      />
    </Svg>
  )
}
