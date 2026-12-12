// Thanh tiêu đề phòng thi thống nhất màu Royal Indigo gồm nút quay lại, đồng hồ đếm ngược, thanh tiến độ và nút nộp bài
import { ActivityIndicator, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ChevronLeft, Clock, Send } from 'lucide-react-native'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import { AnimatedProgressBar } from '@/components/ui/motion/animated.skeleton'

interface ExamRoomHeaderProps {
  title: string
  timerText: string
  isUrgent?: boolean
  isCritical?: boolean
  answeredCount: number
  totalQuestions: number
  submitLabel: string
  isSubmitting?: boolean
  submitDisabled?: boolean
  timerPaused?: boolean
  onBack: () => void
  onSubmit: () => void
}

export function ExamRoomHeader({
  title,
  timerText,
  isUrgent = false,
  isCritical = false,
  answeredCount,
  totalQuestions,
  submitLabel,
  isSubmitting = false,
  submitDisabled = false,
  timerPaused = false,
  onBack,
  onSubmit,
}: ExamRoomHeaderProps) {
  const { t } = useTranslation()
  const progressPercent =
    totalQuestions > 0 ? Math.min(100, Math.round((answeredCount / totalQuestions) * 100)) : 0
  const timerBackgroundColor = isCritical
    ? '#E11D48'
    : isUrgent
      ? '#B45309'
      : 'rgba(255, 255, 255, 0.16)'
  const timerBorderColor = isCritical
    ? '#FECDD3'
    : isUrgent
      ? '#FDE68A'
      : 'rgba(255, 255, 255, 0.22)'
  const timerIconColor = isCritical ? '#FFFFFF' : isUrgent ? '#FEF3C7' : '#FFFFFF'

  return (
    <SafeAreaView
      edges={['top']}
      style={{
        backgroundColor: '#2B35CE',
        borderBottomLeftRadius: 24,
        borderBottomRightRadius: 24,
        shadowColor: '#1E2594',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.22,
        shadowRadius: 14,
        elevation: 6,
      }}
    >
      <View style={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 13, gap: 11 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={t('examUi.back')}
            onPress={onBack}
            style={{
              width: 38,
              height: 38,
              borderRadius: 13,
              backgroundColor: 'rgba(255, 255, 255, 0.16)',
              borderWidth: 1,
              borderColor: 'rgba(255, 255, 255, 0.22)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ChevronLeft size={21} color="#FFFFFF" />
          </AnimatedPressable>

          <View style={{ flex: 1, alignItems: 'center', gap: 4 }}>
            <Text
              numberOfLines={1}
              style={{
                fontSize: 13.5,
                fontWeight: '800',
                color: '#FFFFFF',
                letterSpacing: -0.1,
              }}
            >
              {title}
            </Text>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                paddingHorizontal: 10,
                paddingVertical: 3.5,
                borderRadius: 999,
                backgroundColor: timerBackgroundColor,
                borderWidth: 1,
                borderColor: timerBorderColor,
              }}
            >
              <Clock size={12} color={timerIconColor} />
              <Text
                style={{
                  fontSize: 12.5,
                  fontWeight: '800',
                  color: '#FFFFFF',
                  fontVariant: ['tabular-nums'],
                }}
              >
                {timerText}{timerPaused ? ` · ${t('examUi.timerStopped', { defaultValue: 'Đã dừng giờ' })}` : ''}
              </Text>
            </View>
          </View>

          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={submitLabel}
            disabled={isSubmitting || submitDisabled}
            onPress={onSubmit}
            style={{
              minHeight: 38,
              paddingHorizontal: 13,
              borderRadius: 13,
              backgroundColor: '#FFFFFF',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 5,
              shadowColor: '#0F172A',
              shadowOffset: { width: 0, height: 3 },
              shadowOpacity: 0.15,
              shadowRadius: 6,
              elevation: 3,
              opacity: isSubmitting || submitDisabled ? 0.65 : 1,
            }}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color="#2B35CE" />
            ) : (
              <>
                <Send size={13} color="#2B35CE" />
                <Text style={{ fontSize: 12.5, fontWeight: '800', color: '#2B35CE' }}>
                  {submitLabel}
                </Text>
              </>
            )}
          </AnimatedPressable>
        </View>

        <View style={{ gap: 5 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <Text
              style={{
                fontSize: 11.5,
                fontWeight: '700',
                color: 'rgba(255, 255, 255, 0.9)',
                fontVariant: ['tabular-nums'],
              }}
            >
              {t('examUi.answeredOf', { answered: answeredCount, total: totalQuestions })}
            </Text>
            <Text
              style={{
                fontSize: 11.5,
                fontWeight: '800',
                color: '#C7D2FE',
                fontVariant: ['tabular-nums'],
              }}
            >
              {progressPercent}%
            </Text>
          </View>
          <AnimatedProgressBar
            percent={progressPercent}
            height={4.5}
            fillColor={progressPercent === 100 ? '#6EE7B7' : '#A5B4FC'}
            trackColor="rgba(255, 255, 255, 0.2)"
          />
        </View>
      </View>
    </SafeAreaView>
  )
}
