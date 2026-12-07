// Các thẻ luyện tập phong cách Tactile Soft Craft: bề mặt sạch, điểm nhấn màu tiết chế, không watermark và phản hồi nhấn đàn hồi
import { View, Text, Pressable } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { ChevronRight, type LucideIcon } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'

export interface PracticeSkillTileProps {
  title: string
  subtitle: string
  statLabel?: string
  icon: LucideIcon
  accent: string
  accentBg: string
  onPress: () => void
}

export function PracticeSkillTile({
  title,
  subtitle,
  statLabel,
  icon: Icon,
  accent,
  accentBg,
  onPress,
}: PracticeSkillTileProps) {
  const { colors, isDark } = useTheme()
  const scale = useSharedValue(1)

  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }))

  return (
    <Animated.View style={[{ width: '48.2%' }, pressStyle]}>
      <Pressable
        onPress={onPress}
        onPressIn={() => {
          scale.set(withSpring(0.965, { duration: 150, dampingRatio: 1 }))
        }}
        onPressOut={() => {
          scale.set(withSpring(1, { duration: 220, dampingRatio: 0.9 }))
        }}
        style={{
          flex: 1,
          minHeight: 146,
          backgroundColor: colors.surface,
          borderRadius: 20,
          borderCurve: 'continuous',
          padding: 15,
          borderWidth: 1,
          borderColor: isDark ? colors.border : '#E6EAF2',
          justifyContent: 'space-between',
        }}
      >
        <View>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 12,
            }}
          >
            <View
              style={{
                width: 38,
                height: 38,
                borderRadius: 12,
                borderCurve: 'continuous',
                backgroundColor: accentBg,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon size={19} color={accent} strokeWidth={2.1} />
            </View>
            <ChevronRight size={16} color={colors.textTertiary} strokeWidth={2} />
          </View>

          <Text
            style={{
              fontSize: 15,
              fontWeight: '800',
              color: colors.textPrimary,
              letterSpacing: -0.2,
            }}
            numberOfLines={1}
          >
            {title}
          </Text>
          <Text
            style={{
              fontSize: 12,
              fontWeight: '500',
              color: colors.textSecondary,
              marginTop: 3,
              lineHeight: 16.5,
            }}
            numberOfLines={2}
          >
            {subtitle}
          </Text>
        </View>

        {statLabel ? (
          <Text
            style={{
              fontSize: 11.5,
              fontWeight: '700',
              color: accent,
              marginTop: 10,
              fontVariant: ['tabular-nums'],
            }}
            numberOfLines={1}
          >
            {statLabel}
          </Text>
        ) : null}
      </Pressable>
    </Animated.View>
  )
}

export interface PracticeRowCardProps {
  title: string
  subtitle: string
  statLabel?: string
  icon: LucideIcon
  accent: string
  accentBg: string
  onPress: () => void
}

export function PracticeRowCard({
  title,
  subtitle,
  statLabel,
  icon: Icon,
  accent,
  accentBg,
  onPress,
}: PracticeRowCardProps) {
  const { colors, isDark } = useTheme()
  const scale = useSharedValue(1)

  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }))

  return (
    <Animated.View style={pressStyle}>
      <Pressable
        onPress={onPress}
        onPressIn={() => {
          scale.set(withSpring(0.975, { duration: 150, dampingRatio: 1 }))
        }}
        onPressOut={() => {
          scale.set(withSpring(1, { duration: 220, dampingRatio: 0.9 }))
        }}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: colors.surface,
          borderRadius: 18,
          borderCurve: 'continuous',
          padding: 14,
          borderWidth: 1,
          borderColor: isDark ? colors.border : '#E6EAF2',
          gap: 12,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }}>
          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: 13,
              borderCurve: 'continuous',
              backgroundColor: accentBg,
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Icon size={19} color={accent} strokeWidth={2.1} />
          </View>

          <View style={{ flex: 1, minWidth: 0 }}>
            <Text
              style={{
                fontSize: 14.5,
                fontWeight: '800',
                color: colors.textPrimary,
                letterSpacing: -0.2,
              }}
              numberOfLines={1}
            >
              {title}
            </Text>
            <Text
              style={{
                fontSize: 12,
                fontWeight: '500',
                color: colors.textSecondary,
                marginTop: 2,
              }}
              numberOfLines={1}
            >
              {subtitle}
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          {statLabel ? (
            <Text
              style={{
                fontSize: 12,
                fontWeight: '800',
                color: accent,
                fontVariant: ['tabular-nums'],
              }}
            >
              {statLabel}
            </Text>
          ) : null}
          <ChevronRight size={16} color={colors.textTertiary} strokeWidth={2} />
        </View>
      </Pressable>
    </Animated.View>
  )
}

export interface PracticeExamHeroCardProps {
  title: string
  description: string
  specLine: string
  ctaLabel: string
  onPress: () => void
}

export function PracticeExamHeroCard({
  title,
  description,
  specLine,
  ctaLabel,
  onPress,
}: PracticeExamHeroCardProps) {
  const { colors, isDark } = useTheme()
  const scale = useSharedValue(1)

  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }))

  return (
    <Animated.View style={pressStyle}>
      <Pressable
        onPress={onPress}
        onPressIn={() => {
          scale.set(withSpring(0.975, { duration: 150, dampingRatio: 1 }))
        }}
        onPressOut={() => {
          scale.set(withSpring(1, { duration: 220, dampingRatio: 0.9 }))
        }}
        style={{
          backgroundColor: isDark ? '#171C36' : '#14192E',
          borderRadius: 22,
          borderCurve: 'continuous',
          padding: 18,
          borderWidth: 1,
          borderColor: isDark ? 'rgba(129, 140, 248, 0.25)' : 'rgba(255, 255, 255, 0.08)',
        }}
      >
        <Text
          style={{
            fontSize: 17,
            fontWeight: '900',
            color: '#ffffff',
            letterSpacing: -0.3,
          }}
        >
          {title}
        </Text>
        <Text
          style={{
            fontSize: 12.5,
            color: '#CBD5E1',
            lineHeight: 18,
            marginTop: 5,
          }}
        >
          {description}
        </Text>

        <Text
          style={{
            fontSize: 12,
            fontWeight: '700',
            color: '#93C5FD',
            marginTop: 12,
            marginBottom: 14,
            fontVariant: ['tabular-nums'],
          }}
        >
          {specLine}
        </Text>

        <View
          style={{
            backgroundColor: colors.primary,
            borderRadius: 13,
            borderCurve: 'continuous',
            paddingVertical: 11.5,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ fontSize: 13.5, fontWeight: '800', color: '#ffffff' }}>
            {ctaLabel}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  )
}
