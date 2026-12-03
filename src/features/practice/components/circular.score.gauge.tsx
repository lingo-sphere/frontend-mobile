import React from 'react'
import { View, Text } from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import { theme } from '@/styles/theme'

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
  percent = typeof score === 'number' ? score : 80,
  size = 88,
  strokeWidth = 7,
  strokeColor = theme.colors.primary,
  trackColor = '#e2e8f0',
  textColor,
}: CircularScoreGaugeProps) {
  const center = size / 2
  const radius = center - strokeWidth / 2 - 2
  const circumference = 2 * Math.PI * radius
  const clampedPercent = Math.min(100, Math.max(0, percent))
  const strokeDashoffset = circumference * (1 - clampedPercent / 100)

  return (
    <View
      style={{ width: size, height: size }}
      className="relative items-center justify-center shrink-0"
    >
      <Svg width={size} height={size}>
        {/* Track Circle */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {/* Animated Progress Circle */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={strokeColor}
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
          style={textColor ? { color: textColor } : undefined}
          className="text-2xl font-black text-textPrimary tracking-tight text-center"
        >
          {score}
        </Text>
        {sublabel ? (
          <Text className="text-[9px] font-extrabold text-textTertiary uppercase tracking-wider text-center mt-0.5">
            {sublabel}
          </Text>
        ) : null}
      </View>
    </View>
  )
}
