// Thanh trình phát âm thanh Studio thống nhất cho các màn hình làm bài thi TOEIC và kiểm tra khóa học
import { useTranslation } from 'react-i18next'
import { Text, View } from 'react-native'
import { Headphones, Pause, Play, Volume2 } from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import { AnimatedProgressBar } from '@/components/ui/motion/animated.skeleton'

interface ExamAudioBarProps {
  label: string
  isPlaying: boolean
  currentTime?: number
  duration?: number
  onToggle: () => void
}

function formatAudioSeconds(rawSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(rawSeconds) ? rawSeconds : 0))
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${mins}:${secs < 10 ? `0${secs}` : secs}`
}

export function ExamAudioBar({
  label,
  isPlaying,
  currentTime = 0,
  duration = 0,
  onToggle,
}: ExamAudioBarProps) {
  const { colors, isDark } = useTheme()
  const { t } = useTranslation()
  const hasTimeline = duration > 0
  const percent = hasTimeline
    ? Math.min(100, Math.max(0, (currentTime / duration) * 100))
    : isPlaying
      ? 100
      : 0

  return (
    <View
      style={{
        marginHorizontal: 16,
        marginTop: 12,
        backgroundColor: colors.surface,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: isPlaying
          ? isDark
            ? 'rgba(129, 140, 248, 0.5)'
            : 'rgba(43, 53, 206, 0.32)'
          : colors.border,
        paddingHorizontal: 12,
        paddingVertical: 10,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 11,
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: isDark ? 0.22 : 0.05,
        shadowRadius: 10,
        elevation: 2,
      }}
    >
      <AnimatedPressable
        accessibilityRole="button"
        accessibilityLabel={isPlaying ? t('examUi.pauseAudio') : t('examUi.playAudio')}
        onPress={onToggle}
        style={{
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: colors.primary,
          shadowOffset: { width: 0, height: 3 },
          shadowOpacity: 0.28,
          shadowRadius: 6,
          elevation: 3,
        }}
      >
        {isPlaying ? (
          <Pause size={17} color="#FFFFFF" fill="#FFFFFF" />
        ) : (
          <Play size={17} color="#FFFFFF" fill="#FFFFFF" style={{ marginLeft: 2 }} />
        )}
      </AnimatedPressable>

      <View style={{ flex: 1, gap: 6 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flex: 1 }}>
            <Headphones size={12} color={colors.primary} />
            <Text
              numberOfLines={1}
              style={{
                flex: 1,
                fontSize: 11.5,
                fontWeight: '800',
                color: isPlaying ? colors.primary : colors.textPrimary,
                letterSpacing: 0.2,
              }}
            >
              {label}
            </Text>
          </View>

          {hasTimeline ? (
            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: colors.textSecondary,
                fontVariant: ['tabular-nums'],
              }}
            >
              {formatAudioSeconds(currentTime)} / {formatAudioSeconds(duration)}
            </Text>
          ) : (
            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: isPlaying ? colors.primary : colors.textSecondary,
              }}
            >
              {isPlaying ? t('examUi.playing') : t('examUi.ready')}
            </Text>
          )}
        </View>

        <AnimatedProgressBar
          percent={percent}
          height={5.5}
          fillColor={colors.primary}
          trackColor={isDark ? '#1E293B' : '#E2E8F0'}
        />
      </View>

      <View
        style={{
          width: 30,
          height: 30,
          borderRadius: 10,
          backgroundColor: isPlaying
            ? isDark
              ? 'rgba(99, 102, 241, 0.22)'
              : '#EEF2FF'
            : colors.surfaceSubtle,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Volume2 size={15} color={isPlaying ? colors.primary : colors.textSecondary} />
      </View>
    </View>
  )
}
