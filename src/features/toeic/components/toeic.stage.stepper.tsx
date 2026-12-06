// Thanh tiến trình chặng thi tuần tự 1 chiều chuẩn ETS và thẻ hướng dẫn đầu chặng (100% tương thích Dark Mode).
import { ScrollView, Text, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Headphones,
  Lock,
  Mic,
  PenTool,
  Play,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import type { ToeicExamStage, ToeicExamStageKey } from '@/features/toeic/lib/toeic.exam.stages'

export interface ToeicStageStepperProps {
  stages: ReadonlyArray<ToeicExamStage>
  activeStageIndex: number
  stageAnsweredCounts: Record<ToeicExamStageKey, number>
  nextStageLabel?: string
  canAdvanceStage?: boolean
  onRequestAdvanceStage?: () => void
}

export function ToeicStageStepper({
  stages,
  activeStageIndex,
  stageAnsweredCounts,
  nextStageLabel,
  canAdvanceStage = false,
  onRequestAdvanceStage,
}: ToeicStageStepperProps) {
  const { colors, isDark } = useTheme()
  const { i18n } = useTranslation()
  const vi = i18n.language.toLowerCase().startsWith('vi')

  if (stages.length === 0) return null

  const activeStage = stages[Math.min(activeStageIndex, stages.length - 1)]
  const activeStageLabel = activeStage ? (vi ? activeStage.labelVi : activeStage.labelEn) : ''
  const completedTextColor = isDark ? '#6EE7B7' : '#047857'
  const completedBorderColor = isDark ? 'rgba(16, 185, 129, 0.38)' : 'rgba(16, 185, 129, 0.34)'
  const primaryTextOnSoft = isDark ? '#C7D2FE' : colors.primary

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        paddingTop: 8,
        paddingBottom: canAdvanceStage && nextStageLabel ? 8 : 9,
        gap: 7,
      }}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 14,
          alignItems: 'center',
          gap: 6,
        }}
      >
        {stages.map((stage, idx) => {
          const isCompleted = idx < activeStageIndex
          const isActive = idx === activeStageIndex
          const isLocked = idx > activeStageIndex
          const stageTotal = stage.questionIndices.length
          const answeredInStage = stageAnsweredCounts[stage.key] ?? 0
          const stageLabel = vi ? stage.labelVi : stage.labelEn

          return (
            <View
              key={stage.key}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
            >
              <View
                accessibilityRole="text"
                accessibilityLabel={
                  isCompleted
                    ? `${stageLabel}: ${vi ? 'Đã hoàn thành' : 'Completed'}`
                    : isActive
                      ? `${stageLabel}: ${answeredInStage}/${stageTotal}`
                      : `${stageLabel}: ${vi ? 'Chưa mở khóa' : 'Locked'}`
                }
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 999,
                  borderWidth: isActive ? 1.5 : 1,
                  backgroundColor: isCompleted
                    ? colors.successSoft
                    : isActive
                      ? colors.primary
                      : colors.surfaceSubtle,
                  borderColor: isCompleted
                    ? completedBorderColor
                    : isActive
                      ? colors.primary
                      : colors.border,
                  opacity: isLocked ? 0.72 : 1,
                }}
              >
                {isCompleted ? (
                  <View
                    style={{
                      width: 17,
                      height: 17,
                      borderRadius: 8.5,
                      backgroundColor: colors.success,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Check size={11} color="#FFFFFF" strokeWidth={3} />
                  </View>
                ) : isActive ? (
                  <View
                    style={{
                      width: 17,
                      height: 17,
                      borderRadius: 8.5,
                      backgroundColor: 'rgba(255, 255, 255, 0.24)',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 10,
                        fontWeight: '900',
                        color: '#FFFFFF',
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {idx + 1}
                    </Text>
                  </View>
                ) : (
                  <Lock size={12} color={colors.textTertiary} />
                )}

                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: isActive ? '800' : '700',
                    color: isCompleted
                      ? completedTextColor
                      : isActive
                        ? colors.primaryForeground
                        : colors.textTertiary,
                  }}
                >
                  {stageLabel}
                </Text>

                {isActive ? (
                  <View
                    style={{
                      paddingHorizontal: 6,
                      paddingVertical: 1.5,
                      borderRadius: 999,
                      backgroundColor: 'rgba(255, 255, 255, 0.22)',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 10.5,
                        fontWeight: '800',
                        color: '#FFFFFF',
                        fontVariant: ['tabular-nums'],
                      }}
                    >
                      {answeredInStage}/{stageTotal}
                    </Text>
                  </View>
                ) : isCompleted ? (
                  <Text
                    style={{
                      fontSize: 10.5,
                      fontWeight: '700',
                      color: completedTextColor,
                      fontVariant: ['tabular-nums'],
                    }}
                  >
                    {answeredInStage}/{stageTotal}
                  </Text>
                ) : null}
              </View>

              {idx < stages.length - 1 ? (
                <ChevronRight size={13} color={colors.textDisabled} />
              ) : null}
            </View>
          )
        })}
      </ScrollView>

      {canAdvanceStage && nextStageLabel && onRequestAdvanceStage ? (
        <View
          style={{
            paddingHorizontal: 14,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Lock size={11} color={colors.textTertiary} />
            <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textTertiary }}>
              {vi ? 'Thi tuần tự 1 chiều' : 'ETS one-way flow'}
            </Text>
          </View>

          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={
              vi
                ? `Hoàn thành ${activeStageLabel} và sang ${nextStageLabel}`
                : `Finish ${activeStageLabel} and go to ${nextStageLabel}`
            }
            onPress={onRequestAdvanceStage}
            style={{
              flexShrink: 1,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 999,
              backgroundColor: colors.primarySoft,
              borderWidth: 1,
              borderColor: isDark ? 'rgba(129, 140, 248, 0.38)' : 'rgba(43, 53, 206, 0.22)',
            }}
          >
            <Text
              numberOfLines={1}
              style={{
                flexShrink: 1,
                fontSize: 11.5,
                fontWeight: '800',
                color: primaryTextOnSoft,
              }}
            >
              {vi
                ? `Hoàn thành ${activeStageLabel} & sang ${nextStageLabel}`
                : `Finish ${activeStageLabel} & go to ${nextStageLabel}`}
            </Text>
            <ArrowRight size={12} color={primaryTextOnSoft} />
          </AnimatedPressable>
        </View>
      ) : null}
    </View>
  )
}

export interface ToeicStageIntroCardProps {
  stage: ToeicExamStage
  stageNumber: number
  totalStages: number
  questionCount: number
  answeredCount?: number
  isFinalStage: boolean
  nextStageLabel?: string
  onStartStage: () => void
}

function StageSkillIcon({
  stageKey,
  color,
}: {
  stageKey: ToeicExamStageKey
  color: string
}) {
  switch (stageKey) {
    case 'LISTENING':
      return <Headphones size={22} color={color} />
    case 'READING':
      return <BookOpen size={22} color={color} />
    case 'SPEAKING':
      return <Mic size={22} color={color} />
    case 'WRITING':
      return <PenTool size={22} color={color} />
  }
}

export function ToeicStageIntroCard({
  stage,
  stageNumber,
  totalStages,
  questionCount,
  answeredCount = 0,
  isFinalStage,
  nextStageLabel,
  onStartStage,
}: ToeicStageIntroCardProps) {
  const { colors, isDark } = useTheme()
  const { i18n } = useTranslation()
  const vi = i18n.language.toLowerCase().startsWith('vi')

  const stageLabel = vi ? stage.labelVi : stage.labelEn
  const subtitle = vi ? stage.subtitleVi : stage.subtitleEn
  const tips = vi ? stage.tipsVi : stage.tipsEn
  const primaryTextOnSoft = isDark ? '#C7D2FE' : colors.primary
  const warningBorderColor = isDark ? 'rgba(245, 158, 11, 0.36)' : 'rgba(217, 119, 6, 0.28)'

  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: 24,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 20,
        gap: 16,
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: isDark ? 0.28 : 0.07,
        shadowRadius: 16,
        elevation: 4,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View
          style={{
            width: 52,
            height: 52,
            borderRadius: 18,
            backgroundColor: colors.primarySoft,
            borderWidth: 1,
            borderColor: isDark ? 'rgba(129, 140, 248, 0.35)' : 'rgba(43, 53, 206, 0.2)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <StageSkillIcon stageKey={stage.key} color={primaryTextOnSoft} />
        </View>

        <View style={{ flex: 1, gap: 3 }}>
          <View
            style={{
              alignSelf: 'flex-start',
              paddingHorizontal: 9,
              paddingVertical: 3,
              borderRadius: 999,
              backgroundColor: colors.primarySoft,
            }}
          >
            <Text
              style={{
                fontSize: 10.5,
                fontWeight: '800',
                color: primaryTextOnSoft,
                letterSpacing: 0.4,
                fontVariant: ['tabular-nums'],
              }}
            >
              {vi
                ? `ETS TOEIC · CHẶNG ${stageNumber}/${totalStages}`
                : `ETS TOEIC · SECTION ${stageNumber}/${totalStages}`}
            </Text>
          </View>

          <Text
            style={{
              fontSize: 20,
              fontWeight: '900',
              color: colors.textPrimary,
              letterSpacing: -0.2,
            }}
          >
            {vi ? `Phần ${stageLabel}` : `${stageLabel} Section`}
          </Text>

          <Text style={{ fontSize: 12.5, fontWeight: '600', color: colors.textSecondary }}>
            {subtitle}
          </Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View
          style={{
            flex: 1,
            backgroundColor: colors.surfaceSubtle,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.border,
            paddingHorizontal: 13,
            paddingVertical: 11,
            gap: 2,
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textTertiary }}>
            {vi ? 'Số lượng câu hỏi' : 'Questions'}
          </Text>
          <Text
            style={{
              fontSize: 15,
              fontWeight: '900',
              color: colors.textPrimary,
              fontVariant: ['tabular-nums'],
            }}
          >
            {vi ? `${questionCount} câu` : `${questionCount} items`}
          </Text>
          {answeredCount > 0 ? (
            <Text
              style={{
                fontSize: 11,
                fontWeight: '700',
                color: colors.success,
                fontVariant: ['tabular-nums'],
              }}
            >
              {vi ? `Đã lưu ${answeredCount}/${questionCount}` : `Saved ${answeredCount}/${questionCount}`}
            </Text>
          ) : null}
        </View>

        <View
          style={{
            flex: 1,
            backgroundColor: colors.surfaceSubtle,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.border,
            paddingHorizontal: 13,
            paddingVertical: 11,
            gap: 2,
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textTertiary }}>
            {vi ? 'Quy tắc chuyển phần' : 'Section lock'}
          </Text>
          <Text style={{ fontSize: 14, fontWeight: '900', color: colors.textPrimary }}>
            {isFinalStage
              ? vi
                ? 'Chặng cuối cùng'
                : 'Final section'
              : vi
                ? 'Khóa 1 chiều'
                : 'One-way lock'}
          </Text>
          <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textSecondary }}>
            {isFinalStage
              ? vi
                ? 'Nộp bài sau khi xong'
                : 'Submit when finished'
              : nextStageLabel
                ? vi
                  ? `Tiếp theo: ${nextStageLabel}`
                  : `Next: ${nextStageLabel}`
                : vi
                  ? 'Không quay lại được'
                  : 'No going back'}
          </Text>
        </View>
      </View>

      <View
        style={{
          backgroundColor: colors.surfaceSubtle,
          borderRadius: 18,
          borderWidth: 1,
          borderColor: colors.border,
          padding: 14,
          gap: 10,
        }}
      >
        <Text
          style={{
            fontSize: 12,
            fontWeight: '800',
            color: colors.textPrimary,
            textTransform: 'uppercase',
            letterSpacing: 0.4,
          }}
        >
          {vi ? 'Hướng dẫn làm bài' : 'Section directions'}
        </Text>

        {tips.map((tip, idx) => (
          <View key={idx} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 9 }}>
            <View style={{ marginTop: 2 }}>
              <CheckCircle2 size={15} color={colors.primary} />
            </View>
            <Text
              style={{
                flex: 1,
                fontSize: 13,
                lineHeight: 19,
                fontWeight: '500',
                color: colors.textSecondary,
              }}
            >
              {tip}
            </Text>
          </View>
        ))}
      </View>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-start',
          gap: 10,
          backgroundColor: colors.warningSoft,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: warningBorderColor,
          paddingHorizontal: 13,
          paddingVertical: 11,
        }}
      >
        <View style={{ marginTop: 1 }}>
          <AlertTriangle size={16} color={colors.warning} />
        </View>
        <Text
          style={{
            flex: 1,
            fontSize: 12.5,
            lineHeight: 18,
            fontWeight: '600',
            color: colors.textPrimary,
          }}
        >
          {!isFinalStage && nextStageLabel
            ? vi
              ? `Sau khi hoàn thành phần ${stageLabel} và chuyển sang ${nextStageLabel}, bạn không thể quay lại phần ${stageLabel}.`
              : `Once you finish ${stageLabel} and advance to ${nextStageLabel}, you cannot return to ${stageLabel}.`
            : vi
              ? 'Đây là phần thi cuối cùng. Hãy rà soát kỹ trước khi bấm Nộp bài để hệ thống chấm điểm.'
              : 'This is the final section. Review your answers carefully before tapping Submit.'}
        </Text>
      </View>

      <AnimatedPressable
        accessibilityRole="button"
        accessibilityLabel={
          vi ? `Bắt đầu phần ${stageLabel}` : `Start ${stageLabel} section`
        }
        onPress={onStartStage}
        style={{
          minHeight: 50,
          borderRadius: 16,
          backgroundColor: colors.primary,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          shadowColor: colors.primary,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.28,
          shadowRadius: 10,
          elevation: 4,
        }}
      >
        <Play size={16} color={colors.primaryForeground} fill={colors.primaryForeground} />
        <Text
          style={{
            fontSize: 14.5,
            fontWeight: '900',
            color: colors.primaryForeground,
          }}
        >
          {vi ? `Bắt đầu phần ${stageLabel}` : `Start ${stageLabel} section`}
        </Text>
      </AnimatedPressable>
    </View>
  )
}
