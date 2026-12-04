// Các thẻ giao diện Bento có hiệu ứng nhấn đàn hồi và tương thích sáng tối cho màn hình Trung tâm Luyện tập
import { View, Text, Pressable } from 'react-native'
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated'
import type { LucideIcon } from 'lucide-react-native'
import { ArrowRight, Award, ClipboardCheck, Compass, Sparkles, Target } from 'lucide-react-native'

const ENTER_EASING = Easing.bezier(0.22, 1, 0.36, 1)

export interface BentoTone {
  accent: string
  cardBg: string
  cardBorder: string
  iconBg: string
  iconBorder: string
  badgeBg: string
  badgeText: string
  ctaBg: string
  ctaText: string
}

export interface PracticeSkillBentoTileProps {
  title: string
  highlight: string
  badge: string
  ctaLabel: string
  icon: LucideIcon
  tone: BentoTone
  delay?: number
  onPress: () => void
}

export function PracticeSkillBentoTile({
  title,
  highlight,
  badge,
  ctaLabel,
  icon: Icon,
  tone,
  delay = 0,
  onPress,
}: PracticeSkillBentoTileProps) {
  const scale = useSharedValue(1)

  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }))

  return (
    <Animated.View
      entering={FadeInDown.delay(delay).duration(340).easing(ENTER_EASING)}
      style={{ width: '48.2%' }}
    >
      <Animated.View collapsable={false} style={[{ flex: 1 }, pressStyle]}>
        <Pressable
          onPress={onPress}
          onPressIn={() => {
            scale.set(withSpring(0.955, { damping: 18, stiffness: 340 }))
          }}
          onPressOut={() => {
            scale.set(withSpring(1, { damping: 15, stiffness: 260 }))
          }}
          style={{
            flex: 1,
            minHeight: 176,
            backgroundColor: tone.cardBg,
            borderRadius: 26,
            padding: 15,
            borderWidth: 1.2,
            borderColor: tone.cardBorder,
            overflow: 'hidden',
            justifyContent: 'space-between',
            shadowColor: tone.accent,
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.1,
            shadowRadius: 12,
            elevation: 2,
          }}
        >
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              right: -14,
              bottom: -14,
              opacity: 0.085,
              transform: [{ rotate: '-14deg' }],
            }}
          >
            <Icon size={86} color={tone.accent} strokeWidth={1.6} />
          </View>

          <View>
            <View className="flex-row items-center justify-between mb-3">
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 16,
                  backgroundColor: tone.iconBg,
                  borderWidth: 1,
                  borderColor: tone.iconBorder,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon size={21} color={tone.accent} strokeWidth={2.2} />
              </View>

              <View
                style={{
                  paddingHorizontal: 8,
                  paddingVertical: 3.5,
                  borderRadius: 9,
                  backgroundColor: tone.badgeBg,
                }}
              >
                <Text
                  style={{
                    fontSize: 9.5,
                    fontWeight: '900',
                    color: tone.badgeText,
                    letterSpacing: 0.3,
                  }}
                  numberOfLines={1}
                >
                  {badge}
                </Text>
              </View>
            </View>

            <Text
              className="text-[14.5px] font-black text-textPrimary leading-[19.5px]"
              numberOfLines={2}
            >
              {title}
            </Text>
            <Text
              className="text-[11px] font-semibold text-textSecondary mt-1 leading-4"
              numberOfLines={2}
            >
              {highlight}
            </Text>
          </View>

          <View className="flex-row items-center justify-between mt-3.5 pt-2.5 border-t border-black/5 dark:border-white/10">
            <Text style={{ fontSize: 11.5, fontWeight: '800', color: tone.ctaText }}>
              {ctaLabel}
            </Text>
            <View
              style={{
                width: 26,
                height: 26,
                borderRadius: 10,
                backgroundColor: tone.ctaBg,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ArrowRight size={13} color="#ffffff" strokeWidth={2.6} />
            </View>
          </View>
        </Pressable>
      </Animated.View>
    </Animated.View>
  )
}

export interface PracticeGrammarRibbonProps {
  title: string
  desc: string
  badge: string
  highlight: string
  icon: LucideIcon
  tone: BentoTone
  delay?: number
  onPress: () => void
}

export function PracticeGrammarRibbon({
  title,
  desc,
  badge,
  highlight,
  icon: Icon,
  tone,
  delay = 0,
  onPress,
}: PracticeGrammarRibbonProps) {
  const scale = useSharedValue(1)

  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }))

  return (
    <Animated.View
      entering={FadeInDown.delay(delay).duration(340).easing(ENTER_EASING)}
    >
      <Animated.View collapsable={false} style={pressStyle}>
        <Pressable
          onPress={onPress}
          onPressIn={() => {
            scale.set(withSpring(0.97, { damping: 18, stiffness: 340 }))
          }}
          onPressOut={() => {
            scale.set(withSpring(1, { damping: 15, stiffness: 260 }))
          }}
          style={{
            backgroundColor: tone.cardBg,
            borderRadius: 26,
            padding: 16,
            borderWidth: 1.2,
            borderColor: tone.cardBorder,
            overflow: 'hidden',
            shadowColor: tone.accent,
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.09,
            shadowRadius: 12,
            elevation: 2,
          }}
        >
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              right: -12,
              bottom: -16,
              opacity: 0.08,
              transform: [{ rotate: '-10deg' }],
            }}
          >
            <Icon size={88} color={tone.accent} strokeWidth={1.5} />
          </View>

          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-3.5 flex-1 mr-3">
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 17,
                  backgroundColor: tone.iconBg,
                  borderWidth: 1,
                  borderColor: tone.iconBorder,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon size={23} color={tone.accent} strokeWidth={2.2} />
              </View>

              <View className="flex-1">
                <View className="flex-row items-center flex-wrap gap-1.5 mb-1">
                  <View
                    style={{
                      paddingHorizontal: 8,
                      paddingVertical: 2.5,
                      borderRadius: 8,
                      backgroundColor: tone.badgeBg,
                    }}
                  >
                    <Text style={{ fontSize: 9.5, fontWeight: '900', color: tone.badgeText }}>
                      {badge}
                    </Text>
                  </View>
                  <Text className="text-[11px] font-bold text-textTertiary" numberOfLines={1}>
                    • {highlight}
                  </Text>
                </View>
                <Text className="text-[15px] font-black text-textPrimary leading-5" numberOfLines={1}>
                  {title}
                </Text>
                <Text className="text-[11.5px] text-textSecondary mt-1 leading-4" numberOfLines={2}>
                  {desc}
                </Text>
              </View>
            </View>

            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 12,
                backgroundColor: tone.ctaBg,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ArrowRight size={16} color="#ffffff" strokeWidth={2.5} />
            </View>
          </View>
        </Pressable>
      </Animated.View>
    </Animated.View>
  )
}

export interface PracticeExamArenaCardProps {
  badgePrimary: string
  badgeSecondary: string
  title: string
  desc: string
  firstMetricLabel: string
  secondMetricLabel: string
  thirdMetricLabel: string
  ctaLabel: string
  delay?: number
  onPress: () => void
}

export function PracticeExamArenaCard({
  badgePrimary,
  badgeSecondary,
  title,
  desc,
  firstMetricLabel,
  secondMetricLabel,
  thirdMetricLabel,
  ctaLabel,
  delay = 0,
  onPress,
}: PracticeExamArenaCardProps) {
  const scale = useSharedValue(1)

  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }))

  return (
    <Animated.View
      entering={FadeInDown.delay(delay).duration(360).easing(ENTER_EASING)}
    >
      <Animated.View collapsable={false} style={pressStyle}>
        <Pressable
          onPress={onPress}
          onPressIn={() => {
            scale.set(withSpring(0.97, { damping: 18, stiffness: 340 }))
          }}
          onPressOut={() => {
            scale.set(withSpring(1, { damping: 15, stiffness: 260 }))
          }}
          style={{
            backgroundColor: '#052E2B',
            borderRadius: 28,
            padding: 18,
            borderWidth: 1.2,
            borderColor: 'rgba(52, 211, 153, 0.35)',
            overflow: 'hidden',
            shadowColor: '#059669',
            shadowOffset: { width: 0, height: 10 },
            shadowOpacity: 0.24,
            shadowRadius: 18,
            elevation: 5,
          }}
        >
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              right: -34,
              top: -34,
              width: 148,
              height: 148,
              borderRadius: 74,
              backgroundColor: 'rgba(16, 185, 129, 0.22)',
            }}
          />
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: -26,
              bottom: -36,
              width: 120,
              height: 120,
              borderRadius: 60,
              backgroundColor: 'rgba(45, 212, 191, 0.14)',
            }}
          />

          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center gap-2">
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 16,
                  backgroundColor: 'rgba(16, 185, 129, 0.22)',
                  borderWidth: 1,
                  borderColor: 'rgba(52, 211, 153, 0.4)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Award size={22} color="#34D399" strokeWidth={2.2} />
              </View>
              <View className="flex-row items-center gap-1.5">
                <View
                  style={{
                    paddingHorizontal: 9,
                    paddingVertical: 3.5,
                    borderRadius: 9,
                    backgroundColor: 'rgba(16, 185, 129, 0.2)',
                    borderWidth: 1,
                    borderColor: 'rgba(52, 211, 153, 0.38)',
                  }}
                >
                  <Text style={{ fontSize: 10, fontWeight: '900', color: '#6EE7B7', letterSpacing: 0.4 }}>
                    {badgePrimary}
                  </Text>
                </View>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 3,
                    paddingHorizontal: 8,
                    paddingVertical: 3.5,
                    borderRadius: 9,
                    backgroundColor: 'rgba(56, 189, 248, 0.18)',
                    borderWidth: 1,
                    borderColor: 'rgba(125, 211, 252, 0.35)',
                  }}
                >
                  <Sparkles size={10} color="#7DD3FC" />
                  <Text style={{ fontSize: 9.5, fontWeight: '900', color: '#BAE6FD' }}>
                    {badgeSecondary}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          <Text className="text-[17px] font-black text-white leading-6 mb-1.5">
            {title}
          </Text>
          <Text className="text-xs text-emerald-100/80 leading-5 mb-4">
            {desc}
          </Text>

          <View className="flex-row items-center gap-2 mb-4">
            <View
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
                paddingVertical: 8,
                paddingHorizontal: 6,
                borderRadius: 13,
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.12)',
              }}
            >
              <ClipboardCheck size={12.5} color="#6EE7B7" />
              <Text className="text-[10.5px] font-bold text-white" numberOfLines={1}>
                {firstMetricLabel}
              </Text>
            </View>

            <View
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
                paddingVertical: 8,
                paddingHorizontal: 6,
                borderRadius: 13,
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.12)',
              }}
            >
              <Target size={12.5} color="#6EE7B7" />
              <Text className="text-[10.5px] font-bold text-white" numberOfLines={1}>
                {secondMetricLabel}
              </Text>
            </View>

            <View
              style={{
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
                paddingVertical: 8,
                paddingHorizontal: 6,
                borderRadius: 13,
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.12)',
              }}
            >
              <Compass size={12.5} color="#6EE7B7" />
              <Text className="text-[10.5px] font-bold text-white" numberOfLines={1}>
                {thirdMetricLabel}
              </Text>
            </View>
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              backgroundColor: '#10B981',
              borderRadius: 16,
              paddingVertical: 11.5,
            }}
          >
            <Text className="text-[13px] font-black text-emerald-950">{ctaLabel}</Text>
            <ArrowRight size={15} color="#022C22" strokeWidth={2.8} />
          </View>
        </Pressable>
      </Animated.View>
    </Animated.View>
  )
}

export interface PracticeUtilityBentoTileProps {
  badge: string
  title: string
  subtitle: string
  icon: LucideIcon
  tone: BentoTone
  delay?: number
  onPress: () => void
}

export function PracticeUtilityBentoTile({
  badge,
  title,
  subtitle,
  icon: Icon,
  tone,
  delay = 0,
  onPress,
}: PracticeUtilityBentoTileProps) {
  const scale = useSharedValue(1)

  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }))

  return (
    <Animated.View
      entering={FadeInDown.delay(delay).duration(340).easing(ENTER_EASING)}
      style={{ width: '48.2%' }}
    >
      <Animated.View collapsable={false} style={[{ flex: 1 }, pressStyle]}>
        <Pressable
          onPress={onPress}
          onPressIn={() => {
            scale.set(withSpring(0.955, { damping: 18, stiffness: 340 }))
          }}
          onPressOut={() => {
            scale.set(withSpring(1, { damping: 15, stiffness: 260 }))
          }}
          style={{
            flex: 1,
            minHeight: 148,
            backgroundColor: tone.cardBg,
            borderRadius: 24,
            padding: 14,
            borderWidth: 1.2,
            borderColor: tone.cardBorder,
            overflow: 'hidden',
            justifyContent: 'space-between',
          }}
        >
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              right: -12,
              bottom: -12,
              opacity: 0.085,
              transform: [{ rotate: '-12deg' }],
            }}
          >
            <Icon size={72} color={tone.accent} strokeWidth={1.6} />
          </View>

          <View>
            <View className="flex-row items-center justify-between mb-2.5">
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 14,
                  backgroundColor: tone.iconBg,
                  borderWidth: 1,
                  borderColor: tone.iconBorder,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon size={19} color={tone.accent} strokeWidth={2.2} />
              </View>
              <View
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 10,
                  backgroundColor: tone.badgeBg,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ArrowRight size={13} color={tone.accent} strokeWidth={2.5} />
              </View>
            </View>

            <Text
              style={{
                fontSize: 9.5,
                fontWeight: '900',
                color: tone.badgeText,
                textTransform: 'uppercase',
                letterSpacing: 0.4,
              }}
              numberOfLines={1}
            >
              {badge}
            </Text>
            <Text
              className="text-[13.5px] font-black text-textPrimary leading-[18px] mt-1"
              numberOfLines={2}
            >
              {title}
            </Text>
          </View>

          <Text className="text-[10.5px] text-textSecondary mt-2 leading-4" numberOfLines={2}>
            {subtitle}
          </Text>
        </Pressable>
      </Animated.View>
    </Animated.View>
  )
}
