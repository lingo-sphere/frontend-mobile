// Modal xem chi tiết đề bài luyện viết, hình ảnh/email tham khảo và chọn chế độ thời gian trước khi bắt đầu
import { useState } from 'react'
import {
  Modal,
  Platform,
  ScrollView,
  Text,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Image as ExpoImage } from 'expo-image'
import {
  Award,
  CheckCircle2,
  Clock,
  Feather,
  HelpCircle,
  Image as ImageIcon,
  Mail,
  Maximize2,
  Minimize2,
  PenTool,
  Play,
  Sparkles,
  Target,
  X,
  Zap,
} from 'lucide-react-native'
import { useTheme } from '@/contexts/theme.context'
import {
  practiceDifficultyLabel,
  resolvePracticeDifficulty,
} from '@/features/practice/lib/practice.difficulty'
import { writingTimeOptions } from '@/features/practice/lib/writing.time.mode'
import { useWritingImage } from '@/features/practice/hooks/use.writing.image'
import { WritingError } from '@/features/practice/components/writing.ui'
import { getWritingFormatMeta } from '@/features/practice/components/writing.exercise.card'
import type {
  TimeMode,
  WritingExercise,
} from '@/features/practice/types/writing.practice'
import { AnimatedPressable } from '@/components/ui/motion/animated.pressable'
import { AnimatedSkeleton } from '@/components/ui/motion/animated.skeleton'

interface WritingDetailModalProps {
  visible: boolean
  exercise: WritingExercise | null
  onClose: () => void
  onStart: (exercise: WritingExercise, timeLimitSeconds: number) => void
}

const TIME_MODES: ReadonlyArray<{
  mode: TimeMode
  label: string
  description: string
  icon: typeof Zap
  accent: string
}> = [
  {
    mode: 'fast',
    label: 'Nhanh',
    description: 'Luyện tốc độ phản xạ và xử lý áp lực thời gian.',
    icon: Zap,
    accent: '#D97706',
  },
  {
    mode: 'normal',
    label: 'Tiêu chuẩn',
    description: 'Nhịp thời gian chuẩn theo bài thi thực tế.',
    icon: Target,
    accent: '#2B35CE',
  },
  {
    mode: 'slow',
    label: 'Chậm',
    description: 'Tập trung trau chuốt cấu trúc ngữ pháp và từ vựng.',
    icon: Feather,
    accent: '#059669',
  },
]

export function WritingDetailModal({
  visible,
  exercise,
  onClose,
  onStart,
}: WritingDetailModalProps) {
  const { colors, isDark } = useTheme()
  const insets = useSafeAreaInsets()
  const [selectedMode, setSelectedMode] = useState<TimeMode>('normal')
  const [fitContain, setFitContain] = useState(false)

  const image = useWritingImage(
    exercise?.prompt_image_id || exercise?.media_id,
    visible,
  )

  if (!exercise) return null

  const formatMeta = getWritingFormatMeta(exercise.exercise_type)
  const FormatIcon = formatMeta.icon
  const difficultyLabel = practiceDifficultyLabel(
    resolvePracticeDifficulty(
      exercise.difficulty_level,
      exercise.writing_level,
      exercise.cefr_level,
    ),
    true,
  )
  const cefr = exercise.cefr_level || 'B1'
  const timeConfigs = writingTimeOptions(
    exercise.exercise_type,
    exercise.estimated_minutes,
  )
  const selectedSeconds = timeConfigs[selectedMode] || timeConfigs.normal
  const selectedMinutes = Math.max(1, Math.round(selectedSeconds / 60))
  const activeModeMeta =
    TIME_MODES.find((item) => item.mode === selectedMode) ?? TIME_MODES[1]

  const imageUrl = image.data
  const incomingEmail = exercise.incoming_email
  const directions = exercise.directions_vi || exercise.directions || []
  const guidingQuestions =
    exercise.guiding_questions_vi || exercise.guiding_questions || []

  const headerTopPadding = Math.max(
    insets.top + 8,
    Platform.OS === 'ios' ? 54 : 18,
  )
  const footerBottomPadding = Math.max(insets.bottom, 14)

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      statusBarTranslucent
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <View
          style={{
            backgroundColor: '#2B35CE',
            paddingTop: headerTopPadding,
            paddingBottom: 16,
            paddingHorizontal: 16,
            borderBottomLeftRadius: 26,
            borderBottomRightRadius: 26,
            shadowColor: '#1E2594',
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.22,
            shadowRadius: 14,
            elevation: 6,
            gap: 10,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 999,
                  backgroundColor: 'rgba(255, 255, 255, 0.18)',
                  borderWidth: 1,
                  borderColor: 'rgba(255, 255, 255, 0.25)',
                }}
              >
                <FormatIcon size={12} color="#FFFFFF" />
                <Text style={{ fontSize: 11, fontWeight: '800', color: '#FFFFFF' }}>
                  {formatMeta.label}
                </Text>
              </View>

              <View
                style={{
                  paddingHorizontal: 9,
                  paddingVertical: 5,
                  borderRadius: 999,
                  backgroundColor: 'rgba(255, 255, 255, 0.14)',
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#E0E7FF' }}>
                  {difficultyLabel} · {cefr}
                </Text>
              </View>
            </View>

            <AnimatedPressable
              accessibilityRole="button"
              accessibilityLabel="Đóng chi tiết đề bài"
              onPress={onClose}
              style={{
                width: 38,
                height: 38,
                borderRadius: 13,
                backgroundColor: 'rgba(255, 255, 255, 0.18)',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.24)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={19} color="#FFFFFF" />
            </AnimatedPressable>
          </View>

          <Text
            numberOfLines={2}
            style={{
              fontSize: 18,
              fontWeight: '800',
              lineHeight: 24,
              color: '#FFFFFF',
              letterSpacing: -0.2,
            }}
          >
            {exercise.title_vi || exercise.title}
          </Text>
        </View>

        <ScrollView
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 14,
            paddingBottom: 28,
            gap: 14,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: colors.surface,
              borderRadius: 20,
              borderWidth: 1,
              borderColor: colors.border,
              paddingVertical: 13,
              paddingHorizontal: 10,
              shadowColor: '#0F172A',
              shadowOffset: { width: 0, height: 3 },
              shadowOpacity: isDark ? 0.2 : 0.05,
              shadowRadius: 10,
              elevation: 2,
            }}
          >
            <View style={{ flex: 1, alignItems: 'center', gap: 4 }}>
              <Award size={15} color={formatMeta.accent} />
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: '700',
                  color: colors.textTertiary,
                  textTransform: 'uppercase',
                }}
              >
                Cấp độ
              </Text>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 12,
                  fontWeight: '800',
                  color: formatMeta.accent,
                }}
              >
                {difficultyLabel} · {cefr}
              </Text>
            </View>

            <View
              style={{
                width: 1,
                height: 32,
                backgroundColor: colors.border,
              }}
            />

            <View style={{ flex: 1, alignItems: 'center', gap: 4 }}>
              <Target size={15} color={colors.primary} />
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: '700',
                  color: colors.textTertiary,
                  textTransform: 'uppercase',
                }}
              >
                Độ dài
              </Text>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 12,
                  fontWeight: '800',
                  color: colors.textPrimary,
                }}
              >
                {exercise.min_words ?? 0}–{exercise.max_words || '∞'} từ
              </Text>
            </View>

            <View
              style={{
                width: 1,
                height: 32,
                backgroundColor: colors.border,
              }}
            />

            <View style={{ flex: 1, alignItems: 'center', gap: 4 }}>
              <Clock size={15} color="#D97706" />
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: '700',
                  color: colors.textTertiary,
                  textTransform: 'uppercase',
                }}
              >
                Chuẩn thi
              </Text>
              <Text
                numberOfLines={1}
                style={{
                  fontSize: 12,
                  fontWeight: '800',
                  color: colors.textPrimary,
                }}
              >
                {Math.max(1, Math.round(timeConfigs.normal / 60))} phút
              </Text>
            </View>
          </View>

          {image.isFetching && !imageUrl ? (
            <AnimatedSkeleton height={210} borderRadius={20} />
          ) : null}

          {image.isError ? (
            <WritingError
              message="Không tải được ảnh đề bài."
              onRetry={() => void image.refetch()}
            />
          ) : null}

          {imageUrl ? (
            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: 22,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 12,
                gap: 10,
                shadowColor: '#0F172A',
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: isDark ? 0.22 : 0.06,
                shadowRadius: 12,
                elevation: 2,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <ImageIcon size={15} color="#059669" />
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '800',
                      letterSpacing: 0.4,
                      color: colors.textPrimary,
                    }}
                  >
                    HÌNH ẢNH ĐỀ BÀI
                  </Text>
                </View>

                <AnimatedPressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    fitContain ? 'Lấp đầy khung hình' : 'Xem toàn bộ ảnh'
                  }
                  onPress={() => setFitContain((prev) => !prev)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingHorizontal: 9,
                    paddingVertical: 5,
                    borderRadius: 999,
                    backgroundColor: colors.surfaceSubtle,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                >
                  {fitContain ? (
                    <Maximize2 size={11} color={colors.textSecondary} />
                  ) : (
                    <Minimize2 size={11} color={colors.textSecondary} />
                  )}
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '700',
                      color: colors.textSecondary,
                    }}
                  >
                    {fitContain ? 'Phóng vừa' : 'Toàn ảnh'}
                  </Text>
                </AnimatedPressable>
              </View>

              <View
                style={{
                  borderRadius: 16,
                  overflow: 'hidden',
                  backgroundColor: colors.surfaceSubtle,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <ExpoImage
                  accessibilityLabel="Hình ảnh đề bài luyện viết"
                  source={{ uri: imageUrl }}
                  style={{ width: '100%', height: fitContain ? 240 : 205 }}
                  contentFit={fitContain ? 'contain' : 'cover'}
                  transition={180}
                />
              </View>
            </View>
          ) : null}

          {incomingEmail ? (
            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: 22,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 15,
                gap: 10,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Mail size={15} color="#2563EB" />
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '800',
                    letterSpacing: 0.4,
                    color: colors.textPrimary,
                  }}
                >
                  EMAIL CẦN PHẢN HỒI
                </Text>
              </View>

              <View
                style={{
                  borderRadius: 15,
                  padding: 13,
                  backgroundColor: isDark
                    ? 'rgba(59, 130, 246, 0.12)'
                    : '#EFF6FF',
                  borderWidth: 1,
                  borderColor: isDark
                    ? 'rgba(59, 130, 246, 0.28)'
                    : '#BFDBFE',
                  gap: 6,
                }}
              >
                {incomingEmail.from ? (
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Text
                      style={{
                        width: 52,
                        fontSize: 12,
                        fontWeight: '700',
                        color: isDark ? '#93C5FD' : '#1D4ED8',
                      }}
                    >
                      Từ:
                    </Text>
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 12,
                        fontWeight: '600',
                        color: colors.textPrimary,
                      }}
                    >
                      {incomingEmail.from}
                    </Text>
                  </View>
                ) : null}

                {incomingEmail.to ? (
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Text
                      style={{
                        width: 52,
                        fontSize: 12,
                        fontWeight: '700',
                        color: isDark ? '#93C5FD' : '#1D4ED8',
                      }}
                    >
                      Đến:
                    </Text>
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 12,
                        fontWeight: '600',
                        color: colors.textPrimary,
                      }}
                    >
                      {incomingEmail.to}
                    </Text>
                  </View>
                ) : null}

                {incomingEmail.subject ? (
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Text
                      style={{
                        width: 52,
                        fontSize: 12,
                        fontWeight: '700',
                        color: isDark ? '#93C5FD' : '#1D4ED8',
                      }}
                    >
                      Chủ đề:
                    </Text>
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 12,
                        fontWeight: '800',
                        color: isDark ? '#DBEAFE' : '#1E3A8A',
                      }}
                    >
                      {incomingEmail.subject}
                    </Text>
                  </View>
                ) : null}

                {incomingEmail.body ? (
                  <View
                    style={{
                      marginTop: 6,
                      paddingTop: 10,
                      borderTopWidth: 1,
                      borderTopColor: isDark
                        ? 'rgba(59, 130, 246, 0.25)'
                        : '#BFDBFE',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        lineHeight: 20,
                        color: colors.textSecondary,
                      }}
                    >
                      {incomingEmail.body}
                    </Text>
                  </View>
                ) : null}
              </View>
            </View>
          ) : null}

          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 22,
              borderWidth: 1,
              borderColor: colors.border,
              padding: 15,
              gap: 8,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <PenTool size={15} color="#EA580C" />
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '800',
                  letterSpacing: 0.4,
                  color: colors.textPrimary,
                }}
              >
                YÊU CẦU BÀI VIẾT
              </Text>
            </View>

            <Text
              style={{
                fontSize: 14,
                fontWeight: '700',
                lineHeight: 21,
                color: colors.textPrimary,
              }}
            >
              {exercise.prompt_vi || exercise.prompt_en || exercise.title}
            </Text>

            {!!exercise.prompt_en && exercise.prompt_vi ? (
              <Text
                style={{
                  fontSize: 12,
                  lineHeight: 18,
                  fontStyle: 'italic',
                  color: colors.textSecondary,
                }}
              >
                {exercise.prompt_en}
              </Text>
            ) : null}

            {exercise.background_context_vi || exercise.background_context ? (
              <View
                style={{
                  marginTop: 4,
                  padding: 12,
                  borderRadius: 14,
                  backgroundColor: colors.surfaceSubtle,
                  borderWidth: 1,
                  borderColor: colors.border,
                  gap: 4,
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '800',
                    color: colors.textPrimary,
                  }}
                >
                  Bối cảnh
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    lineHeight: 18,
                    color: colors.textSecondary,
                  }}
                >
                  {exercise.background_context_vi || exercise.background_context}
                </Text>
              </View>
            ) : null}
          </View>

          {!!exercise.keywords && exercise.keywords.length > 0 ? (
            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: 22,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 15,
                gap: 10,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Sparkles size={15} color="#EA580C" />
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '800',
                    letterSpacing: 0.4,
                    color: colors.textPrimary,
                  }}
                >
                  TỪ KHÓA BẮT BUỘC ({exercise.keywords.length})
                </Text>
              </View>

              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {exercise.keywords.map((kw, idx) => (
                  <View
                    key={`${kw}-${idx}`}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 5,
                      paddingHorizontal: 11,
                      paddingVertical: 7,
                      borderRadius: 12,
                      backgroundColor: isDark
                        ? 'rgba(249, 115, 22, 0.16)'
                        : '#FFF7ED',
                      borderWidth: 1,
                      borderColor: isDark
                        ? 'rgba(249, 115, 22, 0.32)'
                        : '#FED7AA',
                    }}
                  >
                    <CheckCircle2 size={13} color="#EA580C" />
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '800',
                        color: isDark ? '#FDBA74' : '#9A3412',
                      }}
                    >
                      {kw}
                    </Text>
                  </View>
                ))}
              </View>

              <Text style={{ fontSize: 11, color: colors.textTertiary }}>
                Hãy lồng ghép chính xác các từ khóa trên vào bài viết của bạn.
              </Text>
            </View>
          ) : null}

          {directions.length > 0 || guidingQuestions.length > 0 ? (
            <View
              style={{
                backgroundColor: colors.surface,
                borderRadius: 22,
                borderWidth: 1,
                borderColor: colors.border,
                padding: 15,
                gap: 10,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <HelpCircle size={15} color={colors.primary} />
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '800',
                    letterSpacing: 0.4,
                    color: colors.textPrimary,
                  }}
                >
                  HƯỚNG DẪN TRẢ LỜI
                </Text>
              </View>

              <View style={{ gap: 8 }}>
                {directions.map((dir, idx) => (
                  <View
                    key={`d-${idx}`}
                    style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}
                  >
                    <View
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: 3,
                        backgroundColor: colors.primary,
                        marginTop: 7,
                      }}
                    />
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 13,
                        lineHeight: 20,
                        color: colors.textSecondary,
                      }}
                    >
                      {dir}
                    </Text>
                  </View>
                ))}

                {guidingQuestions.map((question, idx) => (
                  <View
                    key={`q-${idx}`}
                    style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '800',
                        color: '#EA580C',
                      }}
                    >
                      ?
                    </Text>
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 13,
                        lineHeight: 20,
                        color: colors.textSecondary,
                      }}
                    >
                      {question}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          <View
            style={{
              backgroundColor: colors.surface,
              borderRadius: 22,
              borderWidth: 1,
              borderColor: colors.border,
              padding: 15,
              gap: 12,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Clock size={15} color={colors.primary} />
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '800',
                  letterSpacing: 0.4,
                  color: colors.textPrimary,
                }}
              >
                CHỌN CHẾ ĐỘ THỜI GIAN
              </Text>
            </View>

            <View style={{ flexDirection: 'row', gap: 8 }}>
              {TIME_MODES.map((item) => {
                const isSelected = selectedMode === item.mode
                const Icon = item.icon
                const minutes = Math.max(1, Math.round(timeConfigs[item.mode] / 60))

                return (
                  <AnimatedPressable
                    key={item.mode}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: isSelected }}
                    accessibilityLabel={`${item.label} ${minutes} phút`}
                    onPress={() => setSelectedMode(item.mode)}
                    style={{
                      flex: 1,
                      paddingVertical: 12,
                      paddingHorizontal: 8,
                      borderRadius: 16,
                      alignItems: 'center',
                      gap: 6,
                      backgroundColor: isSelected
                        ? isDark
                          ? 'rgba(99, 102, 241, 0.2)'
                          : '#EEF2FF'
                        : colors.surfaceSubtle,
                      borderWidth: 1.5,
                      borderColor: isSelected ? item.accent : colors.border,
                    }}
                  >
                    <View
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 11,
                        backgroundColor: isSelected
                          ? item.accent
                          : colors.surface,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Icon
                        size={16}
                        color={isSelected ? '#FFFFFF' : item.accent}
                      />
                    </View>
                    <Text
                      numberOfLines={1}
                      style={{
                        fontSize: 12,
                        fontWeight: '800',
                        color: isSelected ? item.accent : colors.textPrimary,
                      }}
                    >
                      {item.label}
                    </Text>
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: colors.textSecondary,
                      }}
                    >
                      {minutes} phút
                    </Text>
                  </AnimatedPressable>
                )
              })}
            </View>

            <Text
              style={{
                fontSize: 12,
                lineHeight: 18,
                color: colors.textSecondary,
                textAlign: 'center',
              }}
            >
              {activeModeMeta.description}
            </Text>
          </View>
        </ScrollView>

        <View
          style={{
            backgroundColor: colors.surface,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            paddingHorizontal: 16,
            paddingTop: 12,
            paddingBottom: footerBottomPadding,
            shadowColor: '#0F172A',
            shadowOffset: { width: 0, height: -4 },
            shadowOpacity: isDark ? 0.28 : 0.08,
            shadowRadius: 12,
            elevation: 8,
          }}
        >
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={`Bắt đầu viết ${selectedMinutes} phút`}
            onPress={() => onStart(exercise, selectedSeconds)}
            style={{
              minHeight: 52,
              borderRadius: 16,
              backgroundColor: colors.primary,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              shadowColor: colors.primary,
              shadowOffset: { width: 0, height: 5 },
              shadowOpacity: 0.28,
              shadowRadius: 10,
              elevation: 4,
            }}
          >
            <Play size={17} color="#FFFFFF" fill="#FFFFFF" />
            <Text style={{ fontSize: 15, fontWeight: '800', color: '#FFFFFF' }}>
              Bắt đầu viết ({selectedMinutes} phút)
            </Text>
          </AnimatedPressable>
        </View>
      </View>
    </Modal>
  )
}
