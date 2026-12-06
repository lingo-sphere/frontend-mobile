// Thanh tiến trình thi 1 chiều chuẩn ETS (Trắc nghiệm → Speaking → Writing) và thẻ hướng dẫn trước mỗi phần thi kỹ năng
import { Fragment } from 'react'
import { Text, TouchableOpacity, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  Clock,
  FileText,
  Lock,
  Mic,
  PenTool,
  RotateCcw,
  Timer,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'

export type CourseExamStageKey = 'MCQ' | 'SPEAKING' | 'WRITING'

export interface CourseExamStageItem {
  key: CourseExamStageKey
  label: string
  progressText: string
}

interface CourseStageStepperProps {
  stages: CourseExamStageItem[]
  activeStageIndex: number
  isVi?: boolean
}

export function CourseStageStepper({
  stages,
  activeStageIndex,
  isVi: isViProp,
}: CourseStageStepperProps) {
  const { i18n } = useTranslation()
  const isVi = isViProp ?? !i18n.language?.toLowerCase().startsWith('en')
  const { colors } = useTheme()

  if (stages.length <= 1) return null

  return (
    <View className="px-4 pt-3 pb-1 bg-background">
      <View className="rounded-2xl border border-border bg-surface p-2">
        <View className="flex-row items-center gap-1">
          {stages.map((stage, idx) => {
            const isCompleted = idx < activeStageIndex
            const isActive = idx === activeStageIndex

            const renderStageIcon = (iconColor: string) => {
              if (stage.key === 'SPEAKING') return <Mic size={12} color={iconColor} />
              if (stage.key === 'WRITING') return <PenTool size={12} color={iconColor} />
              return <BookOpen size={12} color={iconColor} />
            }

            return (
              <Fragment key={stage.key}>
                <View
                  accessible
                  accessibilityLabel={`${idx + 1}. ${stage.label}${
                    isCompleted
                      ? isVi
                        ? ' - Đã hoàn thành'
                        : ' - Completed'
                      : isActive
                        ? ` - ${stage.progressText}`
                        : isVi
                          ? ' - Đang khóa'
                          : ' - Locked'
                  }`}
                  className={`flex-1 rounded-xl border px-2 py-2 ${
                    isCompleted
                      ? 'border-success/35 bg-successSoft'
                      : isActive
                        ? 'border-primary bg-primary'
                        : 'border-border bg-surfaceSubtle opacity-75'
                  }`}
                >
                  <View className="flex-row items-center justify-center gap-1">
                    {isCompleted ? (
                      <View className="h-4 w-4 rounded-full bg-success items-center justify-center">
                        <Check size={10} color={colors.primaryForeground} strokeWidth={3} />
                      </View>
                    ) : isActive ? (
                      renderStageIcon(colors.primaryForeground)
                    ) : (
                      <Lock size={11} color={colors.textMuted} />
                    )}
                    <Text
                      numberOfLines={1}
                      className={`text-[11px] font-extrabold shrink ${
                        isCompleted
                          ? 'text-success'
                          : isActive
                            ? 'text-primaryForeground'
                            : 'text-textMuted'
                      }`}
                    >
                      {stage.label}
                    </Text>
                  </View>

                  <View className="mt-1 items-center">
                    {isActive ? (
                      <View
                        className="rounded-full px-2 py-0.5"
                        style={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }}
                      >
                        <Text
                          numberOfLines={1}
                          className="text-[10px] font-bold text-primaryForeground"
                          style={{ fontVariant: ['tabular-nums'] }}
                        >
                          {stage.progressText}
                        </Text>
                      </View>
                    ) : isCompleted ? (
                      <Text
                        numberOfLines={1}
                        className="text-[10px] font-bold text-success"
                      >
                        {isVi ? 'Hoàn tất' : 'Done'}
                      </Text>
                    ) : (
                      <Text
                        numberOfLines={1}
                        className="text-[10px] font-semibold text-textMuted"
                      >
                        {isVi ? 'Chưa mở' : 'Locked'}
                      </Text>
                    )}
                  </View>
                </View>

                {idx < stages.length - 1 ? (
                  <ChevronRight
                    size={13}
                    color={isCompleted ? colors.success : colors.textDisabled}
                  />
                ) : null}
              </Fragment>
            )
          })}
        </View>
      </View>
    </View>
  )
}

interface CourseStageIntroCardProps {
  stage: 'SPEAKING' | 'WRITING'
  stageNumber: number
  totalStages: number
  prepTimeSeconds?: number
  responseTimeSeconds?: number
  minWords?: number
  maxWords?: number
  isVi?: boolean
  onStart: () => void
}

export function CourseStageIntroCard({
  stage,
  stageNumber,
  totalStages,
  prepTimeSeconds,
  responseTimeSeconds,
  minWords,
  maxWords,
  isVi: isViProp,
  onStart,
}: CourseStageIntroCardProps) {
  const { i18n } = useTranslation()
  const isVi = isViProp ?? !i18n.language?.toLowerCase().startsWith('en')
  const { colors } = useTheme()
  const isSpeaking = stage === 'SPEAKING'
  const prepSec =
    typeof prepTimeSeconds === 'number' && prepTimeSeconds > 0
      ? Math.floor(prepTimeSeconds)
      : 30
  const responseSec =
    typeof responseTimeSeconds === 'number' && responseTimeSeconds > 0
      ? Math.floor(responseTimeSeconds)
      : 60

  const stageName = isSpeaking ? 'Speaking' : 'Writing'

  const wordRangeLabel =
    minWords && maxWords
      ? isVi
        ? `${minWords} – ${maxWords} từ`
        : `${minWords} – ${maxWords} words`
      : minWords
        ? isVi
          ? `Tối thiểu ${minWords} từ`
          : `At least ${minWords} words`
        : maxWords
          ? isVi
            ? `Tối đa ${maxWords} từ`
            : `Up to ${maxWords} words`
          : isVi
            ? 'Theo yêu cầu đề bài'
            : 'Follow task prompt'

  const directions = isSpeaking
    ? isVi
      ? [
          {
            icon: <Timer size={14} color={colors.primary} />,
            text: `Thời gian chuẩn bị: ${prepSec} giây đếm ngược tự động ngay khi bắt đầu (có thể bấm "Bắt đầu nói ngay" để bỏ qua).`,
          },
          {
            icon: <Clock size={14} color={colors.primary} />,
            text: `Thời gian trả lời tối đa: ${responseSec} giây. Hệ thống sẽ tự động dừng ghi âm khi hết giờ.`,
          },
          {
            icon: <RotateCcw size={14} color={colors.primary} />,
            text: 'Bạn có thể nghe lại bản thu và bấm "Thu âm lại" trước khi xác nhận nộp bài Speaking.',
          },
        ]
      : [
          {
            icon: <Timer size={14} color={colors.primary} />,
            text: `Preparation time: ${prepSec}s automatic countdown once started (you can tap "Start Speaking Now" to skip).`,
          },
          {
            icon: <Clock size={14} color={colors.primary} />,
            text: `Response time limit: ${responseSec}s. Recording automatically stops when time expires.`,
          },
          {
            icon: <RotateCcw size={14} color={colors.primary} />,
            text: 'You can replay your recording and re-record before confirming your Speaking submission.',
          },
        ]
    : isVi
      ? [
          {
            icon: <FileText size={14} color={colors.primary} />,
            text: `Định mức bài viết: ${wordRangeLabel}. Hệ thống đếm số từ trực tiếp khi bạn gõ.`,
          },
          {
            icon: <Clock size={14} color={colors.primary} />,
            text: 'Bản nháp bài viết được tự động lưu tạm và đồng bộ liên tục trong thời gian làm bài.',
          },
          {
            icon: <PenTool size={14} color={colors.primary} />,
            text: 'Hãy rà soát nội dung và cấu trúc bài viết trước khi bấm nộp bài Writing.',
          },
        ]
      : [
          {
            icon: <FileText size={14} color={colors.primary} />,
            text: `Word target: ${wordRangeLabel}. Live word count is displayed as you type.`,
          },
          {
            icon: <Clock size={14} color={colors.primary} />,
            text: 'Your essay draft is saved automatically during the exam session.',
          },
          {
            icon: <PenTool size={14} color={colors.primary} />,
            text: 'Review your grammar and structure carefully before submitting Writing.',
          },
        ]

  return (
    <View className="my-2 rounded-3xl border border-border bg-surface p-5 gap-4">
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-row items-center gap-2 rounded-full border border-primary/25 bg-primarySoft px-3 py-1">
          {isSpeaking ? (
            <Mic size={13} color={colors.primary} />
          ) : (
            <PenTool size={13} color={colors.primary} />
          )}
          <Text className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
            {isVi
              ? `Phần ${stageNumber}/${totalStages} · ${stageName}`
              : `Section ${stageNumber}/${totalStages} · ${stageName}`}
          </Text>
        </View>
      </View>

      <View className="gap-1.5">
        <Text className="text-lg font-black text-textPrimary">
          {isSpeaking
            ? isVi
              ? 'Hướng dẫn phần thi Speaking'
              : 'Speaking Section Directions'
            : isVi
              ? 'Hướng dẫn phần thi Writing'
              : 'Writing Section Directions'}
        </Text>
        <Text className="text-xs leading-5 text-textSecondary">
          {isSpeaking
            ? isVi
              ? 'Đọc kỹ quy định thời gian chuẩn bị và trả lời theo chuẩn phòng thi trước khi bắt đầu.'
              : 'Review the preparation and response timing rules before entering the Speaking task.'
            : isVi
              ? 'Đọc kỹ yêu cầu số từ và lưu ý làm bài theo chuẩn phòng thi trước khi bắt đầu.'
              : 'Review the word requirements and guidelines before starting the Writing task.'}
        </Text>
      </View>

      {/* Quick Timing / Limit Summary Tiles */}
      {isSpeaking ? (
        <View className="flex-row gap-2.5">
          <View className="flex-1 rounded-2xl border border-border bg-surfaceSubtle p-3 gap-0.5">
            <Text className="text-[11px] font-bold text-textMuted">
              {isVi ? 'Chuẩn bị' : 'Prep Time'}
            </Text>
            <Text
              className="text-base font-black text-primary"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {prepSec}s
            </Text>
          </View>
          <View className="flex-1 rounded-2xl border border-border bg-surfaceSubtle p-3 gap-0.5">
            <Text className="text-[11px] font-bold text-textMuted">
              {isVi ? 'Trả lời' : 'Response Time'}
            </Text>
            <Text
              className="text-base font-black text-primary"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {responseSec}s
            </Text>
          </View>
        </View>
      ) : (
        <View className="rounded-2xl border border-border bg-surfaceSubtle p-3 flex-row items-center justify-between">
          <Text className="text-xs font-bold text-textMuted">
            {isVi ? 'Giới hạn số từ' : 'Word Limit'}
          </Text>
          <Text className="text-xs font-black text-primary">{wordRangeLabel}</Text>
        </View>
      )}

      {/* Directions List */}
      <View className="rounded-2xl border border-border bg-surfaceSubtle p-3.5 gap-2.5">
        {directions.map((item, idx) => (
          <View key={idx} className="flex-row items-start gap-2.5">
            <View className="mt-0.5">{item.icon}</View>
            <Text className="flex-1 text-xs leading-5 text-textPrimary font-medium">
              {item.text}
            </Text>
          </View>
        ))}
      </View>

      {/* One-way lock notice */}
      <View className="flex-row items-center gap-2.5 rounded-2xl border border-warning/35 bg-warningSoft px-3.5 py-2.5">
        <Lock size={14} color={colors.warning} />
        <Text className="flex-1 text-[11px] font-bold leading-4 text-warning">
          {isVi
            ? 'Lưu ý thi 1 chiều: Bạn không thể quay lại sửa các phần thi trước đó sau khi đã chuyển tiếp.'
            : 'One-way exam mode: You cannot return to edit previous sections once you advance.'}
        </Text>
      </View>

      <TouchableOpacity
        accessibilityRole="button"
        activeOpacity={0.85}
        onPress={onStart}
        className="flex-row items-center justify-center gap-2 rounded-2xl bg-primary px-5 py-4"
      >
        <Text className="text-sm font-extrabold text-primaryForeground">
          {isVi ? `Bắt đầu phần ${stageName}` : `Start ${stageName} Section`}
        </Text>
        <ArrowRight size={16} color={colors.primaryForeground} />
      </TouchableOpacity>
    </View>
  )
}
