// Các thẻ giao diện bài nghe, phiên đang làm dở, lịch sử làm bài và khung tải Skeleton cho màn hình Luyện nghe trên di động
import { View, Text } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Image as ExpoImage } from 'expo-image'
import {
  ArrowRight,
  Clock,
  Headphones,
  Image as ImageIcon,
  MessageCircleQuestion,
  MessagesSquare,
  Mic,
  PenLine,
  Play,
  RotateCcw,
  Volume2,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { resolveMediaUrl } from '@/lib/media.utils'
import type { ListeningKind } from '@/features/practice/types/listening.lifecycle'
import type { PracticeDifficulty } from '@/features/practice/lib/practice.difficulty'
import { practiceDifficultyLabel } from '@/features/practice/lib/practice.difficulty'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import { AnimatedProgressBar, AnimatedSkeleton } from '@/components/ui/motion/animated.skeleton'
import { MOTION_SCALE } from '@/components/ui/motion/motion.tokens'

const KIND_VISUALS: Record<
  ListeningKind,
  {
    accent: string
    lightBg: string
    lightBorder: string
    darkBg: string
    darkBorder: string
    icon: typeof Headphones
  }
> = {
  part1: {
    accent: '#2B35CE',
    lightBg: '#EEF2FF',
    lightBorder: '#C7D2FE',
    darkBg: 'rgba(79, 70, 229, 0.22)',
    darkBorder: 'rgba(129, 140, 248, 0.35)',
    icon: ImageIcon,
  },
  part2: {
    accent: '#7C3AED',
    lightBg: '#F5F3FF',
    lightBorder: '#DDD6FE',
    darkBg: 'rgba(139, 92, 246, 0.22)',
    darkBorder: 'rgba(167, 139, 250, 0.35)',
    icon: MessageCircleQuestion,
  },
  part3: {
    accent: '#0D9488',
    lightBg: '#F0FDFA',
    lightBorder: '#99F6E4',
    darkBg: 'rgba(20, 184, 166, 0.2)',
    darkBorder: 'rgba(45, 212, 191, 0.35)',
    icon: MessagesSquare,
  },
  part4: {
    accent: '#EA580C',
    lightBg: '#FFF7ED',
    lightBorder: '#FED7AA',
    darkBg: 'rgba(234, 88, 12, 0.2)',
    darkBorder: 'rgba(251, 146, 60, 0.35)',
    icon: Mic,
  },
  dictation: {
    accent: '#059669',
    lightBg: '#ECFDF5',
    lightBorder: '#A7F3D0',
    darkBg: 'rgba(16, 185, 129, 0.2)',
    darkBorder: 'rgba(52, 211, 153, 0.35)',
    icon: PenLine,
  },
}

function getDifficultyBadgeStyle(difficulty: PracticeDifficulty, isDark: boolean) {
  if (difficulty === 'EASY') {
    return {
      bg: isDark ? 'rgba(16, 185, 129, 0.18)' : '#ECFDF5',
      text: isDark ? '#34D399' : '#047857',
      border: isDark ? 'rgba(52, 211, 153, 0.32)' : '#A7F3D0',
    }
  }
  if (difficulty === 'HARD') {
    return {
      bg: isDark ? 'rgba(244, 63, 94, 0.18)' : '#FFF1F2',
      text: isDark ? '#FB7185' : '#BE123C',
      border: isDark ? 'rgba(251, 113, 133, 0.32)' : '#FECDD3',
    }
  }
  return {
    bg: isDark ? 'rgba(245, 158, 11, 0.18)' : '#FFFBEB',
    text: isDark ? '#FBBF24' : '#B45309',
    border: isDark ? 'rgba(251, 191, 36, 0.32)' : '#FDE68A',
  }
}

function formatDurationShort(seconds?: number): string | null {
  if (!seconds || seconds <= 0) return null
  const mins = Math.floor(seconds / 60)
  const secs = Math.round(seconds % 60)
  if (mins === 0) return `${secs}s`
  return `${mins}:${secs < 10 ? `0${secs}` : secs}`
}

export interface ListeningExerciseCardProps {
  kind: ListeningKind
  title: string
  difficulty: PracticeDifficulty
  cefrLevel?: string
  subtypeLabel?: string
  durationSeconds?: number
  questionCount?: number
  imageUrl?: string
  disabled?: boolean
  onPress: () => void
}

export function ListeningExerciseCard({
  kind,
  title,
  difficulty,
  cefrLevel,
  subtypeLabel,
  durationSeconds,
  questionCount,
  imageUrl,
  disabled,
  onPress,
}: ListeningExerciseCardProps) {
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors, isDark } = useTheme()
  const visual = KIND_VISUALS[kind]
  const KindIcon = visual.icon
  const diffTone = getDifficultyBadgeStyle(difficulty, isDark)
  const resolvedThumb = imageUrl ? resolveMediaUrl(imageUrl) : undefined
  const formattedDuration = formatDurationShort(durationSeconds)

  return (
    <AnimatedPressable
      scaleTo={MOTION_SCALE.pressCard}
      disabled={disabled}
      onPress={onPress}
      style={{
        backgroundColor: colors.surface,
        borderRadius: 22,
        padding: 13,
        borderWidth: 1,
        borderColor: colors.border,
        opacity: disabled ? 0.55 : 1,
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: isDark ? 0.22 : 0.045,
        shadowRadius: 10,
        elevation: 2,
      }}
    >
      <View className="flex-row items-center gap-3">
        {resolvedThumb ? (
          <View
            style={{
              width: 58,
              height: 58,
              borderRadius: 16,
              overflow: 'hidden',
              backgroundColor: colors.surfaceSubtle,
              borderWidth: 1,
              borderColor: colors.border,
              position: 'relative',
            }}
          >
            <ExpoImage
              source={{ uri: resolvedThumb }}
              style={{ width: '100%', height: '100%' }}
              contentFit="cover"
              transition={200}
            />
            <View
              style={{
                position: 'absolute',
                right: 4,
                bottom: 4,
                width: 20,
                height: 20,
                borderRadius: 7,
                backgroundColor: 'rgba(15, 23, 42, 0.78)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Volume2 size={11} color="#FFFFFF" />
            </View>
          </View>
        ) : (
          <View
            style={{
              width: 54,
              height: 54,
              borderRadius: 17,
              backgroundColor: isDark ? visual.darkBg : visual.lightBg,
              borderWidth: 1,
              borderColor: isDark ? visual.darkBorder : visual.lightBorder,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <KindIcon size={23} color={visual.accent} strokeWidth={2.1} />
          </View>
        )}

        <View className="flex-1 mr-1">
          <View className="flex-row items-center flex-wrap gap-1.5 mb-1.5">
            <View
              style={{
                paddingHorizontal: 7,
                paddingVertical: 2,
                borderRadius: 7,
                backgroundColor: diffTone.bg,
                borderWidth: 1,
                borderColor: diffTone.border,
              }}
            >
              <Text style={{ fontSize: 10, fontWeight: '800', color: diffTone.text }}>
                {practiceDifficultyLabel(difficulty, isVi)}
              </Text>
            </View>

            {cefrLevel ? (
              <View className="px-2 py-0.5 rounded-md bg-primarySoft border border-primary/20">
                <Text className="text-[10px] font-black text-primary">{cefrLevel}</Text>
              </View>
            ) : null}

            {subtypeLabel ? (
              <View className="px-2 py-0.5 rounded-md bg-surfaceSubtle border border-border/80">
                <Text className="text-[10px] font-bold text-textSecondary" numberOfLines={1}>
                  {subtypeLabel}
                </Text>
              </View>
            ) : null}
          </View>

          <Text
            className="text-[14px] font-extrabold text-textPrimary leading-[19.5px]"
            numberOfLines={2}
          >
            {title}
          </Text>

          {formattedDuration || (questionCount && questionCount > 0) ? (
            <View className="flex-row items-center gap-3 mt-1.5">
              {formattedDuration ? (
                <View className="flex-row items-center gap-1">
                  <Clock size={11} color={colors.textTertiary} />
                  <Text className="text-[10.5px] font-semibold text-textTertiary">
                    {formattedDuration}
                  </Text>
                </View>
              ) : null}
              {questionCount && questionCount > 0 ? (
                <View className="flex-row items-center gap-1">
                  <Headphones size={11} color={colors.textTertiary} />
                  <Text className="text-[10.5px] font-semibold text-textTertiary">
                    {isVi ? `${questionCount} câu hỏi` : `${questionCount} questions`}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>

        <View
          style={{
            width: 38,
            height: 38,
            borderRadius: 14,
            backgroundColor: colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: colors.primary,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.28,
            shadowRadius: 6,
            elevation: 3,
          }}
        >
          <Play size={15} color="#FFFFFF" fill="#FFFFFF" style={{ marginLeft: 1.5 }} />
        </View>
      </View>
    </AnimatedPressable>
  )
}

export interface ListeningPendingCardProps {
  title: string
  answered: number
  total: number
  updatedAt: string
  onResume: () => void
}

export function ListeningPendingCard({
  title,
  answered,
  total,
  updatedAt,
  onResume,
}: ListeningPendingCardProps) {
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors, isDark } = useTheme()
  const percent = total > 0 ? Math.round((answered / total) * 100) : 0

  return (
    <AnimatedPressable
      scaleTo={MOTION_SCALE.pressCard}
      onPress={onResume}
      style={{
        backgroundColor: isDark ? 'rgba(245, 158, 11, 0.14)' : '#FFFBEB',
        borderRadius: 20,
        padding: 13,
        borderWidth: 1,
        borderColor: isDark ? 'rgba(251, 191, 36, 0.32)' : '#FDE68A',
      }}
    >
      <View className="flex-row items-center justify-between gap-2 mb-2">
        <View className="flex-row items-center gap-2 flex-1">
          <View
            style={{
              width: 30,
              height: 30,
              borderRadius: 10,
              backgroundColor: isDark ? 'rgba(245, 158, 11, 0.25)' : '#FEF3C7',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <RotateCcw size={14} color="#D97706" />
          </View>
          <View className="flex-1">
            <Text className="text-xs font-extrabold text-textPrimary" numberOfLines={1}>
              {title}
            </Text>
            <Text className="text-[10.5px] font-semibold text-textTertiary mt-0.5">
              {answered}/{total} {isVi ? 'câu' : 'questions'} ·{' '}
              {new Date(updatedAt).toLocaleString(isVi ? 'vi-VN' : 'en-US')}
            </Text>
          </View>
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            backgroundColor: '#D97706',
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 10,
          }}
        >
          <Text className="text-[11px] font-black text-white">
            {isVi ? 'Tiếp tục' : 'Resume'}
          </Text>
          <ArrowRight size={12} color="#FFFFFF" strokeWidth={2.6} />
        </View>
      </View>

      <AnimatedProgressBar
        percent={percent}
        height={6}
        fillColor="#D97706"
        trackColor={isDark ? 'rgba(255,255,255,0.1)' : colors.surface}
      />
    </AnimatedPressable>
  )
}

export interface ListeningHistoryCardProps {
  title: string
  scorePercent: number
  correctCount: number
  total: number
  completedAt: string
  totalTimeSeconds: number
  resultAvailable: boolean
  onViewResult: () => void
}

export function ListeningHistoryCard({
  title,
  scorePercent,
  correctCount,
  total,
  completedAt,
  totalTimeSeconds,
  resultAvailable,
  onViewResult,
}: ListeningHistoryCardProps) {
  const { i18n } = useTranslation()
  const isVi = !i18n.language?.toLowerCase().startsWith('en')
  const { colors, isDark } = useTheme()
  const isHigh = scorePercent >= 80
  const isMid = scorePercent >= 50 && scorePercent < 80

  const scoreBg = isHigh
    ? isDark
      ? 'rgba(16, 185, 129, 0.2)'
      : '#ECFDF5'
    : isMid
      ? colors.primarySoft
      : isDark
        ? 'rgba(245, 158, 11, 0.2)'
        : '#FFFBEB'
  const scoreColor = isHigh
    ? isDark
      ? '#34D399'
      : '#059669'
    : isMid
      ? colors.primary
      : isDark
        ? '#FBBF24'
        : '#D97706'

  return (
    <AnimatedPressable
      scaleTo={resultAvailable ? MOTION_SCALE.pressCard : 1}
      disabled={!resultAvailable}
      onPress={onViewResult}
      style={{
        backgroundColor: colors.surface,
        borderRadius: 22,
        padding: 14,
        borderWidth: 1,
        borderColor: colors.border,
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: isDark ? 0.2 : 0.04,
        shadowRadius: 8,
        elevation: 2,
      }}
    >
      <View className="flex-row items-center gap-3">
        <View
          style={{
            width: 52,
            height: 52,
            borderRadius: 16,
            backgroundColor: scoreBg,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ fontSize: 15, fontWeight: '900', color: scoreColor }}>
            {scorePercent}%
          </Text>
        </View>

        <View className="flex-1 mr-1">
          <Text className="text-[13.5px] font-extrabold text-textPrimary leading-5" numberOfLines={2}>
            {title}
          </Text>
          <View className="flex-row items-center flex-wrap gap-2 mt-1">
            <Text className="text-[11px] font-bold text-primary">
              {isVi ? `Đúng ${correctCount}/${total}` : `${correctCount}/${total} correct`}
            </Text>
            <Text className="text-[11px] text-textTertiary">•</Text>
            <Text className="text-[11px] font-medium text-textTertiary">
              {totalTimeSeconds}s
            </Text>
          </View>
          <Text className="text-[10.5px] text-textTertiary mt-0.5">
            {new Date(completedAt).toLocaleString(isVi ? 'vi-VN' : 'en-US')}
          </Text>
        </View>

        {resultAvailable ? (
          <View className="px-3 py-2 rounded-xl bg-primarySoft border border-primary/25 flex-row items-center gap-1">
            <Text className="text-[11px] font-extrabold text-primary">
              {isVi ? 'Chi tiết' : 'Details'}
            </Text>
            <ArrowRight size={12} color={colors.primary} strokeWidth={2.5} />
          </View>
        ) : (
          <View className="px-2.5 py-1.5 rounded-xl bg-surfaceSubtle border border-border">
            <Text className="text-[10px] font-bold text-textTertiary">
              {isVi ? 'Bài cũ' : 'Archived'}
            </Text>
          </View>
        )}
      </View>
    </AnimatedPressable>
  )
}

export function ListeningListSkeleton() {
  const { colors } = useTheme()
  return (
    <View className="gap-3">
      {[0, 1, 2, 3].map((idx) => (
        <View
          key={`listening-sk-${idx}`}
          style={{
            backgroundColor: colors.surface,
            borderRadius: 22,
            padding: 13,
            borderWidth: 1,
            borderColor: colors.border,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <AnimatedSkeleton width={54} height={54} borderRadius={16} />
          <View className="flex-1 gap-2">
            <View className="flex-row gap-2">
              <AnimatedSkeleton width={68} height={16} borderRadius={6} />
              <AnimatedSkeleton width={36} height={16} borderRadius={6} />
            </View>
            <AnimatedSkeleton width="88%" height={16} borderRadius={7} />
          </View>
          <AnimatedSkeleton width={38} height={38} borderRadius={14} />
        </View>
      ))}
    </View>
  )
}
