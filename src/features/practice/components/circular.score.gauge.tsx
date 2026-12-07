// Vòng tròn hiển thị điểm số hỗ trợ reactive Dark/Light mode thông qua useTheme
import React from 'react'
import { View, Text } from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import { useTheme } from '@/contexts/theme.context'

export interface CircularScoreGaugeProps {
  score: number | string
  sublabel?: string
  percent?: number
  size?: number
  strokeWidth?: number
  strokeColor?: string
  trackColor?: string
  textColor?: string
}

export function CircularScoreGauge({
  score,
  sublabel,
  percent = typeof score === 'number' ? score : 0,
  size = 88,
  strokeWidth = 7,
  strokeColor,
  trackColor,
  textColor,
}: CircularScoreGaugeProps) {
  const { colors, isDark } = useTheme()
  const resolvedStroke = strokeColor || colors.primary
  const resolvedTrack = trackColor || (isDark ? 'rgba(255, 255, 255, 0.14)' : '#e2e8f0')

  const center = size / 2
  const radius = center - strokeWidth / 2 - 2
  const circumference = 2 * Math.PI * radius
  const clampedPercent = Number.isFinite(percent) ? Math.min(100, Math.max(0, percent)) : 0
  const strokeDashoffset = circumference * (1 - clampedPercent / 100)

  return (
    <View
      style={{ width: size, height: size }}
      className="relative items-center justify-center shrink-0"
    >
      <Svg width={size} height={size}>
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={resolvedTrack}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={resolvedStroke}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="none"
          transform={`rotate(-90 ${center} ${center})`}
        />
      </Svg>
      <View className="absolute inset-0 items-center justify-center">
        <Text
          style={{ color: textColor || colors.textPrimary, fontVariant: ['tabular-nums'] }}
          className="text-2xl font-black tracking-tight text-center"
        >
          {score}
        </Text>
        {sublabel ? (
          <Text
            style={{ color: colors.textTertiary }}
            className="text-[9px] font-extrabold uppercase tracking-wider text-center mt-0.5"
          >
            {sublabel}
          </Text>
        ) : null}
      </View>
    </View>
  )
}
